from abc import ABC, abstractmethod
from typing import Dict, Any

class BaseAgent(ABC):
    """Abstract base class for all specialized MJ agents"""

    @property
    @abstractmethod
    def agent_name(self) -> str:
        """Returns unique identifier for agent"""
        pass

    @abstractmethod
    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        """Executes a task step and returns structured result"""
        pass
