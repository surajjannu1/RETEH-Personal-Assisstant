from fastapi import APIRouter, HTTPException
from typing import List
from apps.runtime.plugins.manager import plugin_manager

router = APIRouter(prefix="/api/plugins", tags=["Plugins"])

@router.get("")
async def get_plugins():
    """Returns active plugins and stats, sourced from persistent configuration."""
    plugins = plugin_manager.get_plugins()
    active_count = len([p for p in plugins if p.get("status") == "Enabled"])
    return {
        "stats": {
            "total_plugins": len(plugins),
            "active_plugins": active_count
        },
        "plugins": plugins
    }

@router.post("/{plugin_id}/toggle")
async def toggle_plugin(plugin_id: str):
    """Toggles plugin enabled state, persists to disk, and notifies user."""
    p = plugin_manager.toggle_plugin(plugin_id)
    if not p:
        raise HTTPException(status_code=404, detail=f"Plugin '{plugin_id}' not found")
    return {"status": "success", "plugin": p}

@router.delete("/{plugin_id}")
async def delete_plugin(plugin_id: str):
    global PLUGINS_DB
    p = next((item for item in PLUGINS_DB if item["id"] == plugin_id), None)
    if not p:
        raise HTTPException(status_code=404, detail="Plugin not found")
    PLUGINS_DB = [item for item in PLUGINS_DB if item["id"] != plugin_id]
    return {"status": "success", "deleted_id": plugin_id}

