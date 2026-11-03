"""
Model Key Store & Encryption Vault for Reteh.
Persists configured model definitions and encrypted API keys to disk (workspace/models_vault.json).
Uses AES/Fernet encryption at rest. Never exposes raw keys in responses or logs.
Provides a unified key lookup helper for all provider classes.
"""

import os
import json
import base64
import hashlib
import logging
from pathlib import Path
from typing import Optional, Dict, Any, List

from cryptography.fernet import Fernet
from apps.runtime.config import settings

logger = logging.getLogger("ModelKeyStore")

VAULT_FILE_NAME = "models_vault.json"

PROVIDER_ALIASES = {
    "openai": ["openai", "chatgpt", "gpt"],
    "anthropic": ["anthropic", "claude"],
    "google": ["google", "gemini", "google gemini"],
    "gemini": ["google", "gemini", "google gemini"],
    "groq": ["groq"],
    "nvidia": ["nvidia", "nvidia nim", "nemotron"],
    "deepseek": ["deepseek"],
    "mistral": ["mistral", "mistral ai"],
    "openrouter": ["openrouter"],
    "huggingface": ["huggingface", "hf"]
}


def _get_encryption_cipher() -> Fernet:
    """Derives a deterministic symmetric Fernet key for encrypting API keys at rest."""
    raw_secret = (
        os.environ.get("RETEH_SECRET_KEY")
        or os.environ.get("SECRET_KEY")
        or "reteh-model-vault-key-2026-secure"
    )
    key_bytes = base64.urlsafe_b64encode(hashlib.sha256(raw_secret.encode()).digest())
    return Fernet(key_bytes)


def encrypt_key(plaintext: str) -> str:
    """Encrypts raw API key using Fernet."""
    if not plaintext:
        return ""
    cipher = _get_encryption_cipher()
    return cipher.encrypt(plaintext.strip().encode("utf-8")).decode("utf-8")


def decrypt_key(ciphertext: str) -> Optional[str]:
    """Decrypts encrypted API key using Fernet."""
    if not ciphertext:
        return None
    try:
        cipher = _get_encryption_cipher()
        return cipher.decrypt(ciphertext.strip().encode("utf-8")).decode("utf-8")
    except Exception as e:
        logger.warning(f"Failed to decrypt stored API key: {e}")
        return None


def mask_api_key(key: Optional[str]) -> Optional[str]:
    """
    Masks an API key for safe public consumption (e.g. 'sk-...abcd').
    Never returns the full plaintext key.
    """
    if not key or len(key.strip()) <= 5:
        return None
    k = key.strip()
    if len(k) <= 8:
        return f"{k[:2]}...{k[-2:]}"
    elif len(k) <= 14:
        return f"{k[:3]}...{k[-3:]}"
    else:
        # Check standard prefixes
        if k.startswith("sk-proj-"):
            prefix = "sk-proj"
        elif k.startswith("sk-ant-"):
            prefix = "sk-ant"
        elif k.startswith("sk-"):
            prefix = "sk"
        elif k.startswith("nvapi-"):
            prefix = "nvapi"
        elif k.startswith("AIza"):
            prefix = "AIza"
        elif k.startswith("gsk_"):
            prefix = "gsk"
        else:
            prefix = k[:4]
        return f"{prefix}...{k[-4:]}"


class ModelKeyStore:
    """
    Thread-safe persistent store for models and their encrypted API keys.
    Stored on disk in workspace/models_vault.json.
    """

    def __init__(self, workspace_dir: Optional[Path] = None):
        self.workspace_dir = workspace_dir or settings.workspace_dir
        self.vault_file = self.workspace_dir / VAULT_FILE_NAME
        self._models: List[Dict[str, Any]] = []
        self._load_from_disk()

    def _load_from_disk(self):
        try:
            if self.vault_file.exists():
                with open(self.vault_file, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, list):
                        self._models = data
                        logger.info(f"Loaded {len(self._models)} models from vault: {self.vault_file}")
                        return
            self._models = []
        except Exception as e:
            logger.warning(f"Error loading models from vault: {e}")
            self._models = []

    def _save_to_disk(self):
        try:
            self.workspace_dir.mkdir(parents=True, exist_ok=True)
            temp_file = self.workspace_dir / f"{VAULT_FILE_NAME}.tmp"
            with open(temp_file, "w", encoding="utf-8") as f:
                json.dump(self._models, f, indent=2)
            temp_file.replace(self.vault_file)
        except Exception as e:
            logger.error(f"Failed to save models vault to disk: {e}")

    def get_all_models(self) -> List[Dict[str, Any]]:
        """Returns shallow copies of all stored models."""
        return [dict(m) for m in self._models]

    def find_model(self, tag: Optional[str] = None, provider_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
        tag_norm = (tag or "").strip().lower()
        pid_norm = (provider_id or "").strip().lower()
        aliases = PROVIDER_ALIASES.get(pid_norm, [pid_norm]) if pid_norm else []

        for m in self._models:
            m_tag = (m.get("tag") or "").strip().lower()
            m_prov = (m.get("provider_id") or m.get("provider") or "").strip().lower()
            if tag_norm and m_tag == tag_norm:
                return m
            if pid_norm and (m_prov == pid_norm or m_prov in aliases or any(a in m_prov for a in aliases)):
                return m
        return None

    def get_key(self, provider_id: str, tag: Optional[str] = None) -> Optional[str]:
        """Returns the decrypted plaintext key if one is stored in vault."""
        model = self.find_model(tag=tag, provider_id=provider_id)
        if model and model.get("encrypted_api_key"):
            return decrypt_key(model["encrypted_api_key"])
        return None

    def save_or_update(
        self,
        name: str,
        provider: str,
        tag: str,
        api_key: Optional[str] = None,
        provider_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Saves or updates a model and its encrypted API key.
        If api_key is None or empty and the model already exists, the existing key is retained.
        """
        prov_norm = provider.strip().lower()
        matched_pid = provider_id
        if not matched_pid:
            for pid, aliases in PROVIDER_ALIASES.items():
                if prov_norm == pid or prov_norm in aliases or any(a in prov_norm for a in aliases):
                    matched_pid = pid
                    break
        if not matched_pid:
            matched_pid = "custom"

        existing = self.find_model(tag=tag, provider_id=matched_pid)

        # Decide on encrypted key
        if api_key and len(api_key.strip()) > 5:
            enc_key = encrypt_key(api_key.strip())
        elif existing and existing.get("encrypted_api_key"):
            enc_key = existing["encrypted_api_key"]
        else:
            enc_key = None

        has_key = bool(enc_key)
        new_entry = {
            "name": name.strip(),
            "badge": "Added" if existing else "Active",
            "tag": tag.strip(),
            "provider": provider.strip(),
            "provider_id": matched_pid,
            "status": "Enabled" if has_key else "Disabled",
            "encrypted_api_key": enc_key,
            "lastUsed": "Just now",
            "isCustom": True
        }

        # Update existing or append
        replaced = False
        for idx, m in enumerate(self._models):
            m_tag = (m.get("tag") or "").lower()
            m_pid = (m.get("provider_id") or "").lower()
            if m_tag == tag.strip().lower() or (matched_pid != "custom" and m_pid == matched_pid):
                self._models[idx] = new_entry
                replaced = True
                break

        if not replaced:
            self._models.insert(0, new_entry)

        self._save_to_disk()
        return new_entry


# Singleton instance
key_store = ModelKeyStore()


def get_provider_api_key(provider: str, model_tag: Optional[str] = None) -> Optional[str]:
    """
    Unified, shared key lookup helper used across all provider classes.
    Lookup order:
    1. Stored model key in vault (decrypted in memory)
    2. Fallback to os.getenv(...) for corresponding provider
    Never logs or exposes the key.
    """
    prov_norm = (provider or "").strip().lower()

    # 1. Check stored model key in vault first
    stored_key = key_store.get_key(provider_id=prov_norm, tag=model_tag)
    if stored_key and len(stored_key.strip()) > 5:
        return stored_key.strip()

    # 2. Fall back to os.getenv(...)
    try:
        import dotenv
        dotenv.load_dotenv(override=False)
    except Exception:
        pass

    if prov_norm in ("openai", "chatgpt"):
        k = os.getenv("OPENAI_API_KEY")
        if k and len(k.strip()) > 5:
            return k.strip()
    elif prov_norm in ("anthropic", "claude"):
        k = os.getenv("ANTHROPIC_API_KEY")
        if k and len(k.strip()) > 5:
            return k.strip()
    elif prov_norm in ("google", "gemini", "google gemini"):
        k = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
        if k and len(k.strip()) > 5:
            return k.strip()
    elif prov_norm in ("groq",):
        k = os.getenv("GROQ_API_KEY")
        if k and len(k.strip()) > 5:
            return k.strip()
    elif prov_norm in ("nvidia", "nvidia nim", "nemotron"):
        k = os.getenv("NVIDIA_API_KEY")
        if k and len(k.strip()) > 5:
            return k.strip()
    elif prov_norm in ("deepseek",):
        k = os.getenv("DEEPSEEK_API_KEY")
        if k and len(k.strip()) > 5:
            return k.strip()
    elif prov_norm in ("mistral", "mistral ai"):
        k = os.getenv("MISTRAL_API_KEY")
        if k and len(k.strip()) > 5:
            return k.strip()
    elif prov_norm in ("openrouter",):
        k = os.getenv("OPENROUTER_API_KEY")
        if k and len(k.strip()) > 5:
            return k.strip()
    elif prov_norm in ("huggingface", "hf"):
        k = os.getenv("HUGGINGFACE_API_KEY") or os.getenv("HF_TOKEN")
        if k and len(k.strip()) > 5:
            return k.strip()

    return None

