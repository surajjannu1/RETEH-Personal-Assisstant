import os
import json
import sqlite3
import logging
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional

from apps.runtime.config import settings
from apps.runtime.agents.notification.agent import notification_agent

logger = logging.getLogger("reteh.notifications.service")

_db_lock = threading.RLock()
WORKSPACE_DIR = settings.workspace_dir
NOTIFICATIONS_DB_PATH = WORKSPACE_DIR / "notifications.db"


class NotificationService:
    """
    Central Service for RETEH Notifications:
    - Persists notifications to SQLite (workspace/notifications.db).
    - Triggers Windows PowerShell Toast/Balloon alerts for major changes.
    - Categorizes events (project, workflow, model, integration, system, security).
    - Synchronizes unread counts and read statuses for frontend UI.
    """

    def __init__(self, db_path: Optional[Path] = None):
        self.db_path = db_path or NOTIFICATIONS_DB_PATH
        self._init_db()

    def _get_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), timeout=10.0)
        conn.row_factory = sqlite3.Row
        try:
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute("PRAGMA synchronous=NORMAL;")
        except Exception:
            pass
        return conn

    def _init_db(self):
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        with _db_lock:
            conn = self._get_conn()
            try:
                conn.execute("""
                CREATE TABLE IF NOT EXISTS notifications (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    message TEXT NOT NULL,
                    type TEXT NOT NULL DEFAULT 'system',
                    severity TEXT NOT NULL DEFAULT 'info',
                    read INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL,
                    metadata_json TEXT
                );
                """)

                cursor = conn.execute("PRAGMA table_info(notifications)")
                existing_cols = [row[1] for row in cursor.fetchall()]

                if "read" not in existing_cols:
                    conn.execute("ALTER TABLE notifications ADD COLUMN read INTEGER NOT NULL DEFAULT 0;")
                    if "read_at" in existing_cols:
                        conn.execute("UPDATE notifications SET read = CASE WHEN read_at IS NOT NULL AND read_at != '' THEN 1 ELSE 0 END;")

                if "severity" not in existing_cols:
                    conn.execute("ALTER TABLE notifications ADD COLUMN severity TEXT NOT NULL DEFAULT 'info';")

                if "metadata_json" not in existing_cols:
                    conn.execute("ALTER TABLE notifications ADD COLUMN metadata_json TEXT;")

                conn.execute("""
                CREATE INDEX IF NOT EXISTS idx_notifications_created 
                ON notifications(created_at DESC);
                """)
                conn.execute("""
                CREATE INDEX IF NOT EXISTS idx_notifications_read 
                ON notifications(read);
                """)
                conn.commit()
            finally:
                conn.close()

    def _is_desktop_notifications_enabled(self) -> bool:
        try:
            from apps.runtime.storage.config_store import config_store
            s = config_store.get_settings()
            return bool(s.get("notifications", {}).get("desktopNotifications", True))
        except Exception:
            return True

    def emit(
        self,
        title: str,
        message: str,
        type: str = "system",
        severity: str = "info",
        metadata: Optional[Dict[str, Any]] = None,
        notify_os: Optional[bool] = None
    ) -> Dict[str, Any]:
        """
        Record a notification for a major system change and optionally trigger a Windows desktop toast.
        
        type: 'project' | 'workflow' | 'model' | 'integration' | 'system' | 'security'
        severity: 'info' | 'success' | 'warning' | 'critical'
        """
        now_iso = datetime.now(timezone.utc).isoformat()
        meta_str = json.dumps(metadata or {})
        notif_id = ""

        with _db_lock:
            conn = self._get_conn()
            try:
                cursor = conn.execute(
                    """
                    INSERT INTO notifications (title, message, type, severity, read, created_at, metadata_json)
                    VALUES (?, ?, ?, ?, 0, ?, ?)
                    """,
                    (title, message, type, severity, now_iso, meta_str)
                )
                conn.commit()
                notif_id = str(cursor.lastrowid)
            except Exception as e:
                logger.error(f"Failed to persist notification '{title}': {e}")
            finally:
                conn.close()

        # Check whether to trigger native Windows OS toast
        should_toast = notify_os
        if should_toast is None:
            should_toast = self._is_desktop_notifications_enabled()

        os_toast_sent = False
        if should_toast:
            try:
                os_toast_sent = notification_agent.send_os_notification(title, message)
            except Exception as ex:
                logger.warning(f"Could not dispatch OS desktop notification: {ex}")

        return {
            "id": notif_id,
            "title": title,
            "message": message,
            "type": type,
            "severity": severity,
            "read": False,
            "created_at": now_iso,
            "metadata": metadata or {},
            "os_toast_sent": os_toast_sent
        }

    def list_notifications(
        self,
        limit: int = 50,
        type_filter: Optional[str] = None,
        unread_only: bool = False
    ) -> List[Dict[str, Any]]:
        with _db_lock:
            conn = self._get_conn()
            try:
                query = "SELECT * FROM notifications"
                conditions = []
                params = []

                if type_filter and type_filter.lower() != "all":
                    conditions.append("type = ?")
                    params.append(type_filter.lower())

                if unread_only:
                    conditions.append("read = 0")

                if conditions:
                    query += " WHERE " + " AND ".join(conditions)

                query += " ORDER BY created_at DESC LIMIT ?"
                params.append(limit)

                cursor = conn.execute(query, params)
                rows = cursor.fetchall()

                results = []
                for r in rows:
                    meta = {}
                    if "metadata_json" in r.keys() and r["metadata_json"]:
                        try:
                            meta = json.loads(r["metadata_json"])
                        except Exception:
                            meta = {}
                    results.append({
                        "id": str(r["id"]),
                        "title": r["title"],
                        "message": r["message"],
                        "type": r["type"],
                        "severity": r["severity"] if "severity" in r.keys() else "info",
                        "read": bool(r["read"]) if "read" in r.keys() else False,
                        "created_at": r["created_at"],
                        "metadata": meta
                    })
                return results
            finally:
                conn.close()

    def get_stats(self) -> Dict[str, Any]:
        with _db_lock:
            conn = self._get_conn()
            try:
                total = conn.execute("SELECT COUNT(*) FROM notifications").fetchone()[0]
                unread = conn.execute("SELECT COUNT(*) FROM notifications WHERE read = 0").fetchone()[0]

                by_type = {}
                cursor = conn.execute("SELECT type, COUNT(*) FROM notifications GROUP BY type")
                for row in cursor.fetchall():
                    by_type[row[0]] = row[1]

                return {
                    "total": total,
                    "unread": unread,
                    "read": total - unread,
                    "by_type": by_type,
                    "os_toast_enabled": self._is_desktop_notifications_enabled()
                }
            finally:
                conn.close()

    def mark_as_read(self, notif_id: str) -> bool:
        with _db_lock:
            conn = self._get_conn()
            try:
                cursor = conn.execute("UPDATE notifications SET read = 1 WHERE id = ?", (notif_id,))
                conn.commit()
                return cursor.rowcount > 0
            finally:
                conn.close()

    def mark_all_read(self) -> int:
        with _db_lock:
            conn = self._get_conn()
            try:
                cursor = conn.execute("UPDATE notifications SET read = 1 WHERE read = 0")
                conn.commit()
                return cursor.rowcount
            finally:
                conn.close()

    def delete_notification(self, notif_id: str) -> bool:
        with _db_lock:
            conn = self._get_conn()
            try:
                cursor = conn.execute("DELETE FROM notifications WHERE id = ?", (notif_id,))
                conn.commit()
                return cursor.rowcount > 0
            finally:
                conn.close()

    def clear_all(self, read_only: bool = False) -> int:
        with _db_lock:
            conn = self._get_conn()
            try:
                if read_only:
                    cursor = conn.execute("DELETE FROM notifications WHERE read = 1")
                else:
                    cursor = conn.execute("DELETE FROM notifications")
                conn.commit()
                return cursor.rowcount
            finally:
                conn.close()


# Singleton Notification Service
notification_service = NotificationService()
