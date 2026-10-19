import time
import pytest
import sqlite3
from httpx import AsyncClient, ASGITransport
from apps.runtime.main import app
from apps.runtime.memory.database import Database
from apps.runtime.memory.repository import MemoryRepository
from apps.runtime.core.context.context_manager import ContextManager

@pytest.mark.asyncio
async def test_time_decay_scoring_formula(tmp_path):
    db_file = tmp_path / "test_decay.db"
    db = Database(db_path=db_file)
    repo = MemoryRepository(db=db)

    now = time.time()
    # Insert recent general note
    with sqlite3.connect(db.db_path) as conn:
        conn.execute(
            "INSERT INTO memories (key, value, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            ("Recent Project Framework", "We are building RETEH with FastAPI backend", "Context", now, now)
        )
        # Insert identical context from 30 days ago (30 * 86400 seconds)
        thirty_days_ago = now - (30 * 86400)
        conn.execute(
            "INSERT INTO memories (key, value, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            ("Old Archived Framework", "We are building an experimental tool with FastAPI backend", "Context", thirty_days_ago, thirty_days_ago)
        )
        # Insert permanent rule from 60 days ago
        sixty_days_ago = now - (60 * 86400)
        conn.execute(
            "INSERT INTO memories (key, value, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            ("Negative Preference: Tailwind", "Never use Tailwind CSS unless explicitly requested", "Rule", sixty_days_ago, sixty_days_ago)
        )
        conn.commit()

    # Search for FastAPI framework memories
    results = await repo.search_decayed_memories("FastAPI backend framework", top_k=5, lambda_decay=0.05, min_score=0.10)
    assert len(results) >= 2

    # Verify that Recent memory scored higher than Old memory due to time decay
    recent_res = next(r for r in results if "Recent" in r["key"])
    old_res = next(r for r in results if "Old" in r["key"])

    assert recent_res["final_score"] > old_res["final_score"]
    assert recent_res["decay_multiplier"] > 0.95
    # For 30 days: exp(-0.05 * 30) = exp(-1.5) ~= 0.2231
    assert 0.15 <= old_res["decay_multiplier"] <= 0.30
    assert old_res["age_days"] >= 29.5
    assert not old_res["is_permanent"]

    # Search for Tailwind rule
    rule_results = await repo.search_decayed_memories("Tailwind CSS usage rule", top_k=5, lambda_decay=0.05, min_score=0.10)
    assert len(rule_results) >= 1
    tailwind_rule = next(r for r in rule_results if "Tailwind" in r["key"])

    # Permanent rule must NOT decay (decay_multiplier == 1.0)
    assert tailwind_rule["is_permanent"] is True
    assert tailwind_rule["decay_multiplier"] == 1.0
    assert tailwind_rule["final_score"] == tailwind_rule["similarity_score"]
    assert tailwind_rule["age_days"] >= 59.5


@pytest.mark.asyncio
async def test_search_decayed_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.get("/api/memory/search-decayed?q=React&decay_rate=0.05")
    assert response.status_code == 200
    data = response.json()
    assert "query" in data
    assert data["query"] == "React"
    assert "results" in data
    assert isinstance(data["results"], list)


@pytest.mark.asyncio
async def test_context_manager_decayed_memory_injection(tmp_path):
    db_file = tmp_path / "test_ctx_decay.db"
    db = Database(db_path=db_file)
    repo = MemoryRepository(db=db)
    ctx_mgr = ContextManager(memory=repo)

    now = time.time()
    with sqlite3.connect(db.db_path) as conn:
        conn.execute(
            "INSERT INTO memories (key, value, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
            ("User Code Style Preference", "Always use Vanilla CSS and clean BEM syntax", "Rule", now, now)
        )
        conn.commit()

    context = await ctx_mgr.assemble_context_async(
        session_id="decay_test_session",
        new_user_message="What CSS style should I use for styling?"
    )

    system_msgs = [m for m in context if m["role"] == "system"]
    assert len(system_msgs) >= 1
    full_system_text = " ".join(m["content"] for m in system_msgs)

    # Check for presence of the decayed memory & permanent rules section
    assert "[RELEVANT USER MEMORY & PERMANENT RULES (Time-Decayed)]" in full_system_text
    assert "Always use Vanilla CSS" in full_system_text
