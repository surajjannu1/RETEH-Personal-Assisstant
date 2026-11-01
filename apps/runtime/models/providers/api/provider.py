import os
import time
import httpx
from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.providers.base import BaseModelProvider
from apps.runtime.models.usage import ModelResponse, UsageMetrics

class CloudAPIClient:
    def __init__(self, api_key: str | None = None, base_url: str = "https://api.openai.com/v1"):
        self.api_key = api_key or os.getenv("OPENAI_API_KEY")
        self.base_url = base_url.rstrip("/")

    @property
    def has_credentials(self) -> bool:
        return bool(self.api_key and len(self.api_key.strip()) > 5)

    async def generate_chat(self, messages: List[Dict[str, str]], model: str = "gpt-4o-mini", temperature: float = 0.7) -> Dict[str, Any]:
        if not self.has_credentials:
            raise ValueError("Cloud API key not configured")

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        payload = {
            "model": model,
            "messages": messages,
            "temperature": temperature
        }

        async with httpx.AsyncClient(timeout=30.0) as client:
            res = await client.post(f"{self.base_url}/chat/completions", headers=headers, json=payload)
            res.raise_for_status()
            return res.json()


class CloudAPIProvider(BaseModelProvider):
    def __init__(self, default_model: str = "gpt-4o-mini"):
        self.default_model = default_model
        self.client = CloudAPIClient()

    @property
    def provider_name(self) -> str:
        return "cloud_api"

    async def is_available(self) -> bool:
        return self.client.has_credentials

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
            # Fallback mock mode when no live API key is present
            last_user_msg = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "Hello")
            mock_text = f"MJ Cloud API [Mock Mode]: Processed request '{last_user_msg}'."
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=mock_text,
                provider=self.provider_name,
                model=f"{target_model}-mock",
                metrics=UsageMetrics(prompt_tokens=10, completion_tokens=15, total_tokens=25, latency_ms=elapsed)
            )

        try:
            data = await self.client.generate_chat(messages, model=target_model, temperature=temperature)
            elapsed = (time.time() - start_time) * 1000
            choice = data.get("choices", [{}])[0].get("message", {})
            content = choice.get("content", "")
            usage_data = data.get("usage", {})

            return ModelResponse(
                content=content,
                provider=self.provider_name,
                model=target_model,
                metrics=UsageMetrics(
                    prompt_tokens=usage_data.get("prompt_tokens", 0),
                    completion_tokens=usage_data.get("completion_tokens", 0),
                    total_tokens=usage_data.get("total_tokens", 0),
                    latency_ms=elapsed
                ),
                raw_response=data
            )
        except Exception as e:
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"Cloud API Error: {str(e)}",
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
        # Stream response token by token or block by block
        words = res.content.split(" ")
        for i, word in enumerate(words):
            chunk = word if i == len(words) - 1 else word + " "
            yield chunk
