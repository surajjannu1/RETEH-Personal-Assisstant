from fastapi import APIRouter
from apps.runtime.api.routes.chat import router as chat_router
from apps.runtime.api.routes.health import router as health_router
from apps.runtime.api.routes.system import router as system_router
from apps.runtime.api.routes.ws import router as ws_router
from apps.runtime.api.routes.models import router as models_router
from apps.runtime.api.routes.workflows import router as workflows_router
from apps.runtime.api.routes.projects import router as projects_router
from apps.runtime.api.routes.memory import router as memory_router
from apps.runtime.api.routes.plugins import router as plugins_router
from apps.runtime.api.routes.integrations import router as integrations_router
from apps.runtime.api.routes.settings import router as settings_router
from apps.runtime.api.routes.skills import router as skills_router
from apps.runtime.api.routes.github import router as github_router
from apps.runtime.api.routes.google import router as google_router
from apps.runtime.api.routes.channels import router as channels_router
from apps.runtime.api.routes.notifications import router as notifications_router
from apps.runtime.voice.router import router as voice_router
from apps.runtime.api.routes.benchmark import router as benchmark_router

api_router = APIRouter()
api_router.include_router(chat_router)
api_router.include_router(health_router)
api_router.include_router(system_router)
api_router.include_router(ws_router)
api_router.include_router(models_router)
api_router.include_router(workflows_router)
api_router.include_router(projects_router)
api_router.include_router(memory_router)
api_router.include_router(plugins_router)
api_router.include_router(integrations_router)
api_router.include_router(github_router)
api_router.include_router(google_router)
api_router.include_router(channels_router)
api_router.include_router(notifications_router)
api_router.include_router(settings_router)
api_router.include_router(skills_router)
api_router.include_router(voice_router)
api_router.include_router(benchmark_router)


