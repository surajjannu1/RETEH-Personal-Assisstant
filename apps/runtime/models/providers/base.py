from abc import ABC, abstractmethod
from typing import AsyncGenerator, List, Dict, Any
from apps.runtime.models.usage import ModelResponse

class BaseModelProvider(ABC):
    """Abstract base class for all AI model providers (Cloud APIs, Ollama, etc.)"""

    @property
    @abstractmethod
    def provider_name(self) -> str:
        """Returns unique identifier for the provider"""
        pass

    @abstractmethod
    async def is_available(self) -> bool:
        """Checks if provider service / API is available and operational"""
        pass

    @abstractmethod
    async def generate(
        self,
        messages: List[Dict[str, str]],
        model: str | None = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
        **kwargs
    ) -> ModelResponse:
        """Generates a complete response for given message history"""
        pass

    @abstractmethod
    async def stream(
        self,
        messages: List[Dict[str, str]],
        model: str | None = None,
        temperature: float = 0.7,
        max_tokens: int = 2048,
        **kwargs
    ) -> AsyncGenerator[str, None]:
        """Streams response tokens as an async generator"""
        yield ""
