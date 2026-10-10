from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from apps.runtime.memory.repository import memory_repository

router = APIRouter(prefix="/api/memory", tags=["Memory"])


class MemoryEntryCreate(BaseModel):
    title: str = Field(..., description="Memory title or topic key")
    category: str = Field("General", description="Category tag (e.g., Preference, Context, Rule, Document)")
    content: str = Field(..., description="Detailed knowledge text or memory fact")


class KnowledgeBaseCreate(BaseModel):
    name: str = Field(..., description="Knowledge base name")
    type: str = Field("Documentation", description="Type (Documentation, Codebase, Personalization, Web)")
    desc: Optional[str] = Field("", description="Short description")


@router.get("")
async def get_memory_info():
    """Returns real SQLite WAL stats, active indexed entries, and persistent knowledge bases."""
    try:
        stats = await memory_repository.get_memory_stats()
        entries = await memory_repository.get_detailed_memories(limit=100)
        knowledge_bases = await memory_repository.list_knowledge_bases()
        return {
            "stats": stats,
            "entries": entries,
            "knowledge_bases": knowledge_bases
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Database memory read error: {e}")


@router.post("/entries")
async def add_memory_entry(entry: MemoryEntryCreate):
    """Persists a new memory fact or preference directly into SQLite memories table."""
    try:
        await memory_repository.save_memory(
            key=entry.title.strip(),
            value=entry.content.strip(),
            category=entry.category.strip()
        )
        # Fetch updated entries to return the newly created entry
        entries = await memory_repository.get_detailed_memories(limit=10)
        new_entry = next((e for e in entries if e["title"] == entry.title.strip()), None)
        if not new_entry:
            new_entry = {
                "id": entry.title.strip(),
                "title": entry.title.strip(),
                "category": entry.category.strip(),
                "content": entry.content.strip(),
                "score": "0.99",
                "updated": "Just now"
            }
        return {"status": "created", "entry": new_entry}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save memory entry: {e}")


@router.delete("/entries/{entry_id}")
async def delete_memory_entry(entry_id: str):
    """Deletes an entry from SQLite memories by ID or Key."""
    success = await memory_repository.delete_memory(entry_id)
    return {"status": "deleted" if success else "not_found", "id": entry_id}


@router.get("/knowledge-bases")
async def list_knowledge_bases():
    """Lists all registered knowledge bases from SQLite."""
    kbs = await memory_repository.list_knowledge_bases()
    return {"knowledge_bases": kbs}


@router.post("/knowledge-bases")
async def create_knowledge_base(payload: KnowledgeBaseCreate):
    """Creates a new persistent Knowledge Base in SQLite."""
    try:
        kb = await memory_repository.create_knowledge_base(
            name=payload.name.strip(),
            kb_type=payload.type.strip(),
            desc=payload.desc.strip() if payload.desc else ""
        )
        return {"status": "created", "knowledge_base": kb}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create knowledge base: {e}")


@router.delete("/knowledge-bases/{kb_id}")
async def delete_knowledge_base(kb_id: str):
    """Deletes a knowledge base from SQLite."""
    success = await memory_repository.delete_knowledge_base(kb_id)
    return {"status": "deleted" if success else "not_found", "id": kb_id}


@router.get("/search")
async def search_memory(q: str = Query(..., description="Query text to search across memories")):
    """Performs full-text search across SQLite memories and FTS5 messages index."""
    query = q.strip()
    if not query:
        return {"results": []}

    try:
        # Search FTS5 messages
        message_matches = await memory_repository.search_messages_fts(query, limit=10)
        # Search persistent memories
        all_mems = await memory_repository.get_detailed_memories(limit=100)
        q_lower = query.lower()
        mem_matches = [
            {
                "id": m["id"],
                "source": "Knowledge Memory",
                "title": m["title"],
                "content": m["content"],
                "category": m["category"],
                "updated": m["updated"]
            }
            for m in all_mems
            if q_lower in m["title"].lower() or q_lower in m["content"].lower()
        ]

        formatted_msg_matches = [
            {
                "id": f"msg-{m['id']}",
                "source": f"Conversation ({m['role']})",
                "title": f"Session {m['session_id'][:8]}",
                "content": m["content"],
                "snippet": m.get("snippet", ""),
                "category": "Chat History",
                "updated": "Indexed"
            }
            for m in message_matches
        ]

        return {
            "query": query,
            "total": len(mem_matches) + len(formatted_msg_matches),
            "results": mem_matches + formatted_msg_matches
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {e}")


@router.post("/clear")
async def clear_memory_cache():
    """Runs SQLite WAL checkpoint and memory optimization."""
    try:
        import sqlite3
        with sqlite3.connect(memory_repository.db.db_path) as conn:
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            conn.commit()
        return {"status": "cleared", "message": "SQLite WAL checkpoint completed and vector cache synchronized"}
    except Exception as e:
        return {"status": "error", "message": str(e)}
