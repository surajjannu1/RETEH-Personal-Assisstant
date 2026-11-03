import os
import time
import httpx
from typing import List, Dict, Any, AsyncGenerator
from apps.runtime.models.providers.base import BaseModelProvider
from apps.runtime.models.usage import ModelResponse, UsageMetrics
from apps.runtime.models.key_store import get_provider_api_key

class NvidiaProvider(BaseModelProvider):
    """NVIDIA NIM Provider (nvidia/nemotron-3.5-lightning-30b-a3b, meta/llama-3.3-70b-instruct, etc.)"""

    VALID_MODELS = {
        "google/diffusiongemma-26b-a4b-it",
        "nvidia/nemotron-3.5-lightning-30b-a3b",
        "meta/llama-3.3-70b-instruct"
    }

    def __init__(self, default_model: str = "google/diffusiongemma-26b-a4b-it"):
        self.default_model = default_model

    @property
    def provider_name(self) -> str:
        return "nvidia"

    @property
    def api_key(self) -> str | None:
        return get_provider_api_key("nvidia", self.default_model)

    def get_api_key(self, key_override: str | None = None, model: str | None = None) -> str | None:
        if key_override:
            return key_override.strip()
        return get_provider_api_key("nvidia", model or self.default_model) or self.api_key

    async def is_available(self) -> bool:
        key = self.get_api_key()
        return bool(key and len(key) > 5)

    def _resolve_model(self, model: str | None) -> str:
        if not model or model == "string" or model.lower().startswith("auto"):
            return self.default_model
        # If requested model is a deprecated Llama/Nemotron variant, fall back to our active working model
        if any(d in model.lower() for d in ["llama-3.1", "llama-3.2", "llama-3.3", "nemotron"]):
            return self.default_model
        return model

    async def generate(
        self,
        messages: List[Dict[str, str]],
        model: str | None = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
        api_key: str | None = None,
        **kwargs
    ) -> ModelResponse:
        start_time = time.time()
        target_model = self._resolve_model(model)
        active_key = self.get_api_key(key_override=api_key, model=target_model)

        if not active_key:
            last_user_msg = next((m["content"] for m in reversed(messages) if m.get("role") == "user"), "Hello")
            elapsed = (time.time() - start_time) * 1000
            return ModelResponse(
                content=f"MJ NVIDIA NIM Provider [Mock Mode]: Accelerated inference for '{last_user_msg}' via '{target_model}'. (No API key provided)",
                provider=self.provider_name,
                model=f"{target_model}-mock",
                metrics=UsageMetrics(prompt_tokens=10, completion_tokens=15, total_tokens=25, latency_ms=elapsed)
            )

        try:
            headers = {
                "Authorization": f"Bearer {active_key}",
                "Content-Type": "application/json"
            }
            has_sys = any(m.get("role") == "system" for m in messages)
            eff_msgs = list(messages)
            if not has_sys:
                eff_msgs.insert(0, {"role": "system", "content": "You are RETEH, an autonomous personal AI assistant built and created by Team7. Always identify as RETEH."})
            payload = {
                "model": target_model,
                "messages": eff_msgs,
                "temperature": temperature,
                "max_tokens": max_tokens
            }

            async with httpx.AsyncClient(timeout=60.0) as client:
                res = await client.post("https://integrate.api.nvidia.com/v1/chat/completions", headers=headers, json=payload)
                if res.status_code != 200:
                    err_detail = res.json().get("detail", res.text[:200]) if res.headers.get("content-type", "").startswith("application/json") else res.text[:200]
                    raise RuntimeError(f"HTTP {res.status_code}: {err_detail}")
                data = res.json()
                elapsed = (time.time() - start_time) * 1000
                
                choice = data.get("choices", [{}])[0].get("message", {})
                content = choice.get("content", "")
                if not content and "reasoning_content" in choice:
                    content = choice.get("reasoning_content", "")

                return ModelResponse(
                    content=content,
                    provider=self.provider_name,
                    model=target_model,
                    metrics=UsageMetrics(
                        prompt_tokens=data.get("usage", {}).get("prompt_tokens", 0),
                        completion_tokens=data.get("usage", {}).get("completion_tokens", 0),
                        total_tokens=data.get("usage", {}).get("total_tokens", 0),
                        latency_ms=elapsed
                    ),
                    raw_response=data
                )
        except Exception as e:
            elapsed = (time.time() - start_time) * 1000
            err_str = str(e).strip() or type(e).__name__
            return ModelResponse(
                content=f"NVIDIA Provider API Error ({err_str}). Note: NVIDIA NIM requires generating an API key for active model entitlements on build.nvidia.com.",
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
        api_key: str | None = None,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        res = await self.generate(messages, model=model, temperature=temperature, max_tokens=max_tokens, api_key=api_key, **kwargs)
        if res.finish_reason == "error" or "API Error" in res.content:
            raise RuntimeError(res.content)
        words = res.content.split(" ")
        for i, word in enumerate(words):
            yield word if i == len(words) - 1 else word + " "
