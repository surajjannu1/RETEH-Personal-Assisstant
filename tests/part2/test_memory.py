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

    # Detailed memories
    detailed = await repo.get_detailed_memories()
    assert any(m["title"] == "pref_language" for m in detailed)

    # Knowledge bases CRUD
    kb = await repo.create_knowledge_base("Testing KB", "Documentation", "Testing description")
    assert kb["name"] == "Testing KB"
    all_kbs = await repo.list_knowledge_bases()
    assert any(k["name"] == "Testing KB" for k in all_kbs)

    # Delete KB
    deleted = await repo.delete_knowledge_base(kb["id"])
    assert deleted is True

    # Delete memory
    del_mem = await repo.delete_memory("pref_language")
    assert del_mem is True
