from typing import Any, Dict
from apps.runtime.tools.registry import tool_registry, ToolRegistry
from apps.runtime.tools.execution import ToolResult

class ToolManager:
    """Manager executing registered tools and returning standardized ToolResult objects"""

    def __init__(self, registry: ToolRegistry = None):
        self.registry = registry or tool_registry

    async def execute_tool(self, tool_name: str, **kwargs) -> ToolResult:
        tool_func = self.registry.get_tool(tool_name)
        if not tool_func:
            return ToolResult(
                tool=tool_name,
                status="error",
                error=f"Tool '{tool_name}' is not registered in ToolRegistry"
            )

        try:
            res = tool_func(**kwargs)
            return res if isinstance(res, ToolResult) else ToolResult(tool=tool_name, status="success", output=res)
        except Exception as e:
            return ToolResult(tool=tool_name, status="error", error=str(e))

# Singleton Tool Manager Instance
tool_manager = ToolManager()
