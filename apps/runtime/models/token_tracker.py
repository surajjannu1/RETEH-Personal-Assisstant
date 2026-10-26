"""
Real-time Token Metric Tracker for Models.
Tracks context window limits, token consumption, and tokens available to use in real-time.
"""

from typing import Dict, Any, Optional
from apps.runtime.models.capabilities import get_model_capabilities

class ModelTokenStats:
    """Tracks token capacities and real-time available tokens for a specific model."""

    def __init__(self, model_name: str, max_context: Optional[int] = None):
        self.model_name = model_name
        caps = get_model_capabilities(model_name)
        self.max_context: int = max_context or caps.get("max_context", 32768)
        self.tokens_used: int = 0

    def record_usage(self, token_count: int):
        """Records consumed tokens from a generation or stream session."""
        if token_count and token_count > 0:
            self.tokens_used += int(token_count)

    def reset_usage(self):
        """Resets consumed token count."""
        self.tokens_used = 0

    @property
    def tokens_available(self) -> int:
        """Returns the real-time available tokens remaining to use."""
        return max(0, self.max_context - self.tokens_used)

    @property
    def available_percent(self) -> float:
        """Returns percentage of context tokens still available."""
        if self.max_context <= 0:
            return 0.0
        return round((self.tokens_available / self.max_context) * 100.0, 1)

    def to_dict(self, is_enabled: bool = True) -> Dict[str, Any]:
        avail = self.tokens_available if is_enabled else 0
        pct = self.available_percent if is_enabled else 0.0
        
        # Formatted short strings for UI display
        if avail >= 1_000_000:
            short_display = f"{round(avail / 1_000_000, 1)}M tokens"
        elif avail >= 1_000:
            short_display = f"{round(avail / 1_000, 1)}K tokens"
        else:
            short_display = f"{avail} tokens"

        return {
            "model": self.model_name,
            "max_context": self.max_context,
            "tokens_used": self.tokens_used,
            "tokens_available": avail,
            "available_percent": pct,
            "display": f"{avail:,} tokens available",
            "short_display": short_display,
            "is_enabled": is_enabled
        }


class TokenTracker:
    """Singleton tracker maintaining real-time token metrics across all models."""

    def __init__(self):
        self._models: Dict[str, ModelTokenStats] = {}

    def _normalize(self, model_name: Optional[str]) -> str:
        return (model_name or "unknown").strip().lower()

    def get_or_create(self, model_name: Optional[str]) -> ModelTokenStats:
        key = self._normalize(model_name)
        if key not in self._models:
            self._models[key] = ModelTokenStats(model_name or "unknown")
        return self._models[key]

    def record_usage(self, model_name: Optional[str], token_count: int):
        stats = self.get_or_create(model_name)
        stats.record_usage(token_count)

    def get_metrics(self, model_name: Optional[str], is_enabled: bool = True) -> Dict[str, Any]:
        stats = self.get_or_create(model_name)
        return stats.to_dict(is_enabled=is_enabled)

    def get_all_metrics(self) -> Dict[str, Dict[str, Any]]:
        return {k: v.to_dict() for k, v in self._models.items()}


# Global singleton instance
token_tracker = TokenTracker()
