import sqlite3
import asyncio
from pathlib import Path
from apps.runtime.config import settings

class Database:
    """SQLite Database connection and migration manager using standard library sqlite3"""

    def __init__(self, db_path: Path | str | None = None):
        if db_path is None:
            self.db_path = str(settings.base_dir / "mj_memory.db")
        else:
            self.db_path = str(db_path)

    def _init_db_sync(self):
        with sqlite3.connect(self.db_path) as db:
            db.execute("""
            CREATE TABLE IF NOT EXISTS sessions (
                session_id TEXT PRIMARY KEY,
                created_at REAL NOT NULL,
                updated_at REAL NOT NULL,
                metadata TEXT
            );
            """)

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
            db.commit()

    async def init_db(self):
        await asyncio.to_thread(self._init_db_sync)

# Singleton DB Instance
db_instance = Database()
