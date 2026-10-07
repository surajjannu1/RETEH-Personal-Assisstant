import time
from typing import Dict, Any
from apps.runtime.tools.sandbox import tool_sandbox, SandboxViolationError
from apps.runtime.tools.execution import ToolResult

class FileTools:
    """Sandboxed file operations (create, read, write)"""

    @staticmethod
    def create_file(file_path: str, content: str = "") -> ToolResult:
        start_time = time.time()
        safe_content = content if content is not None else ""
        try:
            target = tool_sandbox.validate_path(file_path)
            target.parent.mkdir(parents=True, exist_ok=True)
            with open(target, "w", encoding="utf-8") as f:
                f.write(safe_content)
            elapsed = (time.time() - start_time) * 1000
            return ToolResult(
                tool="file.create",
                status="success",
                output=f"File created successfully at '{file_path}'",
                duration_ms=elapsed
            )
        except SandboxViolationError as e:
            return ToolResult(tool="file.create", status="error", error=str(e))
        except Exception as e:
            return ToolResult(tool="file.create", status="error", error=f"File creation error: {str(e)}")

    @staticmethod
    def read_file(file_path: str) -> ToolResult:
        start_time = time.time()
        try:
            target = tool_sandbox.validate_path(file_path)
            if not target.exists():
                return ToolResult(tool="file.read", status="error", error=f"File not found: '{file_path}'")
            with open(target, "r", encoding="utf-8") as f:
                content = f.read()
            elapsed = (time.time() - start_time) * 1000
            return ToolResult(
                tool="file.read",
                status="success",
                output=content,
                duration_ms=elapsed
            )
        except SandboxViolationError as e:
            return ToolResult(tool="file.read", status="error", error=str(e))
        except Exception as e:
            return ToolResult(tool="file.read", status="error", error=f"File read error: {str(e)}")

    @staticmethod
    def write_file(file_path: str, content: str = "") -> ToolResult:
        return FileTools.create_file(file_path, content)

    @staticmethod
    def patch_file(
        file_path: str,
        patch: str = None,
        old_str: str = None,
        new_str: str = None
    ) -> ToolResult:
        from apps.runtime.tools.builtin.patch_tool import PatchTool
        return PatchTool.patch_file(file_path, patch=patch, old_str=old_str, new_str=new_str)
