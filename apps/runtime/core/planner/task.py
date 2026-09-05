from enum import Enum
from dataclasses import dataclass, field
from typing import Dict, Any

class RequestIntent(str, Enum):
    INFORMATIONAL = "informational"
    ACTION_REQUIRED = "action_required"

@dataclass
class TaskStep:
    step_id: int
    description: str
    target_agent: str
    tool_name: str | None = None
    tool_args: Dict[str, Any] = field(default_factory=dict)
    permission_required: bool = False
