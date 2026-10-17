import time
import logging
from typing import List, Dict, Any, AsyncGenerator, Set
from apps.runtime.models.registry import model_registry
from apps.runtime.models.usage import ModelResponse
from apps.runtime.config import settings

logger = logging.getLogger("ModelRouter")

class CircuitBreaker:
    """
    Blueprint Section 9 Circuit Breaker:
    Prevents hammering broken upstream model services.
    Trips to OPEN if >= 5 failures occur within 60s, enforcing a 60s cooldown.
    """
    def __init__(self, failure_threshold: int = 5, time_window: float = 60.0, cooldown_period: float = 60.0):
        self.failure_threshold = failure_threshold
        self.time_window = time_window
        self.cooldown_period = cooldown_period
        self._failures: Dict[str, List[float]] = {}
        self._state: Dict[str, str] = {}  # CLOSED, OPEN, HALF_OPEN
        self._tripped_at: Dict[str, float] = {}

    def get_state(self, provider_name: str) -> str:
        state = self._state.get(provider_name, "CLOSED")
        if state == "OPEN":
            tripped = self._tripped_at.get(provider_name, 0.0)
            if (time.time() - tripped) >= self.cooldown_period:
                self._state[provider_name] = "HALF_OPEN"
                return "HALF_OPEN"
        return state

    def can_attempt(self, provider_name: str) -> bool:
        state = self.get_state(provider_name)
        return state != "OPEN"

    def record_success(self, provider_name: str):
        self._state[provider_name] = "CLOSED"
        self._failures[provider_name] = []
        self._tripped_at.pop(provider_name, None)

    def record_failure(self, provider_name: str):
        now = time.time()
        failures = self._failures.setdefault(provider_name, [])
        # Prune older than time_window
        self._failures[provider_name] = [t for t in failures if (now - t) <= self.time_window]
        self._failures[provider_name].append(now)

        current_state = self._state.get(provider_name, "CLOSED")
        if current_state == "HALF_OPEN" or len(self._failures[provider_name]) >= self.failure_threshold:
            self._state[provider_name] = "OPEN"
            self._tripped_at[provider_name] = now
            logger.warning(
                f"[CircuitBreaker] Provider '{provider_name}' tripped to OPEN ({len(self._failures[provider_name])} failures in {self.time_window}s). "
                f"Skipping for {self.cooldown_period}s cooldown."
            )

    def get_status_report(self) -> Dict[str, Any]:
        """Provides operational diagnostics of all monitored providers"""
        report = {}
        now = time.time()
        for p_name in list(self._state.keys()):
            st = self.get_state(p_name)
            tripped = self._tripped_at.get(p_name, 0.0)
            remaining_cooldown = max(0.0, self.cooldown_period - (now - tripped)) if st == "OPEN" else 0.0
            report[p_name] = {
                "state": st,
                "recent_failures": len(self._failures.get(p_name, [])),
                "cooldown_remaining_sec": round(remaining_cooldown, 1)
            }
        return report


class ModelRouter:
    """Intelligent Model Router with Circuit Breaker, automatic provider fallback, and streaming resilience"""

    def __init__(self, registry = None):
        self.registry = registry or model_registry
        self.circuit_breaker = CircuitBreaker(failure_threshold=5, time_window=60.0, cooldown_period=60.0)

    async def select_provider(
        self,
        preferred_provider: str | None = None,
        model_name: str | None = None,
        skip_providers: Set[str] | None = None
    ):
        skipped = skip_providers or set()

        # 1. Resolve by explicit model name mapping if provided
        if model_name:
            resolved = self.registry.resolve_provider_by_model(model_name)
            if resolved and resolved.provider_name not in skipped and self.circuit_breaker.can_attempt(resolved.provider_name) and await resolved.is_available():
                return resolved

        # 2. Resolve by explicit provider name if specified and available
        target = preferred_provider or settings.default_provider
        if target and target.lower() not in ["auto", "none", ""] and target not in skipped and self.circuit_breaker.can_attempt(target):
            provider = self.registry.get_provider(target)
            if provider and await provider.is_available():
                return provider

        # 3. Fallback search through available active providers with healthy circuit
        for p_name in self.registry.list_providers():
            if p_name in skipped or not self.circuit_breaker.can_attempt(p_name):
                continue
            prov = self.registry.get_provider(p_name)
            if prov and await prov.is_available():
                return prov

        # 4. Fallback default (ignore skip if all else failed)
        for fb_name in ["nvidia", "cloud_api", "openai", "ollama"]:
            if fb_name not in skipped:
                fb_prov = self.registry.get_provider(fb_name)
                if fb_prov:
                    return fb_prov

        return self.registry.get_provider("nvidia") or self.registry.get_provider("cloud_api") or self.registry.get_provider("openai")

    async def route_and_generate(
        self,
        messages: List[Dict[str, str]],
        provider_name: str | None = None,
        model: str | None = None,
        temperature: float = 0.7,
        **kwargs
    ) -> ModelResponse:
        attempted: Set[str] = set()

        while True:
            provider = await self.select_provider(preferred_provider=provider_name, model_name=model, skip_providers=attempted)
            if not provider:
                raise RuntimeError("No suitable model provider available in runtime")

            attempted.add(provider.provider_name)
            try:
                res = await provider.generate(messages, model=model, temperature=temperature, **kwargs)
                if res.finish_reason != "error" and "API Error" not in res.content:
                    self.circuit_breaker.record_success(provider.provider_name)
                    return res
                # Provider returned an API Error / Timeout content
                self.circuit_breaker.record_failure(provider.provider_name)
            except Exception as e:
                self.circuit_breaker.record_failure(provider.provider_name)
                logger.warning(f"Error calling provider {provider.provider_name}: {e}")

            # Fallback to alternate providers
            all_providers = set(self.registry.list_providers())
            remaining = all_providers - attempted
            if not remaining:
                # If all providers exhausted, return the last error response
                return res

    async def route_and_stream(
        self,
        messages: List[Dict[str, str]],
        provider_name: str | None = None,
        model: str | None = None,
        temperature: float = 0.7,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        attempted_providers: Set[str] = set()

        while True:
            provider = await self.select_provider(preferred_provider=provider_name, model_name=model, skip_providers=attempted_providers)
            if not provider:
                yield "Error: No model provider available in runtime"
                return

            attempted_providers.add(provider.provider_name)
            stream_failed = False
            first_chunk_received = False

            try:
                async for chunk in provider.stream(messages, model=model, temperature=temperature, **kwargs):
                    if ("API Error" in chunk or "Error:" in chunk) and not first_chunk_received:
                        stream_failed = True
                        break
                    first_chunk_received = True
                    yield chunk

                if not stream_failed:
                    self.circuit_breaker.record_success(provider.provider_name)
                    return
            except Exception as ex:
                stream_failed = True
                logger.error(f"Stream exception with provider {provider.provider_name}: {ex}")

            if stream_failed:
                self.circuit_breaker.record_failure(provider.provider_name)
                all_providers = set(self.registry.list_providers())
                remaining = all_providers - attempted_providers
                # If we haven't yielded any real user chunks yet, failover to the next healthy provider
                if not first_chunk_received and remaining:
                    logger.info(f"Failing over stream from {provider.provider_name} to next available provider...")
                    continue
                else:
                    yield f"\n\n[Connection interrupted on provider {provider.provider_name}. Please retry or select another provider.]"
                    return


# Singleton Router Instance
model_router = ModelRouter()
