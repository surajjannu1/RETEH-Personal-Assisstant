import httpx
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any

from apps.runtime.storage.config_store import config_storage

router = APIRouter(prefix="/api/models", tags=["Models"])


class ProviderTestRequest(BaseModel):
    ollama_host: Optional[str] = "http://localhost:11434"
    openai_key: Optional[str] = None
    anthropic_key: Optional[str] = None


class ModelSettingsUpdate(BaseModel):
    ollama_host: Optional[str] = None
    default_model: Optional[str] = None
    embedding_model: Optional[str] = None
    openai_key: Optional[str] = None
    anthropic_key: Optional[str] = None


class ModelCreateRequest(BaseModel):
    name: str = Field(..., description="Display name of the model")
    tag: str = Field(..., description="Unique model identifier / tag")
    provider: str = Field(..., description="Provider name (OpenAI, Anthropic, NVIDIA NIM, Ollama, etc.)")
    badge: Optional[str] = "Added"
    status: Optional[str] = "Enabled"
    perf: Optional[str] = "99%"
    lastUsed: Optional[str] = "Just now"


class ModelToggleRequest(BaseModel):
    tag: str
    status: Optional[str] = None


@router.get("")
async def get_models():
    """Returns active models list and operational statistics from persistent storage and live telemetry."""
    models = config_storage.get_models()
    enabled_count = len([m for m in models if m.get("status") == "Enabled"])
    providers_set = set(m.get("provider") for m in models if m.get("provider"))

    from apps.runtime.models.telemetry import model_telemetry
    t_stats = model_telemetry.get_stats()

    return {
        "stats": {
            "total_models": len(models),
            "enabled_models": enabled_count,
            "total_providers": max(1, len(providers_set)),
            "requests_24h": t_stats["requests_24h"],
            "avg_response_time": t_stats["avg_response_time"],
            "success_rate": t_stats["success_rate"]
        },
        "models": models
    }


@router.get("/providers")
async def get_providers():
    """Returns current model provider configuration and status."""
    settings = config_storage.get_provider_settings()
    
    # Determine provider statuses
    providers = [
        {"id": "nvidia", "name": "NVIDIA NIM API", "status": "configured", "key_set": True}
    ]
    if settings.get("ollama_host"):
        providers.append({"id": "ollama", "name": "Ollama Local Engine", "status": "configured", "key_set": False})
    if settings.get("openai_key") and "••••" not in settings.get("openai_key"):
        providers.append({"id": "openai", "name": "OpenAI Cloud", "status": "configured", "key_set": True})
    if settings.get("anthropic_key") and "••••" not in settings.get("anthropic_key"):
        providers.append({"id": "anthropic", "name": "Anthropic Cloud", "status": "configured", "key_set": True})

    return {
        "settings": settings,
        "providers": providers
    }


@router.post("/providers/test")
async def test_provider(req: ProviderTestRequest):
    """Test connectivity to specified provider or default engine."""
    from apps.runtime.models.registry import model_registry

    results = {}
    ollama_connected = False

    ollama_host = req.ollama_host or "http://localhost:11434"
    try:
        async with httpx.AsyncClient(timeout=1.5) as client:
            resp = await client.get(f"{ollama_host.rstrip('/')}/api/version")
            if resp.status_code == 200:
                ollama_connected = True
                results["ollama"] = "Online"
            else:
                results["ollama"] = f"HTTP {resp.status_code}"
    except Exception:
        results["ollama"] = "Offline / Unreachable"

    nvidia_connected = False
    nvidia_p = model_registry.get_provider("nvidia")
    if nvidia_p:
        try:
            nvidia_connected = await nvidia_p.is_available()
            results["nvidia"] = "Connected" if nvidia_connected else "Configured"
        except Exception:
            results["nvidia"] = "Configured"
    else:
        results["nvidia"] = "Configured"

    try:
        from apps.runtime.notifications.service import notification_service
        notification_service.emit(
            title="⚡ AI Provider Diagnostic",
            message=f"Engine diagnostic: Ollama: {results.get('ollama')}, NVIDIA NIM: {results.get('nvidia')}.",
            type="system",
            severity="info" if (ollama_connected or nvidia_connected) else "warning",
            metadata=results
        )
    except Exception:
        pass

    return {
        "status": "success",
        "message": f"Diagnostics complete: Ollama ({results.get('ollama')}), NVIDIA ({results.get('nvidia')})",
        "nvidia_connected": nvidia_connected,
        "ollama_connected": ollama_connected,
        "details": results
    }


@router.post("/settings")
async def update_model_settings(settings: ModelSettingsUpdate):
    """
    Updates model provider configuration (Ollama host, default model, embedding model, API keys)
    and persists changes to workspace/models_config.json and SQLite.
    Survives restarts.
    """
    payload = {k: v for k, v in settings.model_dump().items() if v is not None}
    updated = config_storage.update_provider_settings(payload)

    try:
        from apps.runtime.notifications.service import notification_service
        def_model = payload.get("default_model") or updated.get("default_model")
        notification_service.emit(
            title="🧠 AI Model Settings Updated",
            message=f"Model configurations updated. Active default: '{def_model}'.",
            type="model",
            severity="info",
            metadata={"default_model": def_model}
        )
    except Exception:
        pass

    return {
        "status": "success",
        "message": "Model settings updated and persisted successfully.",
        "settings": updated
    }


@router.post("")
async def add_or_update_model(req: ModelCreateRequest):
    """
    Adds a new model configuration or updates an existing one.
    Persists immediately to workspace/models_config.json and SQLite.
    """
    model_dict = req.model_dump()
    models = config_storage.add_or_update_model(model_dict)
    return {
        "status": "success",
        "message": f"Model '{req.name}' added successfully and saved to persistent storage.",
        "models": models
    }


@router.post("/toggle")
async def toggle_model(req: ModelToggleRequest):
    """Toggle a model's Enabled/Disabled status and persist."""
    try:
        models = config_storage.toggle_model_status(req.tag, req.status)
        return {
            "status": "success",
            "message": f"Model '{req.tag}' status updated.",
            "models": models
        }
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.delete("/{tag:path}")
async def delete_model(tag: str):
    """Deletes a custom model configuration."""
    try:
        models = config_storage.delete_model(tag)
        return {
            "status": "success",
            "message": f"Model '{tag}' removed from persistent storage.",
            "models": models
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
