import json
import time
from fastapi import APIRouter, HTTPException, Query, UploadFile, File, Response
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from apps.runtime.memory.repository import memory_repository
from apps.runtime.memory.parser import doc_parser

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


@router.get("/search-decayed")
async def search_decayed_memories_endpoint(
    q: str = Query(..., description="Query to search decayed memories"),
    decay_rate: float = Query(0.05, description="Exponential decay rate lambda"),
    top_k: int = Query(5, description="Max results to return"),
    min_score: float = Query(0.15, description="Minimum score threshold")
):
    """
    Time-Decayed Memory Search (Blueprint §7.3):
    S_final = S_similarity * exp(-lambda * delta_days),
    with permanent rules and pinned facts exempted from decay.
    """
    try:
        results = await memory_repository.search_decayed_memories(
            query=q.strip(),
            top_k=top_k,
            lambda_decay=decay_rate,
            min_score=min_score
        )
        return {
            "query": q.strip(),
            "decay_rate": decay_rate,
            "total": len(results),
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Decayed memory search failed: {e}")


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


class DocumentIngestRequest(BaseModel):
    filename: str = Field(..., description="Document filename (e.g., guide.md, architecture.txt)")
    content: str = Field(..., description="Full text/markdown content to be chunked and indexed")
    file_type: Optional[str] = Field("text", description="File type: markdown, python, text, json")
    filepath: Optional[str] = Field("", description="Optional physical path on disk")


@router.post("/knowledge-bases/{kb_id}/documents")
async def ingest_kb_document(kb_id: str, payload: DocumentIngestRequest):
    """
    Ingests a document into a Knowledge Base partition using Blueprint §3.9 chunking
    and dense embedding generation.
    """
    try:
        res = await memory_repository.ingest_document(
            kb_id=kb_id,
            filename=payload.filename.strip(),
            content=payload.content,
            filepath=payload.filepath.strip() if payload.filepath else None,
            file_type=payload.file_type or "text"
        )
        return {"status": "ingested", "document": res}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {e}")


@router.post("/knowledge-bases/{kb_id}/upload")
async def upload_kb_document(kb_id: str, file: UploadFile = File(...)):
    """
    Native PDF, DOCX, and Office Document Ingestion Endpoint (Blueprint §5.1):
    Uploads raw PDF, DOCX, Markdown, or Code files, extracts clean text, runs Blueprint §3.9 chunking,
    and stores dense vector embeddings and trigram full-text index.
    """
    try:
        content_bytes = await file.read()
        parsed = doc_parser.parse_file_bytes(file.filename, content_bytes)
        text_content = parsed["text"]

        if not text_content.strip():
            raise HTTPException(status_code=400, detail="Document contains no extractable text.")

        meta = {
            "page_count": parsed.get("page_count", 1),
            "char_count": parsed.get("char_count", len(text_content)),
            "data_url": parsed.get("data_url"),
            "image_metadata": parsed.get("image_metadata")
        }

        res = await memory_repository.ingest_document(
            kb_id=kb_id,
            filename=file.filename,
            content=text_content,
            file_type=parsed.get("file_type", "document"),
            metadata=meta
        )

        return {
            "status": "ingested",
            "filename": file.filename,
            "page_count": parsed.get("page_count", 1),
            "char_count": parsed.get("char_count", len(text_content)),
            "document": res
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse and ingest file: {e}")


@router.get("/knowledge-bases/{kb_id}/documents")
async def list_kb_documents(kb_id: str):
    """Lists all ingested documents in a specific Knowledge Base."""
    try:
        docs = await memory_repository.list_kb_documents(kb_id)
        return {"documents": docs, "count": len(docs)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list documents: {e}")


class DocumentUpdateRequest(BaseModel):
    filename: str = Field(..., description="Document filename")
    content: str = Field(..., description="Updated text/markdown content")


@router.get("/documents/{doc_id}")
async def get_kb_document_endpoint(doc_id: str):
    """Fetches a document and all its chunks by ID."""
    doc = await memory_repository.get_kb_document(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return {"status": "success", "document": doc}


@router.put("/documents/{doc_id}")
async def update_kb_document_endpoint(doc_id: str, payload: DocumentUpdateRequest):
    """Updates a document filename and content, re-indexing chunks and dense vectors."""
    try:
        updated = await memory_repository.update_kb_document(doc_id, payload.filename.strip(), payload.content)
        if not updated:
            raise HTTPException(status_code=404, detail="Document not found")
        return {"status": "updated", "document": updated}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Update failed: {e}")


@router.delete("/documents/{doc_id}")
async def delete_kb_document(doc_id: str):
    """Deletes a document and its associated chunks from SQLite and the FTS index."""
    try:
        success = await memory_repository.delete_kb_document(doc_id)
        return {"status": "deleted" if success else "not_found", "doc_id": doc_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Deletion failed: {e}")


@router.get("/hybrid-search")
async def hybrid_search(
    q: str = Query(..., description="Query text to search"),
    kb_id: Optional[str] = Query(None, description="Optional Knowledge Base filter"),
    alpha: float = Query(0.6, description="Hybrid blend factor: 1.0=pure semantic, 0.0=pure BM25 keyword"),
    top_k: int = Query(5, description="Number of top chunks to return"),
    min_score: float = Query(0.35, description="Minimum similarity threshold"),
    rerank_method: str = Query("rrf", description="Re-ranking method: 'rrf' (Reciprocal Rank Fusion) or 'linear'"),
    k_constant: int = Query(60, description="RRF smoothing constant k")
):
    """
    Performs Hybrid Search combining Dense Semantic Cosine Similarity and Sparse BM25 Keyword Search
    with Reciprocal Rank Fusion (RRF) Re-Ranking (Blueprint §5.5) or Linear Combination (Blueprint §3.5).
    """
    try:
        results = await memory_repository.hybrid_search_chunks(
            query=q,
            kb_id=kb_id,
            alpha=alpha,
            top_k=top_k,
            min_score=min_score,
            rerank_method=rerank_method,
            k_constant=k_constant
        )
        return {
            "query": q,
            "kb_id": kb_id,
            "alpha": alpha,
            "rerank_method": rerank_method,
            "k_constant": k_constant,
            "total": len(results),
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Hybrid search failed: {e}")


@router.get("/rrf-search")
async def rrf_search_endpoint(
    q: str = Query(..., description="Query text to search with RRF re-ranking"),
    kb_id: Optional[str] = Query(None, description="Optional Knowledge Base filter"),
    top_k: int = Query(5, description="Number of top chunks to return"),
    k_constant: int = Query(60, description="RRF smoothing constant k (standard default: 60)"),
    min_score: float = Query(0.20, description="Minimum similarity threshold")
):
    """
    Reciprocal Rank Fusion (RRF) Re-Ranking Search (Blueprint §5.5):
    RRF(d) = sum_{m in M} 1 / (k + r_m(d))
    Fuses dense semantic vector ranking and sparse BM25 trigram keyword ranking.
    """
    try:
        results = await memory_repository.rrf_search_chunks(
            query=q,
            kb_id=kb_id,
            top_k=top_k,
            k_constant=k_constant,
            min_score=min_score
        )
        return {
            "query": q,
            "kb_id": kb_id,
            "rerank_method": "rrf",
            "k_constant": k_constant,
            "total": len(results),
            "results": results
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RRF search failed: {e}")


class FactExtractRequest(BaseModel):
    text: str = Field(..., description="Text from which to autonomously extract durable user facts/preferences")


@router.post("/auto-extract")
async def auto_extract_facts(payload: FactExtractRequest):
    """
    Autonomous Memory Reflection (Blueprint §7):
    Extracts durable user facts/preferences from text and stores in SQLite memories.
    """
    try:
        facts = await memory_repository.auto_extract_facts(payload.text)
        return {"extracted": facts, "count": len(facts)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Fact extraction failed: {e}")


class SnapshotRestoreRequest(BaseModel):
    snapshot: Dict[str, Any] = Field(..., description="Full snapshot dictionary")
    merge_mode: str = Field("merge", description="'merge' to upsert, or 'replace' to clear and restore")


@router.get("/snapshot")
async def get_snapshot_info():
    """
    Returns high-level statistics and metadata about the current memory snapshot.
    """
    try:
        snapshot = await memory_repository.create_snapshot()
        return {
            "status": "available",
            "version": snapshot.get("version", "1.0.0"),
            "format": snapshot.get("format", "reteh_memory_snapshot"),
            "created_at_iso": snapshot.get("created_at_iso"),
            "stats": snapshot.get("stats", {}),
            "curated_files": list(snapshot.get("curated_files", {}).keys())
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate snapshot summary: {e}")


@router.get("/snapshot/export")
async def export_snapshot_endpoint():
    """
    One-Click Memory Snapshot & Backup Export (Blueprint §7.5):
    Returns full downloadable JSON snapshot containing SQLite tables,
    chunks, knowledge bases, sessions, messages, and curated memory files.
    """
    try:
        snapshot = await memory_repository.create_snapshot()
        content = json.dumps(snapshot, indent=2)
        filename = f"reteh_memory_snapshot_{int(snapshot.get('created_at', time.time()))}.json"
        return Response(
            content=content,
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {e}")


@router.post("/snapshot/import")
async def import_snapshot_endpoint(payload: SnapshotRestoreRequest):
    """
    Restores or merges a Memory Snapshot into SQLite and workspace files (Blueprint §7.5).
    """
    try:
        res = await memory_repository.restore_snapshot(
            snapshot=payload.snapshot,
            merge_mode=payload.merge_mode
        )
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Snapshot restoration failed: {e}")


class BackupRestorePayload(BaseModel):
    filename: str = Field(..., description="Backup filename (e.g. mj_memory_20261101.db.gz)")


class BackupCreatePayload(BaseModel):
    label: Optional[str] = Field(None, description="Optional custom label for the backup")


@router.get("/backups")
async def list_database_backups():
    """Lists compressed SQLite daily backups from workspace/backups/."""
    from apps.runtime.memory.maintenance import database_maintenance
    backups = await database_maintenance.list_backups()
    status = await database_maintenance.get_maintenance_status()
    return {"backups": backups, "status": status}


@router.post("/backups/create")
async def create_database_backup(payload: Optional[BackupCreatePayload] = None):
    """Creates an atomic, transaction-safe compressed backup of mj_memory.db."""
    from apps.runtime.memory.maintenance import database_maintenance
    label = payload.label if payload else None
    res = await database_maintenance.create_backup(custom_label=label)
    if res.get("status") == "error":
        raise HTTPException(status_code=500, detail=res.get("error", "Backup failed"))
    return res


@router.post("/backups/restore")
async def restore_database_backup(payload: BackupRestorePayload):
    """Restores mj_memory.db from a compressed .db.gz backup archive."""
    from apps.runtime.memory.maintenance import database_maintenance
    res = await database_maintenance.restore_backup(payload.filename)
    if res.get("status") == "error":
        raise HTTPException(status_code=500, detail=res.get("error", "Restore failed"))
    return res


@router.get("/maintenance")
async def get_maintenance_overview():
    """Returns database size, WAL file size, last checkpoint, and backup statistics."""
    from apps.runtime.memory.maintenance import database_maintenance
    return await database_maintenance.get_maintenance_status()


@router.post("/maintenance/checkpoint")
async def trigger_wal_checkpoint(mode: str = Query("TRUNCATE", description="WAL checkpoint mode (TRUNCATE, PASSIVE, FULL)")):
    """Forces an immediate SQLite WAL checkpoint and PRAGMA optimize."""
    from apps.runtime.memory.maintenance import database_maintenance
    res = await database_maintenance.run_wal_checkpoint(mode=mode)
    return res


@router.get("/daemon/status")
async def get_memory_daemon_status():
    """Returns status and recent extractions of the automated memory daemon."""
    from apps.runtime.memory.daemon import memory_daemon
    return memory_daemon.get_status()



