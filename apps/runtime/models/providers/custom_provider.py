import os
import time
import httpx
from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.providers.base import BaseModelProvider
from apps.runtime.models.usage import ModelResponse, UsageMetrics

class CustomProvider(BaseModelProvider):
    """Custom OpenAI-Compatible Proxy / Self-Hosted Provider (vLLM, LocalAI, LM Studio, Custom Proxies)"""

    def __init__(self, default_model: str = "custom-model"):
        self.default_model = default_model

    @property
    def provider_name(self) -> str:
        return "custom"

    @property
    def base_url(self) -> str | None:
        url = os.getenv("CUSTOM_MODEL_BASE_URL") or os.getenv("LOCALAI_BASE_URL")
        return url.rstrip("/") if url else None

    @property
    def api_key(self) -> str | None:
        return os.getenv("CUSTOM_MODEL_API_KEY", "custom_key")

    async def is_available(self) -> bool:
        if not self.base_url:
            return False
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                res = await client.get(f"{self.base_url}/models")
                return res.status_code == 200
        except Exception:
            return False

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

        if not await self.is_available():
            last_user_msg = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "Hello")
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"MJ Custom Proxy Provider [Mock Mode]: Custom endpoint response for '{last_user_msg}' via '{target_model}'.",
                provider=self.provider_name,
                model=f"{target_model}-mock",
                metrics=UsageMetrics(prompt_tokens=10, completion_tokens=15, total_tokens=25, latency_ms=elapsed)
            )

        try:
            headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
            payload = {"model": target_model, "messages": messages, "temperature": temperature, "max_tokens": max_tokens}

            async with httpx.AsyncClient(timeout=30.0) as client:
                res = await client.post(f"{self.base_url}/chat/completions", headers=headers, json=payload)
                res.raise_for_status()
                data = res.json()
                elapsed = (time.time() - start_time) * 1000
                content = data.get("choices", [{}])[0].get("message", {}).get("content", "")

                return ModelResponse(
                    content=content,
                    provider=self.provider_name,
                    model=target_model,
                    metrics=UsageMetrics(latency_ms=elapsed),
                    raw_response=data
                )
        except Exception as e:
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"Custom Provider Error: {str(e)}",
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
