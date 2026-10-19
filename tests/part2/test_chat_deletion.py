import pytest
import sqlite3
import time
from apps.runtime.memory.database import db_instance
from apps.runtime.memory.repository import memory_repository

@pytest.mark.asyncio
async def test_selective_session_deletion():
    # 1. Create two test sessions with messages
    session_a = f"test_del_a_{int(time.time()*1000)}"
    session_b = f"test_del_b_{int(time.time()*1000)}"

    await memory_repository.save_session(session_a, {"tag": "to_delete"})
    await memory_repository.save_message(session_a, "user", "Message for session A 1")
    await memory_repository.save_message(session_a, "assistant", "Response A 1")

    await memory_repository.save_session(session_b, {"tag": "keep"})
    await memory_repository.save_message(session_b, "user", "Message for session B 1")
    await memory_repository.save_message(session_b, "assistant", "Response B 1")

    # Verify both exist
    msgs_a = await memory_repository.get_messages(session_a)
    msgs_b = await memory_repository.get_messages(session_b)
    assert len(msgs_a) == 2
    assert len(msgs_b) == 2

    # 2. Selectively delete session_a
    deleted_count = await memory_repository.delete_sessions_batch([session_a])
    assert deleted_count >= 1

    # 3. Verify session_a is gone and session_b remains
    msgs_a_after = await memory_repository.get_messages(session_a)
    msgs_b_after = await memory_repository.get_messages(session_b)
    assert len(msgs_a_after) == 0
    assert len(msgs_b_after) == 2

    # Clean up session_b
    await memory_repository.delete_sessions_batch([session_b])

@pytest.mark.asyncio
async def test_list_all_sessions():
    session_x = f"test_list_{int(time.time()*1000)}"
    await memory_repository.save_session(session_x, {})
    await memory_repository.save_message(session_x, "user", "How do I build autonomous agents?")
    await memory_repository.save_message(session_x, "assistant", "Autonomous agents use planning and memory.")

    sessions = await memory_repository.list_all_sessions(limit=50)
    # Filter our created session
    match = next((s for s in sessions if s["session_id"] == session_x), None)
    # In list_all_sessions, test_ sessions are excluded by `WHERE s.session_id NOT LIKE 'test_%'`
    # Let's test with a non-test prefix session
    real_session = f"conv_user_{int(time.time()*1000)}"
    await memory_repository.save_session(real_session, {})
    await memory_repository.save_message(real_session, "user", "Can you explain quantum computing?")

    sessions_real = await memory_repository.list_all_sessions(limit=50)
    match_real = next((s for s in sessions_real if s["session_id"] == real_session), None)
    assert match_real is not None
    assert "quantum computing" in match_real["title"].lower() or "quantum computing" in match_real["preview"].lower()
    assert match_real["message_count"] == 1

    # Clean up
    await memory_repository.delete_sessions_batch([session_x, real_session])
