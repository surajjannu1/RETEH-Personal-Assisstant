import pytest
from httpx import AsyncClient, ASGITransport
from apps.runtime.main import app
from apps.runtime.memory.database import Database
from apps.runtime.memory.repository import MemoryRepository

@pytest.mark.asyncio
async def test_rrf_reranking_formula(tmp_path):
    db_file = tmp_path / "test_rrf.db"
    db = Database(db_path=db_file)
    repo = MemoryRepository(db=db)

    # Ingest 3 distinct knowledge documents
    doc1 = """# React State Architecture
    Using Zustand and React Context for responsive state management in personal assistants.
    Global state synchronization with local SQLite databases and optimistic UI updates.
    """
    await repo.ingest_document(
        kb_id="kb-rrf-test",
        filename="react_state.md",
        content=doc1,
        file_type="markdown"
    )

    doc2 = """# PostgreSQL Database Tuning
    Optimizing relational databases using WAL mode and connection pooling for enterprise apps.
    High performance indexing strategies and ACID compliance.
    """
    await repo.ingest_document(
        kb_id="kb-rrf-test",
        filename="postgres_tuning.md",
        content=doc2,
        file_type="markdown"
    )

    doc3 = """# General Frontend Styling
    Vanilla CSS layouts and responsive flexbox design for web applications.
    """
    await repo.ingest_document(
        kb_id="kb-rrf-test",
        filename="styling.md",
        content=doc3,
        file_type="markdown"
    )

    # Search with query targeting React state
    results = await repo.rrf_search_chunks(
        query="React Context and Zustand state management",
        kb_id="kb-rrf-test",
        top_k=3,
        k_constant=60,
        min_score=0.10
    )

    assert len(results) >= 1
    top = results[0]

    # Verify top result is React State Architecture
    assert top["filename"] == "react_state.md"
    assert top["rank_dense"] == 1
    assert top["rank_sparse"] == 1

    # Verify RRF formula: 1 / (60 + 1) + 1 / (60 + 1) = 2 / 61 ~= 0.032787
    expected_rrf = (1.0 / 61.0) + (1.0 / 61.0)
    assert abs(top["rrf_score"] - round(expected_rrf, 6)) < 1e-4
    assert top["normalized_rrf_score"] == 1.0
    assert top["score"] == 1.0
    assert top["grounded"] is True


@pytest.mark.asyncio
async def test_hybrid_search_rrf_vs_linear(tmp_path):
    db_file = tmp_path / "test_compare.db"
    db = Database(db_path=db_file)
    repo = MemoryRepository(db=db)

    await repo.ingest_document(
        kb_id="kb-comp",
        filename="python_guide.md",
        content="Python 3.13 asynchronous event loops and FastAPI service architectures.",
        file_type="markdown"
    )

    # RRF mode
    rrf_results = await repo.hybrid_search_chunks(
        query="Python asynchronous FastAPI",
        kb_id="kb-comp",
        rerank_method="rrf",
        k_constant=60,
        min_score=0.10
    )
    assert len(rrf_results) >= 1
    assert "rrf_score" in rrf_results[0]
    assert "rank_dense" in rrf_results[0]
    assert "rank_sparse" in rrf_results[0]

    # Linear mode
    linear_results = await repo.hybrid_search_chunks(
        query="Python asynchronous FastAPI",
        kb_id="kb-comp",
        alpha=0.7,
        rerank_method="linear",
        min_score=0.10
    )
    assert len(linear_results) >= 1
    assert linear_results[0]["score"] > 0.2


@pytest.mark.asyncio
async def test_rrf_api_endpoints():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        # Test /api/memory/hybrid-search with rrf
        res1 = await ac.get("/api/memory/hybrid-search?q=Python&rerank_method=rrf&k_constant=60")
        assert res1.status_code == 200
        d1 = res1.json()
        assert d1["rerank_method"] == "rrf"
        assert d1["k_constant"] == 60
        assert "results" in d1

        # Test /api/memory/rrf-search
        res2 = await ac.get("/api/memory/rrf-search?q=Python&k_constant=60&min_score=0.10")
        assert res2.status_code == 200
        d2 = res2.json()
        assert d2["rerank_method"] == "rrf"
        assert d2["k_constant"] == 60
        assert "results" in d2
