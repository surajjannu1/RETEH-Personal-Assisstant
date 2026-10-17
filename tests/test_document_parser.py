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
