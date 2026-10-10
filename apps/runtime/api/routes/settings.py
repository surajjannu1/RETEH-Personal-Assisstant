from fastapi import APIRouter, HTTPException
from typing import Dict, Any, Optional
from apps.runtime.storage.config_store import config_storage

router = APIRouter(prefix="/api/settings", tags=["Settings"])


@router.get("")
async def get_settings():
    """Retrieve all current system settings from persistent JSON & DB storage."""
    return config_storage.get_settings()


@router.get("/{section}")
async def get_settings_section(section: str):
    """Retrieve a specific section of system settings."""
    settings = config_storage.get_settings()
    if section not in settings:
        raise HTTPException(status_code=404, detail=f"Settings section '{section}' not found")
    return settings[section]


@router.post("")
async def update_settings(payload: Dict[str, Any]):
    """
    Update system settings and persist changes to workspace/settings.json and SQLite.
    Changes survive backend restarts and system reboots.
    """
    updated = config_storage.update_settings(payload)
    return {
        "status": "success",
        "message": "Settings updated and persisted successfully.",
        "settings": updated
    }


@router.post("/reset")
async def reset_settings():
    """Reset system settings back to default values."""
    reset_val = config_storage.reset_settings()
    return {
        "status": "success",
        "message": "Settings have been reset to factory defaults.",
        "settings": reset_val
    }
