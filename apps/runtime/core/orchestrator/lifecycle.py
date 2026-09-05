import time
from enum import Enum
from dataclasses import dataclass, field
from typing import Dict, Any

class LifecycleState(str, Enum):
    RECEIVED = "received"
    CONTEXT_LOADED = "context_loaded"
    ROUTED = "routed"
    GENERATING = "generating"
    COMPLETED = "completed"
    FAILED = "failed"

@dataclass
class RequestContext:
    request_id: str
    session_id: str
    user_message: str
    model_override: str | None = None
    provider_override: str | None = None
    state: LifecycleState = LifecycleState.RECEIVED
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)
    metadata: Dict[str, Any] = field(default_factory=dict)

    def transition_to(self, new_state: LifecycleState):
        self.state = new_state
        self.updated_at = time.time()
