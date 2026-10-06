import time
import json
import sqlite3
import asyncio
from typing import List, Dict, Any
from apps.runtime.memory.database import db_instance, Database

import re

def clean_session_references(content: str) -> str:
    if not content:
        return content
    # Strip raw session IDs and internal database labels
    content = re.sub(r'\(?\s*session_\d+\s*\)?', '', content)
    content = re.sub(r'\[ID:\s*session_\d+\]', '', content)
    content = re.sub(r'session_\w+', '', content)
    return content.strip()

class MemoryRepository:
    """Repository methods for persistent sessions, conversations, and long-term memory"""

    def __init__(self, db: Database = None):
        self.db = db or db_instance
        self._purge_technical_logs_sync()

    def _purge_technical_logs_sync(self):
        try:
            self.db._init_db_sync()
            with sqlite3.connect(self.db.db_path) as conn:
                # Purge messages containing internal raw chain-of-thought, session ID logs, or transient API errors
                conn.execute("DELETE FROM messages WHERE content LIKE '%discrepancy in session%' OR content LIKE '%Here''s a thinking process:%' OR content LIKE '%Provider API Error%' OR content LIKE '%ReadTimeout%'")
                conn.commit()
        except Exception:
            pass

    def _save_session_sync(self, session_id: str, metadata: Dict[str, Any] | None = None):
        self.db._init_db_sync()
        now = time.time()
        meta_str = json.dumps(metadata or {})
        with sqlite3.connect(self.db.db_path) as conn:
            conn.execute(
                "INSERT INTO sessions (session_id, created_at, updated_at, metadata) VALUES (?, ?, ?, ?) ON CONFLICT(session_id) DO UPDATE SET updated_at=?",
                (session_id, now, now, meta_str, now)
            )
            conn.commit()

    async def save_session(self, session_id: str, metadata: Dict[str, Any] | None = None):
        await asyncio.to_thread(self._save_session_sync, session_id, metadata)

    def _save_message_sync(self, session_id: str, role: str, content: str, metadata: Dict[str, Any] | None = None):
        if role == "assistant" and ("Provider API Error" in content or "ReadTimeout" in content):
            return
        self._save_session_sync(session_id)
        now = time.time()
        cleaned_content = clean_session_references(content)
        meta_str = json.dumps(metadata or {})
        with sqlite3.connect(self.db.db_path) as conn:
            conn.execute(
                "INSERT INTO messages (session_id, role, content, timestamp, metadata) VALUES (?, ?, ?, ?, ?)",
                (session_id, role, cleaned_content, now, meta_str)
            )
            conn.commit()

    async def save_message(self, session_id: str, role: str, content: str, metadata: Dict[str, Any] | None = None):
        await asyncio.to_thread(self._save_message_sync, session_id, role, content, metadata)

    def _get_messages_sync(self, session_id: str, limit: int = 50) -> List[Dict[str, str]]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(
                "SELECT role, content FROM messages WHERE session_id = ? ORDER BY id ASC LIMIT ?",
                (session_id, limit)
            )
            rows = cursor.fetchall()
            return [{"role": row["role"], "content": clean_session_references(row["content"])} for row in rows]

    async def get_messages(self, session_id: str, limit: int = 50) -> List[Dict[str, str]]:
        return await asyncio.to_thread(self._get_messages_sync, session_id, limit)

    def _save_memory_sync(self, key: str, value: str, category: str = "general"):
        self.db._init_db_sync()
        now = time.time()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.execute(
                "INSERT INTO memories (key, value, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=?, updated_at=?",
                (key, value, category, now, now, value, now)
            )
            conn.commit()

    async def save_memory(self, key: str, value: str, category: str = "general"):
        await asyncio.to_thread(self._save_memory_sync, key, value, category)

    def _get_memory_sync(self, key: str) -> str | None:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute("SELECT value FROM memories WHERE key = ?", (key,))
            row = cursor.fetchone()
            return row["value"] if row else None

    async def get_memory(self, key: str) -> str | None:
        return await asyncio.to_thread(self._get_memory_sync, key)

    def _list_memories_sync(self, category: str | None = None) -> Dict[str, str]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            if category:
                cursor = conn.execute("SELECT key, value FROM memories WHERE category = ?", (category,))
            else:
                cursor = conn.execute("SELECT key, value FROM memories")
            rows = cursor.fetchall()
            return {row["key"]: row["value"] for row in rows}

    async def list_memories(self, category: str | None = None) -> Dict[str, str]:
        return await asyncio.to_thread(self._list_memories_sync, category)

    def _get_global_cross_session_context_sync(self, current_session_id: str, limit_sessions: int = 15) -> str:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute("SELECT session_id, updated_at FROM sessions ORDER BY updated_at DESC LIMIT ?", (limit_sessions,))
            sessions = cursor.fetchall()

            if not sessions:
                return "No past chat sessions found."

            session_summaries = []
            for s in sessions:
                sid = s["session_id"]
                msg_cursor = conn.execute("SELECT role, content FROM messages WHERE session_id = ? ORDER BY id ASC LIMIT 10", (sid,))
                msgs = msg_cursor.fetchall()
                if not msgs:
                    continue
                user_msgs = [clean_session_references(m["content"]) for m in msgs if m["role"] == "user"]
                
                title = user_msgs[0][:70] if user_msgs else "General Session"
                is_current = " (Current Active Chat Thread)" if sid == current_session_id else ""
                
                summary = f"Topic / Activity: '{title}'{is_current}\n"
                for m in msgs:
                    role_lbl = "User Prompt" if m["role"] == "user" else "Assistant Response"
                    cnt = clean_session_references(m["content"])
                    if len(cnt) > 250:
                        cnt = cnt[:250] + "..."
                    summary += f"  - {role_lbl}: {cnt}\n"
                session_summaries.append(summary)

            mem_cursor = conn.execute("SELECT key, value FROM memories")
            memories = mem_cursor.fetchall()
            mem_str = ""
            if memories:
                mem_str = "\nSTORED LONG-TERM KNOWLEDGE:\n" + "\n".join(f"• {m['key']}: {m['value']}" for m in memories)

            return "PERSISTENT GLOBAL MEMORY & PAST ACTIVITY LOGS:\n" + "\n".join(session_summaries) + mem_str

    async def get_global_cross_session_context(self, current_session_id: str, limit_sessions: int = 15) -> str:
        return await asyncio.to_thread(self._get_global_cross_session_context_sync, current_session_id, limit_sessions)

    def _search_messages_fts_sync(self, query: str, session_id: str | None = None, limit: int = 15) -> List[Dict[str, Any]]:
        self.db._init_db_sync()
        clean_query = query.strip()
        if not clean_query:
            return []

        # Sanitize query for FTS5 trigram match
        safe_q = clean_query.replace('"', '""')
        match_expr = f'"{safe_q}"'

        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            try:
                if session_id:
                    cursor = conn.execute(
                        """
                        SELECT m.id, m.session_id, m.role, m.content, m.timestamp,
                               snippet(messages_fts, 2, '<b>', '</b>', '...', 15) as snippet,
                               bm25(messages_fts) as rank
                        FROM messages_fts
                        JOIN messages m ON m.id = messages_fts.rowid
                        WHERE messages_fts MATCH ? AND m.session_id = ?
                        ORDER BY rank ASC
                        LIMIT ?
                        """,
                        (match_expr, session_id, limit)
                    )
                else:
                    cursor = conn.execute(
                        """
                        SELECT m.id, m.session_id, m.role, m.content, m.timestamp,
                               snippet(messages_fts, 2, '<b>', '</b>', '...', 15) as snippet,
                               bm25(messages_fts) as rank
                        FROM messages_fts
                        JOIN messages m ON m.id = messages_fts.rowid
                        WHERE messages_fts MATCH ?
                        ORDER BY rank ASC
                        LIMIT ?
                        """,
                        (match_expr, limit)
                    )
                rows = cursor.fetchall()
                return [
                    {
                        "id": r["id"],
                        "session_id": r["session_id"],
                        "role": r["role"],
                        "content": clean_session_references(r["content"]),
                        "snippet": r["snippet"],
                        "timestamp": r["timestamp"],
                        "rank": r["rank"]
                    }
                    for r in rows
                ]
            except Exception:
                # Fallback to LIKE search
                like_term = f"%{clean_query}%"
                cursor = conn.execute(
                    "SELECT id, session_id, role, content, timestamp FROM messages WHERE content LIKE ? ORDER BY id DESC LIMIT ?",
                    (like_term, limit)
                )
                rows = cursor.fetchall()
                return [
                    {
                        "id": r["id"],
                        "session_id": r["session_id"],
                        "role": r["role"],
                        "content": clean_session_references(r["content"]),
                        "snippet": r["content"][:100],
                        "timestamp": r["timestamp"],
                        "rank": 0.0
                    }
                    for r in rows
                ]

    async def search_messages_fts(self, query: str, session_id: str | None = None, limit: int = 15) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(self._search_messages_fts_sync, query, session_id, limit)

# Singleton Repository Instance
memory_repository = MemoryRepository()
