from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from apps.runtime.core.orchestrator.orchestrator import orchestrator

router = APIRouter(prefix="/api", tags=["Chat"])

class ChatRequest(BaseModel):
    message: str
    session_id: str = "default_session"
    provider: Optional[str] = None
    model: Optional[str] = None
    image_data: Optional[str] = None

class ChatResponse(BaseModel):
    session_id: str
    response: str
    provider: str
    model: str
    latency_ms: float
    status: str = "success"
    sources: Optional[List[Dict[str, Any]]] = None
    sources_data: Optional[Dict[str, Any]] = None

class DocumentAnalyzeRequest(BaseModel):
    doc_id: str = "doc-1"
    file_name: str = "Suraj_Resume.pdf"

import sqlite3
from apps.runtime.memory.database import db_instance

@router.get("/chat/conversations")
async def list_conversations():
    try:
        db_instance._init_db_sync()
        with sqlite3.connect(db_instance.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute("SELECT session_id, updated_at FROM sessions ORDER BY updated_at DESC LIMIT 20")
            rows = cursor.fetchall()
            convs = []
            for r in rows:
                sid = r["session_id"]
                msg_cursor = conn.execute("SELECT content FROM messages WHERE session_id = ? AND role = 'user' ORDER BY id ASC LIMIT 1", (sid,))
                first_msg = msg_cursor.fetchone()
                title = first_msg["content"][:30] if first_msg else f"Session {sid[:8]}"
                preview = first_msg["content"] if first_msg else "Chat session"
                convs.append({
                    "id": sid,
                    "group": "Today",
                    "title": title,
                    "preview": preview,
                    "time": "Recent"
                })
            return {"conversations": convs}
    except Exception as e:
        return {"conversations": []}

from apps.runtime.memory.repository import memory_repository

@router.get("/chat/messages/{session_id}")
async def get_session_messages(session_id: str):
    try:
        messages = await memory_repository.get_messages(session_id)
        formatted = []
        for idx, m in enumerate(messages):
            formatted.append({
                "id": idx + 1,
                "sender": "user" if m["role"] == "user" else "ai",
                "text": m["content"],
                "time": "Recent"
            })
        return {"messages": formatted}
    except Exception as e:
        return {"messages": []}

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
            image_data=request.image_data
        )

        sources_list = res.raw_response.get("sources") if isinstance(res.raw_response, dict) else None
        sources_data_payload = res.raw_response.get("sources_data") if isinstance(res.raw_response, dict) else None

        return ChatResponse(
            session_id=request.session_id,
            response=res.content,
            provider=res.provider,
            model=res.model,
            latency_ms=res.metrics.latency_ms,
            status="success",
            sources=sources_list,
            sources_data=sources_data_payload
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/chat/stream")
async def chat_stream_endpoint(request: ChatRequest):
    async def sse_event_generator():
        try:
            async for chunk in orchestrator.process_chat_stream(
                message=request.message,
                session_id=request.session_id,
                provider=request.provider,
                model=request.model
            ):
                yield f"data: {chunk}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            yield f"data: [ERROR: {str(e)}]\n\n"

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
