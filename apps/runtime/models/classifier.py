"""
Task & Coding Request Complexity Classifier.
Routes requests to Primary (SIMPLE) or Secondary (COMPLEX) models.

Classification Flow:
1. Fast rule-based heuristics (code blocks, keywords, stack traces, prompt length, multi-step patterns).
2. If inconclusive: prompts fallback/cheap model bypassing router & breaker stats with short timeout.
3. Caches results by prompt hash to avoid redundant probe requests.
4. Skips probe if fallback model is unhealthy, defaulting to SIMPLE.
"""

import os
import re
import hashlib
import asyncio
import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger("ModelClassifier")

# Configurable keywords indicating complexity
DEFAULT_COMPLEX_KEYWORDS = [
    "architecture", "refactor", "debug", "optimize", "optimization",
    "algorithm", "concurrency", "deadlock", "race condition", "benchmark",
    "distributed", "profiling", "memory leak", "multithreading", "asyncio loop",
    "scalable", "microservice", "ast parser", "reverse engineer", "compiler",
    "design pattern", "kubernetes", "database migration", "transaction isolation"
]

DEFAULT_COMPLEX_TOKEN_THRESHOLD = 500
DEFAULT_CODE_BLOCK_COUNT_THRESHOLD = 2
DEFAULT_CLASSIFIER_TIMEOUT_SEC = 2.0
MAX_CACHE_ENTRIES = 500

class ComplexityClassifier:
    """Decides if incoming request should route to Primary (SIMPLE) or Secondary (COMPLEX)."""

    def __init__(
        self,
        complex_keywords: Optional[List[str]] = None,
        token_threshold: int = DEFAULT_COMPLEX_TOKEN_THRESHOLD,
        code_block_threshold: int = DEFAULT_CODE_BLOCK_COUNT_THRESHOLD,
        timeout_sec: float = DEFAULT_CLASSIFIER_TIMEOUT_SEC
    ):
        self.complex_keywords = complex_keywords or DEFAULT_COMPLEX_KEYWORDS
        self.token_threshold = int(os.getenv("CLASSIFIER_TOKEN_THRESHOLD", token_threshold))
        self.code_block_threshold = int(os.getenv("CLASSIFIER_CODE_BLOCK_THRESHOLD", code_block_threshold))
        self.timeout_sec = float(os.getenv("CLASSIFIER_TIMEOUT_SEC", timeout_sec))
        self._cache: Dict[str, str] = {}

    def _get_cache_key(self, full_prompt: str) -> str:
        return hashlib.sha256(full_prompt.encode("utf-8")).hexdigest()

    def evaluate_heuristics(self, messages: List[Dict[str, Any]]) -> Optional[str]:
        """
        Runs fast deterministic rule-based heuristics.
        Returns "SIMPLE", "COMPLEX", or None if inconclusive.
        """
        combined_text = []
        for m in messages:
            content = m.get("content", "")
            if isinstance(content, str):
                combined_text.append(content)
            elif isinstance(content, list):
                for part in content:
                    if isinstance(part, dict) and "text" in part:
                        combined_text.append(part["text"])

        full_prompt = "\n".join(combined_text).lower()
        if not full_prompt.strip():
            return "SIMPLE"

        # Check in-memory classification cache
        cache_key = self._get_cache_key(full_prompt)
        if cache_key in self._cache:
            return self._cache[cache_key]

        # 1. Stack trace detection
        if "traceback (most recent call last)" in full_prompt or re.search(r"\b(nullpointerexception|segmentation fault|fatal error:)\b", full_prompt):
            self._set_cache(cache_key, "COMPLEX")
            return "COMPLEX"

        # 2. Multiple code blocks or multiple file references
        code_blocks = len(re.findall(r"```", full_prompt)) // 2
        file_references = len(re.findall(r"\b[\w\-\.\/]+\.(py|js|ts|cpp|c|go|rs|java|cs|html|css|json|yaml|sql)\b", full_prompt))
        if code_blocks >= self.code_block_threshold or file_references >= 3:
            self._set_cache(cache_key, "COMPLEX")
            return "COMPLEX"

        # 3. Multi-step requirement indicators
        multi_step_patterns = [
            "step 1", "step 2", "1.", "2.", "firstly", "secondly", "phase 1", "phase 2",
            "implement the following steps", "acceptance criteria"
        ]
        matched_steps = sum(1 for p in multi_step_patterns if p in full_prompt)
        if matched_steps >= 3:
            self._set_cache(cache_key, "COMPLEX")
            return "COMPLEX"

        # 4. Complex keywords matching
        matched_keywords = [kw for kw in self.complex_keywords if kw in full_prompt]
        if len(matched_keywords) >= 2:
            self._set_cache(cache_key, "COMPLEX")
            return "COMPLEX"
        elif len(matched_keywords) == 1 and len(full_prompt) > 800:
            self._set_cache(cache_key, "COMPLEX")
            return "COMPLEX"

        # 5. Very short or straightforward task queries -> SIMPLE
        if len(full_prompt) < 160 and code_blocks == 0 and len(matched_keywords) == 0:
            self._set_cache(cache_key, "SIMPLE")
            return "SIMPLE"

        # 6. Length threshold
        char_count = len(full_prompt)
        approx_tokens = char_count // 4
        if approx_tokens > self.token_threshold:
            self._set_cache(cache_key, "COMPLEX")
            return "COMPLEX"

        # Inconclusive
        return None

    def _set_cache(self, key: str, value: str):
        if len(self._cache) >= MAX_CACHE_ENTRIES:
            # Drop earliest entry
            first_key = next(iter(self._cache))
            del self._cache[first_key]
        self._cache[key] = value

    async def classify(
        self,
        messages: List[Dict[str, Any]],
        fallback_provider: Optional[Any] = None,
        fallback_model: Optional[str] = None,
        is_fallback_healthy: bool = True
    ) -> str:
        """
        Classifies request into 'SIMPLE' or 'COMPLEX'.
        Caches results and skips probe if fallback is unhealthy.
        """
        # Step 1: Rule-based heuristics (also checks cache)
        heuristic_result = self.evaluate_heuristics(messages)
        if heuristic_result is not None:
            return heuristic_result

        # Step 2: Skip probe if fallback provider is unhealthy or unconfigured
        if not fallback_provider or not fallback_model or not is_fallback_healthy:
            return "SIMPLE"

        # Check full prompt for cache key
        combined_text = [m.get("content", "") for m in messages if isinstance(m.get("content", ""), str)]
        cache_key = self._get_cache_key("\n".join(combined_text).lower())
        if cache_key in self._cache:
            return self._cache[cache_key]

        try:
            user_msg = next((m.get("content", "") for m in reversed(messages) if m.get("role") == "user"), "")
            if isinstance(user_msg, list):
                user_msg = " ".join(p.get("text", "") for p in user_msg if isinstance(p, dict))

            probe_messages = [
                {
                    "role": "system",
                    "content": "Classify the user prompt as either SIMPLE (general question, basic chat, single-step code) or COMPLEX (architecture, refactor, debugging, multi-file, advanced algorithm). Answer ONLY with 'SIMPLE' or 'COMPLEX'."
                },
                {
                    "role": "user",
                    "content": f"Prompt: {user_msg[:600]}\nClassification:"
                }
            ]

            # Direct isolated call with short timeout, not queueing behind user traffic
            async with asyncio.timeout(self.timeout_sec):
                res = await fallback_provider.generate(
                    probe_messages,
                    model=fallback_model,
                    temperature=0.0,
                    max_tokens=10
                )
                raw_text = (res.content or "").strip().upper()
                result = "COMPLEX" if "COMPLEX" in raw_text else "SIMPLE"
                self._set_cache(cache_key, result)
                return result

        except Exception as e:
            logger.debug(f"Classifier probe bypassed/timed out ({e}); defaulting to SIMPLE.")
            self._set_cache(cache_key, "SIMPLE")
            return "SIMPLE"
