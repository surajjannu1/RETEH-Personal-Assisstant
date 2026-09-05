from dataclasses import dataclass, field
from typing import List, Dict, Any
from apps.runtime.core.planner.task import TaskStep, RequestIntent

@dataclass
class ExecutionPlan:
    request_id: str
    intent: RequestIntent
    steps: List[TaskStep] = field(default_factory=list)
    requires_permissions: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return {
            "request_id": self.request_id,
            "intent": self.intent.value,
            "steps": [
                {
                    "step_id": s.step_id,
                    "description": s.description,
                    "target_agent": s.target_agent,
                    "tool_name": s.tool_name,
                    "tool_args": s.tool_args,
                    "permission_required": s.permission_required
                } for s in self.steps
            ],
            "requires_permissions": self.requires_permissions
        }
