from fastapi import APIRouter, HTTPException, UploadFile, File, Query
from fastapi.responses import StreamingResponse, FileResponse
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from pathlib import Path
import io
import re
import time
import json
import asyncio
from apps.runtime.config import settings
from apps.runtime.core.orchestrator.orchestrator import orchestrator
from apps.runtime.memory.repository import memory_repository

router = APIRouter(prefix="/api", tags=["Chat"])

class ChatRequest(BaseModel):
    message: str
    session_id: str = "default_session"
    provider: Optional[str] = None
    model: Optional[str] = None
    image_data: Optional[str] = None
    self_consistency: Optional[bool] = False
    samples: Optional[int] = 3
    attachments: Optional[List[Dict[str, Any]]] = None

class ChatResponse(BaseModel):
    session_id: str
    response: str
    provider: str
    model: str
    latency_ms: float
    status: str = "success"
    sources: Optional[List[Dict[str, Any]]] = None
    sources_data: Optional[Dict[str, Any]] = None
    self_consistency: Optional[Dict[str, Any]] = None

class DocumentAnalyzeRequest(BaseModel):
    doc_id: str = "doc-1"
    file_name: str = "Suraj_Resume.pdf"

import sqlite3
from apps.runtime.memory.database import db_instance

class BatchDeleteSessionsRequest(BaseModel):
    session_ids: List[str]


@router.get("/chat/conversations")
async def list_conversations(limit: Optional[int] = Query(None, description="Optional limit on conversations; default returns all historical sessions")):
    try:
        convs = await memory_repository.list_all_sessions(limit=limit)
        return {"conversations": convs}
    except Exception as e:
        return {"conversations": []}

@router.get("/chat/messages/{session_id}")
async def get_session_messages(session_id: str):
    try:
        messages = await memory_repository.get_messages(session_id)
        formatted = []
        for idx, m in enumerate(messages):
            if m.get("role") not in ["user", "assistant"]:
                continue
            meta = m.get("metadata") or {}
            atts = meta.get("attachments") or ([meta.get("attachment")] if meta.get("attachment") else [])
            gen_files = meta.get("generated_files") or []
            
            ts = m.get("timestamp")
            if ts and isinstance(ts, (int, float)):
                time_str = time.strftime("%I:%M %p", time.localtime(ts)).lstrip("0")
            else:
                time_str = meta.get("time", "Recent")

            formatted.append({
                "id": m.get("id") or (idx + 1),
                "sender": "user" if m["role"] == "user" else "ai",
                "text": m["content"],
                "time": time_str,
                "attachment": meta.get("attachment") or (atts[0] if atts else None),
                "attachments": atts,
                "generated_files": gen_files,
                "sources": meta.get("sources") or [],
                "sources_data": meta.get("sources_data") or {},
                "sourcesData": meta.get("sources_data") or {}
            })
        return {"messages": formatted}
    except Exception as e:
        return {"messages": []}

@router.delete("/chat/conversations")
async def delete_all_conversations():
    """
    Deletes all chat conversations and messages at once from SQLite.
    """
    try:
        deleted_count = await memory_repository.delete_all_sessions()
        return {"status": "cleared", "deleted_sessions": deleted_count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to clear all conversations: {e}")

@router.post("/chat/conversations/batch-delete")
async def delete_conversations_batch_endpoint(payload: BatchDeleteSessionsRequest):
    """
    Selectively deletes multiple selected chat conversations and messages.
    """
    try:
        deleted_count = await memory_repository.delete_sessions_batch(payload.session_ids)
        return {
            "status": "success",
            "deleted_count": deleted_count,
            "session_ids": payload.session_ids
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete batch conversations: {e}")

@router.delete("/chat/conversations/{session_id}")
async def delete_conversation(session_id: str):
    try:
        db_instance._init_db_sync()
        with sqlite3.connect(db_instance.db_path) as conn:
            conn.execute("DELETE FROM messages WHERE session_id = ?", (session_id,))
            conn.execute("DELETE FROM sessions WHERE session_id = ?", (session_id,))
            conn.commit()
        return {"status": "success", "session_id": session_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat", response_model=ChatResponse)
async def chat_endpoint(request: ChatRequest):
    try:
        res = await orchestrator.process_chat(
            message=request.message,
            session_id=request.session_id,
            provider=request.provider,
            model=request.model,
            image_data=request.image_data,
            self_consistency=request.self_consistency or False,
            samples=request.samples or 3,
            attachments=request.attachments
        )

        sources_list = res.raw_response.get("sources") if isinstance(res.raw_response, dict) else None
        sources_data_payload = res.raw_response.get("sources_data") if isinstance(res.raw_response, dict) else None
        sc_payload = res.raw_response.get("self_consistency") if isinstance(res.raw_response, dict) else None

        # Autonomous Memory Reflection (Blueprint §7): Extract durable user facts/preferences
        try:
            asyncio.create_task(memory_repository.auto_extract_facts(request.message))
        except Exception:
            pass

        return ChatResponse(
            session_id=request.session_id,
            response=res.content,
            provider=res.provider,
            model=res.model,
            latency_ms=res.metrics.latency_ms,
            status="success",
            sources=sources_list,
            sources_data=sources_data_payload,
            self_consistency=sc_payload
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat/stream")
async def chat_stream_endpoint(request: ChatRequest):
    # Autonomous Memory Reflection (Blueprint §7)
    try:
        asyncio.create_task(memory_repository.auto_extract_facts(request.message))
    except Exception:
        pass

    async def sse_event_generator():
        try:
            async for chunk in orchestrator.process_chat_stream(
                message=request.message,
                session_id=request.session_id,
                provider=request.provider,
                model=request.model,
                image_data=request.image_data,
                self_consistency=request.self_consistency or False,
                samples=request.samples or 3,
                attachments=request.attachments
            ):
                if isinstance(chunk, dict):
                    payload = json.dumps(chunk)
                else:
                    payload = json.dumps({"type": "chunk", "text": str(chunk)})
                yield f"data: {payload}\n\n"
            yield f"data: {json.dumps({'type': 'done'})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'type': 'error', 'error': str(e)})}\n\n"

    return StreamingResponse(sse_event_generator(), media_type="text/event-stream")

@router.post("/chat/documents/analyze")
async def analyze_document(request: DocumentAnalyzeRequest):
    return {
        "status": "success",
        "doc_id": request.doc_id,
        "file_name": request.file_name,
        "reportCard": {
            "docId": request.doc_id,
            "score": "86 / 100",
            "strengths": 8,
            "improvements": 4,
            "missingKeywords": 5,
            "atsStatus": "Passed (19/21)"
        },
        "analysis": {
            "strengths": [
                "Strong experience with modern AI stacks (LangChain, PyTorch)",
                "Clear quantified accomplishments in work experience",
                "ATS-compliant single column formatting",
                "Clean modular architecture experience"
            ],
            "improvements": [
                "Add specific metrics for CI/CD deployment lead times",
                "Expand on database query optimization results"
            ],
            "missingKeywords": ["Kubernetes", "GraphQL", "CI/CD Pipeline", "Redis", "Unit Testing"],
            "atsStatus": "Passed 19 of 21 automated parser checks"
        }
    }

@router.post("/chat/parse-document")
async def parse_document_endpoint(file: UploadFile = File(...)):
    """Extract content, metadata, page counts, and structured text from uploaded documents (PDF, DOCX, XLSX, CSV, TXT, Images)."""
    try:
        content_bytes = await file.read()
        filename = file.filename or "uploaded_document"
        ext = filename.split(".")[-1].lower() if "." in filename else ""
        size_bytes = len(content_bytes)

        if size_bytes >= 1024 * 1024:
            size_str = f"{size_bytes / (1024 * 1024):.1f} MB"
        else:
            size_str = f"{size_bytes / 1024:.1f} KB"

        file_type = ext.upper() if ext else "FILE"
        page_count = None
        extracted_text = ""
        preview = ""

        if ext == "pdf":
            try:
                import pypdf
                reader = pypdf.PdfReader(io.BytesIO(content_bytes))
                page_count = len(reader.pages)
                pages_text = []
                for p_idx, page in enumerate(reader.pages[:40]):
                    t = page.extract_text() or ""
                    if t.strip():
                        pages_text.append(f"--- Page {p_idx+1} ---\n{t.strip()}")
                extracted_text = "\n\n".join(pages_text)
                preview = extracted_text[:300].strip()
            except Exception as pe:
                extracted_text = f"[PDF parsing note: {str(pe)}]"
                preview = "PDF file uploaded and indexed."

        elif ext in ["docx", "doc"]:
            try:
                import docx
                doc = docx.Document(io.BytesIO(content_bytes))
                paras = [p.text for p in doc.paragraphs if p.text.strip()]
                for table in doc.tables[:5]:
                    for row in table.rows:
                        paras.append(" | ".join([cell.text.strip() for cell in row.cells]))
                extracted_text = "\n".join(paras)
                page_count = max(1, len(doc.paragraphs) // 15)
                preview = extracted_text[:300].strip()
            except Exception as de:
                extracted_text = f"[DOCX parsing note: {str(de)}]"
                preview = "Word document uploaded and indexed."

        elif ext in ["xlsx", "xls", "csv"]:
            try:
                import pandas as pd
                if ext == "csv":
                    df = pd.read_csv(io.BytesIO(content_bytes))
                else:
                    df = pd.read_excel(io.BytesIO(content_bytes))
                row_count, col_count = df.shape
                cols = list(df.columns)
                head_str = df.head(10).to_string(index=False)
                extracted_text = f"Dataset: {filename}\nRows: {row_count}, Columns: {col_count}\nColumns: {', '.join(map(str, cols))}\n\nTop 10 Rows:\n{head_str}"
                preview = f"{row_count} rows, {col_count} columns. Columns: {', '.join(map(str, cols[:5]))}"
            except Exception as se:
                extracted_text = content_bytes.decode("utf-8", errors="ignore")[:10000]
                preview = extracted_text[:200]

        elif ext in ["txt", "md", "markdown", "json", "py", "js", "jsx", "ts", "tsx", "html", "css", "yaml", "yml", "sql", "sh", "c", "cpp"]:
            extracted_text = content_bytes.decode("utf-8", errors="ignore")
            preview = extracted_text[:300].strip()

        elif ext in ["png", "jpg", "jpeg", "webp", "gif", "bmp"]:
            try:
                from PIL import Image
                img = Image.open(io.BytesIO(content_bytes))
                w, h = img.size
                extracted_text = f"[Image Metadata: {img.format} format, {w}x{h} px, mode: {img.mode}]"
                preview = f"{w}x{h} px {img.format} image ready for vision analysis"
                file_type = "Image"
            except Exception:
                extracted_text = f"[Image File: {filename}]"
                preview = "Image file ready for vision analysis"
        else:
            extracted_text = content_bytes.decode("utf-8", errors="ignore")[:10000]
            preview = extracted_text[:200].strip()

        word_count = len(re.findall(r'\b\w+\b', extracted_text)) if extracted_text else 0

        # 1. Persist the physical uploaded file into workspace/uploads/ so it survives and is accessible
        uploads_dir = settings.workspace_dir / "uploads"
        uploads_dir.mkdir(parents=True, exist_ok=True)
        file_path_disk = uploads_dir / filename
        try:
            with open(file_path_disk, "wb") as f_out:
                f_out.write(content_bytes)
        except Exception:
            pass

        # 2. Ingest uploaded file directly into SQLite memory knowledge base (FTS5 + Vector Embeddings)
        try:
            asyncio.create_task(
                memory_repository.ingest_document(
                    kb_id="kb-attachments",
                    filename=filename,
                    content=extracted_text if extracted_text.strip() else f"Uploaded file: {filename} ({size_str})",
                    filepath=f"./workspace/uploads/{filename}",
                    file_type=file_type,
                    metadata={"source": "chat_upload", "size_str": size_str, "page_count": page_count}
                )
            )
        except Exception:
            pass

        return {
            "status": "success",
            "file_name": filename,
            "file_type": file_type,
            "filepath": f"./workspace/uploads/{filename}",
            "size_str": size_str,
            "size_bytes": size_bytes,
            "page_count": page_count,
            "word_count": word_count,
            "extracted_text": extracted_text[:20000],
            "preview": preview,
            "ready": True
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/chat/files/download")
async def download_chat_file(path: str = Query(..., description="File path relative to workspace or filename")):
    """
    Downloads or retrieves any file stored in workspace or uploaded in chats.
    """
    try:
        clean_path = path.replace("\\", "/").strip()
        if clean_path.startswith("./"):
            clean_path = clean_path[2:]
        if clean_path.startswith("workspace/"):
            clean_path = clean_path[10:]

        target = (settings.workspace_dir / clean_path).resolve()
        if not str(target).startswith(str(settings.workspace_dir.resolve())):
            raise HTTPException(status_code=403, detail="Access denied: outside workspace")

        if not target.exists() or not target.is_file():
            # Check in uploads subdirectory
            target_upload = settings.workspace_dir / "uploads" / clean_path
            if target_upload.exists() and target_upload.is_file():
                target = target_upload
            else:
                raise HTTPException(status_code=404, detail=f"File not found: '{path}'")

        return FileResponse(target, filename=target.name)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

