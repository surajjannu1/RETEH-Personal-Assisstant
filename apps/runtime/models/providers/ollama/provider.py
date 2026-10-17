import os
import time
import json
import asyncio
import httpx
from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.providers.base import BaseModelProvider
from apps.runtime.models.usage import ModelResponse, UsageMetrics

class OllamaProvider(BaseModelProvider):
    def __init__(self, base_url: str | None = None, default_model: str = "llama3"):
        self.base_url = (base_url or os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")).rstrip("/")
        self.default_model = default_model

    @property
    def provider_name(self) -> str:
        return "ollama"

    async def is_available(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=2.0) as client:
                res = await client.get(f"{self.base_url}/api/tags")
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
                content=f"MJ Ollama Provider [Offline/Mock]: Local Ollama server not detected at {self.base_url}. Echo response: '{last_user_msg}'",
                provider=self.provider_name,
                model=f"{target_model}-offline",
                metrics=UsageMetrics(prompt_tokens=5, completion_tokens=10, total_tokens=15, latency_ms=elapsed)
            )

        try:
            payload = {
                "model": target_model,
                "messages": messages,
                "stream": False,
                "options": {"temperature": temperature}
            }
            async with httpx.AsyncClient(timeout=60.0) as client:
                res = await client.post(f"{self.base_url}/api/chat", json=payload)
                res.raise_for_status()
                data = res.json()
                elapsed = (time.time() - start_time) * 1000
                content = data.get("message", {}).get("content", "")

                return ModelResponse(
                    content=content,
                    provider=self.provider_name,
                    model=target_model,
                    metrics=UsageMetrics(
                        prompt_tokens=data.get("prompt_eval_count", 0),
                        completion_tokens=data.get("eval_count", 0),
                        total_tokens=data.get("prompt_eval_count", 0) + data.get("eval_count", 0),
                        latency_ms=elapsed
                    ),
                    raw_response=data
                )
        except Exception as e:
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"Ollama Provider Error: {str(e)}",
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
        if not await self.is_available():
            res = await self.generate(messages, model=model, temperature=temperature, max_tokens=max_tokens, **kwargs)
            words = res.content.split(" ")
            for i, word in enumerate(words):
                chunk = word if i == len(words) - 1 else word + " "
                yield chunk
                await asyncio.sleep(0.015)
            return

        target_model = model or self.default_model
        payload = {
            "model": target_model,
            "messages": messages,
            "stream": True,
            "options": {"temperature": temperature}
        }
        try:
            async with httpx.AsyncClient(timeout=120.0) as client:
                async with client.stream("POST", f"{self.base_url}/api/chat", json=payload) as response:
                    async for line in response.aiter_lines():
                        if not line.strip():
                            continue
                        try:
                            data = json.loads(line)
                            chunk_text = data.get("message", {}).get("content", "")
                            if chunk_text:
                                yield chunk_text
                            if data.get("done"):
                                break
                        except Exception:
                            continue
        except Exception:
            res = await self.generate(messages, model=model, temperature=temperature, max_tokens=max_tokens, **kwargs)
            words = res.content.split(" ")
            for i, word in enumerate(words):
                chunk = word if i == len(words) - 1 else word + " "
                yield chunk
                await asyncio.sleep(0.015)
