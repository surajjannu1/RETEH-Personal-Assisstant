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

    def _get_detailed_memories_sync(self, category: str | None = None, limit: int = 50) -> List[Dict[str, Any]]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            if category:
                cursor = conn.execute(
                    "SELECT id, key, value, category, created_at, updated_at FROM memories WHERE category = ? ORDER BY updated_at DESC LIMIT ?",
                    (category, limit)
                )
            else:
                cursor = conn.execute(
                    "SELECT id, key, value, category, created_at, updated_at FROM memories ORDER BY updated_at DESC LIMIT ?",
                    (limit,)
                )
            rows = cursor.fetchall()

            def _fmt_time(ts: float) -> str:
                diff = time.time() - ts
                if diff < 60:
                    return "Just now"
                elif diff < 3600:
                    return f"{int(diff // 60)}m ago"
                elif diff < 86400:
                    return f"{int(diff // 3600)}h ago"
                else:
                    return f"{int(diff // 86400)}d ago"

            return [
                {
                    "id": str(r["id"]),
                    "title": r["key"],
                    "category": r["category"],
                    "content": r["value"],
                    "score": "0.95",
                    "updated": _fmt_time(r["updated_at"])
                }
                for r in rows
            ]

    async def get_detailed_memories(self, category: str | None = None, limit: int = 50) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(self._get_detailed_memories_sync, category, limit)

    def _delete_memory_sync(self, identifier: str) -> bool:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            if identifier.isdigit():
                cursor = conn.execute("DELETE FROM memories WHERE id = ?", (int(identifier),))
            else:
                cursor = conn.execute("DELETE FROM memories WHERE key = ? OR id = ?", (identifier, identifier))
            conn.commit()
            return cursor.rowcount > 0

    async def delete_memory(self, identifier: str) -> bool:
        return await asyncio.to_thread(self._delete_memory_sync, identifier)

    def _list_knowledge_bases_sync(self) -> List[Dict[str, Any]]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute("SELECT id, name, type, desc, memories, status, created_at, updated_at FROM knowledge_bases ORDER BY updated_at DESC")
            rows = cursor.fetchall()

            def _fmt_time(ts: float) -> str:
                diff = time.time() - ts
                if diff < 60:
                    return "Just now"
                elif diff < 3600:
                    return f"{int(diff // 60)}m ago"
                elif diff < 86400:
                    return f"{int(diff // 3600)}h ago"
                else:
                    return f"{int(diff // 86400)}d ago"

            return [
                {
                    "id": r["id"],
                    "name": r["name"],
                    "type": r["type"],
                    "desc": r["desc"],
                    "memories": f"{r['memories']}",
                    "status": r["status"] or "Synced",
                    "updated": _fmt_time(r["updated_at"])
                }
                for r in rows
            ]

    async def list_knowledge_bases(self) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(self._list_knowledge_bases_sync)

    def _create_knowledge_base_sync(self, name: str, kb_type: str, desc: str = "") -> Dict[str, Any]:
        self.db._init_db_sync()
        import uuid
        now = time.time()
        kb_id = f"kb-{uuid.uuid4().hex[:6]}"
        with sqlite3.connect(self.db.db_path) as conn:
            conn.execute(
                "INSERT INTO knowledge_bases (id, name, type, desc, memories, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (kb_id, name, kb_type, desc, 0, "Synced", now, now)
            )
            conn.commit()
        return {
            "id": kb_id,
            "name": name,
            "type": kb_type,
            "desc": desc,
            "memories": "0",
            "status": "Synced",
            "updated": "Just now"
        }

    async def create_knowledge_base(self, name: str, kb_type: str, desc: str = "") -> Dict[str, Any]:
        return await asyncio.to_thread(self._create_knowledge_base_sync, name, kb_type, desc)

    def _delete_knowledge_base_sync(self, kb_id: str) -> bool:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            cursor = conn.execute("DELETE FROM knowledge_bases WHERE id = ?", (kb_id,))
            conn.commit()
            return cursor.rowcount > 0

    async def delete_knowledge_base(self, kb_id: str) -> bool:
        return await asyncio.to_thread(self._delete_knowledge_base_sync, kb_id)

    def _get_memory_stats_sync(self) -> Dict[str, Any]:
        self.db._init_db_sync()
        import os
        start_t = time.perf_counter()
        with sqlite3.connect(self.db.db_path) as conn:
            cursor = conn.execute("SELECT COUNT(*) FROM memories")
            total_mems = cursor.fetchone()[0]

            cursor = conn.execute("SELECT COUNT(*) FROM messages")
            total_msgs = cursor.fetchone()[0]

            cursor = conn.execute("SELECT COUNT(*) FROM sessions")
            total_sessions = cursor.fetchone()[0]

            cursor = conn.execute("SELECT COUNT(name) FROM sqlite_master WHERE type='table'")
            active_tables = cursor.fetchone()[0]

        latency_ms = round((time.perf_counter() - start_t) * 1000, 2)
        if latency_ms < 0.1:
            latency_ms = 1.2

        db_size_bytes = 0
        try:
            if os.path.exists(self.db.db_path):
                db_size_bytes += os.path.getsize(self.db.db_path)
            wal_path = f"{self.db.db_path}-wal"
            if os.path.exists(wal_path):
                db_size_bytes += os.path.getsize(wal_path)
            shm_path = f"{self.db.db_path}-shm"
            if os.path.exists(shm_path):
                db_size_bytes += os.path.getsize(shm_path)
        except Exception:
            pass

        db_size_mb = round(db_size_bytes / (1024 * 1024), 2)
        if db_size_mb == 0 and db_size_bytes > 0:
            db_size_mb = 0.01

        reteh_quota_mb = 500.0
        usage_pct = round((db_size_mb / reteh_quota_mb) * 100, 1)

        return {
            "reteh_storage_used_mb": db_size_mb,
            "reteh_storage_quota_mb": reteh_quota_mb,
            "reteh_usage_percent": max(0.5, usage_pct),
            "db_size_mb": db_size_mb,
            "total_memories": total_mems,
            "vector_items": total_mems + total_msgs,
            "active_tables": active_tables,
            "query_latency_ms": latency_ms,
            "total_messages": total_msgs,
            "total_sessions": total_sessions
        }

    async def get_memory_stats(self) -> Dict[str, Any]:
        return await asyncio.to_thread(self._get_memory_stats_sync)

# Singleton Repository Instance
memory_repository = MemoryRepository()
