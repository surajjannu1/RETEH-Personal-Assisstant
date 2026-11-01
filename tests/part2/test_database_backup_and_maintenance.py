import pytest
import sqlite3
import gzip
import shutil
import tempfile
from pathlib import Path
from apps.runtime.memory.maintenance import DatabaseMaintenance
from fastapi.testclient import TestClient
from apps.runtime.main import app

@pytest.fixture
def temp_db_env(tmp_path):
    # Create a test database with some sample tables
    db_file = tmp_path / "test_memory.db"
    backup_dir = tmp_path / "backups"

    with sqlite3.connect(str(db_file)) as conn:
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute("CREATE TABLE test_data (id INTEGER PRIMARY KEY, value TEXT);")
        conn.execute("INSERT INTO test_data (value) VALUES ('RETEH WAL persistence test');")
        conn.commit()

    maintenance = DatabaseMaintenance(db_path=db_file, backup_dir=backup_dir, retention_days=1)
    return maintenance, db_file, backup_dir

def test_wal_checkpoint(temp_db_env):
    maintenance, db_file, backup_dir = temp_db_env
    res = maintenance.run_wal_checkpoint_sync("TRUNCATE")
    assert res["status"] == "success"
    assert "log_pages" in res
    assert "checkpointed_pages" in res

def test_create_and_list_backup(temp_db_env):
    maintenance, db_file, backup_dir = temp_db_env
    res = maintenance.create_backup_sync()
    assert res["status"] == "success"
    assert res["filename"].endswith(".db.gz")
    assert Path(res["filepath"]).exists()
    assert res["size_bytes"] > 0

    backups = maintenance.list_backups_sync()
    assert len(backups) >= 1
    assert backups[0]["filename"] == res["filename"]

def test_restore_backup(temp_db_env):
    maintenance, db_file, backup_dir = temp_db_env
    backup_res = maintenance.create_backup_sync(custom_label="restore_test")
    assert backup_res["status"] == "success"

    # Modify primary DB to verify restore reverts it
    with sqlite3.connect(str(db_file)) as conn:
        conn.execute("INSERT INTO test_data (value) VALUES ('Modified after backup');")
        conn.commit()

    with sqlite3.connect(str(db_file)) as conn:
        count = conn.execute("SELECT COUNT(*) FROM test_data;").fetchone()[0]
        assert count == 2

    # Restore from the backup archive
    restore_res = maintenance.restore_backup_sync(backup_res["filename"])
    assert restore_res["status"] == "success"

    # Verify data matches pre-modification state
    with sqlite3.connect(str(db_file)) as conn:
        count = conn.execute("SELECT COUNT(*) FROM test_data;").fetchone()[0]
        assert count == 1

def test_maintenance_status(temp_db_env):
    maintenance, db_file, backup_dir = temp_db_env
    maintenance.create_backup_sync()
    status = maintenance.get_maintenance_status_sync()
    assert status["total_backups"] >= 1
    assert "db_size_mb" in status
    assert "wal_size_mb" in status
    assert status["database_path"] == str(db_file)

def test_backup_api_endpoints():
    client = TestClient(app)
    # 1. Maintenance status endpoint
    res_maint = client.get("/api/memory/maintenance")
    assert res_maint.status_code == 200
    maint_data = res_maint.json()
    assert "db_size_mb" in maint_data

    # 2. Checkpoint endpoint
    res_chk = client.post("/api/memory/maintenance/checkpoint?mode=TRUNCATE")
    assert res_chk.status_code == 200
    assert res_chk.json()["status"] == "success"

    # 3. Create backup endpoint
    res_b = client.post("/api/memory/backups/create", json={"label": "api_test"})
    assert res_b.status_code == 200
    b_data = res_b.json()
    assert b_data["status"] == "success"
    assert b_data["filename"].endswith(".db.gz")

    # 4. List backups endpoint
    res_list = client.get("/api/memory/backups")
    assert res_list.status_code == 200
    assert len(res_list.json()["backups"]) >= 1
