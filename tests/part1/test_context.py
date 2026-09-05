import pytest
from apps.runtime.core.context.context_store import ContextStore
from apps.runtime.core.context.context_manager import ContextManager
from apps.runtime.memory.database import Database
from apps.runtime.memory.repository import MemoryRepository

def test_context_store():
    store = ContextStore()
    session = store.get_or_create_session("test_session")
    assert session.session_id == "test_session"

    store.add_message("test_session", role="user", content="Test message 1")
    store.add_message("test_session", role="assistant", content="Test response 1")

    messages = store.get_messages("test_session")
    assert len(messages) == 2
    assert messages[0]["role"] == "user"
    assert messages[1]["role"] == "assistant"

@pytest.mark.asyncio
async def test_context_manager_assembly(tmp_path):
    db_file = tmp_path / "test_context.db"
    db = Database(db_path=db_file)
    repo = MemoryRepository(db=db)
    manager = ContextManager(memory=repo)

    context = await manager.assemble_context_async("test_session", new_user_message="Hello system")
    assert len(context) == 2  # System prompt + user message
    assert context[0]["role"] == "system"
    assert context[1]["role"] == "user"
    assert context[1]["content"] == "Hello system"
