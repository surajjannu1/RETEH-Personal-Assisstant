import sqlite3
import asyncio
import logging
import time
from pathlib import Path
from apps.runtime.config import settings

logger = logging.getLogger("Database")

class Database:
    """SQLite Database connection, WAL mode configuration, and FTS5 trigram search index manager"""

    def __init__(self, db_path: Path | str | None = None):
        if db_path is None:
            self.db_path = str(settings.base_dir / "mj_memory.db")
        else:
            self.db_path = str(db_path)

    def _init_db_sync(self):
        with sqlite3.connect(self.db_path) as db:
            # Enable WAL mode for high concurrency
            try:
                db.execute("PRAGMA journal_mode=WAL;")
                db.execute("PRAGMA synchronous=NORMAL;")
            except Exception as e:
                logger.debug(f"Could not set WAL pragma: {e}")

            db.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                session_id TEXT PRIMARY KEY,
                created_at REAL NOT NULL,
                updated_at REAL NOT NULL,
                summary TEXT,
                metadata TEXT
            );
            """)

            try:
                db.execute("ALTER TABLE sessions ADD COLUMN summary TEXT;")
            except Exception:
                pass

            db.execute("""
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                timestamp REAL NOT NULL,
                metadata TEXT,
                FOREIGN KEY (session_id) REFERENCES sessions (session_id)
            );
            """)

            db.execute("""
            CREATE TABLE IF NOT EXISTS memories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                key TEXT UNIQUE NOT NULL,
                value TEXT NOT NULL,
                category TEXT DEFAULT 'general',
                created_at REAL NOT NULL,
                updated_at REAL NOT NULL
            );
            """)

            db.execute("""
            CREATE TABLE IF NOT EXISTS knowledge_bases (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                type TEXT NOT NULL,
                desc TEXT DEFAULT '',
                memories INTEGER DEFAULT 0,
                status TEXT DEFAULT 'Synced',
                created_at REAL NOT NULL,
                updated_at REAL NOT NULL
            );
            """)

            # Seed default knowledge bases if empty
            try:
                cursor = db.execute("SELECT COUNT(*) FROM knowledge_bases")
                if cursor.fetchone()[0] == 0:
                    now = time.time()
                    initial_kbs = [
                        ("kb-1", "Core System Context", "Documentation", "System architecture & assistant configuration", 142, "Synced", now, now),
                        ("kb-2", "User Preferences & Profile", "Personalization", "Saved preferences, coding standards, and tools", 68, "Synced", now, now),
                        ("kb-3", "Project Workspace Index", "Codebase", "Indexed files, dependencies, and git repositories", 320, "Synced", now, now),
                    ]
                    db.executemany(
                        "INSERT INTO knowledge_bases (id, name, type, desc, memories, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                        initial_kbs
                    )
            except Exception as e:
                logger.debug(f"Could not seed initial knowledge bases: {e}")

            # Seed default memories if empty
            try:
                cursor = db.execute("SELECT COUNT(*) FROM memories")
                if cursor.fetchone()[0] == 0:
                    now = time.time()
                    initial_mems = [
                        ("User Tech Stack Preference", "React 19, Vite, Vanilla CSS, Python FastAPI, SQLite WAL, NVIDIA NIM", "Preference", now, now),
                        ("Project Architecture Context", "RETEH Personal Assistant with local SQLite trigram FTS5 memory and multi-channel gateways", "Context", now, now),
                        ("Resume & Bio Highlights", "Full-stack AI developer with LangChain, PyTorch, and distributed autonomous agents experience", "Document", now, now),
                    ]
                    db.executemany(
                        "INSERT INTO memories (key, value, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                        initial_mems
                    )
            except Exception as e:
                logger.debug(f"Could not seed initial memories: {e}")

            db.execute("""
            CREATE TABLE IF NOT EXISTS kb_documents (
                id TEXT PRIMARY KEY,
                kb_id TEXT NOT NULL,
                filename TEXT NOT NULL,
                filepath TEXT,
                file_type TEXT DEFAULT 'text',
                file_size INTEGER DEFAULT 0,
                total_chunks INTEGER DEFAULT 0,
                content TEXT,
                metadata TEXT,
                created_at REAL NOT NULL,
                FOREIGN KEY (kb_id) REFERENCES knowledge_bases (id) ON DELETE CASCADE
            );
            """)

            try:
                cur = db.execute("PRAGMA table_info(kb_documents)")
                cols = [r[1] for r in cur.fetchall()]
                if "content" not in cols:
                    db.execute("ALTER TABLE kb_documents ADD COLUMN content TEXT")
                if "metadata" not in cols:
                    db.execute("ALTER TABLE kb_documents ADD COLUMN metadata TEXT")
            except Exception:
                pass

            db.execute("""
            CREATE TABLE IF NOT EXISTS kb_chunks (
                id TEXT PRIMARY KEY,
                kb_id TEXT NOT NULL,
                doc_id TEXT NOT NULL,
                chunk_index INTEGER NOT NULL,
                content TEXT NOT NULL,
                token_count INTEGER NOT NULL,
                embedding BLOB,
                metadata TEXT,
                created_at REAL NOT NULL,
                FOREIGN KEY (kb_id) REFERENCES knowledge_bases (id) ON DELETE CASCADE,
                FOREIGN KEY (doc_id) REFERENCES kb_documents (id) ON DELETE CASCADE
            );
            """)

            # Initialize FTS5 Trigram Virtual Table for Messages
            try:
                db.execute("""
                CREATE VIRTUAL TABLE IF NOT EXISTS messages_fts USING fts5(
                    session_id UNINDEXED,
                    role UNINDEXED,
                    content,
                    tokenize='trigram'
                );
                """)

                # Triggers to keep messages_fts automatically synchronized
                db.execute("""
                CREATE TRIGGER IF NOT EXISTS messages_ai AFTER INSERT ON messages BEGIN
                    INSERT INTO messages_fts(rowid, session_id, role, content)
                    VALUES (new.id, new.session_id, new.role, new.content);
                END;
                """)

                db.execute("""
                CREATE TRIGGER IF NOT EXISTS messages_ad AFTER DELETE ON messages BEGIN
                    DELETE FROM messages_fts WHERE rowid = old.id;
                END;
                """)

                db.execute("""
                CREATE TRIGGER IF NOT EXISTS messages_au AFTER UPDATE ON messages BEGIN
                    DELETE FROM messages_fts WHERE rowid = old.id;
                    INSERT INTO messages_fts(rowid, session_id, role, content)
                    VALUES (new.id, new.session_id, new.role, new.content);
                END;
                """)

                # Backfill messages into FTS5 if empty
                db.execute("""
                INSERT INTO messages_fts(rowid, session_id, role, content)
                SELECT id, session_id, role, content FROM messages
                WHERE id NOT IN (SELECT rowid FROM messages_fts);
                """)

                # Initialize FTS5 Trigram Virtual Table for KB Chunks
                db.execute("""
                CREATE VIRTUAL TABLE IF NOT EXISTS kb_chunks_fts USING fts5(
                    chunk_id UNINDEXED,
                    kb_id UNINDEXED,
                    doc_id UNINDEXED,
                    content,
                    tokenize='trigram'
                );
                """)

                db.execute("""
                CREATE TRIGGER IF NOT EXISTS kb_chunks_ai AFTER INSERT ON kb_chunks BEGIN
                    INSERT INTO kb_chunks_fts(chunk_id, kb_id, doc_id, content)
                    VALUES (new.id, new.kb_id, new.doc_id, new.content);
                END;
                """)

                db.execute("""
                CREATE TRIGGER IF NOT EXISTS kb_chunks_ad AFTER DELETE ON kb_chunks BEGIN
                    DELETE FROM kb_chunks_fts WHERE chunk_id = old.id;
                END;
                """)

                db.execute("""
                CREATE TRIGGER IF NOT EXISTS kb_chunks_au AFTER UPDATE ON kb_chunks BEGIN
                    DELETE FROM kb_chunks_fts WHERE chunk_id = old.id;
                    INSERT INTO kb_chunks_fts(chunk_id, kb_id, doc_id, content)
                    VALUES (new.id, new.kb_id, new.doc_id, new.content);
                END;
                """)

            except Exception as e:
                logger.warning(f"FTS5 initialization warning: {e}")

            db.commit()

    async def init_db(self):
        await asyncio.to_thread(self._init_db_sync)

# Singleton DB Instance
db_instance = Database()
