import os
import time
import httpx
from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.providers.base import BaseModelProvider
from apps.runtime.models.usage import ModelResponse, UsageMetrics
from apps.runtime.models.key_store import get_provider_api_key

class HuggingFaceProvider(BaseModelProvider):
    """Hugging Face Inference API Provider"""

    def __init__(self, default_model: str = "meta-llama/Llama-3.2-3B-Instruct"):
        self.default_model = default_model

    @property
    def provider_name(self) -> str:
        return "huggingface"

    @property
    def api_key(self) -> str | None:
        return get_provider_api_key("huggingface", self.default_model)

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
        active_key = get_provider_api_key("huggingface", target_model) or self.api_key

        if not active_key or len(active_key.strip()) <= 5:
            last_user_msg = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "Hello")
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"MJ HuggingFace Provider [Mock Mode]: Processed request '{last_user_msg}' via model '{target_model}'.",
                provider=self.provider_name,
                model=f"{target_model}-mock",
                metrics=UsageMetrics(prompt_tokens=10, completion_tokens=15, total_tokens=25, latency_ms=elapsed)
            )

        try:
            headers = {"Authorization": f"Bearer {active_key}", "Content-Type": "application/json"}
            url = f"https://api-inference.huggingface.co/models/{target_model}/v1/chat/completions"
            payload = {"model": target_model, "messages": messages, "temperature": temperature, "max_tokens": max_tokens}

            async with httpx.AsyncClient(timeout=45.0) as client:
                res = await client.post(url, headers=headers, json=payload)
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
                content=f"HuggingFace Provider Error: {str(e)}",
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
