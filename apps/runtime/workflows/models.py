from dataclasses import dataclass, field, asdict
from typing import Optional, List, Dict, Any
import time
import uuid


@dataclass
class Workflow:
    id: str
    name: str
    description: str = ""
    schedule_type: str = "manual"  # "cron" | "interval" | "manual"
    cron_expression: Optional[str] = None  # e.g. "0 9 * * *"
    interval_minutes: Optional[int] = None
    action_type: str = "prompt"  # "prompt" | "skill" | "command"
    action_payload: str = ""  # Prompt text or skill command
    apps: str = "RETEH • Agent • System"
    status: str = "Active"  # "Active" | "Paused" | "Draft"
    last_run: Optional[float] = None
    last_run_str: str = "Never"
    last_status: str = "-"
    executions: int = 0
    success_rate: str = "100%"
    created_at: float = field(default_factory=time.time)

    def to_dict(self) -> Dict[str, Any]:
        d = asdict(self)
        d["lastRun"] = self.last_run_str
        d["successRate"] = self.success_rate
        return d


@dataclass
class WorkflowExecution:
    id: str = field(default_factory=lambda: str(uuid.uuid4())[:8])
    workflow_id: str = ""
    workflow_name: str = ""
    started_at: float = field(default_factory=time.time)
    finished_at: Optional[float] = None
    duration: str = "0.0s"
    status: str = "Running"  # "Success" | "Failed" | "Running"
    output: str = ""
    error: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "workflow_id": self.workflow_id,
            "name": self.workflow_name,
            "time": time.strftime("%I:%M %p", time.localtime(self.started_at)),
            "status": self.status,
            "duration": self.duration,
            "output": self.output[:500] if self.output else "",
            "error": self.error
        }
