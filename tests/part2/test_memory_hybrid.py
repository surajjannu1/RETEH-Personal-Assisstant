import pytest
from apps.runtime.memory.database import db_instance
from apps.runtime.memory.repository import memory_repository
from apps.runtime.memory.chunker import chunker
from apps.runtime.memory.embeddings import embedding_engine

@pytest.mark.asyncio
async def test_document_chunker_formula():
    text = """# Section One
Alpha content for testing chunking.
This section contains several sentences explaining the system architecture.

## Section Two
Beta content for testing chunking.
This section contains security directives and rules for execution.
"""
    chunks = chunker.chunk_text(text)
    assert len(chunks) >= 2
    assert "Section One" in chunks[0]["content"]
    assert chunks[0]["token_count"] > 0
    assert "metadata" in chunks[0]

@pytest.mark.asyncio
async def test_embeddings_cosine_similarity():
    vec_a = embedding_engine.embed_text_local("python fastapi backend server")
    vec_b = embedding_engine.embed_text_local("python fastapi web application")
    vec_c = embedding_engine.embed_text_local("baking chocolate cake in the kitchen")

    sim_ab = embedding_engine.cosine_similarity(vec_a, vec_b)
    sim_ac = embedding_engine.cosine_similarity(vec_a, vec_c)

    assert sim_ab > sim_ac, f"Expected {sim_ab} > {sim_ac}"
    assert 0.0 <= sim_ab <= 1.0

    # Serialization test
    blob = embedding_engine.serialize_vector(vec_a)
    unpacked = embedding_engine.deserialize_vector(blob)
    assert len(unpacked) == len(vec_a)
    assert abs(unpacked[0] - vec_a[0]) < 1e-5

@pytest.mark.asyncio
async def test_document_ingestion_and_hybrid_search():
    db_instance._init_db_sync()

    doc_text = """# Security Policy
All shell executions require user confirmation unless explicitly sandboxed within workspace.
Never write secrets directly into plaintext logs.
"""
    # Ingest
    res = await memory_repository.ingest_document(
        kb_id="kb-test",
        filename="security_policy.md",
        content=doc_text,
        file_type="markdown"
    )
    assert res["status"] or res["doc_id"]
    assert res["total_chunks"] >= 1

    # Hybrid Search (Blueprint §3.5 formula)
    results = await memory_repository.hybrid_search_chunks(
        query="shell command security user confirmation",
        kb_id="kb-test",
        alpha=0.6,
        top_k=3
    )
    assert len(results) >= 1
    top = results[0]
    assert top["filename"] == "security_policy.md"
    assert top["score"] > 0.2
    assert "content" in top

@pytest.mark.asyncio
async def test_autonomous_fact_extraction():
    db_instance._init_db_sync()

    facts = await memory_repository.auto_extract_facts("I prefer using Next.js and Tailwind for my frontend UI.")
    assert len(facts) >= 1
    assert "User Preference" in facts[0]["key"]
    assert "Next.js" in facts[0]["value"]
