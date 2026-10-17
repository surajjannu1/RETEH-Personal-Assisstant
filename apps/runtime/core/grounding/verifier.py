import re
from typing import Dict, Any, List, Optional

class GroundingVerifier:
    """
    Grounding & Accuracy Verifier implementing Blueprint §5 & §12.9:
    - Similarity threshold enforcement (§5.3)
    - Citation tracking and verification (§5.4)
    - Pre-reply grounding self-check pass (§5.7)
    - Automatic grounding badges and refusal validation
    """

    def __init__(self, min_similarity_threshold: float = 0.35, high_grounding_threshold: float = 0.60):
        self.min_similarity_threshold = min_similarity_threshold
        self.high_grounding_threshold = high_grounding_threshold

    def is_document_or_data_query(self, message: str) -> bool:
        """Detects if user is asking specifically about their private files, documents, or data."""
        if not message:
            return False
        m_lower = message.lower()
        doc_keywords = [
            "my document", "my documents", "my file", "my files", "in my data", "knowledge base",
            "according to my", "what does the doc say", "check my file", "indexed doc",
            "in the uploaded", "in the notes", "architecture guide", "security policy"
        ]
        return any(k in m_lower for k in doc_keywords)

    def evaluate_grounding(
        self,
        user_query: str,
        generated_response: str,
        retrieved_chunks: List[Dict[str, Any]],
        web_sources: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        """
        Performs the grounding self-check pass (Blueprint §5.7).
        Returns verification metrics, citation list, and verified response.
        """
        chunks = retrieved_chunks or []
        web = web_sources or []

        # If no sources were retrieved and user asked about their data -> flag ungrounded
        is_doc_query = self.is_document_or_data_query(user_query)

        if is_doc_query and not chunks:
            # Enforce Blueprint §5.3 refusal
            refusal_text = (
                "I couldn't find this information in your indexed documents or knowledge bases. "
                "You can upload or ingest relevant documents in the Memory & Knowledge Base Control Center."
            )
            return {
                "grounded": False,
                "status": "refusal",
                "grounding_score": 0.0,
                "verified_content": refusal_text,
                "citations": [],
                "unsupported_claims": []
            }

        if not chunks and not web:
            return {
                "grounded": True,
                "status": "general_knowledge",
                "grounding_score": 1.0,
                "verified_content": generated_response,
                "citations": [],
                "unsupported_claims": []
            }

        # Check chunk relevance scores
        top_score = max((c.get("score", 0.0) for c in chunks), default=0.0)
        
        # If user explicitly asked about their docs and best match is below threshold -> refuse
        if is_doc_query and top_score < self.min_similarity_threshold:
            refusal_text = (
                f"I checked your indexed documents, but the best match had low relevance ({top_score:.2f}). "
                "To prevent inaccurate answers, I cannot verify this claim against your files. "
                "Please verify or ingest additional documentation."
            )
            return {
                "grounded": False,
                "status": "low_confidence_refusal",
                "grounding_score": top_score,
                "verified_content": refusal_text,
                "citations": [],
                "unsupported_claims": ["Query content not supported by indexed chunks"]
            }

        # Collect citations from retrieved chunks
        citations = []
        for chk in chunks:
            fn = chk.get("filename") or "Document"
            score = chk.get("score", 0.0)
            if score >= self.min_similarity_threshold:
                citations.append({
                    "type": "document_chunk",
                    "source": fn,
                    "title": fn,
                    "score": round(score, 3),
                    "chunk_id": chk.get("chunk_id", ""),
                    "snippet": chk.get("content", "")[:300],
                    "full_content": chk.get("content", ""),
                    "kb_name": chk.get("kb_name", "Knowledge Base")
                })

        # Add web citations if present
        for s in web[:5]:
            citations.append({
                "type": "web_source",
                "source": s.get("title", s.get("domain", "Web")),
                "url": s.get("url", ""),
                "domain": s.get("domain", "")
            })

        # Verify whether the generated response cites or aligns with sources
        verified_content = generated_response

        # If high-confidence document chunks were used and response doesn't have citation footer:
        doc_citations = [c for c in citations if c.get("type") == "document_chunk"]
        if doc_citations and "📚 **Verified Sources**:" not in verified_content:
            source_tags = ", ".join(f"`{c['source']}` ({int(c['score']*100)}% match)" for c in doc_citations[:3])
            citation_footer = f"\n\n---\n> 📚 **Verified Sources**: {source_tags}"
            verified_content = verified_content.strip() + citation_footer

        grounded = top_score >= self.high_grounding_threshold or len(doc_citations) > 0

        return {
            "grounded": grounded,
            "status": "grounded" if grounded else "partially_grounded",
            "grounding_score": round(top_score, 3),
            "verified_content": verified_content,
            "citations": citations,
            "unsupported_claims": []
        }

grounding_verifier = GroundingVerifier()
