import math
import struct
import hashlib
import httpx
import logging
from typing import List, Union

logger = logging.getLogger("EmbeddingEngine")

STOPWORDS = {
    'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'as', 'at',
    'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'could', 'did', 'do',
    'does', 'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have', 'having',
    'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'i', 'if', 'in', 'into', 'is', 'it',
    'its', 'itself', 'just', 'me', 'more', 'most', 'my', 'myself', 'no', 'nor', 'not', 'now', 'of', 'off', 'on',
    'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 'same', 'she',
    'should', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then',
    'there', 'these', 'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was',
    'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'with', 'would', 'you', 'your'
}

class EmbeddingEngine:
    """
    Zero-Dependency Embedding Engine implementing:
    1. Cosine similarity formula (Blueprint §3.4): cos(A, B) = (A · B) / (||A|| * ||B||)
    2. Local fast semantic feature vectorizer (384-dimensional unit vector) using pure Python
    3. Resilient Ollama / External API embedding integration with zero-downtime fallback.
    """

    def __init__(self, dimension: int = 384, ollama_url: str = "http://localhost:11434"):
        self.dimension = dimension
        self.ollama_url = ollama_url
        self._ollama_model = "nomic-embed-text"

    def clean_tokens(self, text: str) -> List[str]:
        import re
        words = re.findall(r'[a-zA-Z0-9_\-\$]+', text.lower())
        return [w for w in words if w not in STOPWORDS and len(w) > 1]

    def embed_text_local(self, text: str) -> List[float]:
        """
        Fast, deterministic 384-dimensional dense semantic feature vector.
        Uses stopword-filtered token frequencies, sub-word character n-grams,
        and L2 unit normalization without requiring external libraries.
        """
        if not text:
            return [0.0] * self.dimension

        tokens = self.clean_tokens(text)
        if not tokens:
            tokens = text.lower().split()

        vector = [0.0] * self.dimension

        tf = {}
        for t in tokens:
            tf[t] = tf.get(t, 0) + 1

        for word, count in tf.items():
            weight = 1.0 + math.log(1.0 + count)
            # Primary word hash
            h = int(hashlib.sha256(word.encode('utf-8')).hexdigest()[:8], 16)
            vector[h % self.dimension] += weight * 2.0

            # Sub-word character trigrams for morphological similarity
            if len(word) >= 3:
                for j in range(len(word) - 2):
                    tri = word[j:j+3]
                    th = int(hashlib.md5(tri.encode('utf-8')).hexdigest()[:8], 16)
                    vector[th % self.dimension] += weight * 0.5

        # L2 Unit Normalization: ||vector|| = 1.0
        norm_sq = sum(x * x for x in vector)
        norm = math.sqrt(norm_sq)
        if norm > 1e-8:
            return [x / norm for x in vector]
        return vector

    async def get_embedding(self, text: str) -> List[float]:
        """
        Retrieves dense embedding. Tries Ollama embedding if accessible,
        falling back seamlessly to local semantic vectorizer.
        """
        if not text:
            return [0.0] * self.dimension

        # Attempt Ollama if reachable
        try:
            async with httpx.AsyncClient(timeout=1.5) as client:
                res = await client.post(
                    f"{self.ollama_url}/api/embeddings",
                    json={"model": self._ollama_model, "prompt": text[:2000]}
                )
                if res.status_code == 200:
                    data = res.json()
                    raw_emb = data.get("embedding")
                    if raw_emb and len(raw_emb) > 0:
                        norm = math.sqrt(sum(x * x for x in raw_emb))
                        if norm > 1e-8:
                            return [float(x / norm) for x in raw_emb]
        except Exception:
            pass

        return self.embed_text_local(text)

    def get_embedding_sync(self, text: str) -> List[float]:
        """Synchronous local embedding generation."""
        return self.embed_text_local(text)

    @staticmethod
    def cosine_similarity(vec_a: List[float], vec_b: List[float]) -> float:
        """
        Calculates cosine similarity (Blueprint §3.4):
        cos(A, B) = (A · B) / (||A|| * ||B||)
        Range: 0.0 to 1.0
        """
        if not vec_a or not vec_b or len(vec_a) != len(vec_b):
            return 0.0

        dot = 0.0
        norm_a_sq = 0.0
        norm_b_sq = 0.0

        for a, b in zip(vec_a, vec_b):
            dot += a * b
            norm_a_sq += a * a
            norm_b_sq += b * b

        if norm_a_sq < 1e-12 or norm_b_sq < 1e-12:
            return 0.0

        norm_a = math.sqrt(norm_a_sq)
        norm_b = math.sqrt(norm_b_sq)

        sim = dot / (norm_a * norm_b)
        return float(max(0.0, min(1.0, sim)))

    @staticmethod
    def serialize_vector(vector: List[float]) -> bytes:
        """Serializes float vector to bytes for SQLite BLOB storage."""
        if not vector:
            vector = [0.0] * 384
        dim = len(vector)
        return struct.pack(f"{dim}f", *vector)

    @staticmethod
    def deserialize_vector(blob: bytes) -> List[float]:
        """Deserializes SQLite BLOB to list of floats."""
        if not blob:
            return [0.0] * 384
        dim = len(blob) // 4
        return list(struct.unpack(f"{dim}f", blob))

embedding_engine = EmbeddingEngine()
