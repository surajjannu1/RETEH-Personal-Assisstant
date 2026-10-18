from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.registry import model_registry
from apps.runtime.models.usage import ModelResponse
from apps.runtime.config import settings

class ModelRouter:
    """Intelligent Model Router selecting provider by model name, explicit provider name, or fallback policies"""

    def __init__(self, registry = None):
        self.registry = registry or model_registry

    async def select_provider(self, preferred_provider: str | None = None, model_name: str | None = None):
        # 1. Resolve by explicit model name mapping if provided
        if model_name:
            resolved = self.registry.resolve_provider_by_model(model_name)
            if resolved and await resolved.is_available():
                return resolved

        # 2. Resolve by explicit provider name if specified and available
        target = preferred_provider or settings.default_provider
        if target and target.lower() not in ["auto", "none", ""]:
            provider = self.registry.get_provider(target)
            if provider and await provider.is_available():
                return provider

        # 3. Fallback search through available active providers with valid credentials
        for p_name in self.registry.list_providers():
            prov = self.registry.get_provider(p_name)
            if prov and await prov.is_available():
                return prov

        # 4. Fallback default
        return self.registry.get_provider("nvidia") or self.registry.get_provider("cloud_api") or self.registry.get_provider("openai")

    async def route_and_generate(
        self,
        messages: List[Dict[str, str]],
        provider_name: str | None = None,
        model: str | None = None,
        temperature: float = 0.7,
        **kwargs
    ) -> ModelResponse:
        provider = await self.select_provider(preferred_provider=provider_name, model_name=model)
        if not provider:
            raise RuntimeError("No suitable model provider available in runtime")
        
        res = await provider.generate(messages, model=model, temperature=temperature, **kwargs)
        
        # If primary provider returned an API error or timeout, attempt fallback to other active providers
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

        # Record telemetry
        try:
            from apps.runtime.models.telemetry import model_telemetry
            success = res.finish_reason != "error" and "API Error" not in res.content
            latency = getattr(res.metrics, "latency_ms", 0.0) if hasattr(res, "metrics") else 0.0
            tokens = getattr(res.metrics, "total_tokens", 0) if hasattr(res, "metrics") else 0
            model_telemetry.record_request(model=model or getattr(res, "model", "default"), latency_ms=latency, success=success, tokens=tokens)
        except Exception:
            pass

        return res

    async def route_and_stream(
        self,
        messages: List[Dict[str, str]],
        provider_name: str | None = None,
        model: str | None = None,
        temperature: float = 0.7,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        provider = await self.select_provider(preferred_provider=provider_name, model_name=model)
        if not provider:
            yield "Error: No model provider available"
            return

        async for chunk in provider.stream(messages, model=model, temperature=temperature, **kwargs):
            yield chunk

# Singleton Router Instance
model_router = ModelRouter()
