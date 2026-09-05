import psutil
from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional, List
from apps.runtime.config import settings

router = APIRouter(prefix="/api/system", tags=["System"])

class SandboxCreate(BaseModel):
    description: str
    environment: Optional[str] = "Production"

SANDBOXES = [
    {"id": "sandbox-7f2a1b", "desc": "Test API integration", "env": "Production", "status": "Running", "created": "30m ago", "expires": "2h 30m"},
    {"id": "sandbox-a9d3c4", "desc": "Data processing test", "env": "Staging", "status": "Running", "created": "1h ago", "expires": "3h 45m"},
    {"id": "sandbox-c5e8f1", "desc": "Model evaluation", "env": "Development", "status": "Stopped", "created": "2h ago", "expires": "Expired"},
]

ENVIRONMENTS = [
    {"name": "Production", "tag": "Primary", "version": "reteh-prod-01 • v2.4.1", "status": "Running", "cpu": "18%", "ram": "58%", "last": "2m ago"},
    {"name": "Staging Environment", "tag": "", "version": "reteh-staging-02 • v2.4.1", "status": "Running", "cpu": "32%", "ram": "67%", "last": "5m ago"},
    {"name": "Development", "tag": "", "version": "reteh-dev-03 • v2.4.0", "status": "Idle", "cpu": "4%", "ram": "21%", "last": "15m ago"},
]

@router.get("/status")
async def system_status():
    cpu_percent = psutil.cpu_percent(interval=0.1)
    memory_info = psutil.virtual_memory()

    return {
        "runtime_active": True,
        "environment": settings.env,
        "system_resources": {
            "cpu_usage_percent": cpu_percent,
            "memory_total_gb": round(memory_info.total / (1024**3), 2),
            "memory_used_gb": round(memory_info.used / (1024**3), 2),
            "memory_percent": memory_info.percent
        },
        "stats": {
            "active_environments": len([e for e in ENVIRONMENTS if e["status"] == "Running"]),
            "total_environments": len(ENVIRONMENTS),
            "active_sandboxes": len([s for s in SANDBOXES if s["status"] == "Running"]),
            "total_sandboxes": len(SANDBOXES)
        },
        "workspace": str(settings.workspace_dir)
    }

@router.get("/environments")
async def get_environments():
    return {"environments": ENVIRONMENTS}

@router.get("/sandboxes")
async def get_sandboxes():
    return {"sandboxes": SANDBOXES}

@router.post("/sandboxes")
async def create_sandbox(sb: SandboxCreate):
    import uuid
    new_sb = {
        "id": f"sandbox-{uuid.uuid4().hex[:6]}",
        "desc": sb.description,
        "env": sb.environment or "Production",
        "status": "Running",
        "created": "Just now",
        "expires": "4h 00m"
    }
    SANDBOXES.insert(0, new_sb)
    return {"status": "created", "sandbox": new_sb}

@router.get("/logs")
async def get_system_logs():
    return {
        "logs": [
            "[SYSTEM] MJ Engine Runtime v2.4.1 initialized",
            "[SYSTEM] FastAPI server listening on http://127.0.0.1:8000",
            "[WS] WebSocket endpoint ready at ws://127.0.0.1:8000/api/ws",
            "[ORCHESTRATOR] Agent orchestrator and model router online",
            "[HEALTH] System health check passed 100%"
        ]
    }
