import os
import time
import httpx
from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.providers.base import BaseModelProvider, is_valid_api_key
from apps.runtime.models.usage import ModelResponse, UsageMetrics

class GoogleProvider(BaseModelProvider):
    """Google Gemini Provider (gemini-1.5-pro, gemini-1.5-flash, gemini-2.0-flash)"""

    def __init__(self, default_model: str = "gemini-1.5-flash"):
        self.default_model = default_model

    @property
    def provider_name(self) -> str:
        return "google"

    @property
    def api_key(self) -> str | None:
        return os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

    async def is_available(self) -> bool:
        return is_valid_api_key(self.api_key)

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
                content=f"MJ Google Gemini Provider [Mock Mode]: Processed request '{last_user_msg}' via '{target_model}'.",
                provider=self.provider_name,
                model=f"{target_model}-mock",
                metrics=UsageMetrics(prompt_tokens=10, completion_tokens=15, total_tokens=25, latency_ms=elapsed)
            )

        try:
            contents = []
            for m in messages:
                role = "user" if m.get("role") in ["user", "system"] else "model"
                raw_content = m.get("content", "")
                parts = []
                if isinstance(raw_content, list):
                    for item in raw_content:
                        if isinstance(item, dict):
                            if item.get("type") == "text":
                                parts.append({"text": item.get("text", "")})
                            elif item.get("type") == "image_url":
                                img_url = item.get("image_url", {}).get("url", "")
                                if img_url.startswith("data:") and ";base64," in img_url:
                                    header, b64_data = img_url.split(";base64,", 1)
                                    mime_type = header.replace("data:", "")
                                    parts.append({"inline_data": {"mime_type": mime_type, "data": b64_data}})
                elif isinstance(raw_content, str):
                    parts.append({"text": raw_content})
                else:
                    parts.append({"text": str(raw_content)})
                contents.append({"role": role, "parts": parts})

            payload = {"contents": contents, "generationConfig": {"temperature": temperature, "maxOutputTokens": max_tokens}}

            async with httpx.AsyncClient(timeout=30.0) as client:
                res = await client.post(url, json=payload)
                res.raise_for_status()
                data = res.json()
                elapsed = (time.time() - start_time) * 1000
                content = data.get("candidates", [{}])[0].get("content", {}).get("parts", [{}])[0].get("text", "")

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
                content=f"Google Provider Error: {str(e)}",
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
