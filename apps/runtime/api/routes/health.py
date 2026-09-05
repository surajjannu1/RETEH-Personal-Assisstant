from fastapi import APIRouter
from apps.runtime.config import settings
from apps.runtime.models.registry import model_registry

router = APIRouter(tags=["Health"])

@router.get("/api/health")
async def health_check():
    providers = await model_registry.get_active_provider_statuses()
    return {
        "status": "healthy",
        "runtime": "active",
        "version": settings.version,
        "environment": settings.env,
        "default_provider": settings.default_provider,
        "providers": providers
    }
