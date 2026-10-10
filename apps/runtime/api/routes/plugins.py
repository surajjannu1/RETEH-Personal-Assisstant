from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List

router = APIRouter(prefix="/api/plugins", tags=["Plugins"])

PLUGINS_DB = [
    {"id": "plugin-1", "name": "Web Search & Scraper", "version": "v2.3.1", "author": "MJ Engine", "desc": "Real-time web browsing, Google search, and web page extraction.", "status": "Enabled", "category": "Search & Web"},
    {"id": "plugin-2", "name": "Code Interpreter & Sandbox", "version": "v1.8.0", "author": "MJ Engine", "desc": "Execute Python, JavaScript, and shell scripts in secure isolated sandbox.", "status": "Enabled", "category": "Developer"},
    {"id": "plugin-3", "name": "PDF & Document Parser", "version": "v1.4.2", "author": "MJ Engine", "desc": "Extract text, tables, and metadata from PDF, DOCX, and CSV files.", "status": "Enabled", "category": "Document AI"},
    {"id": "plugin-4", "name": "Audio & Speech Synthesis", "version": "v1.1.0", "author": "Community", "desc": "Voice recognition and text-to-speech engine integration.", "status": "Disabled", "category": "Media"},
    {"id": "plugin-5", "name": "GitHub Workflow Sync", "version": "v1.0.5", "author": "Community", "desc": "Sync pull requests, issues, and commit logs with AI agent.", "status": "Disabled", "category": "Developer"}
]

@router.get("")
async def get_plugins():
    active_count = len([p for p in PLUGINS_DB if p["status"] == "Enabled"])
    return {
        "stats": {
            "total_plugins": len(PLUGINS_DB),
            "active_plugins": active_count
        },
        "plugins": PLUGINS_DB
    }

@router.post("/{plugin_id}/toggle")
async def toggle_plugin(plugin_id: str):
    p = next((item for item in PLUGINS_DB if item["id"] == plugin_id), None)
    if not p:
        raise HTTPException(status_code=404, detail="Plugin not found")
    p["status"] = "Disabled" if p["status"] == "Enabled" else "Enabled"
    return {"status": "success", "plugin": p}

@router.delete("/{plugin_id}")
async def delete_plugin(plugin_id: str):
    global PLUGINS_DB
    p = next((item for item in PLUGINS_DB if item["id"] == plugin_id), None)
    if not p:
        raise HTTPException(status_code=404, detail="Plugin not found")
    PLUGINS_DB = [item for item in PLUGINS_DB if item["id"] != plugin_id]
    return {"status": "success", "deleted_id": plugin_id}

