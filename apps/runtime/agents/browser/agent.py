from typing import Dict, Any
from apps.runtime.agents.base import BaseAgent

class BrowserAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "browser"

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        return {
            "agent": self.agent_name,
            "status": "success",
            "navigation_result": f"Browser Agent navigated for task: '{task_description}'"
        }
