"""
Model Telemetry Adapter bridging token tracking and latency tracking.
"""
from typing import Optional
from apps.runtime.models.token_tracker import token_tracker
from apps.runtime.models.router import model_router

class ModelTelemetry:
    def record_request(self, model: str, latency_ms: float = 0.0, success: bool = True, tokens: int = 0):
        if tokens > 0:
            token_tracker.record_usage(model, tokens)
        if latency_ms > 0:
            model_router.latency_tracker.record(model, latency_ms)

model_telemetry = ModelTelemetry()

