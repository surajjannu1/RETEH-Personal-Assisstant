import time
import subprocess
from apps.runtime.tools.sandbox import tool_sandbox
from apps.runtime.tools.execution import ToolResult

# Safe allowed command prefixes for restricted shell
ALLOWED_COMMAND_PREFIXES = [
    "dir", "ls", "echo", "pwd", "cd", "git status", "git log", "python --version", "pytest"
]

class RestrictedShellTool:
    """Restricted shell execution tool with allowlist policy"""

    @staticmethod
    def execute_command(command: str, timeout_seconds: float = 10.0) -> ToolResult:
        start_time = time.time()
        cmd_clean = command.strip()

        # Command allowlist verification
        is_allowed = any(cmd_clean.startswith(prefix) for prefix in ALLOWED_COMMAND_PREFIXES)
        if not is_allowed:
            return ToolResult(
                tool="shell.execute",
                status="error",
                error=f"Command execution denied: '{cmd_clean}' is not in the allowed command policy"
            )

        try:
            res = subprocess.run(
                cmd_clean,
                shell=True,
                cwd=str(tool_sandbox.workspace_path),
                capture_output=True,
                text=True,
                timeout=timeout_seconds
            )
            elapsed = (time.time() - start_time) * 1000
            output = {
                "stdout": res.stdout.strip(),
                "stderr": res.stderr.strip(),
                "exit_code": res.returncode
            }
            status = "success" if res.returncode == 0 else "error"
            return ToolResult(
                tool="shell.execute",
                status=status,
                output=output,
                duration_ms=elapsed
            )
        except subprocess.TimeoutExpired:
            return ToolResult(tool="shell.execute", status="error", error=f"Command timed out after {timeout_seconds}s")
        except Exception as e:
            return ToolResult(tool="shell.execute", status="error", error=str(e))
