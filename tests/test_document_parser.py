import io
import pytest
import pypdf
import docx
from apps.runtime.memory.parser import doc_parser

def test_parse_plain_text():
    content = b"# Architecture Overview\nThis is a sample document for testing."
    res = doc_parser.parse_file_bytes("overview.md", content)
    assert res["file_type"] == "md"
    assert "Architecture Overview" in res["text"]
    assert res["page_count"] == 1
    assert res["char_count"] == len(content.decode("utf-8"))

def test_parse_docx_file():
    doc = docx.Document()
    doc.add_heading("RETEH Technical Specification", level=1)
    doc.add_paragraph("This document details the multi-agent coordination architecture.")
    
    table = doc.add_table(rows=2, cols=2)
    table.cell(0, 0).text = "Module"
    table.cell(0, 1).text = "Status"
    table.cell(1, 0).text = "Memory"
    table.cell(1, 1).text = "Completed"

    stream = io.BytesIO()
    doc.save(stream)
    docx_bytes = stream.getvalue()

    res = doc_parser.parse_file_bytes("tech_spec.docx", docx_bytes)
    assert res["file_type"] == "docx"
    assert "RETEH Technical Specification" in res["text"]
    assert "multi-agent coordination architecture" in res["text"]
    assert "Module | Status" in res["text"] or "Module" in res["text"]

def test_parse_pdf_file():
    # Create an in-memory PDF using pypdf Writer
    writer = pypdf.PdfWriter()
    writer.add_blank_page(width=72, height=72)
    
    stream = io.BytesIO()
    writer.write(stream)
    pdf_bytes = stream.getvalue()

    res = doc_parser.parse_file_bytes("sample.pdf", pdf_bytes)
    assert res["file_type"] == "pdf"
    assert res["page_count"] == 1
    assert "char_count" in res

def test_parse_image_file():
    from PIL import Image
    img = Image.new("RGB", (120, 80), color="blue")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    img_bytes = buf.getvalue()

    res = doc_parser.parse_file_bytes("diagram.png", img_bytes)
    assert res["file_type"] == "image"
    assert "data_url" in res
    assert res["data_url"].startswith("data:image/png;base64,")
    assert "120x80" in res["text"]

@pytest.mark.asyncio
async def test_document_view_edit_reindexing():
    from apps.runtime.memory.repository import memory_repository
    kb_id = "kb_test_crud_view"
    initial_text = "Section 1: Initial document content for RETEH assistant."

    # 1. Ingest
    ingest_res = await memory_repository.ingest_document(
        kb_id=kb_id,
        filename="specs.md",
        content=initial_text,
        file_type="markdown"
    )
    doc_id = ingest_res["doc_id"]
    assert doc_id is not None

    # 2. View / Fetch document with chunks
    doc_detail = await memory_repository.get_kb_document(doc_id)
    assert doc_detail is not None
    assert doc_detail["filename"] == "specs.md"
    assert doc_detail["content"] == initial_text
    assert len(doc_detail["chunks"]) >= 1

    # 3. Edit / Update document with new content and verify re-chunking
    updated_text = "Section 1: Updated document content.\nSection 2: Additional paragraph about autonomous agents."
    update_res = await memory_repository.update_kb_document(doc_id, "specs_v2.md", updated_text)
    assert update_res is not None
    assert update_res["filename"] == "specs_v2.md"
    assert "Section 2" in update_res["content"]
    assert len(update_res["chunks"]) >= 1

    # 4. Delete document
    del_ok = await memory_repository.delete_kb_document(doc_id)
    assert del_ok is True
    doc_after = await memory_repository.get_kb_document(doc_id)
    assert doc_after is None

    # Clean up test KB
    await memory_repository.delete_knowledge_base(kb_id)

