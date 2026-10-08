from fastapi import APIRouter, HTTPException
from typing import Dict, Any
from apps.runtime.notifications.channels.manager import channel_manager
from apps.runtime.extensions.github.client import github_client

router = APIRouter(prefix="/api/integrations", tags=["Integrations"])

INTEGRATIONS_DB = [
    {"id": "int-1", "name": "Google Workspace & Gmail", "category": "Email & Calendar", "status": "Connected", "account": "suraj@example.com", "lastSync": "5 min ago"},
    {"id": "int-2", "name": "Slack Workspace", "category": "Communication", "status": "Connected", "account": "#general, #dev-team", "lastSync": "12 min ago"},
    {"id": "int-3", "name": "GitHub Repository Sync", "category": "Development", "status": "Connected", "account": "surajjannu1", "lastSync": "1 hour ago"},
    {"id": "int-4", "name": "Notion Knowledge Hub", "category": "Productivity", "status": "Disconnected", "account": "Not connected", "lastSync": "-"},
    {"id": "int-5", "name": "Google Drive Storage", "category": "Storage", "status": "Connected", "account": "suraj@example.com", "lastSync": "30 min ago"},
    {"id": "int-6", "name": "Telegram Bot Gateway", "category": "Messaging Channel", "status": "Connected" if channel_manager.channels["telegram"].enabled else "Disconnected", "account": "RETEH_Telegram_Bot", "lastSync": "Live Polling" if channel_manager.channels["telegram"].enabled else "-"},
    {"id": "int-7", "name": "Discord Webhook Alert", "category": "Messaging Channel", "status": "Connected" if channel_manager.channels["discord"].enabled else "Disconnected", "account": "Discord #alerts", "lastSync": "Active" if channel_manager.channels["discord"].enabled else "-"}
]


@router.get("")
async def get_integrations():
    # Sync live channels and GitHub state
    gh_status = await github_client.get_status()
    for item in INTEGRATIONS_DB:
        if item["id"] == "int-3":
            item["status"] = "Connected" if gh_status.get("connected") else "Disconnected"
            if gh_status.get("connected") and gh_status.get("user"):
                item["account"] = f"@{gh_status['user'].get('login')}"
                item["lastSync"] = "Active"
            else:
                item["account"] = "Not connected"
                item["lastSync"] = "-"
        elif item["id"] == "int-6":
            item["status"] = "Connected" if channel_manager.channels["telegram"].enabled else "Disconnected"
        elif item["id"] == "int-7":
            item["status"] = "Connected" if channel_manager.channels["discord"].enabled else "Disconnected"

    connected_count = len([i for i in INTEGRATIONS_DB if i["status"] == "Connected"])
    return {
        "stats": {
            "total_integrations": len(INTEGRATIONS_DB),
            "connected_count": connected_count
        },
        "integrations": INTEGRATIONS_DB,
        "channels": channel_manager.get_status()
    }


@router.post("/{integration_id}/toggle")
async def toggle_integration(integration_id: str):
    item = next((i for i in INTEGRATIONS_DB if i["id"] == integration_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Integration not found")
    item["status"] = "Disconnected" if item["status"] == "Connected" else "Connected"
    if item["status"] == "Connected":
        item["lastSync"] = "Just now"
    return {"status": "success", "integration": item}


@router.post("/broadcast")
async def broadcast_alert(payload: Dict[str, str]):
    text = payload.get("message", "Test alert from RETEH system.")
    results = await channel_manager.broadcast(text)
    return {"status": "broadcast_sent", "results": results}
