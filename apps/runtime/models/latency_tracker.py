"""
E2E Latency Tracker for Model Router.
Tracks real-time end-to-end latency metrics per model across streaming and generate operations.
"""

import time
from collections import deque
from typing import Dict, Any, Optional

class ModelLatencyStats:
    """Tracks latency samples and computed metrics for a single model."""

    def __init__(self, model_name: str, window_size: int = 50):
        self.model_name = model_name
        self.window_size = window_size
        self.history: deque[float] = deque(maxlen=window_size)
        self.last_latency_ms: Optional[float] = None
        self.min_latency_ms: Optional[float] = None
        self.max_latency_ms: Optional[float] = None
        self.total_samples: int = 0
        self.last_timestamp: float = 0.0

    def record(self, latency_ms: float):
        """Records an observed E2E latency measurement in milliseconds."""
        if latency_ms is None or latency_ms < 0:
            return
        clean_val = round(float(latency_ms), 1)
        self.total_samples += 1
        self.last_latency_ms = clean_val
        self.last_timestamp = time.time()
        self.history.append(clean_val)

        if self.min_latency_ms is None or clean_val < self.min_latency_ms:
            self.min_latency_ms = clean_val
        if self.max_latency_ms is None or clean_val > self.max_latency_ms:
            self.max_latency_ms = clean_val

    @property
    def avg_latency_ms(self) -> float:
        """Calculates rolling average E2E latency."""
        if not self.history:
            return 0.0
        return round(sum(self.history) / len(self.history), 1)

    @property
    def sample_count(self) -> int:
        return len(self.history)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "model": self.model_name,
            "last_latency_ms": self.last_latency_ms,
            "avg_latency_ms": self.avg_latency_ms,
            "min_latency_ms": self.min_latency_ms,
            "max_latency_ms": self.max_latency_ms,
            "sample_count": self.sample_count,
            "total_samples": self.total_samples,
            "last_timestamp": self.last_timestamp,
        }


class LatencyTracker:
    """Manages real-time latency metric tracking across all routed models."""

    def __init__(self, window_size: int = 50):
        self.window_size = window_size
        self._models: Dict[str, ModelLatencyStats] = {}

    def _normalize(self, model_name: Optional[str]) -> str:
        return (model_name or "unknown").strip().lower()

    def record(self, model_name: Optional[str], latency_ms: float):
        norm = self._normalize(model_name)
        if norm not in self._models:
            self._models[norm] = ModelLatencyStats(model_name or "unknown", window_size=self.window_size)
        self._models[norm].record(latency_ms)

    def get_metrics(self, model_name: Optional[str]) -> ModelLatencyStats:
        norm = self._normalize(model_name)
        if norm not in self._models:
            self._models[norm] = ModelLatencyStats(model_name or "unknown", window_size=self.window_size)
        return self._models[norm]

    def get_all_metrics(self) -> Dict[str, Dict[str, Any]]:
        return {name: stats.to_dict() for name, stats in self._models.items()}
