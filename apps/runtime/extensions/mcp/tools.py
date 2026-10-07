from typing import Dict, Any, List, Optional
from apps.runtime.extensions.mcp.types import MCPServerConfig


class MCPTools:
    """
    Tools exposed to the agent loop and user for managing external MCP servers.
    """

    @staticmethod
    def _get_manager():
        from apps.runtime.extensions.mcp.manager import mcp_manager
        return mcp_manager

    @staticmethod
    async def list_servers() -> Dict[str, Any]:
        """List all configured and active MCP servers and their bridged tools."""
        mgr = MCPTools._get_manager()
        servers = mgr.list_servers()
        return {
            "total_servers": len(servers),
            "servers": servers
        }

    @staticmethod
    async def connect_server(
        name: str,
        command: Optional[str] = None,
        args: Optional[List[str]] = None,
        url: Optional[str] = None,
        transport: str = "stdio"
    ) -> Dict[str, Any]:
        """
        Connects or starts an MCP server and bridges its tools into RETEH.
        """
        mgr = MCPTools._get_manager()
        config = MCPServerConfig(
            name=name,
            transport=transport,
            command=command,
            args=args or [],
            url=url
        )
        mgr.add_server_config(config)
        try:
            tools = await mgr.start_server(name)
            return {
                "status": "success",
                "server": name,
                "tools_bridged": [t.registered_name for t in tools]
            }
        except Exception as e:
            return {
                "status": "error",
                "server": name,
                "message": str(e)
            }

    @staticmethod
    async def disconnect_server(name: str) -> Dict[str, Any]:
        """
        Disconnects a running MCP server and unregisters its tools.
        """
        mgr = MCPTools._get_manager()
        success = await mgr.stop_server(name)
        return {
            "status": "success" if success else "not_found",
            "server": name
        }
