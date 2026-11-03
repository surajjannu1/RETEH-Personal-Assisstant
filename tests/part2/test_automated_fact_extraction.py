import pytest
import sqlite3
import asyncio
from pathlib import Path
from apps.runtime.memory.extractor import FactExtractor
from apps.runtime.memory.daemon import MemoryDaemon
from fastapi.testclient import TestClient
from apps.runtime.main import app

@pytest.fixture
def temp_memory_env(tmp_path):
    db_file = tmp_path / "test_facts.db"
    with sqlite3.connect(str(db_file)) as conn:
        conn.execute("""
        CREATE TABLE memories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL,
            category TEXT DEFAULT 'general',
            created_at REAL NOT NULL,
            updated_at REAL NOT NULL
        );
        """)
        conn.commit()

    extractor = FactExtractor(db_path=db_file)
    return extractor, db_file

def test_pattern_extraction_preferences(temp_memory_env):
    extractor, db_file = temp_memory_env
    text = "I prefer FastAPI and Vite for all my projects. Also, don't use Tailwind."
    facts = extractor.extract_from_patterns_sync(text)
    assert len(facts) >= 2

    # Check categories
    categories = [f["category"] for f in facts]
    assert "Preference" in categories
    assert "Rule" in categories

def test_pattern_extraction_identity(temp_memory_env):
    extractor, db_file = temp_memory_env
    text = "My name is Suraj. I live in Bangalore (IST). Find me on github as surajjannu1."
    facts = extractor.extract_from_patterns_sync(text)
    assert len(facts) >= 2

    keys = [f["key"] for f in facts]
    assert "User Name" in keys or any("Name" in k for k in keys)
    assert any("Location" in k or "GitHub" in k for k in keys)

def test_commit_facts_and_deduplication(temp_memory_env):
    extractor, db_file = temp_memory_env
    sample_facts = [
        {"key": "User Tech Stack", "value": "Python, FastAPI, and Vite", "category": "Preference"},
        {"key": "Theme Preference", "value": "Dark Mode", "category": "Preference"},
    ]
    # First commit
    committed = extractor.commit_facts_sync(sample_facts)
    assert len(committed) == 2

    # Check database directly
    with sqlite3.connect(str(db_file)) as conn:
        rows = conn.execute("SELECT key, value, category FROM memories ORDER BY key ASC;").fetchall()
        assert len(rows) == 2
        assert rows[1][0] == "User Tech Stack"
        assert rows[1][1] == "Python, FastAPI, and Vite"

    # Second commit with identical data should be deduplicated (no-op)
    recommitted = extractor.commit_facts_sync(sample_facts)
    assert len(recommitted) == 0

def test_ephemeral_filter(temp_memory_env):
    extractor, db_file = temp_memory_env
    assert extractor.is_worth_extracting("ok") is False
    assert extractor.is_worth_extracting("thanks a lot") is False
    assert extractor.is_worth_extracting("/help") is False
    assert extractor.is_worth_extracting("I am building an autonomous AI system named RETEH") is True

@pytest.mark.asyncio
async def test_memory_daemon_processing(tmp_path):
    db_file = tmp_path / "test_daemon.db"
    with sqlite3.connect(str(db_file)) as conn:
        conn.execute("""
        CREATE TABLE memories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            key TEXT UNIQUE NOT NULL,
            value TEXT NOT NULL,
            category TEXT DEFAULT 'general',
            created_at REAL NOT NULL,
            updated_at REAL NOT NULL
        );
        """)
        conn.commit()

    daemon = MemoryDaemon(max_queue_size=10)
    daemon.fact_extractor = FactExtractor(db_path=db_file)
    # Monkey-patch the extractor db path
    from apps.runtime.memory import extractor as ext_mod
    original_db = ext_mod.fact_extractor.db_path
    ext_mod.fact_extractor.db_path = db_file

    try:
        # Enqueue turn
        daemon.enqueue_turn("session-101", "My name is TestUser. I prefer dark mode.", "Hello TestUser!")
        assert daemon.queue.qsize() == 1

        # Process item
        item = await daemon.queue.get()
        await daemon._process_item(item)
        daemon.queue.task_done()

        assert daemon.total_processed == 1
        assert daemon.total_facts_extracted >= 1
        assert len(daemon.recent_extracted) >= 1
    finally:
        ext_mod.fact_extractor.db_path = original_db

def test_daemon_api_status():
    client = TestClient(app)
    res = client.get("/api/memory/daemon/status")
    assert res.status_code == 200
    data = res.json()
    assert "status" in data
    assert "total_processed_turns" in data
    assert "recent_extracted" in data
