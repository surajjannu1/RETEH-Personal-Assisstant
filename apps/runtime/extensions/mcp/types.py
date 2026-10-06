from dataclasses import dataclass, field
from typing import Dict, Any, List, Optional


@dataclass
class MCPServerConfig:
    """Configuration for an MCP server (stdio or SSE)"""
    name: str
    transport: str = "stdio"  # "stdio" or "sse"
    command: Optional[str] = None
    args: List[str] = field(default_factory=list)
    env: Dict[str, str] = field(default_factory=dict)
    url: Optional[str] = None
    headers: Dict[str, str] = field(default_factory=dict)
    auto_start: bool = True

    @classmethod
    def from_dict(cls, name: str, data: Dict[str, Any]) -> "MCPServerConfig":
        transport = data.get("transport", "sse" if data.get("url") else "stdio")
        return cls(
            name=name,
            transport=transport,
            command=data.get("command"),
            args=data.get("args") or [],
            env=data.get("env") or {},
            url=data.get("url"),
            headers=data.get("headers") or {},
            auto_start=data.get("auto_start", True)
        )

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "transport": self.transport,
            "command": self.command,
            "args": self.args,
            "env": self.env,
            "url": self.url,
            "headers": self.headers,
            "auto_start": self.auto_start
        }


@dataclass
class MCPTool:
    """Tool exposed by an MCP server"""
    name: str
    description: str = ""
    input_schema: Dict[str, Any] = field(default_factory=lambda: {"type": "object", "properties": {}})
    server_name: str = ""

    @property
    def registered_name(self) -> str:
        """Prefixed name when registered into RETEH ToolRegistry"""
        clean_server = self.server_name.replace("-", "_").lower()
        clean_tool = self.name.replace("-", "_").lower()
        return f"mcp_{clean_server}_{clean_tool}"


@dataclass
class MCPToolResult:
    """Result returned by executing an MCP tool"""
    content: str
    is_error: bool = False
    raw_response: Optional[Dict[str, Any]] = None
