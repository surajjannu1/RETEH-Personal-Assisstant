import re
import math
import asyncio
import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger("SelfConsistency")

class SelfConsistencyVoter:
    """
    Self-Consistency Voting for Complex Reasoning (Blueprint §4.3):
    1. Samples N reasoning trajectories using non-zero temperature (T > 0).
    2. Extracts candidate conclusions/answers from each trajectory.
    3. Clusters equivalent answers together.
    4. Selects the majority consensus answer and calculates confidence:
       C = majority_count / N
    """

    COMPLEX_REASONING_KEYWORDS = [
        "step by step", "step-by-step", "solve for", "calculate", "prove",
        "derive", "logic puzzle", "riddle", "reasoning", "deduce", "probability",
        "odds of", "self consistency", "self-consistency", "verify mathematically",
        "trade-offs", "analytical comparison", "evaluate rigorously", "chain of thought",
        "how many ways", "permutation", "combination"
    ]

    def is_reasoning_query(self, message: str) -> bool:
        """Determines if a query demands multi-path self-consistency reasoning."""
        if not message:
            return False
        lower = message.lower()
        if any(kw in lower for kw in self.COMPLEX_REASONING_KEYWORDS):
            return True
        # Check for complex math equations or multiple questions
        if re.search(r'\b(?:if|given|assume)\b.*\b(?:then|what is|find|calculate)\b', lower, re.DOTALL):
            return True
        return False

    def normalize_answer(self, raw_ans: str) -> str:
        """Normalizes an extracted answer string for cluster comparison."""
        if not raw_ans:
            return ""
        # Clean markdown, math notation, and quotes
        clean = re.sub(r'[\*\$`"\'\(\)]', '', raw_ans).strip()
        # Normalize numeric representations (e.g. 42.0 -> 42, $1,000 -> 1000)
        num_clean = re.sub(r'[,\$]', '', clean)
        try:
            val = float(num_clean)
            if val.is_integer():
                return str(int(val))
            return f"{val:.4g}"
        except ValueError:
            pass
        # Normalize text
        clean = re.sub(r'\s+', ' ', clean).strip().lower()
        # Remove trailing punctuation
        clean = clean.rstrip(".,;!")
        return clean

    def extract_answer(self, trajectory_text: str) -> str:
        """
        Extracts the final conclusion or answer from a reasoning trajectory.
        Supports GSM8K format (####), explicit conclusion headers, and terminal sentences.
        """
        if not trajectory_text:
            return ""

        # Pattern 1: GSM8K format '#### <answer>'
        m = re.search(r'####\s*([^\n]+)', trajectory_text)
        if m:
            return m.group(1).strip()

        # Pattern 2: Explicit answer/conclusion declarations
        patterns = [
            r'(?i)(?:the\s+)?final\s+answer\s+is[:\s]*([^\n]+?)(?:\.\s+|\.$|\n|$)',
            r'(?i)\*\*(?:final\s+)?answer:\*\*\s*([^\n]+?)(?:\.\s+|\.$|\n|$)',
            r'(?i)(?:^|\n)answer:\s*([^\n]+?)(?:\.\s+|\.$|\n|$)',
            r'(?i)(?:^|\n)conclusion:\s*([^\n]+?)(?:\.\s+|\.$|\n|$)',
            r'(?i)(?:^|\n)result:\s*([^\n]+?)(?:\.\s+|\.$|\n|$)',
            r'(?i)(?:therefore|thus|hence|in conclusion)[,\s]+(?:we have|the answer is|it follows that)?\s*([^\n]+?)(?:\.\s+|\.$|\n|$)'
        ]

        for pat in patterns:
            match = re.search(pat, trajectory_text)
            if match:
                cand = match.group(1).strip()
                if len(cand) >= 1 and len(cand) <= 120:
                    return cand

        # Pattern 3: Fallback to the last non-empty line or concluding sentence
        lines = [l.strip() for l in trajectory_text.strip().split("\n") if l.strip()]
        if lines:
            last_line = lines[-1]
            # Strip markdown bullets
            last_line = re.sub(r'^(?:[-*•]|\d+\.)\s*', '', last_line).strip()
            # If last line has multiple sentences, take the last sentence
            sentences = re.split(r'(?<=[.!?])\s+', last_line)
            if sentences:
                cand = sentences[-1].strip()
                if cand:
                    return cand[:120]
            return last_line[:120]

        return ""

    def cluster_and_vote(self, trajectories: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Clusters sampled reasoning trajectories by their extracted answers
        and selects the majority consensus candidate.
        """
        if not trajectories:
            return {
                "chosen_response": "",
                "consensus_answer": "",
                "confidence": 0.0,
                "consensus_count": 0,
                "sample_count": 0,
                "clusters": []
            }

        clusters: Dict[str, List[int]] = {}
        raw_answers = []

        for idx, traj in enumerate(trajectories):
            content = traj.get("content", "")
            raw_ans = self.extract_answer(content)
            norm_ans = self.normalize_answer(raw_ans)
            raw_answers.append({"index": idx, "raw": raw_ans, "norm": norm_ans})

            # Check if this matches an existing cluster via normalized equality or high token overlap
            matched_key = None
            for key in clusters.keys():
                if norm_ans == key:
                    matched_key = key
                    break
                # Fuzzy word overlap match for longer text conclusions
                tokens_a = set(norm_ans.split())
                tokens_b = set(key.split())
                if tokens_a and tokens_b:
                    overlap = len(tokens_a.intersection(tokens_b)) / max(len(tokens_a), len(tokens_b))
                    if overlap >= 0.85:
                        matched_key = key
                        break

            if matched_key:
                clusters[matched_key].append(idx)
            else:
                clusters[norm_ans] = [idx]

        # Find cluster with majority votes
        sorted_clusters = sorted(clusters.items(), key=lambda x: len(x[1]), reverse=True)
        majority_key, majority_indices = sorted_clusters[0]

        majority_count = len(majority_indices)
        total_samples = len(trajectories)
        confidence = round(majority_count / total_samples, 3) if total_samples > 0 else 0.0

        # Pick the most comprehensive/articulate trajectory from the majority cluster
        majority_trajectories = [trajectories[i] for i in majority_indices]
        # Sort by content length (more detailed chain-of-thought)
        best_trajectory = max(majority_trajectories, key=lambda t: len(t.get("content", "")))

        cluster_summary = [
            {
                "answer": k,
                "count": len(v),
                "percentage": round((len(v) / total_samples) * 100, 1)
            }
            for k, v in sorted_clusters
        ]

        return {
            "chosen_response": best_trajectory.get("content", ""),
            "chosen_provider": best_trajectory.get("provider", "unknown"),
            "chosen_model": best_trajectory.get("model", "unknown"),
            "consensus_answer": majority_key,
            "confidence": confidence,
            "consensus_count": majority_count,
            "sample_count": total_samples,
            "clusters": cluster_summary,
            "raw_answers": raw_answers
        }

    async def sample_and_vote(
        self,
        router,
        messages: List[Dict[str, str]],
        provider: Optional[str] = None,
        model: Optional[str] = None,
        samples: int = 3,
        base_temperature: float = 0.7
    ) -> Dict[str, Any]:
        """
        Samples N independent reasoning paths with non-zero temperature,
        evaluates candidate answers, and returns the voted consensus.
        """
        samples = max(2, min(5, samples))
        temps = [base_temperature + ((i - (samples // 2)) * 0.1) for i in range(samples)]
        temps = [max(0.2, min(1.0, t)) for t in temps]

        async def _sample_one(t: float, idx: int):
            try:
                res = await router.route_and_generate(
                    messages=messages,
                    provider_name=provider,
                    model=model,
                    temperature=t
                )
                return {
                    "index": idx,
                    "content": res.content,
                    "provider": res.provider,
                    "model": res.model,
                    "temperature": t,
                    "metrics": res.metrics
                }
            except Exception as e:
                logger.warning(f"Self-consistency sample {idx} failed: {e}")
                return None

        tasks = [_sample_one(temps[i], i) for i in range(samples)]
        results = await asyncio.gather(*tasks)
        valid_trajectories = [r for r in results if r and r.get("content")]

        if not valid_trajectories:
            raise RuntimeError("All self-consistency reasoning samples failed.")

        voted = self.cluster_and_vote(valid_trajectories)
        return voted

# Global Singleton
self_consistency_voter = SelfConsistencyVoter()
