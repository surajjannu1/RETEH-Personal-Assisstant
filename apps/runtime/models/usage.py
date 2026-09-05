import time
from dataclasses import dataclass, field
from typing import Dict, Any

@dataclass
class UsageMetrics:
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0
    latency_ms: float = 0.0

@dataclass
class ModelResponse:
    content: str
    provider: str
    model: str
    metrics: UsageMetrics = field(default_factory=UsageMetrics)
    finish_reason: str = "stop"
    raw_response: Dict[str, Any] = field(default_factory=dict)
