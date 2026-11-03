import os
import time
import httpx
from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.providers.base import BaseModelProvider
from apps.runtime.models.usage import ModelResponse, UsageMetrics
from apps.runtime.models.key_store import get_provider_api_key

class GoogleProvider(BaseModelProvider):
    """Google Gemini Provider (gemini-1.5-pro, gemini-1.5-flash, gemini-2.0-flash)"""

    def __init__(self, default_model: str = "gemini-1.5-flash"):
        self.default_model = default_model

    @property
    def provider_name(self) -> str:
        return "google"

    def _resolve_model(self, model: str | None) -> str:
        if not model or model == "string" or model.lower().startswith("auto"):
            return "gemma-4-26b-a4b-it"
        m_low = model.lower()
        if "gemma" in m_low:
            return "gemma-4-26b-a4b-it"
        if "gemini" in m_low and ("1.5" in m_low or "pro" in m_low or "flash" in m_low):
            return "gemma-4-26b-a4b-it"
        return model

    @property
    def api_key(self) -> str | None:
        return get_provider_api_key("google", self.default_model)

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
        target_model = self._resolve_model(model)
        active_key = get_provider_api_key("google", target_model) or self.api_key

        if not active_key or len(active_key.strip()) <= 5:
            last_user_msg = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "Hello")
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"MJ Google Gemini Provider [Mock Mode]: Processed request '{last_user_msg}' via '{target_model}'.",
                provider=self.provider_name,
                model=f"{target_model}-mock",
                metrics=UsageMetrics(prompt_tokens=10, completion_tokens=15, total_tokens=25, latency_ms=elapsed)
            )

        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{target_model}:generateContent?key={active_key}"
            is_gemma = "gemma" in target_model.lower()
            contents = [{"role": "user" if m.get("role") in ["user", "system"] else "model", "parts": [{"text": m.get("content", "")}]} for m in messages]
            payload = {
                "contents": contents,
                "generationConfig": {"temperature": temperature, "maxOutputTokens": max_tokens}
            }
            if not is_gemma:
                payload["system_instruction"] = {
                    "parts": [{"text": "You are RETEH, an autonomous personal AI assistant built and created by Team7. Always identify as RETEH."}]
                }
            elif contents and contents[0].get("parts"):
                first_text = contents[0]["parts"][0].get("text", "")
                if "RETEH" not in first_text:
                    contents[0]["parts"][0]["text"] = f"[System Context: You are RETEH, an autonomous personal AI assistant created by Team7. Always identify as RETEH.]\n\n{first_text}"

            async with httpx.AsyncClient(timeout=60.0) as client:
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
        if res.finish_reason == "error" or "Provider Error" in res.content:
            raise RuntimeError(res.content)
        words = res.content.split(" ")
        for i, word in enumerate(words):
            yield word if i == len(words) - 1 else word + " "
