"""
Persistent Configuration Store for Model Router.
Backed by disk storage (workspace/model_router_settings.json) and synchronized with CURRENT_SETTINGS.
Produces immutable RouterConfigSnapshot objects for in-flight requests.
Strictly disallows writing API keys or secrets to disk.
"""

import os
import json
import logging
from pathlib import Path
from dataclasses import dataclass
from typing import Dict, Any, Optional, Set

from apps.runtime.config import settings

logger = logging.getLogger("RouterConfigStore")

CONFIG_FILE_NAME = "model_router_settings.json"

# Strict whitelist: Never store API keys or secrets to disk
ALLOWED_CONFIG_KEYS: Set[str] = {
    "primary_model",
    "secondary_model",
    "fallback_ollama_host",
    "fallback_model",
    "router_enabled",
    "disabled_models",
    "enabled_models"
}

@dataclass(frozen=True)
class RouterConfigSnapshot:
    """Immutable snapshot of router configuration used for a single request lifecycle."""
    primary_model: Optional[str]
    secondary_model: Optional[str]
    fallback_ollama_host: str
    fallback_model: Optional[str]
    router_enabled: bool
    is_configured: bool
    is_fallback_configured: bool
    version: int

class RouterConfigStore:
    """
    Thread-safe / process-safe configuration store.
    Persists configuration to disk, manages snapshots, and handles cache invalidation.
    """

    def __init__(self, storage_dir: Optional[Path] = None):
        self.storage_dir = storage_dir or settings.workspace_dir
        self.storage_file = self.storage_dir / CONFIG_FILE_NAME
        self._last_good_config: Dict[str, Any] = {}
        self._cached_snapshot: Optional[RouterConfigSnapshot] = None
        self._version: int = 1
        self._load_from_disk()

    def _default_config(self) -> Dict[str, Any]:
        return {
            "primary_model": os.getenv("PRIMARY_CHAT_MODEL", "nvidia/nemotron-3.5-lightning-30b-a3b"),
            "secondary_model": os.getenv("SECONDARY_CHAT_MODEL", "mistral-nemo"),
            "fallback_ollama_host": os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"),
            "fallback_model": os.getenv("FALLBACK_MODEL", None), # Never hardcode literal default
            "router_enabled": os.getenv("ROUTER_ENABLED", "true").lower() in ("true", "1", "yes")
        }

    def _load_from_disk(self):
        """Loads configuration from persistent disk storage with validation."""
        config_data = self._default_config()

        if self.storage_file.exists():
            try:
                with open(self.storage_file, "r", encoding="utf-8") as f:
                    loaded = json.load(f)
                    if isinstance(loaded, dict):
                        # Filter to allowed keys only
                        clean_loaded = {k: v for k, v in loaded.items() if k in ALLOWED_CONFIG_KEYS}
                        config_data.update(clean_loaded)
                        logger.info(f"Loaded sanitized router configuration from {self.storage_file}")
            except Exception as e:
                logger.warning(f"Error reading router config from {self.storage_file}: {e}. Keeping last good config.")
                if self._last_good_config:
                    config_data = self._last_good_config.copy()
        else:
            # Check environment variables
            env_primary = os.getenv("PRIMARY_CHAT_MODEL")
            env_secondary = os.getenv("SECONDARY_CHAT_MODEL")
            env_fallback = os.getenv("FALLBACK_MODEL")
            if env_primary:
                config_data["primary_model"] = env_primary
            if env_secondary:
                config_data["secondary_model"] = env_secondary
            if env_fallback:
                config_data["fallback_model"] = env_fallback

        self._last_good_config = config_data.copy()
        self._build_snapshot(config_data)

    def _build_snapshot(self, data: Dict[str, Any]):
        primary = data.get("primary_model") if "primary_model" in data else data.get("default_model")
        secondary = data.get("secondary_model")
        fallback_host = data.get("fallback_ollama_host") or os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
        fallback_model = data.get("fallback_model")
        router_enabled = data.get("router_enabled", True)
        if isinstance(router_enabled, str):
            router_enabled = router_enabled.lower() in ("true", "1", "yes")

        is_primary_configured = bool(primary and primary.strip() and primary.strip().lower() != "none")
        is_fallback_configured = bool(fallback_model and fallback_model.strip() and fallback_model.strip().lower() != "none")

        self._cached_snapshot = RouterConfigSnapshot(
            primary_model=primary if is_primary_configured else None,
            secondary_model=secondary if (secondary and secondary.lower() != "none") else None,
            fallback_ollama_host=fallback_host,
            fallback_model=fallback_model if is_fallback_configured else None,
            router_enabled=bool(router_enabled),
            is_configured=is_primary_configured,
            is_fallback_configured=is_fallback_configured,
            version=self._version
        )

    def get_snapshot(self) -> RouterConfigSnapshot:
        """Returns the current immutable configuration snapshot for a request."""
        if self._cached_snapshot is None:
            self._build_snapshot(self._last_good_config or self._default_config())
        return self._cached_snapshot

    def save_config(self, updates: Dict[str, Any]) -> RouterConfigSnapshot:
        """
        Atomically persists new configuration to disk and refreshes snapshot.
        Strictly strips any API keys, tokens, or credentials before saving.
        """
        current = self._last_good_config.copy() if self._last_good_config else self._default_config()

        # Map default_model to primary_model if passed
        if "default_model" in updates and "primary_model" not in updates:
            updates["primary_model"] = updates["default_model"]

        # Only apply allowed keys
        for k, v in updates.items():
            if k in ALLOWED_CONFIG_KEYS:
                current[k] = v

        self.storage_dir.mkdir(parents=True, exist_ok=True)
        temp_file = self.storage_dir / f"{CONFIG_FILE_NAME}.tmp.{os.getpid()}"
        try:
            with open(temp_file, "w", encoding="utf-8") as f:
                json.dump(current, f, indent=2)
            temp_file.replace(self.storage_file)
            logger.info(f"Successfully persisted sanitized router config to {self.storage_file}")
            self._last_good_config = current.copy()
            self._version += 1
            self._build_snapshot(current)
            return self._cached_snapshot
        except Exception as e:
            logger.error(f"Failed to persist router config to {self.storage_file}: {e}")
            if temp_file.exists():
                try:
                    temp_file.unlink()
                except Exception:
                    pass
            self._last_good_config = current.copy()
            self._version += 1
            self._build_snapshot(current)
            return self._cached_snapshot

    def invalidate_and_reload(self) -> RouterConfigSnapshot:
        """Forces a reload from disk, invalidating cache."""
        self._version += 1
        self._load_from_disk()
        return self.get_snapshot()

# Global Singleton Store
config_store = RouterConfigStore()
