import re
import math
from typing import List, Dict, Any

class DocumentChunker:
    """
    Document Chunking Engine implementing Blueprint Formula 3.9:
    number_of_chunks ≈ doc_tokens / (chunk_size - overlap)
    Configurable chunk sizes (default 400 tokens) with 15% overlap.
    Preserves Markdown sections, code fences, and paragraphs.
    """

    def __init__(self, target_chunk_tokens: int = 400, overlap_ratio: float = 0.15):
        self.target_chunk_tokens = max(50, target_chunk_tokens)
        self.overlap_ratio = max(0.0, min(0.4, overlap_ratio))
        self.overlap_tokens = int(self.target_chunk_tokens * self.overlap_ratio)

    @staticmethod
    def estimate_tokens(text: str) -> int:
        """Estimates token count: ~4 characters or ~0.75 words per token."""
        if not text:
            return 0
        words = len(text.split())
        chars = len(text)
        return max(1, max(int(words * 1.33), int(chars / 4)))

    def chunk_text(self, text: str, doc_metadata: Dict[str, Any] | None = None) -> List[Dict[str, Any]]:
        """
        Splits raw text / markdown into overlapping chunks while preserving semantic breaks.
        """
        if not text or not text.strip():
            return []

        meta = doc_metadata or {}
        raw_text = text.strip()
        total_tokens = self.estimate_tokens(raw_text)

        # If text has multiple markdown sections, split by sections even if total size is moderate
        has_sections = bool(re.search(r'(?m)^#{1,3}\s+', raw_text))

        # If text is small enough and has no distinct sections, return as single chunk
        if total_tokens <= self.target_chunk_tokens and not has_sections:
            return [
                {
                    "chunk_index": 0,
                    "content": raw_text,
                    "token_count": total_tokens,
                    "metadata": {**meta, "start_char": 0, "end_char": len(raw_text)}
                }
            ]

        # Split into structural blocks (markdown headers or paragraphs)
        if has_sections:
            raw_blocks = re.split(r'(?m)(?=^#{1,3}\s+)', raw_text)
            sections = [b.strip() for b in raw_blocks if b.strip()]
            chunks: List[Dict[str, Any]] = []
            for sec in sections:
                sec_tokens = self.estimate_tokens(sec)
                if sec_tokens <= self.target_chunk_tokens:
                    chunks.append({
                        "chunk_index": len(chunks),
                        "content": sec,
                        "token_count": sec_tokens,
                        "metadata": {**meta, "start_char": raw_text.find(sec), "end_char": raw_text.find(sec) + len(sec)}
                    })
                else:
                    # Section is large, split into sub-paragraphs
                    sub_paras = re.split(r'\n{2,}', sec)
                    curr_p = []
                    curr_tok = 0
                    for p in sub_paras:
                        p_tok = self.estimate_tokens(p)
                        if curr_tok + p_tok > self.target_chunk_tokens and curr_p:
                            c_text = "\n\n".join(curr_p)
                            chunks.append({
                                "chunk_index": len(chunks),
                                "content": c_text,
                                "token_count": self.estimate_tokens(c_text),
                                "metadata": meta
                            })
                            curr_p = [p]
                            curr_tok = p_tok
                        else:
                            curr_p.append(p)
                            curr_tok += p_tok
                    if curr_p:
                        c_text = "\n\n".join(curr_p)
                        chunks.append({
                            "chunk_index": len(chunks),
                            "content": c_text,
                            "token_count": self.estimate_tokens(c_text),
                            "metadata": meta
                        })
            return chunks

        paragraphs = re.split(r'\n{2,}', raw_text)
        chunks: List[Dict[str, Any]] = []

        current_block: List[str] = []
        current_tokens = 0
        current_start_char = 0
        running_char_pos = 0

        for para in paragraphs:
            para = para.strip()
            if not para:
                continue

            para_tokens = self.estimate_tokens(para)

            # If a single paragraph is larger than target_chunk_tokens, split it by sentences
            if para_tokens > self.target_chunk_tokens:
                sentences = re.split(r'(?<=[.!?])\s+', para)
                for sentence in sentences:
                    s_tokens = self.estimate_tokens(sentence)
                    if current_tokens + s_tokens > self.target_chunk_tokens and current_block:
                        chunk_text = "\n\n".join(current_block)
                        chunks.append({
                            "chunk_index": len(chunks),
                            "content": chunk_text,
                            "token_count": self.estimate_tokens(chunk_text),
                            "metadata": {
                                **meta,
                                "start_char": current_start_char,
                                "end_char": current_start_char + len(chunk_text)
                            }
                        })
                        # Overlap: keep the tail of current_block
                        tail_tokens = 0
                        tail_blocks = []
                        for b in reversed(current_block):
                            b_tok = self.estimate_tokens(b)
                            if tail_tokens + b_tok <= self.overlap_tokens:
                                tail_blocks.insert(0, b)
                                tail_tokens += b_tok
                            else:
                                break
                        current_block = tail_blocks
                        current_tokens = tail_tokens
                        current_start_char = running_char_pos

                    current_block.append(sentence)
                    current_tokens += s_tokens
                    running_char_pos += len(sentence) + 1
                continue

            if current_tokens + para_tokens > self.target_chunk_tokens and current_block:
                chunk_text = "\n\n".join(current_block)
                chunks.append({
                    "chunk_index": len(chunks),
                    "content": chunk_text,
                    "token_count": self.estimate_tokens(chunk_text),
                    "metadata": {
                        **meta,
                        "start_char": current_start_char,
                        "end_char": current_start_char + len(chunk_text)
                    }
                })
                # Overlap retention
                tail_tokens = 0
                tail_blocks = []
                for b in reversed(current_block):
                    b_tok = self.estimate_tokens(b)
                    if tail_tokens + b_tok <= self.overlap_tokens:
                        tail_blocks.insert(0, b)
                        tail_tokens += b_tok
                    else:
                        break
                current_block = tail_blocks
                current_tokens = tail_tokens
                current_start_char = running_char_pos

            current_block.append(para)
            current_tokens += para_tokens
            running_char_pos += len(para) + 2

        if current_block:
            chunk_text = "\n\n".join(current_block)
            chunks.append({
                "chunk_index": len(chunks),
                "content": chunk_text,
                "token_count": self.estimate_tokens(chunk_text),
                "metadata": {
                    **meta,
                    "start_char": current_start_char,
                    "end_char": current_start_char + len(chunk_text)
                }
            })

        return chunks

chunker = DocumentChunker()
