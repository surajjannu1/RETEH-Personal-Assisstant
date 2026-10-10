from fastapi import APIRouter, HTTPException
from typing import Dict, Any
from apps.runtime.notifications.channels.manager import channel_manager
from apps.runtime.extensions.github.client import github_client
from apps.runtime.extensions.google.client import google_client

router = APIRouter(prefix="/api/integrations", tags=["Integrations"])

INTEGRATIONS_DB = [
    {"id": "int-1", "name": "Google Workspace & Gmail", "category": "Email & Workspace", "status": "Disconnected", "account": "Not connected", "lastSync": "-"},
    {"id": "int-2", "name": "Google Calendar", "category": "Productivity & Scheduling", "status": "Disconnected", "account": "Not connected", "lastSync": "-"},
    {"id": "int-3", "name": "Google Drive Storage", "category": "Cloud Storage", "status": "Disconnected", "account": "Not connected", "lastSync": "-"},
    {"id": "int-4", "name": "GitHub Repository Sync", "category": "Development", "status": "Disconnected", "account": "Not connected", "lastSync": "-"},
    {"id": "int-5", "name": "Telegram Bot Gateway", "category": "Messaging Channel", "status": "Connected" if channel_manager.channels.get("telegram") and channel_manager.channels["telegram"].enabled else "Disconnected", "account": "Telegram Bot" if channel_manager.channels.get("telegram") and channel_manager.channels["telegram"].enabled else "Not connected", "lastSync": "Live Polling" if channel_manager.channels.get("telegram") and channel_manager.channels["telegram"].enabled else "-"},
    {"id": "int-6", "name": "Discord Gateway", "category": "Messaging Channel", "status": "Connected" if channel_manager.channels.get("discord") and channel_manager.channels["discord"].enabled else "Disconnected", "account": "Discord Webhook" if channel_manager.channels.get("discord") and channel_manager.channels["discord"].enabled else "Not connected", "lastSync": "Active" if channel_manager.channels.get("discord") and channel_manager.channels["discord"].enabled else "-"},
    {"id": "int-7", "name": "WhatsApp OmniRoute Gateway", "category": "Messaging Channel", "status": "Connected" if channel_manager.channels.get("whatsapp") and channel_manager.channels["whatsapp"].enabled else "Disconnected", "account": "WhatsApp Business" if channel_manager.channels.get("whatsapp") and channel_manager.channels["whatsapp"].enabled else "Not connected", "lastSync": "Active" if channel_manager.channels.get("whatsapp") and channel_manager.channels["whatsapp"].enabled else "-"}
]


@router.get("")
async def get_integrations():
    # Sync live channels, GitHub, and Google state
    gh_status = await github_client.get_status()
    google_status = await google_client.get_status()

    for item in INTEGRATIONS_DB:
        if item["id"] == "int-1":
            item["status"] = "Connected" if google_status.get("connected") else "Disconnected"
            item["account"] = google_status.get("email") or "Not connected" if google_status.get("connected") else "Not connected"
            item["lastSync"] = "Active" if google_status.get("connected") else "-"
        elif item["id"] == "int-2":
            item["status"] = "Connected" if google_status.get("connected") else "Disconnected"
            item["account"] = google_status.get("email") or "Not connected" if google_status.get("connected") else "Not connected"
            item["lastSync"] = "Active" if google_status.get("connected") else "-"
        elif item["id"] == "int-3":
            item["status"] = "Connected" if google_status.get("connected") else "Disconnected"
            item["account"] = google_status.get("email") or "Not connected" if google_status.get("connected") else "Not connected"
            item["lastSync"] = "Active" if google_status.get("connected") else "-"
        elif item["id"] == "int-4":
            item["status"] = "Connected" if gh_status.get("connected") else "Disconnected"
            if gh_status.get("connected") and gh_status.get("user"):
                item["account"] = f"@{gh_status['user'].get('login')}"
                item["lastSync"] = "Active"
            else:
                item["account"] = "Not connected"
                item["lastSync"] = "-"
        elif item["id"] == "int-5":
            tg_enabled = bool(channel_manager.channels.get("telegram") and channel_manager.channels["telegram"].enabled)
            item["status"] = "Connected" if tg_enabled else "Disconnected"
            item["account"] = "Telegram Bot" if tg_enabled else "Not connected"
            item["lastSync"] = "Live Polling" if tg_enabled else "-"
        elif item["id"] == "int-6":
            dc_enabled = bool(channel_manager.channels.get("discord") and channel_manager.channels["discord"].enabled)
            item["status"] = "Connected" if dc_enabled else "Disconnected"
            item["account"] = "Discord Gateway" if dc_enabled else "Not connected"
            item["lastSync"] = "Active" if dc_enabled else "-"
        elif item["id"] == "int-7":
            wa_enabled = bool(channel_manager.channels.get("whatsapp") and channel_manager.channels["whatsapp"].enabled)
            item["status"] = "Connected" if wa_enabled else "Disconnected"
            item["account"] = "WhatsApp Gateway" if wa_enabled else "Not connected"
            item["lastSync"] = "Active" if wa_enabled else "-"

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
