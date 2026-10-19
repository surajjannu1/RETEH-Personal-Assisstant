import pytest
import time
from apps.runtime.memory.repository import memory_repository
from apps.runtime.core.planner.planner import planner, RequestIntent

@pytest.mark.asyncio
async def test_session_clean_title_and_grouping():
    """Verify that sessions have clean titles without 'Session session_' and proper group buckets."""
    now = time.time()
    
    # 1. New session without messages
    test_sid_new = f"sample_session_{int(now * 1000)}"
    await memory_repository.save_session(test_sid_new)
    
    # 2. Session with a user message
    test_sid_msg = f"sample_session_user_{int(now * 1000)}"
    await memory_repository.save_message(test_sid_msg, role="user", content="How does machine learning work?")
    
    # 3. Old session from 35 days ago
    test_sid_old = f"sample_session_old_{int(now * 1000)}"
    old_ts = now - (35 * 86400)
    memory_repository.db._init_db_sync()
    import sqlite3
    with sqlite3.connect(memory_repository.db.db_path) as conn:
        conn.execute(
            "INSERT INTO sessions (session_id, created_at, updated_at) VALUES (?, ?, ?)",
            (test_sid_old, old_ts, old_ts)
        )
        conn.execute(
            "INSERT INTO messages (session_id, role, content, timestamp) VALUES (?, 'user', 'What is Python?', ?)",
            (test_sid_old, old_ts)
        )
        conn.commit()

    # Query all sessions
    sessions = memory_repository._list_all_sessions_sync()
    
    # Find our test sessions
    s_new = next((s for s in sessions if s["id"] == test_sid_new), None)
    s_msg = next((s for s in sessions if s["id"] == test_sid_msg), None)
    s_old = next((s for s in sessions if s["id"] == test_sid_old), None)

    assert s_new is not None, "New session should be retrieved"
    assert "Session session_" not in s_new["title"], "Should not contain 'Session session_'"
    assert s_new["group"] == "Today"

    assert s_msg is not None, "Message session should be retrieved"
    assert s_msg["title"] == "How does machine learning work?"
    assert s_msg["group"] == "Today"

    assert s_old is not None, "Old session should be retained"
    assert s_old["group"] == "Earlier", f"Expected 'Earlier', got {s_old['group']}"
    assert "1mo ago" in s_old["updated"] or "mo ago" in s_old["updated"]

    # Cleanup test sessions
    await memory_repository.delete_sessions_batch([test_sid_new, test_sid_msg, test_sid_old])

def test_planner_image_intent_classification():
    """Verify that user image analysis requests are classified as ACTION_REQUIRED."""
    intent1 = planner.classify_intent("Please analyze the attached file: 1.png")
    assert intent1 == RequestIntent.ACTION_REQUIRED, f"Expected ACTION_REQUIRED, got {intent1}"

    intent2 = planner.classify_intent("What is in this image?", image_data="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
    assert intent2 == RequestIntent.ACTION_REQUIRED

    plan = planner.create_plan("req-test-img", "Please analyze the attached file: 1.png")
    assert any(step.target_agent == "vision" for step in plan.steps), "Plan must include vision agent step"

@pytest.mark.asyncio
async def test_chat_messages_filtering_system_logs():
    """Verify that technical execution banners are filtered out from conversational messages."""
    from apps.runtime.api.routes.chat import get_session_messages
    sid = f"test_system_filter_{int(time.time())}"
    await memory_repository.save_message(sid, role="user", content="Hello assistant")
    await memory_repository.save_message(sid, role="system", content="Executed plan req-123 with 1 steps")
    await memory_repository.save_message(sid, role="assistant", content="Hello! How can I assist you today?")

    res = await get_session_messages(sid)
    messages = res.get("messages", [])
    
    # Must only contain user and assistant messages
    texts = [m["text"] for m in messages]
    assert "Hello assistant" in texts
    assert "Hello! How can I assist you today?" in texts
    assert not any("Executed plan" in t for t in texts), "System execution banner must not appear in user chat messages"

    await memory_repository.delete_sessions_batch([sid])
