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
        return self.registry.get_provider("cloud_api") or self.registry.get_provider("openai")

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
        return await provider.generate(messages, model=model, temperature=temperature, **kwargs)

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
