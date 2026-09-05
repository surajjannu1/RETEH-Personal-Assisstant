import pytest
from apps.runtime.memory.database import Database
from apps.runtime.memory.repository import MemoryRepository

@pytest.mark.asyncio
async def test_sqlite_memory_repository(tmp_path):
    db_file = tmp_path / "test_memory.db"
    db = Database(db_path=db_file)
    repo = MemoryRepository(db=db)

    # Save and retrieve messages
    await repo.save_message("sess_mem", "user", "Remember my favorite language is Python")
    messages = await repo.get_messages("sess_mem")
    assert len(messages) == 1
    assert messages[0]["content"] == "Remember my favorite language is Python"

    # Save and retrieve memory key-value pair
    await repo.save_memory("pref_language", "Python", category="preferences")
    val = await repo.get_memory("pref_language")
    assert val == "Python"
