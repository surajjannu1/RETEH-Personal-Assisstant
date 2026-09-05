import time
from dataclasses import dataclass, field
from typing import List, Dict, Any

@dataclass
class PermissionAuditRecord:
    session_id: str
    tool_name: str
    decision: str
    timestamp: float = field(default_factory=time.time)
    metadata: Dict[str, Any] = field(default_factory=dict)

class PermissionAuditTrail:
    def __init__(self):
        self._records: List[PermissionAuditRecord] = []

    def record(self, session_id: str, tool_name: str, decision: str, metadata: Dict[str, Any] | None = None):
        rec = PermissionAuditRecord(
            session_id=session_id,
            tool_name=tool_name,
            decision=decision,
            metadata=metadata or {}
        )
        self._records.append(rec)

    def get_history(self, session_id: str | None = None) -> List[PermissionAuditRecord]:
        if session_id:
            return [r for r in self._records if r.session_id == session_id]
        return list(self._records)

audit_trail = PermissionAuditTrail()
