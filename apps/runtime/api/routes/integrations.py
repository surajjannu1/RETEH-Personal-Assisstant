from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/integrations", tags=["Integrations"])

INTEGRATIONS_DB = [
    {"id": "int-1", "name": "Google Workspace & Gmail", "category": "Email & Calendar", "status": "Connected", "account": "suraj@example.com", "lastSync": "5 min ago"},
    {"id": "int-2", "name": "Slack Workspace", "category": "Communication", "status": "Connected", "account": "#general, #dev-team", "lastSync": "12 min ago"},
    {"id": "int-3", "name": "GitHub Repository Sync", "category": "Development", "status": "Connected", "account": "surajjannu1", "lastSync": "1 hour ago"},
    {"id": "int-4", "name": "Notion Knowledge Hub", "category": "Productivity", "status": "Disconnected", "account": "Not connected", "lastSync": "-"},
    {"id": "int-5", "name": "Google Drive Storage", "category": "Storage", "status": "Connected", "account": "suraj@example.com", "lastSync": "30 min ago"}
]

@router.get("")
async def get_integrations():
    connected_count = len([i for i in INTEGRATIONS_DB if i["status"] == "Connected"])
    return {
        "stats": {
            "total_integrations": len(INTEGRATIONS_DB),
            "connected_count": connected_count
        },
        "integrations": INTEGRATIONS_DB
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
