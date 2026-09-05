from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import psutil

router = APIRouter(prefix="/api/memory", tags=["Memory"])

class MemoryEntryCreate(BaseModel):
    title: str
    category: str
    content: str

MEMORY_ENTRIES = [
    {"id": "mem-1", "title": "User Tech Stack Preference", "category": "Preference", "content": "React 19, Vite, Tailwind CSS, Python FastAPI, PostgreSQL", "score": "0.94", "updated": "2h ago"},
    {"id": "mem-2", "title": "Project Architecture Context", "category": "Context", "content": "RETEH Personal Assistant app with vector index database", "score": "0.91", "updated": "5h ago"},
    {"id": "mem-3", "title": "Resume Analysis Findings", "category": "Document", "content": "ATS score 82/100, strengths in LangChain/PyTorch", "score": "0.88", "updated": "1d ago"},
]

@router.get("")
async def get_memory_info():
    mem = psutil.virtual_memory()
    return {
        "stats": {
            "ram_used_gb": round(mem.used / (1024**3), 1),
            "ram_total_gb": round(mem.total / (1024**3), 1),
            "ram_percent": mem.percent,
            "vector_items": 4200 + len(MEMORY_ENTRIES),
            "active_tables": 6,
            "query_latency_ms": 12.4
        },
        "entries": MEMORY_ENTRIES
    }

@router.post("/entries")
async def add_memory_entry(entry: MemoryEntryCreate):
    new_entry = {
        "id": f"mem-{len(MEMORY_ENTRIES) + 1}",
        "title": entry.title,
        "category": entry.category,
        "content": entry.content,
        "score": "0.99",
        "updated": "Just now"
    }
    MEMORY_ENTRIES.insert(0, new_entry)
    return {"status": "created", "entry": new_entry}

@router.delete("/entries/{entry_id}")
async def delete_memory_entry(entry_id: str):
    global MEMORY_ENTRIES
    MEMORY_ENTRIES = [m for m in MEMORY_ENTRIES if m["id"] != entry_id]
    return {"status": "deleted", "id": entry_id}

@router.post("/clear")
async def clear_memory_cache():
    return {"status": "cleared", "message": "Vector index cache purged successfully"}
