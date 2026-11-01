import time
import inspect
import asyncio
from typing import Any, Dict
from apps.runtime.tools.registry import tool_registry, ToolRegistry
from apps.runtime.tools.execution import ToolResult

class ToolManager:
    """Manager executing registered tools (both sync and async) returning standardized ToolResult objects"""

    def __init__(self, registry: ToolRegistry = None):
        self.registry = registry or tool_registry

    async def execute_tool(self, tool_name: str, **kwargs) -> ToolResult:
        start_time = time.time()
        resolved_name = self.registry.resolve_tool_name(tool_name, kwargs) or tool_name

        # Enforce plugin enabled status
        try:
            from apps.runtime.plugins.manager import plugin_manager
            if not plugin_manager.is_tool_enabled(resolved_name):
                plugin = plugin_manager.get_plugin_for_tool(resolved_name)
                p_name = plugin["name"] if plugin else "Parent Plugin"
                return ToolResult(
                    tool=tool_name,
                    status="error",
                    error=f"Tool '{resolved_name}' cannot be executed because plugin '{p_name}' is currently disabled in Settings > Plugins.",
                    duration_ms=0.0
                )
        except Exception:
            pass

        tool_func = self.registry.get_tool(resolved_name)
        if not tool_func:
            return ToolResult(
                tool=tool_name,
                status="error",
                error=f"Tool '{tool_name}' is not registered in ToolRegistry",
                duration_ms=0.0
            )

        try:
            # Handle both async and sync callables
            if inspect.iscoroutinefunction(tool_func):
                res = await tool_func(**kwargs)
            else:
                res = tool_func(**kwargs)
                if asyncio.iscoroutine(res):
                    res = await res

            elapsed = round((time.time() - start_time) * 1000, 2)
            if isinstance(res, ToolResult):
                res.duration_ms = elapsed
                return res
            return ToolResult(tool=tool_name, status="success", output=res, duration_ms=elapsed)
        except Exception as e:
            elapsed = round((time.time() - start_time) * 1000, 2)
            return ToolResult(tool=tool_name, status="error", error=str(e), duration_ms=elapsed)

# Singleton Tool Manager Instance
tool_manager = ToolManager()
