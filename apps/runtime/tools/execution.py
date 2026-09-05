from dataclasses import dataclass, field
from typing import Any, Dict

@dataclass
class ToolResult:
    tool: str
    status: str  # "success" or "error"
    output: Any = None
    error: str | None = None
    duration_ms: float = 0.0
    metadata: Dict[str, Any] = field(default_factory=dict)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "tool": self.tool,
            "status": self.status,
            "output": self.output,
            "error": self.error,
            "duration_ms": self.duration_ms,
            "metadata": self.metadata
        }
