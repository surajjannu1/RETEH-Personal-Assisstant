import pytest
import asyncio
import os
from pathlib import Path
from apps.runtime.config import settings
from apps.runtime.memory.repository import memory_repository
from apps.runtime.core.orchestrator.orchestrator import orchestrator
from fastapi.testclient import TestClient
from apps.runtime.main import app

client = TestClient(app)

@pytest.mark.asyncio
async def test_chat_attachments_stored_in_memory_and_retrieved():
    session_id = f"test_att_session_{os.urandom(4).hex()}"
    attachments = [
        {
            "id": "doc_test_1",
            "name": "system_design.pdf",
            "size": "24.5 KB",
            "type": "Document",
            "pageCount": 3,
            "rawText": "Architecture Specification: The system utilizes SQLite WAL and vector hybrid search.",
            "preview": "Architecture Specification: The system utilizes..."
        }
    ]

    # Process chat with attachments
    res = await orchestrator.process_chat(
        message="Please review the system design.",
        session_id=session_id,
        attachments=attachments
    )

    # Verify message was saved with attachment metadata
    messages = await memory_repository.get_messages(session_id)
    assert len(messages) >= 2
    user_msg = messages[0]
    assert user_msg["role"] == "user"
    assert "metadata" in user_msg
    assert "attachments" in user_msg["metadata"]
    assert user_msg["metadata"]["attachments"][0]["name"] == "system_design.pdf"

    # Verify GET /api/chat/messages/{session_id} returns the attachments
    resp = client.get(f"/api/chat/messages/{session_id}")
    assert resp.status_code == 200
    data = resp.json()
    assert "messages" in data
    assert len(data["messages"]) >= 2
    first_msg = data["messages"][0]
    assert first_msg["sender"] == "user"
    assert first_msg["attachments"] is not None
    assert len(first_msg["attachments"]) == 1
    assert first_msg["attachments"][0]["name"] == "system_design.pdf"
    assert first_msg["attachment"]["name"] == "system_design.pdf"

    # Verify attachment was ingested into memory knowledge base
    await asyncio.sleep(0.3)
    kb_docs = await memory_repository.list_kb_documents("kb-attachments")
    doc_names = [d["filename"] for d in kb_docs]
    assert "system_design.pdf" in doc_names


@pytest.mark.asyncio
async def test_chat_generated_files_detected_and_stored_in_memory():
    session_id = f"test_gen_session_{os.urandom(4).hex()}"

    # Prompt requesting file generation
    res = await orchestrator.process_chat(
        message="Create a file named action_checklist.txt with 3 items.",
        session_id=session_id
    )

    # Verify message was saved with generated_files metadata
    messages = await memory_repository.get_messages(session_id)
    assert len(messages) >= 2
    ai_msg = next((m for m in messages if m["role"] == "assistant"), None)
    assert ai_msg is not None
    assert "metadata" in ai_msg
    gen_files = ai_msg["metadata"].get("generated_files", [])
    assert len(gen_files) >= 1
    assert any("action_checklist.txt" in f["name"] for f in gen_files)

    # Verify GET /api/chat/messages/{session_id} returns generated_files
    resp = client.get(f"/api/chat/messages/{session_id}")
    assert resp.status_code == 200
    data = resp.json()
    ai_resp_msgs = [m for m in data["messages"] if m["sender"] == "ai"]
    assert len(ai_resp_msgs) >= 1
    ai_resp_msg = ai_resp_msgs[-1]
    assert "generated_files" in ai_resp_msg
    assert len(ai_resp_msg["generated_files"]) >= 1
    assert any("action_checklist.txt" in f["name"] for f in ai_resp_msg["generated_files"])

    # Verify file was ingested into kb-workspace memory
    await asyncio.sleep(0.3)
    kb_docs = await memory_repository.list_kb_documents("kb-workspace")
    doc_names = [d["filename"] for d in kb_docs]
    assert any("action_checklist.txt" in n for n in doc_names)


def test_download_chat_file_endpoint():
    # Create test file in workspace
    test_file = settings.workspace_dir / "test_downloadable.txt"
    test_file.write_text("Hello RETEH downloadable content", encoding="utf-8")

    try:
        resp = client.get(f"/api/chat/files/download?path={test_file.name}")
        assert resp.status_code == 200
        assert resp.text == "Hello RETEH downloadable content"
    finally:
        if test_file.exists():
            test_file.unlink()
