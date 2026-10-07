import time
import subprocess
import os
import re
import logging
from typing import Dict, Any, Optional, Set, Callable
from apps.runtime.tools.sandbox import tool_sandbox
from apps.runtime.tools.execution import ToolResult

logger = logging.getLogger("ShellTool")

# Safe auto-approved command prefixes (inspection, version, status, read-only)
SAFE_COMMAND_PREFIXES = [
    "dir", "ls", "echo", "pwd", "cd", "type", "cat", "head", "tail",
    "git status", "git log", "git diff", "git branch", "git show",
    "python --version", "python -v", "node -v", "node --version",
    "npm -v", "npm --version", "pip list", "pip --version", "pytest",
    "whoami", "hostname"
]

# Development commands permitted inside workspace
PERMITTED_WORKSPACE_PREFIXES = [
    "python ", "node ", "npm test", "npm run", "npm install",
    "pip install", "git add", "git commit", "git checkout", "mkdir ",
    "copy ", "move ", "findstr ", "grep "
]

# Destructive / dangerous patterns that are strictly forbidden
DESTRUCTIVE_PATTERNS = [
    r"rmdir\s+/[sq]\s+[a-z]:\\",
    r"del\s+/[fsq]+\s+[a-z]:\\",
    r"rm\s+-rf\s+/[a-z]?",
    r"format\s+[a-z]:",
    r":\(\)\s*\{\s*:\|:&\s*\};:",
    r"dd\s+if=",
    r"mkfs",
    r"shutdown",
    r"reboot"
]

class ShellApprovalManager:
    """Manages command approval policies, interactive confirmation callbacks, and per-session approvals"""

    def __init__(self, mode: str = "auto"):
        # modes: "auto" (allow safe + workspace commands), "confirm" (prompt for mutating commands), "strict" (read-only only)
        self.mode = os.getenv("RETEH_SHELL_APPROVAL_MODE", mode).lower()
        self._session_approved: Dict[str, Set[str]] = {}
        self._approval_callback: Optional[Callable[[str], bool]] = None

    def set_approval_callback(self, callback: Callable[[str], bool]):
        self._approval_callback = callback

    def approve_command_for_session(self, session_id: str, command: str):
        if session_id not in self._session_approved:
            self._session_approved[session_id] = set()
        self._session_approved[session_id].add(command.strip())

    def check_command(self, command: str, session_id: Optional[str] = None) -> Dict[str, Any]:
        cmd_clean = command.strip()
        cmd_lower = cmd_clean.lower()

        # 1. Check for destructive/forbidden commands
        for pattern in DESTRUCTIVE_PATTERNS:
            if re.search(pattern, cmd_lower):
                return {
                    "allowed": False,
                    "reason": f"Command execution denied: '{cmd_clean}' is not in the allowed command policy (destructive pattern detected)"
                }

        # Check path traversal outside workspace in command arguments
        if "c:\\windows" in cmd_lower or "c:\\program files" in cmd_lower or "../.." in cmd_lower:
            return {
                "allowed": False,
                "reason": f"Command execution denied: '{cmd_clean}' is not in the allowed command policy (forbidden path target)"
            }

        # 2. Check safe auto-approved prefixes
        if any(cmd_lower.startswith(p) for p in SAFE_COMMAND_PREFIXES):
            return {"allowed": True, "requires_confirmation": False}

        # 3. Check session pre-approvals
        if session_id and session_id in self._session_approved:
            if cmd_clean in self._session_approved[session_id]:
                return {"allowed": True, "requires_confirmation": False}

        # 4. Check permitted workspace prefixes
        is_workspace_permitted = any(cmd_lower.startswith(p) for p in PERMITTED_WORKSPACE_PREFIXES)

        if self.mode in ["auto", "yolo"]:
            if is_workspace_permitted:
                return {"allowed": True, "requires_confirmation": False}
            return {
                "allowed": False,
                "reason": f"Command execution denied: '{cmd_clean}' is not in the allowed command policy"
            }

        elif self.mode == "confirm":
            if is_workspace_permitted:
                if self._approval_callback:
                    approved = self._approval_callback(cmd_clean)
                    if approved:
                        return {"allowed": True, "requires_confirmation": False}
                    return {"allowed": False, "reason": f"Command execution denied: user rejected approval for '{cmd_clean}'"}
                return {"allowed": True, "requires_confirmation": True}
            return {
                "allowed": False,
                "reason": f"Command execution denied: '{cmd_clean}' is not in the allowed command policy"
            }

        else:  # strict mode
            return {
                "allowed": False,
                "reason": f"Command execution denied: '{cmd_clean}' is not in the allowed command policy"
            }

approval_manager = ShellApprovalManager()

class RestrictedShellTool:
    """Restricted shell execution tool with interactive approval gating and workspace sandboxing"""

    approval_mgr = approval_manager

    @classmethod
    def execute_command(
        cls,
        command: str,
        timeout_seconds: float = 15.0,
        session_id: Optional[str] = None
    ) -> ToolResult:
        start_time = time.time()
        cmd_clean = command.strip()

        check = cls.approval_mgr.check_command(cmd_clean, session_id=session_id)
        if not check["allowed"]:
            return ToolResult(
                tool="shell.execute",
                status="error",
                error=check.get("reason", f"Command execution denied: '{cmd_clean}' is not in the allowed command policy")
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
