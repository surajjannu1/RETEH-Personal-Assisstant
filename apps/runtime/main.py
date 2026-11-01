import dotenv
dotenv.load_dotenv(override=True)

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apps.runtime.config import settings

app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description="MJ Engine — Autonomous AI Agent System Runtime API"
)

# Configure CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from apps.runtime.api.router import api_router
app.include_router(api_router)

@app.on_event("startup")
async def startup_event():
    import logging
    log = logging.getLogger("Main")
    try:
        from apps.runtime.workflows.engine import workflow_engine
        workflow_engine.start()
    except Exception as e:
        log.warning(f"Could not start workflow scheduler: {e}")

    try:
        from apps.runtime.notifications.channels.manager import channel_manager
        await channel_manager.start_all()
    except Exception as e:
        log.warning(f"Could not start messaging channels: {e}")

    try:
        from apps.runtime.memory.maintenance import database_maintenance
        database_maintenance.start()
    except Exception as e:
        log.warning(f"Could not start database maintenance daemon: {e}")

    try:
        from apps.runtime.memory.daemon import memory_daemon
        memory_daemon.start()
    except Exception as e:
        log.warning(f"Could not start memory extraction daemon: {e}")

@app.on_event("shutdown")
async def shutdown_event():
    try:
        from apps.runtime.notifications.channels.manager import channel_manager
        await channel_manager.stop_all()
    except Exception:
        pass

    try:
        from apps.runtime.memory.daemon import memory_daemon
        await memory_daemon.stop()
    except Exception:
        pass

    try:
        from apps.runtime.memory.maintenance import database_maintenance
        await database_maintenance.stop()
    except Exception:
        pass

@app.get("/")
async def root():
    return {
        "status": "online",
        "service": settings.app_name,
        "version": settings.version,
        "environment": settings.env
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("apps.runtime.main:app", host=settings.host, port=settings.port, reload=True)
