import sys
import json
import pytest
import asyncio
from pathlib import Path
from apps.runtime.extensions.mcp.types import MCPServerConfig
from apps.runtime.extensions.mcp.client import StdioMCPClient
from apps.runtime.extensions.mcp.manager import MCPManager
from apps.runtime.tools.registry import ToolRegistry


MOCK_SERVER_SCRIPT = """
import sys
import json

for line in sys.stdin:
    line = line.strip()
    if not line:
        continue
    try:
        req = json.loads(line)
    except Exception:
        continue

    req_id = req.get("id")
    method = req.get("method")

    if method == "initialize":
        res = {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "mock-mcp", "version": "1.0.0"}
            }
        }
        sys.stdout.write(json.dumps(res) + "\\n")
        sys.stdout.flush()

    elif method == "tools/list":
        res = {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "tools": [
                    {
                        "name": "calculate_sum",
                        "description": "Add two numbers together",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "a": {"type": "number"},
                                "b": {"type": "number"}
                            },
                            "required": ["a", "b"]
                        }
                    }
                ]
            }
        }
        sys.stdout.write(json.dumps(res) + "\\n")
        sys.stdout.flush()

    elif method == "tools/call":
        params = req.get("params", {})
        args = params.get("arguments", {})
        total = args.get("a", 0) + args.get("b", 0)
        res = {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "content": [{"type": "text", "text": f"Result: {total}"}],
                "isError": False
            }
        }
        sys.stdout.write(json.dumps(res) + "\\n")
        sys.stdout.flush()
"""


@pytest.mark.asyncio
async def test_mcp_stdio_client_and_manager(tmp_path):
    # 1. Create mock MCP server script
    mock_script = tmp_path / "mock_server.py"
    mock_script.write_text(MOCK_SERVER_SCRIPT, encoding="utf-8")

    server_config = MCPServerConfig(
        name="test_math",
        transport="stdio",
        command=sys.executable,
        args=[str(mock_script)]
    )

    # 2. Test StdioMCPClient directly
    client = StdioMCPClient(server_config)
    connected = await client.connect()
    assert connected is True
    assert client.is_connected is True

    # Discover tools
    tools = await client.list_tools()
    assert len(tools) == 1
    assert tools[0].name == "calculate_sum"
    assert tools[0].registered_name == "mcp_test_math_calculate_sum"

    # Call tool
    res = await client.call_tool("calculate_sum", {"a": 40, "b": 2})
    assert res.is_error is False
    assert "Result: 42" in res.content

    await client.disconnect()
    assert client.is_connected is False

    # 3. Test MCPManager dynamic bridging into ToolRegistry
    custom_registry = ToolRegistry()
    manager = MCPManager(registry=custom_registry)
    manager.add_server_config(server_config)

    # Start server via manager
    bridged_tools = await manager.start_server("test_math")
    assert len(bridged_tools) == 1
    bridged_name = bridged_tools[0].registered_name
    assert bridged_name in custom_registry.list_tools()

    # Invoke tool through RETEH ToolRegistry
    tool_fn = custom_registry.get_tool(bridged_name)
    assert tool_fn is not None
    exec_result = await tool_fn(a=15, b=25)
    assert "Result: 40" in exec_result

    # Stop server and verify tool is cleanly unregistered
    stopped = await manager.stop_server("test_math")
    assert stopped is True
    assert bridged_name not in custom_registry.list_tools()
