import os
import time
import gzip
import shutil
import sqlite3
import asyncio
import logging
from datetime import datetime
from pathlib import Path
from typing import List, Dict, Any, Optional
from apps.runtime.config import settings

logger = logging.getLogger("MemoryMaintenance")

class DatabaseMaintenance:
    """
    SQLite Database Auto-Backup & WAL Maintenance Manager.
    - Transaction-safe online backups via sqlite3.backup()
    - Gzip compression into workspace/backups/mj_memory_YYYYMMDD.db.gz
    - Periodic WAL checkpoints (PRAGMA wal_checkpoint(TRUNCATE))
    - Backup retention policy (default: 7 days)
    - Safe restore routine from .db.gz archive
    """

    def __init__(self, db_path: Optional[Path | str] = None, backup_dir: Optional[Path | str] = None, retention_days: int = 7):
        if db_path is None:
            self.db_path = Path(settings.base_dir / "mj_memory.db")
        else:
            self.db_path = Path(db_path)

        if backup_dir is None:
            self.backup_dir = Path(settings.workspace_dir / "backups")
        else:
            self.backup_dir = Path(backup_dir)

        self.retention_days = retention_days
        self._running = False
        self._task: Optional[asyncio.Task] = None
        self.last_backup_time: Optional[float] = None
        self.last_checkpoint_time: Optional[float] = None

    def ensure_backup_dir(self) -> Path:
        self.backup_dir.mkdir(parents=True, exist_ok=True)
        return self.backup_dir

    def run_wal_checkpoint_sync(self, mode: str = "TRUNCATE") -> Dict[str, Any]:
        """
        Runs an explicit SQLite WAL checkpoint to flush dirty log pages to the primary database file.
        Modes: PASSIVE, FULL, RESTART, TRUNCATE.
        """
        if not self.db_path.exists():
            return {"status": "skipped", "reason": "database_not_found"}

        mode = mode.upper()
        if mode not in ["PASSIVE", "FULL", "RESTART", "TRUNCATE"]:
            mode = "TRUNCATE"

        try:
            with sqlite3.connect(str(self.db_path)) as conn:
                cursor = conn.cursor()
                cursor.execute(f"PRAGMA wal_checkpoint({mode});")
                res = cursor.fetchone()
                # Run PRAGMA optimize to update query planner statistics
                cursor.execute("PRAGMA optimize;")

            self.last_checkpoint_time = time.time()
            logger.info(f"WAL checkpoint ({mode}) completed: busy={res[0] if res else 0}, log={res[1] if res else 0}, check={res[2] if res else 0}")
            return {
                "status": "success",
                "mode": mode,
                "busy": res[0] if res else 0,
                "log_pages": res[1] if res else 0,
                "checkpointed_pages": res[2] if res else 0,
                "timestamp": self.last_checkpoint_time
            }
        except Exception as e:
            logger.error(f"WAL checkpoint failed: {e}")
            return {"status": "error", "error": str(e)}

    async def run_wal_checkpoint(self, mode: str = "TRUNCATE") -> Dict[str, Any]:
        return await asyncio.to_thread(self.run_wal_checkpoint_sync, mode)

    def create_backup_sync(self, custom_label: Optional[str] = None) -> Dict[str, Any]:
        """
        Performs an atomic, online backup using Python's sqlite3.backup() API,
        compresses it with gzip, and saves it in workspace/backups/.
        """
        if not self.db_path.exists():
            return {"status": "error", "error": "Source database does not exist"}

        self.ensure_backup_dir()

        # Step 1: Flushes WAL before backup
        self.run_wal_checkpoint_sync("PASSIVE")

        now = datetime.now()
        timestamp_str = now.strftime("%Y%m%d")
        if custom_label:
            clean_label = "".join(c for c in custom_label if c.isalnum() or c in ("-", "_"))
            filename_base = f"mj_memory_{timestamp_str}_{clean_label}"
        else:
            filename_base = f"mj_memory_{timestamp_str}"

        # Temporary uncompressed file for backup operation
        temp_db_path = self.backup_dir / f"{filename_base}_temp_{int(time.time())}.db"
        target_gz_path = self.backup_dir / f"{filename_base}.db.gz"

        # If a backup for this exact base name already exists today and no custom label, add hour-minute
        if target_gz_path.exists() and not custom_label:
            filename_base = f"mj_memory_{now.strftime('%Y%m%d_%H%M%S')}"
            target_gz_path = self.backup_dir / f"{filename_base}.db.gz"

        src_conn = None
        dst_conn = None
        try:
            # Atomic online SQLite backup
            src_conn = sqlite3.connect(str(self.db_path))
            dst_conn = sqlite3.connect(str(temp_db_path))
            src_conn.backup(dst_conn)
            dst_conn.close()
            dst_conn = None
            src_conn.close()
            src_conn = None

            # Compress to .db.gz
            with open(temp_db_path, "rb") as f_in, gzip.open(target_gz_path, "wb", compresslevel=6) as f_out:
                shutil.copyfileobj(f_in, f_out)

            # Clean up temp uncompressed file
            if temp_db_path.exists():
                temp_db_path.unlink()

            raw_size = self.db_path.stat().st_size
            compressed_size = target_gz_path.stat().st_size
            self.last_backup_time = time.time()

            logger.info(f"Database backup created: {target_gz_path.name} ({compressed_size / 1024 / 1024:.2f} MB, compressed from {raw_size / 1024 / 1024:.2f} MB)")

            # Run retention cleanup
            self.cleanup_old_backups_sync()

            return {
                "status": "success",
                "filename": target_gz_path.name,
                "filepath": str(target_gz_path),
                "size_bytes": compressed_size,
                "size_mb": round(compressed_size / 1024 / 1024, 2),
                "original_size_mb": round(raw_size / 1024 / 1024, 2),
                "compression_ratio": f"{round((1 - compressed_size / max(1, raw_size)) * 100, 1)}%",
                "created_at": self.last_backup_time,
                "created_at_iso": now.isoformat()
            }
        except Exception as e:
            if temp_db_path.exists():
                try:
                    temp_db_path.unlink()
                except Exception:
                    pass
            logger.error(f"Failed to create database backup: {e}")
            return {"status": "error", "error": str(e)}

    async def create_backup(self, custom_label: Optional[str] = None) -> Dict[str, Any]:
        return await asyncio.to_thread(self.create_backup_sync, custom_label)

    def list_backups_sync(self) -> List[Dict[str, Any]]:
        """Lists all existing backups with metadata, sorted newest first."""
        self.ensure_backup_dir()
        backups = []
        for p in self.backup_dir.glob("mj_memory_*.db.gz"):
            try:
                stat = p.stat()
                backups.append({
                    "filename": p.name,
                    "filepath": str(p),
                    "size_bytes": stat.st_size,
                    "size_mb": round(stat.st_size / 1024 / 1024, 2),
                    "created_at": stat.st_mtime,
                    "created_at_iso": datetime.fromtimestamp(stat.st_mtime).isoformat()
                })
            except Exception:
                pass

        backups.sort(key=lambda b: b["created_at"], reverse=True)
        return backups

    async def list_backups(self) -> List[Dict[str, Any]]:
        return await asyncio.to_thread(self.list_backups_sync)

    def cleanup_old_backups_sync(self) -> int:
        """Removes backups older than retention_days, keeping at least 1 newest backup."""
        backups = self.list_backups_sync()
        if len(backups) <= 1:
            return 0

        cutoff = time.time() - (self.retention_days * 86400)
        deleted = 0
        for b in backups[1:]:  # Always protect the most recent backup
            if b["created_at"] < cutoff:
                try:
                    p = Path(b["filepath"])
                    if p.exists():
                        p.unlink()
                        deleted += 1
                        logger.info(f"Pruned expired backup: {p.name}")
                except Exception as e:
                    logger.warning(f"Could not delete old backup {b['filename']}: {e}")
        return deleted

    async def cleanup_old_backups(self) -> int:
        return await asyncio.to_thread(self.cleanup_old_backups_sync)

    def restore_backup_sync(self, filename: str) -> Dict[str, Any]:
        """
        Restores a backup archive (.db.gz) to mj_memory.db.
        Performs pre-restore safety snapshot of the active DB.
        """
        self.ensure_backup_dir()
        source_gz = self.backup_dir / filename
        if not source_gz.exists():
            return {"status": "error", "error": f"Backup file '{filename}' not found"}

        # 1. Create safety snapshot of current active DB
        safety_label = f"pre_restore_safety_{int(time.time())}"
        self.create_backup_sync(custom_label=safety_label)

        # 2. Decompress to a temp db
        temp_restored = self.backup_dir / f"restored_temp_{int(time.time())}.db"
        try:
            with gzip.open(source_gz, "rb") as f_in, open(temp_restored, "wb") as f_out:
                shutil.copyfileobj(f_in, f_out)

            # Test integrity of restored database
            test_conn = sqlite3.connect(str(temp_restored))
            try:
                test_cur = test_conn.cursor()
                test_cur.execute("PRAGMA integrity_check;")
                integrity = test_cur.fetchone()
                if not integrity or integrity[0] != "ok":
                    raise ValueError(f"Integrity check failed: {integrity}")
            finally:
                test_conn.close()

            # 3. Swap temp_restored into active db_path
            # To ensure clean swap, delete wal and shm if they exist
            wal_file = self.db_path.parent / f"{self.db_path.name}-wal"
            shm_file = self.db_path.parent / f"{self.db_path.name}-shm"

            if wal_file.exists():
                try:
                    wal_file.unlink()
                except Exception:
                    pass
            if shm_file.exists():
                try:
                    shm_file.unlink()
                except Exception:
                    pass

            shutil.move(str(temp_restored), str(self.db_path))

            # Run WAL pragma on restored DB
            self.run_wal_checkpoint_sync("TRUNCATE")

            logger.info(f"Database successfully restored from '{filename}'")
            return {
                "status": "success",
                "restored_from": filename,
                "timestamp": time.time()
            }
        except Exception as e:
            if temp_restored.exists():
                try:
                    temp_restored.unlink()
                except Exception:
                    pass
            logger.error(f"Database restore failed: {e}")
            return {"status": "error", "error": str(e)}

    async def restore_backup(self, filename: str) -> Dict[str, Any]:
        return await asyncio.to_thread(self.restore_backup_sync, filename)

    def get_maintenance_status_sync(self) -> Dict[str, Any]:
        """Returns health, WAL mode, WAL file size, last checkpoint, and backup stats."""
        wal_file = self.db_path.parent / f"{self.db_path.name}-wal"
        shm_file = self.db_path.parent / f"{self.db_path.name}-shm"

        db_size = self.db_path.stat().st_size if self.db_path.exists() else 0
        wal_size = wal_file.stat().st_size if wal_file.exists() else 0
        shm_size = shm_file.stat().st_size if shm_file.exists() else 0

        backups = self.list_backups_sync()
        latest_backup = backups[0] if backups else None

        return {
            "database_path": str(self.db_path),
            "db_size_mb": round(db_size / 1024 / 1024, 2),
            "wal_size_mb": round(wal_size / 1024 / 1024, 2),
            "shm_size_mb": round(shm_size / 1024 / 1024, 2),
            "total_size_mb": round((db_size + wal_size + shm_size) / 1024 / 1024, 2),
            "last_checkpoint_time": self.last_checkpoint_time,
            "last_checkpoint_iso": datetime.fromtimestamp(self.last_checkpoint_time).isoformat() if self.last_checkpoint_time else None,
            "latest_backup": latest_backup,
            "total_backups": len(backups),
            "backup_dir": str(self.backup_dir)
        }

    async def get_maintenance_status(self) -> Dict[str, Any]:
        return await asyncio.to_thread(self.get_maintenance_status_sync)

    async def _maintenance_loop(self):
        """
        Background maintenance loop:
        - Checkpoints WAL every 1 hour (3600 seconds)
        - Creates a daily backup if no backup exists for today
        - Prunes backups older than retention_days
        """
        logger.info("Database auto-backup & WAL maintenance daemon started.")
        # Run an initial check shortly after startup
        await asyncio.sleep(10)
        try:
            await self._run_scheduled_maintenance()
        except Exception as e:
            logger.warning(f"Initial maintenance check encountered error: {e}")

        while self._running:
            try:
                # Sleep for 1 hour between checks
                await asyncio.sleep(3600)
                if not self._running:
                    break
                await self._run_scheduled_maintenance()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in maintenance loop: {e}")
                await asyncio.sleep(60)

    async def _run_scheduled_maintenance(self):
        # 1. Flush WAL
        await self.run_wal_checkpoint("PASSIVE")

        # 2. Check if a backup exists for today
        today_prefix = f"mj_memory_{datetime.now().strftime('%Y%m%d')}"
        backups = await self.list_backups()
        has_today_backup = any(b["filename"].startswith(today_prefix) for b in backups)

        if not has_today_backup:
            logger.info("No backup found for today. Triggering automatic daily backup...")
            await self.create_backup()

        # 3. Clean up expired backups
        await self.cleanup_old_backups()

    def start(self):
        if self._running:
            return
        self._running = True
        self._task = asyncio.create_task(self._maintenance_loop())

    async def stop(self):
        self._running = False
        if self._task and not self._task.done():
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        # Final shutdown checkpoint & safety sync
        try:
            await self.run_wal_checkpoint("TRUNCATE")
        except Exception:
            pass

# Singleton instance
database_maintenance = DatabaseMaintenance()
