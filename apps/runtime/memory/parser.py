import io
import re
from typing import Dict, Any, Optional

class DocumentParser:
    """
    Native PDF and Office Document Parser (Blueprint §5.1):
    Extracts text, structural sections, and metadata from PDF, DOCX, Markdown, Code, and Text files.
    """

    @staticmethod
    def extract_text_from_pdf(content_bytes: bytes) -> Dict[str, Any]:
        """
        Extracts textual content page by page from a binary PDF using pypdf.
        Annotates section headers per page to improve chunk boundary detection (§3.9).
        """
        import pypdf

        pdf_stream = io.BytesIO(content_bytes)
        reader = pypdf.PdfReader(pdf_stream)
        num_pages = len(reader.pages)
        page_texts = []

        for idx, page in enumerate(reader.pages):
            try:
                extracted = page.extract_text()
                if extracted and extracted.strip():
                    page_header = f"### Page {idx + 1}\n"
                    page_texts.append(f"{page_header}{extracted.strip()}")
            except Exception:
                continue

        full_text = "\n\n".join(page_texts).strip()
        if not full_text:
            full_text = "[PDF contains scanned image pages or non-extractable text]"

        return {
            "text": full_text,
            "page_count": num_pages,
            "char_count": len(full_text),
            "file_type": "pdf"
        }

    @staticmethod
    def extract_text_from_docx(content_bytes: bytes) -> Dict[str, Any]:
        """
        Extracts paragraphs and table cell text from binary DOCX using python-docx.
        """
        import docx

        doc_stream = io.BytesIO(content_bytes)
        doc = docx.Document(doc_stream)
        lines = []

        # Extract paragraphs
        for p in doc.paragraphs:
            text = p.text.strip()
            if text:
                if p.style and p.style.name and p.style.name.startswith("Heading"):
                    lines.append(f"## {text}")
                else:
                    lines.append(text)

        # Extract tables
        for table in doc.tables:
            for row in table.rows:
                row_cells = [cell.text.strip().replace('\n', ' ') for cell in row.cells if cell.text.strip()]
                if row_cells:
                    lines.append(" | ".join(row_cells))

        full_text = "\n\n".join(lines).strip()
        return {
            "text": full_text,
            "page_count": 1,
            "char_count": len(full_text),
            "file_type": "docx"
        }

    @classmethod
    def parse_file_bytes(cls, filename: str, content_bytes: bytes) -> Dict[str, Any]:
        """
        Inspects file extension and extracts structured text.
        """
        ext = filename.lower().split('.')[-1] if '.' in filename else 'txt'

        if ext == 'pdf':
            return cls.extract_text_from_pdf(content_bytes)
        elif ext in ['docx', 'doc']:
            return cls.extract_text_from_docx(content_bytes)
        elif ext in ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp']:
            import base64
            try:
                from PIL import Image
                img = Image.open(io.BytesIO(content_bytes))
                w, h = img.size
                fmt = (img.format or ext).lower()
                mime = f"image/{'jpeg' if fmt in ['jpg', 'jpeg'] else fmt}"
                b64_str = base64.b64encode(content_bytes).decode('ascii')
                data_url = f"data:{mime};base64,{b64_str}"

                ocr_text = ""
                try:
                    import pytesseract
                    ocr_text = pytesseract.image_to_string(img).strip()
                except Exception:
                    pass

                text_content = f"Image: {filename}\nFormat: {img.format}, Dimensions: {w}x{h} px, Color Mode: {img.mode}"
                if ocr_text:
                    text_content += f"\n\nExtracted OCR Text:\n{ocr_text}"

                return {
                    "text": text_content,
                    "page_count": 1,
                    "char_count": len(text_content),
                    "file_type": "image",
                    "data_url": data_url,
                    "image_metadata": {"width": w, "height": h, "format": img.format, "mode": img.mode}
                }
            except Exception:
                b64_str = base64.b64encode(content_bytes).decode('ascii')
                data_url = f"data:image/{ext};base64,{b64_str}"
                desc = f"Image File: {filename} ({len(content_bytes)} bytes)"
                return {
                    "text": desc,
                    "page_count": 1,
                    "char_count": len(desc),
                    "file_type": "image",
                    "data_url": data_url
                }
        else:
            # Plain text / Markdown / JSON / Python / Code / CSV
            try:
                decoded = content_bytes.decode('utf-8')
            except UnicodeDecodeError:
                decoded = content_bytes.decode('latin-1', errors='replace')

            return {
                "text": decoded.strip(),
                "page_count": 1,
                "char_count": len(decoded),
                "file_type": ext
            }

doc_parser = DocumentParser()
