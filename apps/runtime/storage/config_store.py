import os
import json
import sqlite3
import logging
import threading
from pathlib import Path
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional, Tuple

from apps.runtime.config import settings

logger = logging.getLogger("reteh.storage.config_store")

_lock = threading.RLock()

# Workspace paths
WORKSPACE_DIR = settings.workspace_dir
SETTINGS_JSON_PATH = WORKSPACE_DIR / "settings.json"
MODELS_JSON_PATH = WORKSPACE_DIR / "models_config.json"
DB_PATH = WORKSPACE_DIR / "settings.db"

DEFAULT_SETTINGS: Dict[str, Any] = {
    "general": {
        "appName": "RETEH Personal Assistant",
        "theme": "dark",
        "accentColor": "indigo",
        "startAtLogin": True,
        "minimizeToTray": True,
        "language": "English (US)"
    },
    "ai": {
        "temperature": 0.7,
        "maxTokens": 4096,
        "systemPrompt": "You are RETEH, an ultra-capable autonomous AI assistant built and created by Team7.",
        "streamResponses": True,
        "contextWindow": 16384
    },
    "voice": {
        "voiceInputEnabled": True,
        "ttsEnabled": False,
        "voiceName": "Natural Echo (Female)",
        "autoSendOnSpeechPause": True
    },
    "notifications": {
        "desktopNotifications": True,
        "soundEffects": True,
        "workflowAlerts": True,
        "securityAlerts": True
    },
    "privacy": {
        "saveChatHistory": True,
        "localProcessingOnly": False,
        "analyticsOptOut": True,
        "autoClearCacheDays": 30
    },
    "storage": {
        "dataLocation": str(Path.home() / "AppData" / "Roaming" / "RETEH"),
        "modelsLocation": "D:\\AI_Models\\RETEH" if Path("D:/").exists() else str(Path.home() / ".ollama" / "models"),
        "historyDuration": "6 Months",
        "maxCacheSize": "5 GB"
    }
}

DEFAULT_ACTIVE_MODELS: List[Dict[str, Any]] = [
    {
        "name": "NVIDIA Nemotron 3.5 Lightning",
        "badge": "Active Default",
        "tag": "nvidia/nemotron-3.5-lightning-30b-a3b",
        "provider": "NVIDIA NIM",
        "status": "Enabled",
        "perf": "99%",
        "lastUsed": "Just now"
    }
]

DEFAULT_PROVIDER_SETTINGS: Dict[str, Any] = {
    "ollama_host": "http://localhost:11434",
    "default_model": "nvidia/nemotron-3.5-lightning-30b-a3b",
    "embedding_model": "nomic-embed-text",
    "openai_key": "sk-proj-••••••••••••••••••••••••",
    "anthropic_key": "sk-ant-api03-••••••••••••••••••••••••"
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _atomic_write_json(file_path: Path, data: Any) -> None:
    """Atomically write JSON data to file to prevent corruption on sudden restart."""
    file_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = file_path.with_suffix(f".tmp_{os.getpid()}_{threading.get_ident()}")
    try:
        with open(tmp_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        os.replace(tmp_path, file_path)
    except Exception as e:
        logger.error(f"Error atomic-writing JSON to {file_path}: {e}")
        if tmp_path.exists():
            try:
                tmp_path.unlink()
            except OSError:
                pass
        raise


def _get_db_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), timeout=10.0)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("PRAGMA synchronous=NORMAL;")
    except Exception:
        pass
    return conn


def _init_sqlite_tables() -> None:
    conn = _get_db_conn()
    try:
        conn.execute("""
        CREATE TABLE IF NOT EXISTS system_settings (
            section TEXT PRIMARY KEY,
            data_json TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        """)
        conn.execute("""
        CREATE TABLE IF NOT EXISTS configured_models (
            tag TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            provider TEXT NOT NULL,
            badge TEXT,
            status TEXT NOT NULL,
            perf TEXT,
            last_used TEXT,
            config_json TEXT,
            updated_at TEXT NOT NULL
        );
        """)
        conn.execute("""
        CREATE TABLE IF NOT EXISTS model_provider_settings (
            key TEXT PRIMARY KEY,
            value TEXT,
            updated_at TEXT NOT NULL
        );
        """)
        conn.commit()
    except Exception as e:
        logger.warning(f"Could not init SQLite config tables: {e}")
    finally:
        conn.close()


class ConfigStorage:
    """
    Dual JSON + SQLite persistence manager for RETEH Settings and Models configurations.
    Guarantees user configurations survive uvicorn/backend restarts and OS reboots.
    """

    def __init__(self):
        self._cached_settings: Optional[Dict[str, Any]] = None
        self._cached_models: Optional[List[Dict[str, Any]]] = None
        self._cached_provider_settings: Optional[Dict[str, Any]] = None
        self._bootstrap()

    def _bootstrap(self):
        with _lock:
            try:
                _init_sqlite_tables()
            except Exception as e:
                logger.warning(f"Failed to bootstrap DB tables: {e}")

            # Bootstrap settings
            self._load_settings_internal()
            # Bootstrap models
            self._load_models_internal()

    # ==========================================
    # SETTINGS PERSISTENCE
    # ==========================================

    def _load_settings_internal(self) -> Dict[str, Any]:
        """Loads settings from JSON or SQLite, merging over defaults."""
        merged = {k: v.copy() if isinstance(v, dict) else v for k, v in DEFAULT_SETTINGS.items()}

        loaded_from_json = False
        if SETTINGS_JSON_PATH.exists():
            try:
                with open(SETTINGS_JSON_PATH, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, dict):
                        for section, vals in data.items():
                            if section in merged and isinstance(merged[section], dict) and isinstance(vals, dict):
                                merged[section].update(vals)
                            else:
                                merged[section] = vals
                        loaded_from_json = True
            except Exception as e:
                logger.warning(f"Failed to parse settings.json: {e}")

        if not loaded_from_json:
            # Fallback to SQLite DB
            try:
                conn = _get_db_conn()
                try:
                    cursor = conn.execute("SELECT section, data_json FROM system_settings")
                    rows = cursor.fetchall()
                    if rows:
                        for row in rows:
                            sec = row["section"]
                            try:
                                sec_data = json.loads(row["data_json"])
                                if sec in merged and isinstance(merged[sec], dict) and isinstance(sec_data, dict):
                                    merged[sec].update(sec_data)
                                else:
                                    merged[sec] = sec_data
                            except Exception:
                                pass
                        _atomic_write_json(SETTINGS_JSON_PATH, merged)
                finally:
                    conn.close()
            except Exception as e:
                logger.warning(f"Failed to load settings from SQLite: {e}")

        # Ensure both JSON and DB exist on disk
        if not SETTINGS_JSON_PATH.exists():
            try:
                _atomic_write_json(SETTINGS_JSON_PATH, merged)
            except Exception:
                pass

        self._cached_settings = merged
        return merged

    def get_settings(self) -> Dict[str, Any]:
        with _lock:
            if self._cached_settings is None:
                return self._load_settings_internal()
            return {k: v.copy() if isinstance(v, dict) else v for k, v in self._cached_settings.items()}

    def update_settings(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        with _lock:
            current = self.get_settings()
            for section, data in payload.items():
                if section in current and isinstance(current[section], dict) and isinstance(data, dict):
                    current[section].update(data)
                else:
                    current[section] = data

            # 1. Persist to JSON
            _atomic_write_json(SETTINGS_JSON_PATH, current)

            # 2. Persist to SQLite DB
            try:
                conn = _get_db_conn()
                try:
                    now = _now_iso()
                    for section, data in current.items():
                        data_json = json.dumps(data, ensure_ascii=False)
                        conn.execute("""
                        INSERT INTO system_settings (section, data_json, updated_at)
                        VALUES (?, ?, ?)
                        ON CONFLICT(section) DO UPDATE SET
                            data_json = excluded.data_json,
                            updated_at = excluded.updated_at
                        """, (section, data_json, now))
                    conn.commit()
                finally:
                    conn.close()
            except Exception as e:
                logger.error(f"Failed to sync settings to SQLite: {e}")

            self._cached_settings = current
            return current

    def reset_settings(self) -> Dict[str, Any]:
        with _lock:
            reset_val = {k: v.copy() if isinstance(v, dict) else v for k, v in DEFAULT_SETTINGS.items()}
            _atomic_write_json(SETTINGS_JSON_PATH, reset_val)
            try:
                conn = _get_db_conn()
                try:
                    conn.execute("DELETE FROM system_settings")
                    now = _now_iso()
                    for section, data in reset_val.items():
                        conn.execute("""
                        INSERT INTO system_settings (section, data_json, updated_at)
                        VALUES (?, ?, ?)
                        """, (section, json.dumps(data, ensure_ascii=False), now))
                    conn.commit()
                finally:
                    conn.close()
            except Exception as e:
                logger.error(f"Failed to reset settings in SQLite: {e}")

            self._cached_settings = reset_val
            return reset_val

    # ==========================================
    # MODELS & PROVIDERS PERSISTENCE
    # ==========================================

    def _load_models_internal(self) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
        """Loads models list and provider settings from JSON or SQLite."""
        models: List[Dict[str, Any]] = [m.copy() for m in DEFAULT_ACTIVE_MODELS]
        provider_settings: Dict[str, Any] = DEFAULT_PROVIDER_SETTINGS.copy()

        loaded_from_json = False
        if MODELS_JSON_PATH.exists():
            try:
                with open(MODELS_JSON_PATH, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    if isinstance(data, dict):
                        if "models" in data and isinstance(data["models"], list) and data["models"]:
                            models = data["models"]
                        if "settings" in data and isinstance(data["settings"], dict):
                            provider_settings.update(data["settings"])
                        loaded_from_json = True
            except Exception as e:
                logger.warning(f"Failed to parse models_config.json: {e}")

        if not loaded_from_json:
            # Fallback to SQLite DB
            try:
                conn = _get_db_conn()
                try:
                    c_models = conn.execute("SELECT tag, name, provider, badge, status, perf, last_used FROM configured_models").fetchall()
                    if c_models:
                        models = [
                            {
                                "name": row["name"],
                                "badge": row["badge"] or "Configured",
                                "tag": row["tag"],
                                "provider": row["provider"],
                                "status": row["status"],
                                "perf": row["perf"] or "99%",
                                "lastUsed": row["last_used"] or "Recently"
                            }
                            for row in c_models
                        ]

                    c_settings = conn.execute("SELECT key, value FROM model_provider_settings").fetchall()
                    if c_settings:
                        for row in c_settings:
                            provider_settings[row["key"]] = row["value"]

                    # Sync to JSON
                    _atomic_write_json(MODELS_JSON_PATH, {
                        "settings": provider_settings,
                        "models": models
                    })
                finally:
                    conn.close()
            except Exception as e:
                logger.warning(f"Failed to load models from SQLite: {e}")

        # Ensure JSON exists on disk
        if not MODELS_JSON_PATH.exists():
            try:
                _atomic_write_json(MODELS_JSON_PATH, {
                    "settings": provider_settings,
                    "models": models
                })
            except Exception:
                pass

        self._cached_models = models
        self._cached_provider_settings = provider_settings
        return models, provider_settings

    def get_models(self) -> List[Dict[str, Any]]:
        with _lock:
            if self._cached_models is None:
                self._load_models_internal()
            return [m.copy() for m in self._cached_models]

    def get_provider_settings(self) -> Dict[str, Any]:
        with _lock:
            if self._cached_provider_settings is None:
                self._load_models_internal()
            return self._cached_provider_settings.copy()

    def update_provider_settings(self, updates: Dict[str, Any]) -> Dict[str, Any]:
        with _lock:
            current = self.get_provider_settings()
            for k, v in updates.items():
                if v is not None:
                    current[k] = v

            models = self.get_models()

            # 1. JSON
            _atomic_write_json(MODELS_JSON_PATH, {
                "settings": current,
                "models": models
            })

            # 2. SQLite
            try:
                conn = _get_db_conn()
                try:
                    now = _now_iso()
                    for k, v in current.items():
                        val_str = str(v) if v is not None else ""
                        conn.execute("""
                        INSERT INTO model_provider_settings (key, value, updated_at)
                        VALUES (?, ?, ?)
                        ON CONFLICT(key) DO UPDATE SET
                            value = excluded.value,
                            updated_at = excluded.updated_at
                        """, (k, val_str, now))
                    conn.commit()
                finally:
                    conn.close()
            except Exception as e:
                logger.error(f"Failed to sync provider settings to SQLite: {e}")

            self._cached_provider_settings = current
            return current

    def add_or_update_model(self, model: Dict[str, Any]) -> List[Dict[str, Any]]:
        with _lock:
            models = self.get_models()
            tag = model.get("tag") or model.get("name")
            if not tag:
                raise ValueError("Model must have a valid tag or name")

            existing_idx = next((i for i, m in enumerate(models) if m.get("tag") == tag), None)
            if existing_idx is not None:
                models[existing_idx].update(model)
            else:
                models.insert(0, model)

            provider_settings = self.get_provider_settings()

            # 1. JSON
            _atomic_write_json(MODELS_JSON_PATH, {
                "settings": provider_settings,
                "models": models
            })

            # 2. SQLite
            try:
                conn = _get_db_conn()
                try:
                    now = _now_iso()
                    conn.execute("""
                    INSERT INTO configured_models (tag, name, provider, badge, status, perf, last_used, config_json, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT(tag) DO UPDATE SET
                        name = excluded.name,
                        provider = excluded.provider,
                        badge = excluded.badge,
                        status = excluded.status,
                        perf = excluded.perf,
                        last_used = excluded.last_used,
                        config_json = excluded.config_json,
                        updated_at = excluded.updated_at
                    """, (
                        tag,
                        model.get("name", "Custom Model"),
                        model.get("provider", "Custom"),
                        model.get("badge", "Added"),
                        model.get("status", "Enabled"),
                        model.get("perf", "99%"),
                        model.get("lastUsed", "Just now"),
                        json.dumps(model, ensure_ascii=False),
                        now
                    ))
                    conn.commit()
                finally:
                    conn.close()
            except Exception as e:
                logger.error(f"Failed to sync model to SQLite: {e}")

            self._cached_models = models
            return models

    def toggle_model_status(self, tag: str, new_status: Optional[str] = None) -> List[Dict[str, Any]]:
        with _lock:
            models = self.get_models()
            target = next((m for m in models if m.get("tag") == tag), None)
            if not target:
                raise ValueError(f"Model with tag '{tag}' not found")

            if new_status:
                target["status"] = new_status
            else:
                target["status"] = "Disabled" if target.get("status") == "Enabled" else "Enabled"

            provider_settings = self.get_provider_settings()
            _atomic_write_json(MODELS_JSON_PATH, {
                "settings": provider_settings,
                "models": models
            })

            try:
                conn = _get_db_conn()
                try:
                    now = _now_iso()
                    conn.execute("""
                    UPDATE configured_models SET status = ?, updated_at = ? WHERE tag = ?
                    """, (target["status"], now, tag))
                    conn.commit()
                finally:
                    conn.close()
            except Exception as e:
                logger.error(f"Failed to update model status in SQLite: {e}")

            self._cached_models = models
            return models

    def delete_model(self, tag: str) -> List[Dict[str, Any]]:
        with _lock:
            models = self.get_models()
            if len(models) <= 1 and models[0].get("tag") == tag:
                raise ValueError("Cannot delete the only configured model")

            models = [m for m in models if m.get("tag") != tag]
            provider_settings = self.get_provider_settings()

            _atomic_write_json(MODELS_JSON_PATH, {
                "settings": provider_settings,
                "models": models
            })

            try:
                conn = _get_db_conn()
                try:
                    conn.execute("DELETE FROM configured_models WHERE tag = ?", (tag,))
                    conn.commit()
                finally:
                    conn.close()
            except Exception as e:
                logger.error(f"Failed to delete model from SQLite: {e}")

            self._cached_models = models
            return models


# Singleton instance
config_storage = ConfigStorage()
