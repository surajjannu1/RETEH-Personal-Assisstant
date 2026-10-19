import pytest
from httpx import AsyncClient, ASGITransport
from apps.runtime.main import app
from apps.runtime.memory.database import Database
from apps.runtime.memory.repository import MemoryRepository

@pytest.mark.asyncio
async def test_create_and_restore_snapshot(tmp_path):
    # 1. Source Database Setup
    src_db_file = tmp_path / "src_memory.db"
    src_db = Database(db_path=src_db_file)
    src_repo = MemoryRepository(db=src_db)

    # Populate with memory fact
    await src_repo.save_memory("favorite_ide", "Antigravity IDE", category="Preferences")
    # Populate with session and message
    await src_repo.save_message("session_snap_1", "user", "Hello backup test")
    # Populate with knowledge base and document
    kb = await src_repo.create_knowledge_base("Architecture Guides", "Documentation", "Core docs")
    await src_repo.ingest_document(
        kb_id=kb["id"],
        filename="overview.md",
        content="# Architecture\nRETEH uses SQLite WAL for high concurrency memory.",
        file_type="markdown"
    )

    # 2. Create Snapshot (Blueprint §7.5)
    snapshot = await src_repo.create_snapshot()
    assert snapshot["format"] == "reteh_memory_snapshot"
    assert snapshot["version"] == "1.0.0"
    assert "tables" in snapshot
    assert any(m["key"] == "favorite_ide" for m in snapshot["tables"]["memories"])
    assert any(k["name"] == "Architecture Guides" for k in snapshot["tables"]["knowledge_bases"])
    assert len(snapshot["tables"]["kb_documents"]) >= 1
    assert len(snapshot["tables"]["kb_chunks"]) >= 1
    assert snapshot["stats"]["total_memories"] >= 1

    # 3. Target Database Restore
    target_db_file = tmp_path / "target_memory.db"
    target_db = Database(db_path=target_db_file)
    target_repo = MemoryRepository(db=target_db)

    restore_res = await target_repo.restore_snapshot(snapshot, merge_mode="merge")
    assert restore_res["status"] == "success"
    assert restore_res["restored"]["memories"] >= 1
    assert restore_res["restored"]["knowledge_bases"] >= 1
    assert restore_res["restored"]["kb_documents"] >= 1
    assert restore_res["restored"]["kb_chunks"] >= 1

    # Verify data exists in target repo
    val = await target_repo.get_memory("favorite_ide")
    assert val == "Antigravity IDE"

    kbs = await target_repo.list_knowledge_bases()
    assert any(k["name"] == "Architecture Guides" for k in kbs)

    # Verify RRF search functions on restored chunks
    search_res = await target_repo.rrf_search_chunks("SQLite WAL high concurrency", top_k=2)
    assert len(search_res) >= 1
    assert search_res[0]["filename"] == "overview.md"


@pytest.mark.asyncio
async def test_snapshot_api_endpoints():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # 1. Preview snapshot
        preview_res = await ac.get("/api/memory/snapshot")
        assert preview_res.status_code == 200
        pdata = preview_res.json()
        assert pdata["status"] == "available"
        assert pdata["format"] == "reteh_memory_snapshot"
        assert "stats" in pdata

        # 2. Export snapshot file
        export_res = await ac.get("/api/memory/snapshot/export")
        assert export_res.status_code == 200
        assert "attachment; filename=" in export_res.headers.get("content-disposition", "")
        snapshot_content = export_res.json()
        assert snapshot_content["format"] == "reteh_memory_snapshot"
        assert "tables" in snapshot_content

        # 3. Import snapshot
        import_res = await ac.post("/api/memory/snapshot/import", json={
            "snapshot": snapshot_content,
            "merge_mode": "merge"
        })
        assert import_res.status_code == 200
        idata = import_res.json()
        assert idata["status"] == "success"
        assert "restored" in idata
