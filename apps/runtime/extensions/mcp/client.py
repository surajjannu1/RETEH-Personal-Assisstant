import os
import json
import asyncio
import logging
from abc import ABC, abstractmethod
from typing import Dict, Any, List, Optional
import httpx
from apps.runtime.extensions.mcp.types import MCPServerConfig, MCPTool, MCPToolResult

logger = logging.getLogger("MCPClient")


class BaseMCPClient(ABC):
    """Abstract base class for Model Context Protocol clients"""

    def __init__(self, config: MCPServerConfig):
        self.config = config
        self.server_name = config.name
        self.is_connected = False
        self._tools: List[MCPTool] = []

    @abstractmethod
    async def connect(self) -> bool:
        pass

    @abstractmethod
    async def list_tools(self) -> List[MCPTool]:
        pass

    @abstractmethod
    async def call_tool(self, name: str, arguments: Dict[str, Any]) -> MCPToolResult:
        pass

    @abstractmethod
    async def disconnect(self) -> None:
        pass


class StdioMCPClient(BaseMCPClient):
    """
    Native JSON-RPC 2.0 Client over Stdio Subprocess.
    Speaks standard Model Context Protocol (MCP) without requiring external SDK dependencies.
    """

    def __init__(self, config: MCPServerConfig):
        super().__init__(config)
        self.process: Optional[asyncio.subprocess.Process] = None
        self._request_id = 0
        self._pending_requests: Dict[int, asyncio.Future] = {}
        self._read_task: Optional[asyncio.Task] = None
        self._lock = asyncio.Lock()

    async def connect(self) -> bool:
        if self.is_connected:
            return True

        if not self.config.command:
            logger.error(f"Cannot connect to MCP server '{self.server_name}': No command provided.")
            return False

        # Prepare environment
        env = os.environ.copy()
        if self.config.env:
            env.update(self.config.env)

        try:
            cmd = [self.config.command] + self.config.args
            logger.info(f"Launching MCP Stdio server '{self.server_name}': {' '.join(cmd)}")
            self.process = await asyncio.create_subprocess_exec(
                cmd[0],
                *cmd[1:],
                stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                env=env
            )

            # Start background reader task
            self._read_task = asyncio.create_task(self._reader_loop())

            # Perform MCP Handshake
            init_res = await self._send_request(
                method="initialize",
                params={
                    "protocolVersion": "2024-11-05",
                    "capabilities": {"roots": {"listChanged": True}},
                    "clientInfo": {"name": "reteh", "version": "1.0.0"}
                },
                timeout=15.0
            )

            if not init_res:
                logger.error(f"MCP server '{self.server_name}' failed initialize handshake.")
                await self.disconnect()
                return False

            # Send initialized notification
            await self._send_notification(
                method="notifications/initialized",
                params={}
            )

            self.is_connected = True
            logger.info(f"MCP server '{self.server_name}' initialized successfully.")
            return True

        except Exception as e:
            logger.error(f"Failed to connect to MCP server '{self.server_name}': {e}")
            await self.disconnect()
            return False

    async def _reader_loop(self):
        """Continuously reads line-delimited JSON-RPC from server stdout"""
        while self.process and self.process.stdout and not self.process.stdout.at_eof():
            try:
                line = await self.process.stdout.readline()
                if not line:
                    break

                line_str = line.decode("utf-8", errors="replace").strip()
                if not line_str:
                    continue

                try:
                    payload = json.loads(line_str)
                except Exception:
                    # Ignore non-JSON log lines
                    continue

                req_id = payload.get("id")
                if req_id is not None and req_id in self._pending_requests:
                    fut = self._pending_requests.pop(req_id)
                    if not fut.done():
                        fut.set_result(payload)

            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.warning(f"Error reading from MCP server '{self.server_name}': {e}")
                break

    async def _send_request(self, method: str, params: Dict[str, Any], timeout: float = 20.0) -> Optional[Dict[str, Any]]:
        if not self.process or not self.process.stdin:
            return None

        async with self._lock:
            self._request_id += 1
            req_id = self._request_id

        loop = asyncio.get_running_loop()
        future = loop.create_future()
        self._pending_requests[req_id] = future

        msg = {
            "jsonrpc": "2.0",
            "id": req_id,
            "method": method,
            "params": params
        }
        raw = json.dumps(msg) + "\n"

        try:
            self.process.stdin.write(raw.encode("utf-8"))
            await self.process.stdin.drain()
            return await asyncio.wait_for(future, timeout=timeout)
        except asyncio.TimeoutError:
            self._pending_requests.pop(req_id, None)
            logger.error(f"MCP request '{method}' (id={req_id}) to '{self.server_name}' timed out after {timeout}s.")
            return None
        except Exception as e:
            self._pending_requests.pop(req_id, None)
            logger.error(f"Failed sending MCP request '{method}' to '{self.server_name}': {e}")
            return None

    async def _send_notification(self, method: str, params: Dict[str, Any]) -> None:
        if not self.process or not self.process.stdin:
            return
        msg = {
            "jsonrpc": "2.0",
            "method": method,
            "params": params
        }
        raw = json.dumps(msg) + "\n"
        try:
            self.process.stdin.write(raw.encode("utf-8"))
            await self.process.stdin.drain()
        except Exception as e:
            logger.warning(f"Failed sending notification '{method}' to '{self.server_name}': {e}")

    async def list_tools(self) -> List[MCPTool]:
        """Discovers tools available on this MCP server"""
        if not self.is_connected:
            connected = await self.connect()
            if not connected:
                return []

        response = await self._send_request("tools/list", params={})
        if not response or "result" not in response:
            logger.warning(f"MCP server '{self.server_name}' returned empty tool list or error: {response}")
            return []

        tools_data = response.get("result", {}).get("tools", [])
        tools = []
        for td in tools_data:
            t = MCPTool(
                name=td.get("name", "unnamed"),
                description=td.get("description", ""),
                input_schema=td.get("inputSchema") or {"type": "object", "properties": {}},
                server_name=self.server_name
            )
            tools.append(t)

        self._tools = tools
        logger.info(f"Discovered {len(tools)} tools on MCP server '{self.server_name}'.")
        return tools

    async def call_tool(self, name: str, arguments: Dict[str, Any]) -> MCPToolResult:
        """Invokes a specific tool on the MCP server"""
        if not self.is_connected:
            connected = await self.connect()
            if not connected:
                return MCPToolResult(content="Error: MCP server is not connected", is_error=True)

        response = await self._send_request("tools/call", params={"name": name, "arguments": arguments})
        if not response:
            return MCPToolResult(content=f"Error: Timeout or no response from MCP server '{self.server_name}'", is_error=True)

        if "error" in response:
            err = response["error"]
            msg = err.get("message", "Unknown error")
            return MCPToolResult(content=f"MCP Error ({err.get('code')}): {msg}", is_error=True, raw_response=response)

        result = response.get("result", {})
        content_items = result.get("content", [])
        text_parts = []
        for item in content_items:
            if isinstance(item, dict):
                if item.get("type") == "text":
                    text_parts.append(item.get("text", ""))
                else:
                    text_parts.append(json.dumps(item))
            else:
                text_parts.append(str(item))

        output_str = "\n".join(text_parts) if text_parts else json.dumps(result)
        is_error = result.get("isError", False)
        return MCPToolResult(content=output_str, is_error=is_error, raw_response=response)

    async def disconnect(self) -> None:
        """Gracefully shuts down the subprocess and terminates background tasks"""
        self.is_connected = False
        if self._read_task:
            self._read_task.cancel()
            self._read_task = None

        for fut in self._pending_requests.values():
            if not fut.done():
                fut.cancel()
        self._pending_requests.clear()

        if self.process:
            try:
                self.process.terminate()
                await asyncio.wait_for(self.process.wait(), timeout=2.0)
            except Exception:
                try:
                    self.process.kill()
                except Exception:
                    pass
            self.process = None
        logger.info(f"Disconnected MCP Stdio server '{self.server_name}'.")


class SSEMCPClient(BaseMCPClient):
    """
    HTTP/SSE Transport MCP Client for remote MCP endpoints.
    """

    def __init__(self, config: MCPServerConfig):
        super().__init__(config)
        self.endpoint_url = config.url or ""
        self._post_url: Optional[str] = None
        self._client: Optional[httpx.AsyncClient] = None
        self._request_id = 0

    async def connect(self) -> bool:
        if not self.endpoint_url:
            return False
        headers = {"Accept": "text/event-stream"}
        if self.config.headers:
            headers.update(self.config.headers)

        self._client = httpx.AsyncClient(timeout=30.0, headers=headers)
        self.is_connected = True
        self._post_url = self.endpoint_url
        return True

    async def list_tools(self) -> List[MCPTool]:
        if not self.is_connected or not self._client:
            await self.connect()

        self._request_id += 1
        msg = {
            "jsonrpc": "2.0",
            "id": self._request_id,
            "method": "tools/list",
            "params": {}
        }
        try:
            resp = await self._client.post(self._post_url or self.endpoint_url, json=msg)
            data = resp.json()
            tools_data = data.get("result", {}).get("tools", [])
            tools = [
                MCPTool(
                    name=td.get("name"),
                    description=td.get("description", ""),
                    input_schema=td.get("inputSchema") or {"type": "object", "properties": {}},
                    server_name=self.server_name
                )
                for td in tools_data
            ]
            self._tools = tools
            return tools
        except Exception as e:
            logger.error(f"Failed to list tools from SSE MCP server '{self.server_name}': {e}")
            return []

    async def call_tool(self, name: str, arguments: Dict[str, Any]) -> MCPToolResult:
        if not self.is_connected or not self._client:
            await self.connect()

        self._request_id += 1
        msg = {
            "jsonrpc": "2.0",
            "id": self._request_id,
            "method": "tools/call",
            "params": {"name": name, "arguments": arguments}
        }
        try:
            resp = await self._client.post(self._post_url or self.endpoint_url, json=msg)
            data = resp.json()
            if "error" in data:
                return MCPToolResult(content=f"Error: {data['error'].get('message')}", is_error=True)
            result = data.get("result", {})
            parts = [c.get("text", "") for c in result.get("content", []) if isinstance(c, dict) and "text" in c]
            return MCPToolResult(content="\n".join(parts) if parts else str(result), is_error=result.get("isError", False))
        except Exception as e:
            return MCPToolResult(content=f"SSE Call Error: {e}", is_error=True)

    async def disconnect(self) -> None:
        self.is_connected = False
        if self._client:
            await self._client.aclose()
            self._client = None
