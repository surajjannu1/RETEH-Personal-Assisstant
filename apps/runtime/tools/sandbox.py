import os
from pathlib import Path
from apps.runtime.config import settings

class SandboxViolationError(Exception):
    """Raised when an operation attempts to breach workspace sandboxing bounds"""
    pass

class ToolSandbox:
    """Enforces file system and execution sandboxing within MJ workspace"""

    def __init__(self, workspace_path: Path | None = None):
        self.workspace_path = (workspace_path or settings.workspace_dir).resolve()
        self.workspace_path.mkdir(parents=True, exist_ok=True)

    def validate_path(self, target_path: str | Path) -> Path:
        str_path = str(target_path).strip().replace("\\", "/")
        if str_path.startswith("./"):
            str_path = str_path[2:]
        if str_path.startswith("workspace/"):
            str_path = str_path[10:]
        elif str_path.startswith("/workspace/"):
            str_path = str_path[11:]
        elif str_path in ("workspace", "/workspace"):
            str_path = "."
        str_path = str_path.lstrip("/")

        p = Path(str_path)
        if p.is_absolute():
            resolved = p.resolve()
        else:
            resolved = (self.workspace_path / p).resolve()
        
        # Check path traversal
        try:
            resolved.relative_to(self.workspace_path)
        except ValueError:
            raise SandboxViolationError(f"Access denied: Path '{target_path}' is outside workspace '{self.workspace_path}'")

        return resolved

# Singleton Sandbox Instance
tool_sandbox = ToolSandbox()
