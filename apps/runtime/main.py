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
