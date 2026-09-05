import pytest
from apps.runtime.core.orchestrator.orchestrator import Orchestrator
from apps.runtime.core.context.context_manager import ContextManager
from apps.runtime.memory.database import Database
from apps.runtime.memory.repository import MemoryRepository

@pytest.mark.asyncio
async def test_orchestrator_chat_process(tmp_path):
    db_file = tmp_path / "test_orch.db"
    db = Database(db_path=db_file)
    repo = MemoryRepository(db=db)
    mgr = ContextManager(memory=repo)
    orch = Orchestrator(ctx_manager=mgr, memory=repo)

    res = await orch.process_chat(
        message="Test orchestrator message",
        session_id="session_orch"
    )

    assert res is not None
    assert len(res.content) > 0
    history = await repo.get_messages("session_orch")
    assert len(history) == 2  # User message + assistant message recorded in SQLite
