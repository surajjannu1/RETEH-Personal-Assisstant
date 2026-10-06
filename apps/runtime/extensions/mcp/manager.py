import os
import json
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional
from apps.runtime.extensions.mcp.types import MCPServerConfig, MCPTool, MCPToolResult
from apps.runtime.extensions.mcp.client import BaseMCPClient, StdioMCPClient, SSEMCPClient

logger = logging.getLogger("MCPManager")


class MCPManager:
    """
    Manages connections to external Model Context Protocol (MCP) servers,
    discovers their tools, and dynamically bridges them into RETEH's ToolRegistry.
    """

    def __init__(self, registry: Optional[Any] = None, config_paths: Optional[List[Path]] = None):
        self._registry = registry
        base_dir = Path(__file__).resolve().parent
        repo_root = base_dir.parents[2]
        
        self.config_paths = config_paths or [
            repo_root / "workspace" / "mcp_servers.json",
            repo_root / "config" / "mcp_servers.json",
            repo_root / ".mcp.json"
        ]
        self._configs: Dict[str, MCPServerConfig] = {}
        self._clients: Dict[str, BaseMCPClient] = {}
        self._registered_mcp_tools: Dict[str, List[str]] = {}  # server_name -> list of tool_names

    @property
    def registry(self):
        if self._registry is None:
            from apps.runtime.tools.registry import tool_registry
            self._registry = tool_registry
        return self._registry

    @registry.setter
    def registry(self, val):
        self._registry = val

    def add_server_config(self, config: MCPServerConfig) -> None:
        """Programmatically registers an MCP server configuration"""
        self._configs[config.name] = config

    def load_configs_from_file(self, path: Optional[Path] = None) -> int:
        """
        Loads server configurations from JSON file.
        Format:
        {
          "mcpServers": {
            "sqlite": {
              "command": "python",
              "args": ["-m", "mcp_server_sqlite"],
              "env": {}
            }
          }
        }
        """
        target_path = None
        if path and path.exists():
            target_path = path
        else:
            for p in self.config_paths:
                if p.exists():
                    target_path = p
                    break

        if not target_path:
            logger.info("No MCP servers configuration file found.")
            return 0

        try:
            raw = json.loads(target_path.read_text(encoding="utf-8"))
            servers_dict = raw.get("mcpServers") or raw.get("servers") or {}
            loaded_count = 0
            for name, s_cfg in servers_dict.items():
                cfg = MCPServerConfig.from_dict(name, s_cfg)
                self._configs[name] = cfg
                loaded_count += 1
            logger.info(f"Loaded {loaded_count} MCP server configuration(s) from {target_path}")
            return loaded_count
        except Exception as e:
            logger.error(f"Failed to load MCP configuration from {target_path}: {e}")
            return 0

    async def start_server(self, name: str) -> List[MCPTool]:
        """Starts an MCP server and bridges its tools into ToolRegistry"""
        if name not in self._configs:
            raise ValueError(f"MCP server configuration '{name}' not found.")

        config = self._configs[name]

        # Disconnect existing if already running
        if name in self._clients:
            await self.stop_server(name)

        # Create client
        if config.transport == "sse":
            client = SSEMCPClient(config)
        else:
            client = StdioMCPClient(config)

        self._clients[name] = client
        connected = await client.connect()
        if not connected:
            logger.error(f"Failed to connect to MCP server '{name}'.")
            return []

        # Discover tools
        tools = await client.list_tools()
        self._registered_mcp_tools[name] = []

        # Bridge each tool into RETEH ToolRegistry
        for tool in tools:
            registered_name = tool.registered_name
            
            # Create closure for tool execution
            def make_executor(c: BaseMCPClient, t_name: str):
                async def _executor(**kwargs) -> str:
                    result: MCPToolResult = await c.call_tool(t_name, kwargs)
                    if result.is_error:
                        return f"Error from MCP tool: {result.content}"
                    return result.content
                return _executor

            executor = make_executor(client, tool.name)
            desc = f"[MCP: {name}] {tool.description or 'External MCP tool'}"

            self.registry.register_tool(
                name=registered_name,
                func=executor,
                description=desc,
                parameters=tool.input_schema
            )
            self._registered_mcp_tools[name].append(registered_name)
            logger.info(f"Bridged MCP tool '{registered_name}' to ToolRegistry.")

        return tools

    async def stop_server(self, name: str) -> bool:
        """Stops an MCP server and unregisters its tools from ToolRegistry"""
        if name in self._registered_mcp_tools:
            for tool_name in self._registered_mcp_tools[name]:
                self.registry.unregister_tool(tool_name)
            del self._registered_mcp_tools[name]

        client = self._clients.pop(name, None)
        if client:
            await client.disconnect()
            return True
        return False

    async def start_all(self) -> Dict[str, int]:
        """Starts all auto-start configured servers and returns tool counts"""
        summary = {}
        for name, cfg in self._configs.items():
            if cfg.auto_start:
                try:
                    tools = await self.start_server(name)
                    summary[name] = len(tools)
                except Exception as e:
                    logger.error(f"Error auto-starting MCP server '{name}': {e}")
                    summary[name] = 0
        return summary

    async def stop_all(self) -> None:
        """Stops all running MCP servers"""
        server_names = list(self._clients.keys())
        for name in server_names:
            await self.stop_server(name)

    def list_servers(self) -> List[Dict[str, Any]]:
        """Returns diagnostic list of all known servers and their statuses"""
        res = []
        for name, cfg in self._configs.items():
            is_running = name in self._clients and self._clients[name].is_connected
            tool_names = self._registered_mcp_tools.get(name, [])
            res.append({
                "name": name,
                "transport": cfg.transport,
                "running": is_running,
                "tool_count": len(tool_names),
                "tools": tool_names
            })
        return res


# Global Singleton MCP Manager Instance
mcp_manager = MCPManager()
