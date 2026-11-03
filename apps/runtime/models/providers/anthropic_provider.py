import os
import time
import httpx
from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.providers.base import BaseModelProvider
from apps.runtime.models.usage import ModelResponse, UsageMetrics
from apps.runtime.models.key_store import get_provider_api_key

class AnthropicProvider(BaseModelProvider):
    """Anthropic Claude Provider (claude-3-5-sonnet, claude-3-5-haiku, claude-3-opus)"""

    def __init__(self, default_model: str = "claude-3-5-sonnet-20241022"):
        self.default_model = default_model

    @property
    def provider_name(self) -> str:
        return "anthropic"

    @property
    def api_key(self) -> str | None:
        return get_provider_api_key("anthropic", self.default_model)

    async def is_available(self) -> bool:
        return bool(self.api_key and len(self.api_key.strip()) > 5)

    async def generate(
        self,
        messages: List[Dict[str, str]],
        model: str | None = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
        **kwargs
    ) -> ModelResponse:
        start_time = time.time()
        target_model = model or self.default_model
        active_key = get_provider_api_key("anthropic", target_model) or self.api_key

        if not active_key or len(active_key.strip()) <= 5:
            last_user_msg = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "Hello")
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"MJ Anthropic Provider [Mock Mode]: Processed request '{last_user_msg}' via '{target_model}'.",
                provider=self.provider_name,
                model=f"{target_model}-mock",
                metrics=UsageMetrics(prompt_tokens=10, completion_tokens=15, total_tokens=25, latency_ms=elapsed)
            )

        try:
            # Separate system prompt from messages for Anthropic payload structure
            system_prompt = next((m["content"] for m in messages if m.get("role") == "system"), "")
            user_msgs = [m for m in messages if m.get("role") != "system"]

            headers = {
                "x-api-key": active_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json"
            }
            payload = {
                "model": target_model,
                "system": system_prompt,
                "messages": user_msgs,
                "max_tokens": max_tokens,
                "temperature": temperature
            }

            async with httpx.AsyncClient(timeout=30.0) as client:
                res = await client.post("https://api.anthropic.com/v1/messages", headers=headers, json=payload)
                res.raise_for_status()
                data = res.json()
                elapsed = (time.time() - start_time) * 1000
                content = data.get("content", [{}])[0].get("text", "")
                usage = data.get("usage", {})

                return ModelResponse(
                    content=content,
                    provider=self.provider_name,
                    model=target_model,
                    metrics=UsageMetrics(
                        prompt_tokens=usage.get("input_tokens", 0),
                        completion_tokens=usage.get("output_tokens", 0),
                        total_tokens=usage.get("input_tokens", 0) + usage.get("output_tokens", 0),
                        latency_ms=elapsed
                    ),
                    raw_response=data
                )
        except Exception as e:
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"Anthropic Provider Error: {str(e)}",
                provider=self.provider_name,
                model=target_model,
                metrics=UsageMetrics(latency_ms=elapsed),
                finish_reason="error"
            )

    async def stream(
        self,
        messages: List[Dict[str, str]],
        model: str | None = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        res = await self.generate(messages, model=model, temperature=temperature, max_tokens=max_tokens, **kwargs)
        words = res.content.split(" ")
        for i, word in enumerate(words):
            yield word if i == len(words) - 1 else word + " "
