import pytest
from apps.runtime.tools.sandbox import tool_sandbox, SandboxViolationError
from apps.runtime.tools.builtin.file_tool import FileTools
from apps.runtime.tools.builtin.system_tool import SystemTools
from apps.runtime.tools.builtin.shell_tool import RestrictedShellTool

def test_sandbox_path_validation():
    # Valid workspace path
    valid_path = tool_sandbox.validate_path("subfolder/demo.txt")
    assert valid_path.is_relative_to(tool_sandbox.workspace_path)

    # Path traversal attempt outside workspace should raise SandboxViolationError
    with pytest.raises(SandboxViolationError):
        tool_sandbox.validate_path("../../../Windows/System32/calc.exe")

def test_file_tools():
    create_res = FileTools.create_file("test_create.txt", "Unit test content")
    assert create_res.status == "success"

    read_res = FileTools.read_file("test_create.txt")
    assert read_res.status == "success"
    assert read_res.output == "Unit test content"

def test_system_tools():
    sys_res = SystemTools.get_system_info()
    assert sys_res.status == "success"
    assert "cpu_count" in sys_res.output
    assert "memory_total_gb" in sys_res.output

def test_restricted_shell_tool():
    # Allowed command
    allowed_res = RestrictedShellTool.execute_command("echo Hello Shell")
    assert allowed_res.status == "success"
    assert "Hello Shell" in allowed_res.output["stdout"]

    # Denied command
    denied_res = RestrictedShellTool.execute_command("rmdir /s /q C:\\")
    assert denied_res.status == "error"
    assert "not in the allowed command policy" in denied_res.error
