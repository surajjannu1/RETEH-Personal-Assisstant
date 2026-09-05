from typing import Dict, Set
from apps.runtime.permissions.policies import PermissionPolicy, PermissionDecision
from apps.runtime.permissions.audit import audit_trail, PermissionAuditTrail

class PermissionManager:
    """Manages security permission checks for tools and sessions"""

    # Safe read tools auto-granted in sessions by default
    AUTO_ALLOW_TOOLS = {"file.read", "system.info"}

    def __init__(self, audit: PermissionAuditTrail = None):
        self.audit = audit or audit_trail
        # session_id -> Set of allowed tools for session
        self._session_permissions: Dict[str, Set[str]] = {}

    def grant_session_permission(self, session_id: str, tool_name: str):
        if session_id not in self._session_permissions:
            self._session_permissions[session_id] = set()
        self._session_permissions[session_id].add(tool_name)

    def revoke_session_permissions(self, session_id: str):
        if session_id in self._session_permissions:
            self._session_permissions[session_id].clear()

    async def check_permission(
        self,
        session_id: str,
        tool_name: str,
        auto_grant_safe: bool = True
    ) -> PermissionDecision:
        # Check auto-allow list
        if auto_grant_safe and tool_name in self.AUTO_ALLOW_TOOLS:
            self.audit.record(session_id, tool_name, PermissionPolicy.ALLOW_SESSION, {"reason": "auto_allow_safe"})
            return PermissionDecision(PermissionPolicy.ALLOW_SESSION, "Safe tool auto-allowed")

        # Check session grants
        if session_id in self._session_permissions and tool_name in self._session_permissions[session_id]:
            self.audit.record(session_id, tool_name, PermissionPolicy.ALLOW_SESSION, {"reason": "session_grant"})
            return PermissionDecision(PermissionPolicy.ALLOW_SESSION, "Granted via session policy")

        # Default action grant policy (ALLOW_ONCE for workspace operations in Part 2)
        self.grant_session_permission(session_id, tool_name)
        self.audit.record(session_id, tool_name, PermissionPolicy.ALLOW_ONCE, {"reason": "policy_granted"})
        return PermissionDecision(PermissionPolicy.ALLOW_ONCE, "Action granted")

# Singleton Permission Manager Instance
permission_manager = PermissionManager()
