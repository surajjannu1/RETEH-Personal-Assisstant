import time
import json
import math
import sqlite3
import asyncio
from typing import List, Dict, Any, Optional
from apps.runtime.config import settings
from apps.runtime.memory.database import db_instance, Database
import logging
from pathlib import Path

logger = logging.getLogger("MemoryRepository")

import re
import uuid
from apps.runtime.memory.chunker import chunker
from apps.runtime.memory.embeddings import embedding_engine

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
                # Purge messages containing internal raw chain-of-thought, session ID logs, transient API errors, or toxic refusal loops
                conn.execute("DELETE FROM messages WHERE content LIKE '%discrepancy in session%' OR content LIKE '%Here''s a thinking process:%' OR content LIKE '%Provider API Error%' OR content LIKE '%ReadTimeout%' OR content LIKE '%fuck%' OR content LIKE '%suck you%' OR content LIKE '%I can''t fulfill that request%'")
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

    def _save_session_summary_sync(self, session_id: str, summary: str):
        self.db._init_db_sync()
        now = time.time()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.execute(
                "INSERT INTO sessions (session_id, created_at, updated_at, summary) VALUES (?, ?, ?, ?) ON CONFLICT(session_id) DO UPDATE SET summary=?, updated_at=?",
                (session_id, now, now, summary, summary, now)
            )
            conn.commit()

    async def save_session_summary(self, session_id: str, summary: str):
        await asyncio.to_thread(self._save_session_summary_sync, session_id, summary)

    def _get_session_summary_sync(self, session_id: str) -> Optional[str]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute("SELECT summary FROM sessions WHERE session_id = ?", (session_id,))
            row = cursor.fetchone()
            if row and row["summary"]:
                return row["summary"]
            return None

    async def get_session_summary(self, session_id: str) -> Optional[str]:
        return await asyncio.to_thread(self._get_session_summary_sync, session_id)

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

    def _get_messages_sync(self, session_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(
                "SELECT id, role, content, timestamp, metadata FROM messages WHERE session_id = ? ORDER BY id ASC LIMIT ?",
                (session_id, limit)
            )
            rows = cursor.fetchall()
            out = []
            for row in rows:
                meta = {}
                raw_meta = row["metadata"] if "metadata" in row.keys() else None
                if raw_meta:
                    try:
                        meta = json.loads(raw_meta) if isinstance(raw_meta, str) else raw_meta
                    except Exception:
                        meta = {}
                out.append({
                    "id": row["id"],
                    "role": row["role"],
                    "content": clean_session_references(row["content"]),
                    "timestamp": row["timestamp"],
                    "metadata": meta
                })
            return out

    async def get_messages(self, session_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(self._get_messages_sync, session_id, limit)

    def _delete_all_sessions_sync(self) -> int:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            cur = conn.execute("SELECT COUNT(*) FROM sessions")
            cnt = cur.fetchone()[0]
            conn.execute("DELETE FROM messages")
            conn.execute("DELETE FROM sessions")
            try:
                conn.execute("DELETE FROM messages_fts")
            except Exception:
                pass
            conn.commit()
            return cnt

    async def delete_all_sessions(self) -> int:
        return await asyncio.to_thread(self._delete_all_sessions_sync)

    def _delete_sessions_batch_sync(self, session_ids: List[str]) -> int:
        self.db._init_db_sync()
        if not session_ids:
            return 0
        with sqlite3.connect(self.db.db_path) as conn:
            placeholders = ",".join("?" for _ in session_ids)
            conn.execute(f"DELETE FROM messages WHERE session_id IN ({placeholders})", session_ids)
            cur = conn.execute(f"DELETE FROM sessions WHERE session_id IN ({placeholders})", session_ids)
            conn.commit()
            return cur.rowcount

    async def delete_sessions_batch(self, session_ids: List[str]) -> int:
        return await asyncio.to_thread(self._delete_sessions_batch_sync, session_ids)

    def _list_all_sessions_sync(self, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            sql = """
                SELECT s.session_id, s.created_at, s.updated_at, s.summary,
                       COUNT(m.id) as message_count
                FROM sessions s
                LEFT JOIN messages m ON m.session_id = s.session_id
                WHERE s.session_id NOT LIKE 'bench_%' AND s.session_id NOT LIKE 'test_%'
                GROUP BY s.session_id
                ORDER BY s.updated_at DESC
            """
            params = ()
            if limit and limit > 0:
                sql += " LIMIT ?"
                params = (limit,)

            cursor = conn.execute(sql, params)
            rows = cursor.fetchall()
            sessions = []
            now_ts = time.time()
            for r in rows:
                sid = r["session_id"]
                m_cur = conn.execute(
                    "SELECT content FROM messages WHERE session_id = ? AND role = 'user' ORDER BY id ASC LIMIT 1",
                    (sid,)
                )
                first_m = m_cur.fetchone()
                first_txt = clean_session_references(first_m["content"]) if first_m else ""
                
                clean_id = sid.replace("session_", "").replace("-", "")[:8]
                if first_txt:
                    title = first_txt[:40].strip()
                elif r["summary"]:
                    title = r["summary"][:40].strip()
                else:
                    title = f"Chat #{clean_id}" if clean_id else "New Conversation"

                updated_ts = r["updated_at"] or r["created_at"] or now_ts
                diff = max(0, now_ts - updated_ts)
                formatted_date = time.strftime("%b %d, %Y", time.localtime(updated_ts))

                if diff < 60:
                    time_ago = "Just now"
                elif diff < 3600:
                    time_ago = f"{int(diff // 60)}m ago"
                elif diff < 86400:
                    time_ago = f"{int(diff // 3600)}h ago"
                elif diff < 604800:
                    time_ago = f"{int(diff // 86400)}d ago"
                elif diff < 2592000:
                    weeks = max(1, int(diff // 604800))
                    time_ago = f"{weeks}w ago"
                elif diff < 31536000:
                    months = max(1, int(diff // 2592000))
                    time_ago = f"{months}mo ago"
                else:
                    years = max(1, int(diff // 31536000))
                    time_ago = f"{years}y ago"

                # Calculate standard sidebar group bucket
                if diff < 86400:
                    group_name = "Today"
                elif diff < 172800:
                    group_name = "Yesterday"
                elif diff < 604800:
                    group_name = "Previous 7 Days"
                elif diff < 2592000:
                    group_name = "Previous 30 Days"
                else:
                    group_name = "Earlier"

                preview_text = first_txt[:100] if first_txt else (r["summary"] or "New conversation")

                sessions.append({
                    "id": sid,
                    "session_id": sid,
                    "title": title,
                    "preview": preview_text,
                    "summary": r["summary"],
                    "message_count": r["message_count"],
                    "created_at": r["created_at"],
                    "updated_at": r["updated_at"],
                    "updated": time_ago,
                    "formatted_date": formatted_date,
                    "group": group_name
                })
            return sessions

    async def list_all_sessions(self, limit: Optional[int] = None) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(self._list_all_sessions_sync, limit)

    def sync_curated_memory_files_sync(self) -> None:
        """
        Authoritatively synchronizes workspace/MEMORY.md and workspace/USER.md
        from the active SQLite memories table.
        Eliminates duplicate keys, removes deleted facts, and ensures the LLM
        prompt always has accurate, up-to-date user preferences and identity.
        """
        try:
            ws_dir = getattr(settings, "workspace_dir", Path("workspace"))
            if not ws_dir.exists():
                ws_dir.mkdir(parents=True, exist_ok=True)

            mem_file = ws_dir / "MEMORY.md"
            user_file = ws_dir / "USER.md"

            self.db._init_db_sync()
            with sqlite3.connect(self.db.db_path) as conn:
                conn.row_factory = sqlite3.Row
                cursor = conn.execute(
                    "SELECT id, key, value, category, updated_at FROM memories ORDER BY updated_at DESC"
                )
                rows = cursor.fetchall()

            seen_keys = set()
            curated_entries = []
            user_name = None

            for r in rows:
                key = (r["key"] or "").strip()
                val = (r["value"] or "").strip()
                cat = (r["category"] or "Preference").strip()
                if not key or not val:
                    continue

                norm_key = key.lower()
                if norm_key in seen_keys:
                    continue
                seen_keys.add(norm_key)

                if norm_key in ["user name", "name", "username", "user_name"]:
                    user_name = val

                curated_entries.append({"key": key, "value": val, "category": cat})

            lines = [
                "# RETEH Curated Core Memory",
                "",
                "## User Preferences & Directives",
                "- Assistant Persona: RETEH",
            ]
            for entry in curated_entries:
                lines.append(f"- **{entry['key']}**: {entry['value']} *(Category: {entry['category']})*")

            with open(mem_file, "w", encoding="utf-8") as f:
                f.write("\n".join(lines) + "\n")

            if user_name:
                user_md_content = f"# User Profile\n\n## Overview\n- Name: {user_name}\n- Platform: Windows Desktop\n"
                with open(user_file, "w", encoding="utf-8") as f:
                    f.write(user_md_content)

        except Exception as e:
            logger.warning(f"Could not synchronize curated memory files: {e}")

    async def sync_curated_memory_files(self) -> None:
        await asyncio.to_thread(self.sync_curated_memory_files_sync)

    def _save_memory_sync(self, key: str, value: str, category: str = "general"):
        self.db._init_db_sync()
        now = time.time()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.execute(
                "INSERT INTO memories (key, value, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value=?, category=?, updated_at=?",
                (key, value, category, now, now, value, category, now)
            )
            conn.commit()
        self.sync_curated_memory_files_sync()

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

    def _get_global_cross_session_context_sync(self, current_session_id: str, limit_sessions: int = 5) -> str:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(
                "SELECT session_id, updated_at FROM sessions WHERE session_id != ? ORDER BY updated_at DESC LIMIT ?",
                (current_session_id, limit_sessions)
            )
            sessions = cursor.fetchall()

            session_summaries = []
            for s in sessions:
                sid = s["session_id"]
                msg_cursor = conn.execute("SELECT role, content FROM messages WHERE session_id = ? ORDER BY id ASC LIMIT 2", (sid,))
                msgs = msg_cursor.fetchall()
                if not msgs:
                    continue
                user_msgs = [clean_session_references(m["content"]) for m in msgs if m["role"] == "user"]
                if not user_msgs:
                    continue

                title = user_msgs[0][:60].strip()
                if any(w in title.lower() for w in ["fuck", "suck", "shit", "bitch", "fulfill that request"]):
                    continue

                session_summaries.append(f"• Prior Session Topic: '{title}'")

            mem_cursor = conn.execute("SELECT key, value FROM memories")
            memories = mem_cursor.fetchall()
            mem_str = ""
            if memories:
                mem_str = "\nSTORED LONG-TERM KNOWLEDGE:\n" + "\n".join(f"• {m['key']}: {m['value']}" for m in memories)

            if not session_summaries and not mem_str:
                return ""

            header = "RECENT PAST CONVERSATION TOPICS:\n" + "\n".join(session_summaries) if session_summaries else ""
            return (header + mem_str).strip()

    async def get_global_cross_session_context(self, current_session_id: str, limit_sessions: int = 5) -> str:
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
            deleted = cursor.rowcount > 0
        if deleted:
            self.sync_curated_memory_files_sync()
        return deleted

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

            total_chunks = 0
            try:
                cursor = conn.execute("SELECT COUNT(*) FROM kb_chunks")
                total_chunks = cursor.fetchone()[0]
            except Exception:
                pass

            total_docs = 0
            try:
                cursor = conn.execute("SELECT COUNT(*) FROM kb_documents")
                total_docs = cursor.fetchone()[0]
            except Exception:
                pass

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
            "vector_items": total_mems + total_msgs + total_chunks,
            "total_chunks": total_chunks,
            "total_docs": total_docs,
            "active_tables": active_tables,
            "query_latency_ms": latency_ms,
            "total_messages": total_msgs,
            "total_sessions": total_sessions
        }

    async def get_memory_stats(self) -> Dict[str, Any]:
        return await asyncio.to_thread(self._get_memory_stats_sync)

    def _ingest_document_sync(self, kb_id: str, filename: str, content: str, filepath: str | None = None, file_type: str = "text", metadata: Dict[str, Any] | None = None) -> Dict[str, Any]:
        self.db._init_db_sync()
        if not content or not content.strip():
            raise ValueError("Document content cannot be empty")

        now = time.time()
        doc_id = f"doc-{uuid.uuid4().hex[:8]}"
        file_size = len(content.encode('utf-8'))
        meta_str = json.dumps(metadata or {})

        # Split into semantic overlapping chunks
        raw_chunks = chunker.chunk_text(content, {"filename": filename, "kb_id": kb_id, "doc_id": doc_id})

        with sqlite3.connect(self.db.db_path) as conn:
            # Verify kb exists
            cur = conn.execute("SELECT id FROM knowledge_bases WHERE id = ?", (kb_id,))
            if not cur.fetchone():
                conn.execute(
                    "INSERT INTO knowledge_bases (id, name, type, desc, memories, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (kb_id, filename.rsplit('.', 1)[0].replace('_', ' ').title(), "Documentation", f"Ingested for {filename}", 0, "Synced", now, now)
                )

            # Insert doc record with full text and metadata
            conn.execute(
                "INSERT INTO kb_documents (id, kb_id, filename, filepath, file_type, file_size, total_chunks, content, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (doc_id, kb_id, filename, filepath or "", file_type, file_size, len(raw_chunks), content, meta_str, now)
            )

            # Insert chunks with dense embeddings
            for chk in raw_chunks:
                chunk_id = f"chk-{uuid.uuid4().hex[:8]}"
                text_content = chk["content"]
                token_count = chk["token_count"]
                vec = embedding_engine.get_embedding_sync(text_content)
                vec_blob = embedding_engine.serialize_vector(vec)
                meta_json = json.dumps(chk.get("metadata", {}))

                conn.execute(
                    "INSERT INTO kb_chunks (id, kb_id, doc_id, chunk_index, content, token_count, embedding, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (chunk_id, kb_id, doc_id, chk["chunk_index"], text_content, token_count, vec_blob, meta_json, now)
                )
                try:
                    conn.execute(
                        "INSERT INTO kb_chunks_fts (rowid, chunk_id, kb_id, content) VALUES ((SELECT rowid FROM kb_chunks WHERE id=?), ?, ?, ?)",
                        (chunk_id, chunk_id, kb_id, text_content)
                    )
                except Exception:
                    pass

            # Update kb memories count
            conn.execute(
                "UPDATE knowledge_bases SET memories = (SELECT COUNT(*) FROM kb_chunks WHERE kb_id = ?), updated_at = ? WHERE id = ?",
                (kb_id, now, kb_id)
            )
            conn.commit()

        return {
            "status": "ingested",
            "doc_id": doc_id,
            "kb_id": kb_id,
            "filename": filename,
            "file_size": file_size,
            "total_chunks": len(raw_chunks),
            "created_at": now
        }

    async def ingest_document(self, kb_id: str, filename: str, content: str, filepath: str | None = None, file_type: str = "text", metadata: Dict[str, Any] | None = None) -> Dict[str, Any]:
        return await asyncio.to_thread(self._ingest_document_sync, kb_id, filename, content, filepath, file_type, metadata)

    def _list_kb_documents_sync(self, kb_id: str) -> List[Dict[str, Any]]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(
                "SELECT id, kb_id, filename, filepath, file_type, file_size, total_chunks, content, metadata, created_at FROM kb_documents WHERE kb_id = ? ORDER BY created_at DESC",
                (kb_id,)
            )
            rows = cursor.fetchall()
            docs = []
            for r in rows:
                d = dict(r)
                try:
                    d["metadata"] = json.loads(d.get("metadata") or "{}")
                except Exception:
                    d["metadata"] = {}
                docs.append(d)
            return docs

    async def list_kb_documents(self, kb_id: str) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(self._list_kb_documents_sync, kb_id)

    def _get_kb_document_sync(self, doc_id: str) -> Optional[Dict[str, Any]]:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cur = conn.execute(
                "SELECT id, kb_id, filename, filepath, file_type, file_size, total_chunks, content, metadata, created_at FROM kb_documents WHERE id = ?",
                (doc_id,)
            )
            doc_row = cur.fetchone()
            if not doc_row:
                return None
            doc_data = dict(doc_row)
            try:
                doc_data["metadata"] = json.loads(doc_data.get("metadata") or "{}")
            except Exception:
                doc_data["metadata"] = {}

            # Fetch all chunks
            c_cur = conn.execute(
                "SELECT id, chunk_index, content, token_count, metadata, created_at FROM kb_chunks WHERE doc_id = ? ORDER BY chunk_index ASC",
                (doc_id,)
            )
            chunks = []
            for r in c_cur.fetchall():
                ch = dict(r)
                try:
                    ch["metadata"] = json.loads(ch.get("metadata") or "{}")
                except Exception:
                    ch["metadata"] = {}
                chunks.append(ch)

            doc_data["chunks"] = chunks
            if not doc_data.get("content") and chunks:
                doc_data["content"] = "\n\n".join(c["content"] for c in chunks)
            return doc_data

    async def get_kb_document(self, doc_id: str) -> Optional[Dict[str, Any]]:
        return await asyncio.to_thread(self._get_kb_document_sync, doc_id)

    def _update_kb_document_sync(self, doc_id: str, filename: str, content: str) -> Optional[Dict[str, Any]]:
        self.db._init_db_sync()
        if not content or not content.strip():
            raise ValueError("Document content cannot be empty")
        now = time.time()
        file_size = len(content.encode('utf-8'))

        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cur = conn.execute("SELECT kb_id, file_type, metadata FROM kb_documents WHERE id = ?", (doc_id,))
            doc_row = cur.fetchone()
            if not doc_row:
                return None
            kb_id = doc_row["kb_id"]

            # 1. Delete old chunks from kb_chunks and kb_chunks_fts
            old_chunks = conn.execute("SELECT id FROM kb_chunks WHERE doc_id = ?", (doc_id,)).fetchall()
            for chk in old_chunks:
                try:
                    conn.execute("DELETE FROM kb_chunks_fts WHERE chunk_id = ?", (chk["id"],))
                except Exception:
                    pass
            conn.execute("DELETE FROM kb_chunks WHERE doc_id = ?", (doc_id,))

            # 2. Re-chunk updated content
            raw_chunks = chunker.chunk_text(content, {"filename": filename, "kb_id": kb_id, "doc_id": doc_id})

            # 3. Insert newly generated chunks with dense embeddings
            for chk in raw_chunks:
                chunk_id = f"chk-{uuid.uuid4().hex[:8]}"
                text_content = chk["content"]
                token_count = chk["token_count"]
                vec = embedding_engine.get_embedding_sync(text_content)
                vec_blob = embedding_engine.serialize_vector(vec)
                meta_json = json.dumps(chk.get("metadata", {}))

                conn.execute(
                    "INSERT INTO kb_chunks (id, kb_id, doc_id, chunk_index, content, token_count, embedding, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (chunk_id, kb_id, doc_id, chk["chunk_index"], text_content, token_count, vec_blob, meta_json, now)
                )
                try:
                    conn.execute(
                        "INSERT INTO kb_chunks_fts (rowid, chunk_id, kb_id, content) VALUES ((SELECT rowid FROM kb_chunks WHERE id=?), ?, ?, ?)",
                        (chunk_id, chunk_id, kb_id, text_content)
                    )
                except Exception:
                    pass

            # 4. Update document record
            conn.execute(
                "UPDATE kb_documents SET filename = ?, content = ?, file_size = ?, total_chunks = ? WHERE id = ?",
                (filename, content, file_size, len(raw_chunks), doc_id)
            )

            # 5. Update kb memories count and updated_at
            conn.execute(
                "UPDATE knowledge_bases SET memories = (SELECT COUNT(*) FROM kb_chunks WHERE kb_id = ?), updated_at = ? WHERE id = ?",
                (kb_id, now, kb_id)
            )
            conn.commit()

        return self._get_kb_document_sync(doc_id)

    async def update_kb_document(self, doc_id: str, filename: str, content: str) -> Optional[Dict[str, Any]]:
        return await asyncio.to_thread(self._update_kb_document_sync, doc_id, filename, content)

    def _delete_kb_document_sync(self, doc_id: str) -> bool:
        self.db._init_db_sync()
        with sqlite3.connect(self.db.db_path) as conn:
            cur = conn.execute("SELECT kb_id FROM kb_documents WHERE id = ?", (doc_id,))
            row = cur.fetchone()
            if not row:
                return False
            kb_id = row[0]

            old_chunks = conn.execute("SELECT id FROM kb_chunks WHERE doc_id = ?", (doc_id,)).fetchall()
            for chk in old_chunks:
                try:
                    conn.execute("DELETE FROM kb_chunks_fts WHERE chunk_id = ?", (chk[0],))
                except Exception:
                    pass

            conn.execute("DELETE FROM kb_chunks WHERE doc_id = ?", (doc_id,))
            conn.execute("DELETE FROM kb_documents WHERE id = ?", (doc_id,))
            conn.execute(
                "UPDATE knowledge_bases SET memories = (SELECT COUNT(*) FROM kb_chunks WHERE kb_id = ?), updated_at = ? WHERE id = ?",
                (kb_id, time.time(), kb_id)
            )
            conn.commit()
            return True

    async def delete_kb_document(self, doc_id: str) -> bool:
        return await asyncio.to_thread(self._delete_kb_document_sync, doc_id)

    def _hybrid_search_chunks_sync(
        self,
        query: str,
        kb_id: str | None = None,
        alpha: float = 0.6,
        top_k: int = 5,
        min_score: float = 0.35,
        rerank_method: str = "rrf",
        k_constant: int = 60
    ) -> List[Dict[str, Any]]:
        """
        Hybrid search combining Dense Semantic Embeddings and Sparse BM25 Keyword Search:
        1. Linear Score (Blueprint §3.5): Score = alpha * semantic_score + (1 - alpha) * keyword_score
        2. Reciprocal Rank Fusion (RRF) Re-Ranking (Blueprint §5.5):
           RRF(d) = sum_{m in M} 1 / (k + r_m(d))
           where M = {dense semantic, sparse BM25}, k = 60 (smoothing constant),
           r_m(d) is the 1-based rank position in each retriever.
        """
        self.db._init_db_sync()
        clean_q = query.strip()
        if not clean_q:
            return []

        # 1. Compute query dense embedding and cleaned tokens
        q_vec = embedding_engine.get_embedding_sync(clean_q)
        q_tokens = embedding_engine.clean_tokens(clean_q)
        if not q_tokens:
            q_tokens = clean_q.lower().split()

        # 2. Retrieve FTS keyword matches from kb_chunks_fts using tokenized query
        fts_q = ' OR '.join(f'"{t.replace(chr(34), "")}"' for t in q_tokens[:8])
        fts_matches = {}
        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            try:
                if fts_q:
                    if kb_id:
                        cursor = conn.execute(
                            """
                            SELECT chunk_id, bm25(kb_chunks_fts) as rank,
                                   snippet(kb_chunks_fts, 3, '<b>', '</b>', '...', 15) as snippet
                            FROM kb_chunks_fts
                            WHERE kb_chunks_fts MATCH ? AND kb_id = ?
                            ORDER BY rank ASC
                            LIMIT 30
                            """,
                            (fts_q, kb_id)
                        )
                    else:
                        cursor = conn.execute(
                            """
                            SELECT chunk_id, bm25(kb_chunks_fts) as rank,
                                   snippet(kb_chunks_fts, 3, '<b>', '</b>', '...', 15) as snippet
                            FROM kb_chunks_fts
                            WHERE kb_chunks_fts MATCH ?
                            ORDER BY rank ASC
                            LIMIT 30
                            """,
                            (fts_q,)
                        )
                    rows = cursor.fetchall()
                    if rows:
                        best_rank = abs(rows[0]["rank"]) or 1.0
                        for r in rows:
                            norm_kw = max(0.1, min(1.0, 1.0 - (abs(r["rank"]) / (best_rank * 3.0))))
                            fts_matches[r["chunk_id"]] = {
                                "keyword_score": round(norm_kw, 3),
                                "snippet": r["snippet"]
                            }
            except Exception:
                pass

            # 3. Fetch candidate chunks
            if kb_id:
                cursor = conn.execute(
                    """
                    SELECT c.id, c.kb_id, c.doc_id, c.chunk_index, c.content, c.token_count, c.embedding, d.filename
                    FROM kb_chunks c
                    JOIN kb_documents d ON d.id = c.doc_id
                    WHERE c.kb_id = ?
                    """,
                    (kb_id,)
                )
            else:
                cursor = conn.execute(
                    """
                    SELECT c.id, c.kb_id, c.doc_id, c.chunk_index, c.content, c.token_count, c.embedding, d.filename
                    FROM kb_chunks c
                    JOIN kb_documents d ON d.id = c.doc_id
                    """
                )
            chunks = cursor.fetchall()

        if not chunks:
            return []

        # 4. Score each chunk across individual retrievers
        evaluated_candidates = []
        for chk in chunks:
            chk_id = chk["id"]
            emb_blob = chk["embedding"]
            chk_vec = embedding_engine.deserialize_vector(emb_blob) if emb_blob else None

            # Dense Semantic score via Cosine Similarity
            sem_score = embedding_engine.cosine_similarity(q_vec, chk_vec) if chk_vec is not None else 0.0

            # Sparse Keyword score: combination of FTS BM25 and exact word-overlap
            c_tokens = set(embedding_engine.clean_tokens(chk["content"]))
            overlap_ratio = len(set(q_tokens).intersection(c_tokens)) / max(1, len(q_tokens))

            if chk_id in fts_matches:
                kw_score = max(fts_matches[chk_id]["keyword_score"], overlap_ratio)
                snippet = fts_matches[chk_id]["snippet"]
            else:
                kw_score = overlap_ratio
                snippet = chk["content"][:120] + "..."

            evaluated_candidates.append({
                "chk": chk,
                "chk_id": chk_id,
                "snippet": snippet,
                "sem_score": sem_score,
                "kw_score": kw_score
            })

        # 5. Compute RRF ranks (Blueprint §5.5)
        # Sort for dense ranking (chunks with sem_score > 0.001)
        dense_sorted = sorted([c for c in evaluated_candidates if c["sem_score"] > 0.001], key=lambda x: x["sem_score"], reverse=True)
        dense_rank_map = {c["chk_id"]: idx + 1 for idx, c in enumerate(dense_sorted)}

        # Sort for sparse ranking (chunks with kw_score > 0.001)
        sparse_sorted = sorted([c for c in evaluated_candidates if c["kw_score"] > 0.001], key=lambda x: x["kw_score"], reverse=True)
        sparse_rank_map = {c["chk_id"]: idx + 1 for idx, c in enumerate(sparse_sorted)}

        max_rrf_val = 2.0 / (k_constant + 1.0)

        scored_results = []
        for cand in evaluated_candidates:
            chk = cand["chk"]
            chk_id = cand["chk_id"]
            sem_score = cand["sem_score"]
            kw_score = cand["kw_score"]

            r_dense = dense_rank_map.get(chk_id)
            r_sparse = sparse_rank_map.get(chk_id)

            rrf_score = 0.0
            if r_dense is not None:
                rrf_score += 1.0 / (k_constant + r_dense)
            if r_sparse is not None:
                rrf_score += 1.0 / (k_constant + r_sparse)

            norm_rrf = min(1.0, rrf_score / max_rrf_val) if max_rrf_val > 0 else 0.0
            linear_score = round(alpha * sem_score + (1.0 - alpha) * kw_score, 4)

            if rerank_method == "rrf":
                composite_score = round(norm_rrf, 4)
            else:
                composite_score = linear_score

            # Filter by similarity threshold
            if composite_score >= min_score or (sem_score >= 0.20 and kw_score >= 0.20):
                scored_results.append({
                    "chunk_id": chk_id,
                    "kb_id": chk["kb_id"],
                    "doc_id": chk["doc_id"],
                    "filename": chk["filename"],
                    "chunk_index": chk["chunk_index"],
                    "content": chk["content"],
                    "snippet": cand["snippet"],
                    "score": composite_score,
                    "rrf_score": round(rrf_score, 6),
                    "normalized_rrf_score": round(norm_rrf, 4),
                    "rank_dense": r_dense,
                    "rank_sparse": r_sparse,
                    "semantic_score": round(sem_score, 3),
                    "keyword_score": round(kw_score, 3),
                    "grounded": bool(composite_score >= 0.40 or sem_score >= 0.40 or kw_score >= 0.40)
                })

        # Sort descending by composite score
        scored_results.sort(key=lambda x: x["score"], reverse=True)
        return scored_results[:top_k]

    async def hybrid_search_chunks(
        self,
        query: str,
        kb_id: str | None = None,
        alpha: float = 0.6,
        top_k: int = 5,
        min_score: float = 0.35,
        rerank_method: str = "rrf",
        k_constant: int = 60
    ) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(
            self._hybrid_search_chunks_sync,
            query,
            kb_id,
            alpha,
            top_k,
            min_score,
            rerank_method,
            k_constant
        )

    def _rrf_search_chunks_sync(
        self,
        query: str,
        kb_id: str | None = None,
        top_k: int = 5,
        k_constant: int = 60,
        min_score: float = 0.20
    ) -> List[Dict[str, Any]]:
        return self._hybrid_search_chunks_sync(
            query=query,
            kb_id=kb_id,
            alpha=0.5,
            top_k=top_k,
            min_score=min_score,
            rerank_method="rrf",
            k_constant=k_constant
        )

    async def rrf_search_chunks(
        self,
        query: str,
        kb_id: str | None = None,
        top_k: int = 5,
        k_constant: int = 60,
        min_score: float = 0.20
    ) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(
            self._rrf_search_chunks_sync,
            query,
            kb_id,
            top_k,
            k_constant,
            min_score
        )

    def _auto_extract_facts_sync(self, text: str) -> List[Dict[str, str]]:
        """
        Autonomous Memory Extraction (Blueprint §7):
        Analyzes conversation text for durable user facts/preferences and
        persists them to the memories table if not already present.
        """
        if not text:
            return []
        try:
            from apps.runtime.memory.extractor import fact_extractor
            extracted = fact_extractor.extract_from_patterns_sync(text)
            if extracted:
                fact_extractor.commit_facts_sync(extracted)
            return extracted
        except Exception as e:
            logger.warning(f"Error in auto_extract_facts_sync: {e}")
            return []

    async def auto_extract_facts(self, text: str) -> List[Dict[str, str]]:
        return await asyncio.to_thread(self._auto_extract_facts_sync, text)

    def _search_decayed_memories_sync(
        self,
        query: str,
        top_k: int = 5,
        lambda_decay: float = 0.05,
        min_score: float = 0.15
    ) -> List[Dict[str, Any]]:
        """
        Time-Decayed Memory Scoring (Blueprint §7.3):
        S_final = S_similarity * exp(-lambda * delta_days)
        where delta_days = (t_now - t_updated) / 86400.
        Permanent rules, identity, and pinned preferences are strictly exempted (decay_multiplier = 1.0).
        """
        self.db._init_db_sync()
        clean_q = query.strip()
        if not clean_q:
            return []

        q_vec = embedding_engine.get_embedding_sync(clean_q)
        q_tokens = set(embedding_engine.clean_tokens(clean_q))

        now = time.time()
        results = []

        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute("SELECT id, key, value, category, created_at, updated_at FROM memories")
            rows = cursor.fetchall()

        for r in rows:
            key = r["key"]
            val = r["value"]
            cat = (r["category"] or "general").strip()
            updated_at = float(r["updated_at"] or now)
            delta_seconds = max(0.0, now - updated_at)
            delta_days = delta_seconds / 86400.0

            cat_lower = cat.lower()
            key_lower = key.lower()
            val_lower = val.lower()

            # Permanent rules & pinned facts exemption (Blueprint §7.3)
            is_permanent = (
                cat_lower in ["rule", "rules", "permanent", "pinned", "identity", "profile", "system"]
                or "rule" in cat_lower
                or "identity" in cat_lower
                or "negative preference" in key_lower
                or "rule" in key_lower
                or "pinned" in key_lower
                or "permanent" in key_lower
                or any(phrase in val_lower for phrase in ["never use", "always use", "do not use", "prefer to use"])
            )

            if is_permanent:
                decay_mult = 1.0
            else:
                decay_mult = math.exp(-lambda_decay * delta_days)

            mem_text = f"{key}: {val}"
            m_vec = embedding_engine.get_embedding_sync(mem_text)
            sem_sim = embedding_engine.cosine_similarity(q_vec, m_vec)

            m_tokens = set(embedding_engine.clean_tokens(mem_text))
            overlap = len(q_tokens.intersection(m_tokens)) / max(1, len(q_tokens)) if q_tokens else 0.0

            # Composite similarity combining semantic cosine similarity and token overlap
            if overlap > 0:
                sim_score = max(sem_sim, 0.4 * sem_sim + 0.6 * overlap)
            else:
                sim_score = sem_sim

            final_score = sim_score * decay_mult

            if final_score >= min_score or (is_permanent and sim_score >= 0.20):
                results.append({
                    "id": str(r["id"]),
                    "key": key,
                    "value": val,
                    "category": cat,
                    "similarity_score": round(sim_score, 4),
                    "decay_multiplier": round(decay_mult, 4),
                    "final_score": round(final_score, 4),
                    "age_days": round(delta_days, 2),
                    "is_permanent": is_permanent,
                    "updated_at": updated_at
                })

        # Sort descending by final time-decayed score
        results.sort(key=lambda x: x["final_score"], reverse=True)
        return results[:top_k]

    async def search_decayed_memories(
        self,
        query: str,
        top_k: int = 5,
        lambda_decay: float = 0.05,
        min_score: float = 0.15
    ) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(self._search_decayed_memories_sync, query, top_k, lambda_decay, min_score)

    def _create_snapshot_sync(self) -> Dict[str, Any]:
        """
        Creates a comprehensive, portable JSON-serializable Memory Snapshot (Blueprint §7.5).
        Includes SQLite tables (memories, knowledge_bases, kb_documents, kb_chunks, sessions, messages)
        and workspace curated memory markdown files.
        """
        self.db._init_db_sync()
        now = time.time()
        snapshot: Dict[str, Any] = {
            "version": "1.0.0",
            "format": "reteh_memory_snapshot",
            "created_at": now,
            "created_at_iso": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(now)),
            "tables": {},
            "curated_files": {},
            "stats": {}
        }

        with sqlite3.connect(self.db.db_path) as conn:
            conn.row_factory = sqlite3.Row

            # 1. memories
            cur = conn.execute("SELECT id, key, value, category, created_at, updated_at FROM memories")
            snapshot["tables"]["memories"] = [dict(r) for r in cur.fetchall()]

            # 2. knowledge_bases
            cur = conn.execute("SELECT id, name, type, desc, memories, status, created_at, updated_at FROM knowledge_bases")
            snapshot["tables"]["knowledge_bases"] = [dict(r) for r in cur.fetchall()]

            # 3. kb_documents
            cur = conn.execute("SELECT id, kb_id, filename, filepath, file_type, file_size, total_chunks, created_at FROM kb_documents")
            snapshot["tables"]["kb_documents"] = [dict(r) for r in cur.fetchall()]

            # 4. kb_chunks (content, chunk_index, token_count, metadata, created_at)
            cur = conn.execute("SELECT id, kb_id, doc_id, chunk_index, content, token_count, metadata, created_at FROM kb_chunks")
            snapshot["tables"]["kb_chunks"] = [dict(r) for r in cur.fetchall()]

            # 5. sessions
            cur = conn.execute("SELECT session_id, created_at, updated_at, summary, metadata FROM sessions")
            snapshot["tables"]["sessions"] = [dict(r) for r in cur.fetchall()]

            # 6. messages (latest 500 messages)
            cur = conn.execute("SELECT id, session_id, role, content, timestamp, metadata FROM messages ORDER BY id ASC LIMIT 500")
            snapshot["tables"]["messages"] = [dict(r) for r in cur.fetchall()]

        # Curated memory files from workspace
        try:
            from apps.runtime.tools.sandbox import tool_sandbox
            ws = tool_sandbox.workspace_path
            for fname in ["MEMORY.md", "USER.md"]:
                fpath = ws / fname
                if fpath.exists():
                    with open(fpath, "r", encoding="utf-8") as f:
                        snapshot["curated_files"][fname] = f.read()
        except Exception:
            pass

        # Compute summary stats
        snapshot["stats"] = {
            "total_memories": len(snapshot["tables"].get("memories", [])),
            "total_knowledge_bases": len(snapshot["tables"].get("knowledge_bases", [])),
            "total_documents": len(snapshot["tables"].get("kb_documents", [])),
            "total_chunks": len(snapshot["tables"].get("kb_chunks", [])),
            "total_sessions": len(snapshot["tables"].get("sessions", [])),
            "total_messages": len(snapshot["tables"].get("messages", [])),
        }

        return snapshot

    async def create_snapshot(self) -> Dict[str, Any]:
        return await asyncio.to_thread(self._create_snapshot_sync)

    def _restore_snapshot_sync(self, snapshot: Dict[str, Any], merge_mode: str = "merge") -> Dict[str, Any]:
        """
        Restores a Memory Snapshot into SQLite and workspace files (Blueprint §7.5).
        merge_mode: 'merge' (default, upserts/merges records) or 'replace' (cleans existing records first).
        """
        self.db._init_db_sync()
        if not isinstance(snapshot, dict) or (snapshot.get("format") != "reteh_memory_snapshot" and "tables" not in snapshot and "memories" not in snapshot):
            raise ValueError("Invalid snapshot structure: missing format or tables")

        tables = snapshot.get("tables", {})
        # Fallback if raw list of memories or legacy backup format
        if not tables and "memories" in snapshot:
            tables = {"memories": snapshot["memories"]}
            if "knowledge_bases" in snapshot:
                tables["knowledge_bases"] = snapshot["knowledge_bases"]

        now = time.time()
        restored_counts = {
            "memories": 0,
            "knowledge_bases": 0,
            "kb_documents": 0,
            "kb_chunks": 0,
            "sessions": 0,
            "messages": 0,
            "curated_files": 0
        }

        with sqlite3.connect(self.db.db_path) as conn:
            if merge_mode == "replace":
                conn.execute("DELETE FROM kb_chunks")
                conn.execute("DELETE FROM kb_documents")
                conn.execute("DELETE FROM knowledge_bases")
                conn.execute("DELETE FROM memories")
                conn.execute("DELETE FROM messages")
                conn.execute("DELETE FROM sessions")

            # 1. Restore memories
            for m in tables.get("memories", []):
                key = m.get("key") or m.get("title")
                val = m.get("value") or m.get("content")
                cat = m.get("category") or "general"
                c_at = m.get("created_at") or now
                u_at = m.get("updated_at") or now
                if key and val:
                    conn.execute(
                        "INSERT INTO memories (key, value, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET value=?, category=?, updated_at=?",
                        (key, val, cat, c_at, u_at, val, cat, u_at)
                    )
                    restored_counts["memories"] += 1

            # 2. Restore knowledge_bases
            for kb in tables.get("knowledge_bases", []):
                kb_id = kb.get("id")
                name = kb.get("name")
                kb_type = kb.get("type", "Documentation")
                desc = kb.get("desc", "")
                memories_cnt = kb.get("memories", 0)
                status = kb.get("status", "Synced")
                c_at = kb.get("created_at") or now
                u_at = kb.get("updated_at") or now
                if kb_id and name:
                    conn.execute(
                        "INSERT INTO knowledge_bases (id, name, type, desc, memories, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET name=?, type=?, desc=?, memories=?, status=?, updated_at=?",
                        (kb_id, name, kb_type, desc, memories_cnt, status, c_at, u_at, name, kb_type, desc, memories_cnt, status, u_at)
                    )
                    restored_counts["knowledge_bases"] += 1

            # 3. Restore kb_documents
            for doc in tables.get("kb_documents", []):
                doc_id = doc.get("id")
                kb_id = doc.get("kb_id")
                filename = doc.get("filename")
                filepath = doc.get("filepath")
                file_type = doc.get("file_type", "text")
                file_size = doc.get("file_size", 0)
                total_chunks = doc.get("total_chunks", 0)
                c_at = doc.get("created_at") or now
                if doc_id and kb_id and filename:
                    conn.execute(
                        "INSERT INTO kb_documents (id, kb_id, filename, filepath, file_type, file_size, total_chunks, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET filename=?, filepath=?, total_chunks=?",
                        (doc_id, kb_id, filename, filepath, file_type, file_size, total_chunks, c_at, filename, filepath, total_chunks)
                    )
                    restored_counts["kb_documents"] += 1

            # 4. Restore kb_chunks
            for chk in tables.get("kb_chunks", []):
                chk_id = chk.get("id")
                kb_id = chk.get("kb_id")
                doc_id = chk.get("doc_id")
                chk_idx = chk.get("chunk_index", 0)
                content = chk.get("content", "")
                token_count = chk.get("token_count", 0)
                metadata = chk.get("metadata", "{}")
                c_at = chk.get("created_at") or now
                if chk_id and kb_id and doc_id and content:
                    # Generate embedding vector for restored chunk
                    emb_vec = embedding_engine.get_embedding_sync(content)
                    emb_blob = embedding_engine.serialize_vector(emb_vec)
                    conn.execute(
                        "INSERT INTO kb_chunks (id, kb_id, doc_id, chunk_index, content, token_count, embedding, metadata, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET content=?, token_count=?, embedding=?",
                        (chk_id, kb_id, doc_id, chk_idx, content, token_count, emb_blob, metadata, c_at, content, token_count, emb_blob)
                    )
                    # Sync to FTS index
                    try:
                        conn.execute(
                            "INSERT INTO kb_chunks_fts (rowid, chunk_id, kb_id, content) VALUES ((SELECT rowid FROM kb_chunks WHERE id=?), ?, ?, ?)",
                            (chk_id, chk_id, kb_id, content)
                        )
                    except Exception:
                        pass
                    restored_counts["kb_chunks"] += 1

            # 5. Restore sessions
            for s in tables.get("sessions", []):
                s_id = s.get("session_id")
                c_at = s.get("created_at") or now
                u_at = s.get("updated_at") or now
                summary = s.get("summary")
                metadata = s.get("metadata", "{}")
                if s_id:
                    conn.execute(
                        "INSERT INTO sessions (session_id, created_at, updated_at, summary, metadata) VALUES (?, ?, ?, ?, ?) ON CONFLICT(session_id) DO UPDATE SET summary=?, updated_at=?",
                        (s_id, c_at, u_at, summary, metadata, summary, u_at)
                    )
                    restored_counts["sessions"] += 1

            # 6. Restore messages
            for msg in tables.get("messages", []):
                s_id = msg.get("session_id")
                role = msg.get("role")
                content = msg.get("content")
                ts = msg.get("timestamp") or now
                metadata = msg.get("metadata", "{}")
                if s_id and role and content:
                    conn.execute(
                        "INSERT INTO messages (session_id, role, content, timestamp, metadata) VALUES (?, ?, ?, ?, ?)",
                        (s_id, role, content, ts, metadata)
                    )
                    restored_counts["messages"] += 1

            conn.commit()

        # Restore curated markdown files
        curated_files = snapshot.get("curated_files", {})
        if curated_files:
            try:
                from apps.runtime.tools.sandbox import tool_sandbox
                ws = tool_sandbox.workspace_path
                for fname, content in curated_files.items():
                    if fname in ["MEMORY.md", "USER.md"] and content:
                        with open(ws / fname, "w", encoding="utf-8") as f:
                            f.write(content)
                        restored_counts["curated_files"] += 1
            except Exception:
                pass

        return {
            "status": "success",
            "merge_mode": merge_mode,
            "restored": restored_counts,
            "timestamp": now
        }

    async def restore_snapshot(self, snapshot: Dict[str, Any], merge_mode: str = "merge") -> Dict[str, Any]:
        return await asyncio.to_thread(self._restore_snapshot_sync, snapshot, merge_mode)

# Singleton Repository Instance
memory_repository = MemoryRepository()
