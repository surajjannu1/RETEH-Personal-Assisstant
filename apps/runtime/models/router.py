"""
Intelligent Model Router with Multi-Model Fallback, Circuit Breaker,
Capability Verification, Complexity Classification, and Streaming [RESET] Protocol.
"""

import os
import time
import asyncio
import logging
from typing import List, Dict, Any, Optional, AsyncGenerator

from apps.runtime.models.registry import model_registry, ModelRegistry
from apps.runtime.models.usage import ModelResponse, UsageMetrics
from apps.runtime.models.config_store import config_store, RouterConfigStore, RouterConfigSnapshot
from apps.runtime.models.classifier import ComplexityClassifier
from apps.runtime.models.circuit_breaker import CircuitBreaker, BreakerState
from apps.runtime.models.capabilities import check_capabilities, estimate_tokens
from apps.runtime.models.latency_tracker import LatencyTracker
from apps.runtime.models.token_tracker import token_tracker, TokenTracker
from apps.runtime.config import settings

logger = logging.getLogger("ModelRouter")

MAX_ATTEMPTS_PER_REQUEST = 3

class RouterFallbackExhaustedError(RuntimeError):
    """Raised when both primary/secondary and fallback model attempts fail."""
    def __init__(self, message: str, last_error: Optional[Exception] = None):
        super().__init__(message)
        self.last_error = last_error

class ModelRouter:
    """
    Core Intelligent Router coordinating:
    - Primary Chat Model (general task queries, simple coding)
    - Secondary Chat Model (complex coding, complex tasks)
    - Fallback Ollama Model (automatic failover with circuit breakers)
    """

    def __init__(
        self,
        registry: Optional[ModelRegistry] = None,
        store: Optional[RouterConfigStore] = None,
        classifier: Optional[ComplexityClassifier] = None,
        latency_tracker: Optional[LatencyTracker] = None,
        token_tracker_inst: Optional[TokenTracker] = None
    ):
        self.registry = registry or model_registry
        self.config_store = store or config_store
        self.classifier = classifier or ComplexityClassifier()
        self.latency_tracker = latency_tracker or LatencyTracker()
        self.token_tracker = token_tracker_inst or token_tracker

        # Circuit breakers tracked independently per model name
        self._breakers: Dict[str, CircuitBreaker] = {}
        self._lock = asyncio.Lock()

        # Telemetry & Status
        self.last_fallback_reason: Optional[str] = None
        self.total_routed_requests: int = 0
        self.total_fallback_requests: int = 0

    def get_breaker(self, model_name: str) -> CircuitBreaker:
        """Retrieves or creates an independent circuit breaker for a model."""
        key = (model_name or "unknown").strip().lower()
        if key not in self._breakers:
            self._breakers[key] = CircuitBreaker(model_name=key)
        return self._breakers[key]

    def reset_model_health(self, model_name: Optional[str]):
        """Manually resets circuit breaker health for a model (called on 'Set')."""
        if not model_name:
            return
        key = model_name.strip().lower()
        if key in self._breakers:
            self._breakers[key].reset_health()
        else:
            self._breakers[key] = CircuitBreaker(model_name=key)
            self._breakers[key].reset_health()

    async def select_provider(self, preferred_provider: str | None = None, model_name: str | None = None):
        """Preserves backward compatibility for direct select_provider calls."""
        # 1. Resolve by explicit model name mapping if provided
        if model_name:
            resolved = self.registry.resolve_provider_by_model(model_name)
            if resolved:
                return resolved

        # 2. Resolve by explicit provider name if specified
        target = preferred_provider or settings.default_provider
        provider = self.registry.get_provider(target)
        if provider:
            return provider

        # 3. Fallback search through available active providers
        for p_name in self.registry.list_providers():
            prov = self.registry.get_provider(p_name)
            if prov and await prov.is_available():
                return prov

        # 4. Fallback default
        return self.registry.get_provider("ollama") or self.registry.get_provider("cloud_api") or self.registry.get_provider("openai")

    def _resolve_provider_for_model(self, model_name: Optional[str], preferred_provider: Optional[str] = None):
        """Resolves the provider instance for a target model name."""
        if preferred_provider:
            prov = self.registry.get_provider(preferred_provider)
            if prov:
                return prov

        if model_name:
            resolved = self.registry.resolve_provider_by_model(model_name)
            if resolved:
                return resolved

        # Fallback to default or cloud_api
        return self.registry.get_provider(settings.default_provider) or self.registry.get_provider("cloud_api")

    def _get_fallback_provider(self, snapshot: RouterConfigSnapshot):
        """Resolves the configured Fallback Ollama provider."""
        ollama_prov = self.registry.get_provider("ollama")
        if ollama_prov and hasattr(ollama_prov, "base_url") and snapshot.fallback_ollama_host:
            ollama_prov.base_url = snapshot.fallback_ollama_host.rstrip("/")
        return ollama_prov or self.registry.get_provider("cloud_api")

    async def _execute_with_model(
        self,
        provider: Any,
        model_name: Optional[str],
        messages: List[Dict[str, Any]],
        temperature: float = 0.7,
        **kwargs
    ) -> ModelResponse:
        """Invokes generate on provider, checking for API Error responses."""
        res = await provider.generate(messages, model=model_name, temperature=temperature, **kwargs)
        if res.finish_reason == "error" or "API Error" in res.content:
            raise RuntimeError(f"Provider returned error: {res.content}")
        return res

    async def route_and_generate(
        self,
        messages: List[Dict[str, Any]],
        provider_name: str | None = None,
        model: str | None = None,
        temperature: float = 0.7,
        **kwargs
    ) -> ModelResponse:
        """
        Routes and generates full model response with classification,
        circuit-breaker failover, capability verification, and retry cap.
        """
        start_time = time.time()
        snapshot = self.config_store.get_snapshot()

        # ROUTER_ENABLED=false parity path: behave exactly as original router
        if not snapshot.router_enabled:
            return await self._route_baseline(messages, provider_name=provider_name, model=model, temperature=temperature, **kwargs)

        self.total_routed_requests += 1
        attempts = 0
        fallback_used = False
        fallback_reason = None
        category = "SIMPLE"

        fallback_prov = self._get_fallback_provider(snapshot)
        fallback_model = snapshot.fallback_model

        # Determine target model
        has_explicit_model = bool(model and model.strip() and not model.strip().lower().startswith("auto"))
        target_model = None

        if has_explicit_model:
            target_model = model
        elif provider_name:
            target_model = model or snapshot.primary_model
        elif not snapshot.is_configured:
            # Until a selection exists, route straight to fallback
            target_model = fallback_model
            fallback_used = True
            fallback_reason = "Router unconfigured: routing directly to fallback"
        else:
            # Run Complexity Classifier
            category = await self.classifier.classify(messages, fallback_provider=fallback_prov, fallback_model=fallback_model)
            if category == "COMPLEX" and snapshot.secondary_model:
                target_model = snapshot.secondary_model
            else:
                target_model = snapshot.primary_model

        # Capability Pre-Checks
        has_images = any(
            isinstance(m.get("content"), list) and any(isinstance(p, dict) and p.get("type") == "image_url" for p in m["content"])
            for m in messages
        ) or bool(kwargs.get("image_data"))

        est_tokens = estimate_tokens(messages)
        is_capable, cap_reason = check_capabilities(
            target_model,
            require_vision=has_images,
            require_tool_calling=bool(kwargs.get("require_tool_calling")),
            estimated_tokens=est_tokens
        )

        if not is_capable:
            logger.warning(f"Target model '{target_model}' failed capability check ({cap_reason}). Falling back...")
            fallback_used = True
            fallback_reason = f"Capability mismatch: {cap_reason}"
            target_model = fallback_model

        # Circuit Breaker Check
        breaker = self.get_breaker(target_model)
        primary_breaker = self.get_breaker(snapshot.primary_model or "primary")
        secondary_breaker = self.get_breaker(snapshot.secondary_model or "secondary")

        if not fallback_used:
            if not breaker.is_healthy:
                logger.warning(f"Model '{target_model}' circuit breaker is OPEN/UNHEALTHY. Skipping without consuming attempt.")
                fallback_used = True
                fallback_reason = f"Circuit breaker OPEN for {target_model} (cooldown {breaker.current_cooldown_sec}s)"
                target_model = fallback_model
            else:
                can_probe = await breaker.acquire_probe_permission()
                if not can_probe:
                    logger.warning(f"Model '{target_model}' trial probe already in-flight. Routing to fallback.")
                    fallback_used = True
                    fallback_reason = f"Trial probe in-flight for {target_model}"
                    target_model = fallback_model

        if not fallback_used:
            current_provider = self._resolve_provider_for_model(target_model, preferred_provider=provider_name)
            if not current_provider:
                fallback_used = True
                fallback_reason = f"No provider registered for model '{target_model}'"
                breaker.release_probe_permission()
            else:
                # An actual provider attempt is consumed only when network call is dispatched
                attempts += 1
                try:
                    res = await self._execute_with_model(current_provider, target_model, messages, temperature=temperature, **kwargs)
                    breaker.record_success()
                    elapsed_ms = (time.time() - start_time) * 1000
                    self.latency_tracker.record(target_model, elapsed_ms)
                    if res and hasattr(res, 'metrics') and res.metrics and getattr(res.metrics, 'total_tokens', 0):
                        self.token_tracker.record_usage(target_model, res.metrics.total_tokens)

                    self._log_request(
                        category=category,
                        selected_model=target_model,
                        used_model=res.model,
                        latency_ms=elapsed_ms,
                        fallback_used=False,
                        reason="Success",
                        primary_state=primary_breaker.state.value,
                        secondary_state=secondary_breaker.state.value
                    )
                    return res

                except Exception as e:
                    breaker.release_probe_permission()
                    # Distinguish user 4xx from provider system failures
                    if breaker.is_user_caused_error(e):
                        logger.info(f"User-caused error encountered on model '{target_model}': {e}")
                        raise e

                    breaker.record_failure(e)
                    fallback_used = True
                    fallback_reason = f"Model '{target_model}' failed: {str(e)}"
                    self.last_fallback_reason = fallback_reason

        # Cascading Failover: Try alternate configured cloud model (Primary <-> Secondary)
        alt_model = snapshot.secondary_model if target_model == snapshot.primary_model else snapshot.primary_model
        if fallback_used and alt_model and alt_model != "none" and alt_model != target_model:
            alt_breaker = self.get_breaker(alt_model)
            alt_prov = self._resolve_provider_for_model(alt_model)
            if alt_prov and alt_breaker.is_healthy:
                logger.warning(f"[Cascading Failover] Model '{target_model}' failed ({fallback_reason}). Failing over to alternate '{alt_model}'.")
                attempts += 1
                try:
                    alt_res = await self._execute_with_model(alt_prov, alt_model, messages, temperature=temperature, **kwargs)
                    alt_breaker.record_success()
                    elapsed_alt_ms = (time.time() - start_time) * 1000
                    self.latency_tracker.record(alt_model, elapsed_alt_ms)
                    if alt_res and hasattr(alt_res, 'metrics') and alt_res.metrics and getattr(alt_res.metrics, 'total_tokens', 0):
                        self.token_tracker.record_usage(alt_model, alt_res.metrics.total_tokens)
                    self._log_request(
                        category=category,
                        selected_model=target_model,
                        used_model=alt_res.model,
                        latency_ms=elapsed_alt_ms,
                        fallback_used=True,
                        reason=f"Model '{target_model}' failed ({fallback_reason}) -> Alternate '{alt_model}' succeeded",
                        primary_state=primary_breaker.state.value,
                        secondary_state=alt_breaker.state.value
                    )
                    return alt_res
                except Exception as alt_err:
                    alt_breaker.record_failure(alt_err)
                    logger.warning(f"Alternate model '{alt_model}' also failed: {alt_err}")
                    fallback_reason = f"Primary/Secondary failed: {fallback_reason} | Alternate failed ({str(alt_err)})"

        # Fallback Execution
        if not snapshot.is_fallback_configured or not fallback_model:
            unconfigured_msg = f"Fallback model is unconfigured. Primary attempt failed ({fallback_reason}). Please configure Fallback Model in Settings."
            logger.error(unconfigured_msg)
            raise RouterFallbackExhaustedError(unconfigured_msg)

        self.total_fallback_requests += 1
        logger.warning(f"[Fallback Active] Reason: {fallback_reason}. Failing over to Fallback Ollama ({fallback_model}).")

        while attempts < MAX_ATTEMPTS_PER_REQUEST:
            attempts += 1
            try:
                if not fallback_prov:
                    fallback_prov = self._get_fallback_provider(snapshot)
                fallback_res = await self._execute_with_model(
                    fallback_prov,
                    fallback_model,
                    messages,
                    temperature=temperature,
                    **kwargs
                )

                elapsed_ms = (time.time() - start_time) * 1000
                self.latency_tracker.record(fallback_model, elapsed_ms)
                if fallback_res and hasattr(fallback_res, 'metrics') and fallback_res.metrics and getattr(fallback_res.metrics, 'total_tokens', 0):
                    self.token_tracker.record_usage(fallback_model, fallback_res.metrics.total_tokens)

                self._log_request(
                    category=category,
                    selected_model=target_model,
                    used_model=fallback_res.model,
                    latency_ms=elapsed_ms,
                    fallback_used=True,
                    reason=fallback_reason or "Fallback success",
                    primary_state=primary_breaker.state.value,
                    secondary_state=secondary_breaker.state.value
                )
                return fallback_res

            except Exception as fb_err:
                logger.error(f"Fallback attempt {attempts}/{MAX_ATTEMPTS_PER_REQUEST} failed: {fb_err}")
                if attempts >= MAX_ATTEMPTS_PER_REQUEST:
                    break
                await asyncio.sleep(0.5)

        # Fallback itself failed and attempts exhausted
        final_err_msg = f"All model attempts exhausted (max {MAX_ATTEMPTS_PER_REQUEST}). Primary/Secondary failed ({fallback_reason}), and Fallback failed."
        self._log_request(
            category=category,
            selected_model=target_model,
            used_model="none",
            latency_ms=(time.time() - start_time) * 1000,
            fallback_used=True,
            reason=final_err_msg,
            primary_state=primary_breaker.state.value,
            secondary_state=secondary_breaker.state.value
        )
        return ModelResponse(
            content="I am experiencing difficulty connecting to the active AI provider right now. Please verify your API key or connection settings under Control Center → Models.",
            provider="system",
            model="connection_notice",
            metrics=UsageMetrics(latency_ms=(time.time() - start_time) * 1000),
            finish_reason="error"
        )

    async def route_and_stream(
        self,
        messages: List[Dict[str, Any]],
        provider_name: str | None = None,
        model: str | None = None,
        temperature: float = 0.7,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """
        Streams response with mid-stream [RESET] protocol and automatic fallback failover.
        """
        snapshot = self.config_store.get_snapshot()

        if not snapshot.router_enabled:
            async for chunk in self._stream_baseline(messages, provider_name=provider_name, model=model, temperature=temperature, **kwargs):
                yield chunk
            return

        self.total_routed_requests += 1
        fallback_prov = self._get_fallback_provider(snapshot)
        fallback_model = snapshot.fallback_model

        has_explicit = bool(model and model.strip() and not model.strip().lower().startswith("auto"))
        target_model = model if has_explicit else (snapshot.primary_model if snapshot.is_configured else fallback_model)

        # Circuit breaker check
        breaker = self.get_breaker(target_model)
        fallback_needed = (not snapshot.is_configured) or (not breaker.is_healthy)
        fallback_reason = "Unconfigured" if not snapshot.is_configured else "Circuit breaker OPEN"

        yielded_any = False
        current_provider = None

        if not fallback_needed:
            current_provider = self._resolve_provider_for_model(target_model, preferred_provider=provider_name)
            if not current_provider:
                fallback_needed = True
                fallback_reason = f"Provider for '{target_model}' offline"

        if not fallback_needed and current_provider:
            stream_start = time.time()
            try:
                async for chunk in current_provider.stream(messages, model=target_model, temperature=temperature, **kwargs):
                    if chunk:
                        yielded_any = True
                        yield chunk
                breaker.record_success()
                elapsed_stream_ms = (time.time() - stream_start) * 1000
                self.latency_tracker.record(target_model, elapsed_stream_ms)
                return
            except Exception as stream_err:
                if breaker.is_user_caused_error(stream_err):
                    raise stream_err
                breaker.record_failure(stream_err)
                fallback_needed = True
                fallback_reason = f"Stream failure on {target_model}: {stream_err}"
                logger.warning(f"Mid-stream failure occurred ({fallback_reason}). Triggering fallback with [RESET] protocol.")

        # Fallback failover
        if yielded_any:
            # Emit mid-stream reset token so frontend stream consumer clears partial text
            yield "[RESET]"
            yielded_any = False

        # Cascading Failover to Alternate Model (Primary <-> Secondary)
        alt_model = snapshot.secondary_model if target_model == snapshot.primary_model else snapshot.primary_model
        if alt_model and alt_model != "none" and alt_model != target_model:
            alt_breaker = self.get_breaker(alt_model)
            alt_prov = self._resolve_provider_for_model(alt_model)
            if alt_prov and alt_breaker.is_healthy:
                logger.warning(f"[Cascading Failover Stream] Model '{target_model}' stream failed ({fallback_reason}). Streaming from Alternate '{alt_model}'.")
                try:
                    alt_stream_start = time.time()
                    async for chunk in alt_prov.stream(messages, model=alt_model, temperature=temperature, **kwargs):
                        if chunk:
                            yielded_any = True
                            yield chunk
                    alt_breaker.record_success()
                    elapsed_alt_ms = (time.time() - alt_stream_start) * 1000
                    self.latency_tracker.record(alt_model, elapsed_alt_ms)
                    return
                except Exception as alt_stream_err:
                    alt_breaker.record_failure(alt_stream_err)
                    logger.warning(f"Alternate model '{alt_model}' stream also failed: {alt_stream_err}")

        # Stream from Fallback Ollama
        if not snapshot.is_fallback_configured or not fallback_model:
            yield "I am currently experiencing difficulty connecting to the active AI providers. Please check your connection or model settings under Control Center → Models."
            return

        fb_stream_start = time.time()
        try:
            if not fallback_prov:
                fallback_prov = self._get_fallback_provider(snapshot)
            if fallback_prov and not await fallback_prov.is_available():
                yield "I am currently experiencing difficulty connecting to the active AI provider. Please verify your connection or model settings under Control Center → Models."
                return
            async for chunk in fallback_prov.stream(messages, model=fallback_model, temperature=temperature, **kwargs):
                if chunk:
                    yield chunk
            elapsed_fb_ms = (time.time() - fb_stream_start) * 1000
            self.latency_tracker.record(fallback_model, elapsed_fb_ms)
        except Exception as fb_stream_err:
            logger.error(f"Fallback stream failed: {fb_stream_err}")
            yield "I am currently experiencing difficulty connecting to the active AI provider. Please verify your connection or model settings under Control Center → Models."

    async def _route_baseline(self, messages, provider_name=None, model=None, temperature=0.7, **kwargs):
        """Preserves original pre-router behavior when ROUTER_ENABLED=false."""
        provider = await self.select_provider(preferred_provider=provider_name, model_name=model)
        if not provider:
            raise RuntimeError("No suitable model provider available in runtime")
        res = await provider.generate(messages, model=model, temperature=temperature, **kwargs)
        if res.finish_reason == "error" or "API Error" in res.content:
            for p_name in self.registry.list_providers():
                if p_name != provider.provider_name:
                    alt_prov = self.registry.get_provider(p_name)
                    if alt_prov and await alt_prov.is_available():
                        try:
                            alt_res = await alt_prov.generate(messages, temperature=temperature, **kwargs)
                            if alt_res.finish_reason != "error" and "API Error" not in alt_res.content:
                                return alt_res
                        except Exception:
                            continue
        return res

    async def _stream_baseline(self, messages, provider_name=None, model=None, temperature=0.7, **kwargs):
        """Preserves original stream behavior when ROUTER_ENABLED=false."""
        provider = await self.select_provider(preferred_provider=provider_name, model_name=model)
        if not provider:
            yield "Error: No model provider available"
            return
        async for chunk in provider.stream(messages, model=model, temperature=temperature, **kwargs):
            yield chunk

    def _log_request(
        self,
        category: str,
        selected_model: Optional[str],
        used_model: Optional[str],
        latency_ms: float,
        fallback_used: bool,
        reason: str,
        primary_state: str,
        secondary_state: str
    ):
        """Structured single-line log per request for observability."""
        logger.info(
            f"[ROUTER_REQUEST] category={category} | selected={selected_model} | used={used_model} | "
            f"latency={latency_ms:.1f}ms | fallback={'YES' if fallback_used else 'NO'} | "
            f"reason='{reason}' | primary_health={primary_state} | secondary_health={secondary_state}"
        )

    async def measure_model_e2e_latency(self, model_name: Optional[str] = None) -> Dict[str, Any]:
        """
        Dispatches a lightweight real-time E2E roundtrip probe to calculate actual latency.
        """
        snapshot = self.config_store.get_snapshot()
        target_model = model_name or snapshot.primary_model or "nvidia/nemotron-3.5-lightning-30b-a3b"
        provider = self._resolve_provider_for_model(target_model)

        if not provider:
            provider = self._get_fallback_provider(snapshot)
            if not provider:
                return {
                    "status": "error",
                    "model": target_model,
                    "latency_ms": 0.0,
                    "error": f"No provider available for {target_model}"
                }

        t0 = time.perf_counter()
        try:
            res = await provider.generate(
                messages=[{"role": "user", "content": "ping"}],
                model=target_model,
                temperature=0.0,
                max_tokens=2
            )
            elapsed_ms = max(round((time.perf_counter() - t0) * 1000.0, 2), 0.1)
            self.latency_tracker.record(target_model, elapsed_ms)
            metrics = self.latency_tracker.get_metrics(target_model)
            return {
                "status": "success",
                "model": target_model,
                "provider": getattr(provider, "provider_name", "unknown"),
                "latency_ms": elapsed_ms,
                "avg_latency_ms": metrics.avg_latency_ms,
                "sample_count": metrics.sample_count,
                "is_live": True
            }
        except Exception as e:
            elapsed_ms = max(round((time.perf_counter() - t0) * 1000.0, 2), 0.1)
            self.latency_tracker.record(target_model, elapsed_ms)
            return {
                "status": "warning",
                "model": target_model,
                "latency_ms": elapsed_ms,
                "error": str(e),
                "is_live": False
            }

    def get_router_status(self) -> Dict[str, Any]:
        """Provides full status inspection for GET /api/models/router-status with no secrets exposed."""
        snapshot = self.config_store.get_snapshot()

        primary_model = snapshot.primary_model
        secondary_model = snapshot.secondary_model
        fallback_model = snapshot.fallback_model

        primary_breaker = self.get_breaker(primary_model or "primary")
        secondary_breaker = self.get_breaker(secondary_model or "secondary")
        fallback_breaker = self.get_breaker(fallback_model or "fallback")

        return {
            "router_enabled": snapshot.router_enabled,
            "is_configured": snapshot.is_configured,
            "is_fallback_configured": snapshot.is_fallback_configured,
            "version": snapshot.version,
            "primary": {
                "configured_model": primary_model,
                "status": "unconfigured" if not snapshot.is_configured else ("HEALTHY" if primary_breaker.is_healthy else "UNHEALTHY"),
                "breaker": primary_breaker.to_dict(),
                "latency_metrics": self.latency_tracker.get_metrics(primary_model).to_dict()
            },
            "secondary": {
                "configured_model": secondary_model,
                "status": "unconfigured" if not secondary_model else ("HEALTHY" if secondary_breaker.is_healthy else "UNHEALTHY"),
                "breaker": secondary_breaker.to_dict()
            },
            "fallback": {
                "configured_model": fallback_model,
                "host": snapshot.fallback_ollama_host,
                "status": "unconfigured" if not snapshot.is_fallback_configured else ("HEALTHY" if fallback_breaker.is_healthy else "UNHEALTHY"),
                "breaker": fallback_breaker.to_dict()
            },
            "config_snapshot": {
                "primary_model": primary_model,
                "secondary_model": secondary_model,
                "fallback_model": fallback_model,
                "fallback_ollama_host": snapshot.fallback_ollama_host,
                "router_enabled": snapshot.router_enabled
            },
            "last_fallback_reason": self.last_fallback_reason,
            "stats": {
                "total_routed_requests": self.total_routed_requests,
                "total_fallback_requests": self.total_fallback_requests
            }
        }

# Global Singleton Router Instance
model_router = ModelRouter()
