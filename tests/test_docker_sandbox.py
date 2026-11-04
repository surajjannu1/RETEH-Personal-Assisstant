import pytest
import os
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))

from apps.runtime.config import settings
from apps.runtime.tools.sandbox import docker_sandbox, tool_sandbox
from apps.runtime.tools.builtin.shell_tool import RestrictedShellTool

@pytest.mark.asyncio
async def test_docker_sandbox_availability():
    """Verify that Docker daemon is accessible."""
    assert docker_sandbox.is_available(), "Docker daemon should be running and responsive"

@pytest.mark.asyncio
async def test_docker_sandbox_isolated_execution():
    """Verify execution inside ephemeral container with Strategy A."""
    # 1. Run a command inside the container
    res = docker_sandbox.execute_command("echo 'Hello from isolated sandbox!'")
    assert res["status"] == "success"
    assert "Hello from isolated sandbox!" in res["output"]
    assert res["exit_code"] == 0

@pytest.mark.asyncio
async def test_docker_sandbox_workspace_persistence():
    """Verify that files written to /workspace persist in the host workspace directory."""
    test_file_name = "sandbox_persistence_check.txt"
    test_content = "Verified persistent workspace write via Docker sandbox"
    
    # Write file from inside the sandbox container
    cmd = f'echo "{test_content}" > /workspace/{test_file_name}'
    res = docker_sandbox.execute_command(cmd)
    assert res["status"] == "success"
    
    # Verify file exists on host workspace
    host_file_path = settings.workspace_dir / test_file_name
    assert host_file_path.exists(), f"File {host_file_path} should exist on the host filesystem"
    
    with open(host_file_path, "r", encoding="utf-8") as f:
        content = f.read().strip()
    assert test_content in content
    
    # Cleanup test file
    host_file_path.unlink(missing_ok=True)

@pytest.mark.asyncio
async def test_docker_sandbox_cannot_access_host_db_or_env():
    """Verify that the container cannot access host .env or mj_memory.db."""
    # Attempt to list or read host directory from container
    res = docker_sandbox.execute_command("ls -la /workspace/../.env")
    # In the container, /workspace has no parent files like host .env
    assert ".env" not in res["output"] or res["exit_code"] != 0

@pytest.mark.asyncio
async def test_restricted_shell_tool_uses_docker():
    """Verify RestrictedShellTool transparently executes in Docker when available."""
    tool_res = RestrictedShellTool.execute_command("python3 -c 'import sys; print(f\"Python {sys.version_info.major}.{sys.version_info.minor} Sandboxed\")'")
    assert tool_res.status == "success"
    assert "Python 3.11 Sandboxed" in tool_res.output["stdout"]
    assert tool_res.output.get("sandbox") == "docker_ephemeral"

@pytest.mark.asyncio
async def test_ephemeral_cleanup_no_zombies():
    """Verify that no container is left running or paused after execute_command."""
    docker_sandbox.execute_command("echo 'cleanup check'")
    # Check running containers with image reteh-sandbox
    client = docker_sandbox.client
    containers = client.containers.list(all=True, filters={"ancestor": docker_sandbox.image})
    # None of the reteh-sandbox containers should be lingering
    assert len(containers) == 0, f"Expected 0 lingering containers, found {len(containers)}"
