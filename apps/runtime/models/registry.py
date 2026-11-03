from typing import Dict, List, Optional
from apps.runtime.models.providers.base import BaseModelProvider
from apps.runtime.models.providers.api.provider import CloudAPIProvider
from apps.runtime.models.providers.openai_provider import OpenAIProvider
from apps.runtime.models.providers.anthropic_provider import AnthropicProvider
from apps.runtime.models.providers.google_provider import GoogleProvider
from apps.runtime.models.providers.groq_provider import GroqProvider
from apps.runtime.models.providers.deepseek_provider import DeepSeekProvider
from apps.runtime.models.providers.nvidia_provider import NvidiaProvider
from apps.runtime.models.providers.mistral_provider import MistralProvider
from apps.runtime.models.providers.openrouter_provider import OpenRouterProvider
from apps.runtime.models.providers.huggingface_provider import HuggingFaceProvider
from apps.runtime.models.providers.custom_provider import CustomProvider
from apps.runtime.models.providers.ollama.provider import OllamaProvider

class ModelRegistry:
    """Central Registry maintaining all supported AI model providers and model mapping policies"""

    def __init__(self):
        self._providers: Dict[str, BaseModelProvider] = {}
        self._model_to_provider_map: Dict[str, str] = {}
        self._register_all_providers()

    def _register_all_providers(self):
        self.register_provider("cloud_api", CloudAPIProvider())

        openai_p = OpenAIProvider()
        self.register_provider("openai", openai_p)
        for m in ["gpt-4o", "gpt-4o-mini", "o1", "o3-mini", "gpt-4-turbo"]:
            self._model_to_provider_map[m] = "openai"

        anthropic_p = AnthropicProvider()
        self.register_provider("anthropic", anthropic_p)
        for m in ["claude-3-5-sonnet", "claude-3-5-haiku", "claude-3-opus", "claude-3.5-sonnet"]:
            self._model_to_provider_map[m] = "anthropic"

        google_p = GoogleProvider()
        self.register_provider("google", google_p)
        for m in ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-2.0-flash", "gemini-pro"]:
            self._model_to_provider_map[m] = "google"

        groq_p = GroqProvider()
        self.register_provider("groq", groq_p)
        for m in ["llama-3.3-70b-versatile", "mixtral-8x7b-32768", "deepseek-r1-distill-llama-70b"]:
            self._model_to_provider_map[m] = "groq"

        deepseek_p = DeepSeekProvider()
        self.register_provider("deepseek", deepseek_p)
        for m in ["deepseek-chat", "deepseek-reasoner", "deepseek-v3", "deepseek-r1"]:
            self._model_to_provider_map[m] = "deepseek"

        nvidia_p = NvidiaProvider()
        self.register_provider("nvidia", nvidia_p)
        for m in [
            "google/diffusiongemma-26b-a4b-it",
            "diffusiongemma",
            "nvidia/llama-3.1-nemotron-70b-instruct",
            "nvidia/nemotron-3.5-lightning-30b-a3b",
            "meta/llama-3.3-70b-instruct",
            "meta/llama-3.2-11b-vision-instruct"
        ]:
            self._model_to_provider_map[m] = "nvidia"

        mistral_p = MistralProvider()
        self.register_provider("mistral", mistral_p)
        for m in ["mistral-large-latest", "mistral-medium", "mistral-small", "open-mixtral-8x22b"]:
            self._model_to_provider_map[m] = "mistral"

        openrouter_p = OpenRouterProvider()
        self.register_provider("openrouter", openrouter_p)
        for m in ["openrouter/auto", "openrouter"]:
            self._model_to_provider_map[m] = "openrouter"

        hf_p = HuggingFaceProvider()
        self.register_provider("huggingface", hf_p)
        for m in ["meta-llama/Llama-3.2-3B-Instruct", "huggingface"]:
            self._model_to_provider_map[m] = "huggingface"

        self.register_provider("custom", CustomProvider())

        ollama_p = OllamaProvider()
        self.register_provider("ollama", ollama_p)
        for m in ["llama3", "llama3.1:8b", "llama3.1", "mistral", "mistral-nemo", "codellama", "phi3", "qwen2", "qwen2.5-coder:14b"]:
            self._model_to_provider_map[m] = "ollama"

    def register_provider(self, name: str, provider: BaseModelProvider):
        self._providers[name] = provider

    def map_model_to_provider(self, model_name: str, provider_name: str):
        self._model_to_provider_map[model_name.lower()] = provider_name

    def get_provider(self, name: str) -> BaseModelProvider | None:
        return self._providers.get(name)

    def resolve_provider_by_model(self, model_name: str) -> Optional[BaseModelProvider]:
        provider_key = self._model_to_provider_map.get(model_name.lower())
        if provider_key:
            return self.get_provider(provider_key)
        return None

    def list_providers(self) -> List[str]:
        return list(self._providers.keys())

    async def get_active_provider_statuses(self) -> Dict[str, bool]:
        statuses = {}
        for name, provider in self._providers.items():
            if hasattr(provider, 'api_key'):
                key = getattr(provider, 'api_key')
                statuses[name] = bool(key and len(str(key).strip()) > 5)
            elif hasattr(provider, 'get_api_key'):
                key = provider.get_api_key()
                statuses[name] = bool(key and len(str(key).strip()) > 5)
            else:
                statuses[name] = True
        return statuses

# Global Singleton Registry Instance
model_registry = ModelRegistry()
