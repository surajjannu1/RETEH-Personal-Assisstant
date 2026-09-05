from typing import Callable, Dict, Any, List
from apps.runtime.tools.builtin.file_tool import FileTools
from apps.runtime.tools.builtin.system_tool import SystemTools
from apps.runtime.tools.builtin.shell_tool import RestrictedShellTool

class ToolRegistry:
    """Central registry of executable tools and metadata"""

    def __init__(self):
        self._tools: Dict[str, Callable[..., Any]] = {}
        self._register_builtins()

    def _register_builtins(self):
        self.register_tool("file.create", FileTools.create_file)
        self.register_tool("file.read", FileTools.read_file)
        self.register_tool("file.write", FileTools.write_file)
        self.register_tool("system.info", SystemTools.get_system_info)
        self.register_tool("shell.execute", RestrictedShellTool.execute_command)

    def register_tool(self, name: str, func: Callable[..., Any]):
        self._tools[name] = func

    def get_tool(self, name: str) -> Callable[..., Any] | None:
        return self._tools.get(name)

    def list_tools(self) -> List[str]:
        return list(self._tools.keys())

# Singleton Tool Registry Instance
tool_registry = ToolRegistry()
