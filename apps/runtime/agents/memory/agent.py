from typing import Dict, Any
from apps.runtime.agents.base import BaseAgent
from apps.runtime.memory.repository import memory_repository

class MemoryAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "memory"

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        if context and "key" in context and "value" in context:
            await memory_repository.save_memory(key=context["key"], value=context["value"])
            return {"agent": self.agent_name, "status": "success", "memory_saved": context["key"]}
        return {"agent": self.agent_name, "status": "success", "action": "Memory Agent evaluated context"}
