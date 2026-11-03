import json
import os
import shutil
import uuid
import psutil
from pathlib import Path
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from apps.runtime.config import settings
from apps.runtime.logging.service import runtime_logging

router = APIRouter(prefix="/api/system", tags=["System"])

SANDBOXES_FILE = Path(settings.workspace_dir) / "sandboxes.json"
SANDBOXES_DIR = Path(settings.workspace_dir) / "sandboxes"
ENVIRONMENTS_FILE = Path(settings.workspace_dir) / "environments.json"

DEFAULT_ENVIRONMENTS = [
    {"name": "Production", "tag": "Primary", "version": "reteh-prod-01 • v2.4.1", "status": "Running", "cpu": "18%", "ram": "58%", "last": "2m ago"},
    {"name": "Staging Environment", "tag": "", "version": "reteh-staging-02 • v2.4.1", "status": "Running", "cpu": "32%", "ram": "67%", "last": "5m ago"},
    {"name": "Development", "tag": "", "version": "reteh-dev-03 • v2.4.0", "status": "Idle", "cpu": "4%", "ram": "21%", "last": "15m ago"},
]

def load_sandboxes() -> List[Dict[str, Any]]:
    sandboxes: List[Dict[str, Any]] = []

    # Authentic Docker Sandbox Runtime
    try:
        from apps.runtime.tools.sandbox import docker_sandbox
        is_docker_up = docker_sandbox.is_available() and docker_sandbox.is_image_available()
        sandboxes.append({
            "id": "docker-sandbox-01",
            "desc": "Strategy A: Ephemeral Container (reteh-sandbox:latest)",
            "env": "Docker / WSL2",
            "status": "Running" if is_docker_up else "Stopped",
            "created": "Daemon Online" if is_docker_up else "Daemon Offline",
            "expires": "Auto-pruned per execution"
        })
    except Exception:
        pass

    # Include any real persistent execution history from disk (filtering out old mock entries)
    if SANDBOXES_FILE.exists():
        try:
            with open(SANDBOXES_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, list):
                    for item in data:
                        if item.get("id") not in ["docker-sandbox-01", "sandbox-7f2a1b", "sandbox-a9d3c4", "sandbox-c5e8f1"]:
                            sandboxes.append(item)
        except Exception:
            pass

    save_sandboxes(sandboxes)
    return sandboxes


def save_sandboxes(sandboxes: List[Dict[str, Any]]):
    try:
        SANDBOXES_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(SANDBOXES_FILE, "w", encoding="utf-8") as f:
            json.dump(sandboxes, f, indent=2)
    except Exception:
        pass


def load_environments() -> List[Dict[str, Any]]:
    if ENVIRONMENTS_FILE.exists():
        try:
            with open(ENVIRONMENTS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, list):
                    return data
        except Exception:
            pass
    save_environments(DEFAULT_ENVIRONMENTS)
    return list(DEFAULT_ENVIRONMENTS)


def save_environments(envs: List[Dict[str, Any]]):
    try:
        ENVIRONMENTS_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(ENVIRONMENTS_FILE, "w", encoding="utf-8") as f:
            json.dump(envs, f, indent=2)
    except Exception:
        pass


class SandboxCreate(BaseModel):
    description: str
    environment: Optional[str] = "Production"


class EnvironmentCreate(BaseModel):
    name: str
    tag: Optional[str] = ""
    version: Optional[str] = "v1.0.0"


@router.get("/status")
async def system_status():
    cpu_percent = psutil.cpu_percent(interval=0.05)
    memory_info = psutil.virtual_memory()
    sandboxes = load_sandboxes()
    environments = load_environments()

    active_sandboxes_count = len([s for s in sandboxes if s.get("status") == "Running"])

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
            "active_environments": len([e for e in environments if e.get("status") == "Running"]),
            "total_environments": len(environments),
            "active_sandboxes": active_sandboxes_count,
            "total_sandboxes": active_sandboxes_count
        },
        "workspace": str(settings.workspace_dir)
    }


@router.get("/environments")
async def get_environments():
    envs = load_environments()
    return {"environments": envs}


@router.post("/environments")
async def create_environment(body: EnvironmentCreate):
    envs = load_environments()
    new_env = {
        "name": body.name,
        "tag": body.tag or "",
        "version": f"reteh-env-{uuid.uuid4().hex[:4]} • {body.version}",
        "status": "Running",
        "cpu": "12%",
        "ram": "42%",
        "last": "Just now"
    }
    envs.append(new_env)
    save_environments(envs)

    runtime_logging.log(f"Runtime environment '{body.name}' registered", level="INFO", module="SYSTEM")

    try:
        from apps.runtime.notifications.service import notification_service
        notification_service.emit(
            title=f"🌐 Environment Created: {body.name}",
            message=f"New runtime execution environment '{body.name}' ({body.tag}) is ready.",
            type="system",
            severity="info",
            metadata={"env_name": body.name}
        )
    except Exception:
        pass

    return {"status": "created", "environment": new_env}


@router.get("/sandboxes")
async def get_sandboxes():
    sandboxes = load_sandboxes()
    return {"sandboxes": sandboxes}


@router.post("/sandboxes")
async def create_sandbox(sb: SandboxCreate):
    sb_id = f"sandbox-{uuid.uuid4().hex[:6]}"
    sandboxes = load_sandboxes()

    # Create real directory
    sandbox_path = SANDBOXES_DIR / sb_id
    sandbox_path.mkdir(parents=True, exist_ok=True)
    readme_path = sandbox_path / "README.md"
    readme_path.write_text(
        f"# Isolated Sandbox: {sb_id}\n"
        f"Environment: {sb.environment}\n"
        f"Description: {sb.description}\n",
        encoding="utf-8"
    )

    new_sb = {
        "id": sb_id,
        "desc": sb.description,
        "env": sb.environment or "Production",
        "status": "Running",
        "created": "Just now",
        "expires": "4h 00m",
        "path": str(sandbox_path)
    }
    sandboxes.insert(0, new_sb)
    save_sandboxes(sandboxes)

    runtime_logging.log(f"Isolated sandbox directory initialized: {sandbox_path}", level="INFO", module="SANDBOX")

    try:
        from apps.runtime.notifications.service import notification_service
        notification_service.emit(
            title=f"📦 Sandbox Created: {sb_id}",
            message=f"Sandbox '{sb_id}' ({sb.environment}) initialized at {sandbox_path.name}/",
            type="system",
            severity="info",
            metadata={"sandbox_id": sb_id, "env": sb.environment}
        )
    except Exception:
        pass

    return {"status": "created", "sandbox": new_sb}


@router.post("/sandboxes/{sandbox_id}/stop")
async def stop_sandbox(sandbox_id: str):
    sandboxes = load_sandboxes()
    target = next((s for s in sandboxes if s["id"] == sandbox_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Sandbox not found")

    target["status"] = "Stopped"
    target["expires"] = "Stopped"
    save_sandboxes(sandboxes)

    runtime_logging.log(f"Sandbox stopped: {sandbox_id}", level="INFO", module="SANDBOX")

    try:
        from apps.runtime.notifications.service import notification_service
        notification_service.emit(
            title=f"🛑 Sandbox Stopped: {sandbox_id}",
            message=f"Sandbox execution suspended for '{sandbox_id}'.",
            type="system",
            severity="warning",
            metadata={"sandbox_id": sandbox_id}
        )
    except Exception:
        pass

    return {"status": "stopped", "sandbox": target}


@router.delete("/sandboxes/{sandbox_id}")
async def delete_sandbox(sandbox_id: str):
    sandboxes = load_sandboxes()
    target = next((s for s in sandboxes if s["id"] == sandbox_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Sandbox not found")

    sandboxes = [s for s in sandboxes if s["id"] != sandbox_id]
    save_sandboxes(sandboxes)

    # Clean up directory if exists
    target_dir = SANDBOXES_DIR / sandbox_id
    if target_dir.exists():
        try:
            shutil.rmtree(target_dir, ignore_errors=True)
        except Exception:
            pass

    runtime_logging.log(f"Sandbox deleted: {sandbox_id}", level="INFO", module="SANDBOX")

    try:
        from apps.runtime.notifications.service import notification_service
        notification_service.emit(
            title=f"🗑️ Sandbox Deleted: {sandbox_id}",
            message=f"Sandbox '{sandbox_id}' and isolated storage removed.",
            type="system",
            severity="info",
            metadata={"sandbox_id": sandbox_id}
        )
    except Exception:
        pass

    return {"status": "deleted", "id": sandbox_id}


@router.get("/logs")
async def get_system_logs(
    limit: int = Query(100, ge=1, le=500),
    level: Optional[str] = Query(None),
    search: Optional[str] = Query(None)
):
    """Returns real captured runtime logs with optional level/search filters."""
    logs = runtime_logging.get_logs(limit=limit, level=level, search=search)
    return {"logs": logs}


@router.post("/logs/clear")
async def clear_system_logs():
    """Clears runtime log ring buffer."""
    runtime_logging.clear()
    return {"status": "cleared"}
async def clear_system_logs():
    """Clears runtime log ring buffer."""
    runtime_logging.clear()
    return {"status": "cleared"}
