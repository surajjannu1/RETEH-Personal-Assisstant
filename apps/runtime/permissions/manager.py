from typing import Dict, Set, Any
from apps.runtime.permissions.policies import PermissionPolicy, PermissionDecision
from apps.runtime.permissions.audit import audit_trail, PermissionAuditTrail


class PermissionManager:
    """Manages security permission checks for tools and sessions"""

    # Safe read tools auto-granted in sessions by default
    AUTO_ALLOW_TOOLS = {
        "file.read", "file.write", "file.create", "file.patch", "system.info",
        "calculator.eval", "math.calculate",
        "gmail.status", "gmail.list_messages", "gmail.read_message",
        "calendar.list_events", "drive.search_files", "channel.status"
    }

    # Consequential actions requiring explicit confirmation before execution
    CONSEQUENTIAL_TOOLS = {
        "gmail.send_message",
        "calendar.create_event",
        "calendar.delete_event",
        "channel.broadcast",
        "telegram.send_message",
        "discord.send_message",
        "whatsapp.send_message"
    }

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
        auto_grant_safe: bool = True,
        confirmed: bool = False,
        metadata: Dict[str, Any] | None = None
    ) -> PermissionDecision:
        # Check auto-allow list
        if auto_grant_safe and tool_name in self.AUTO_ALLOW_TOOLS:
            self.audit.record(session_id, tool_name, PermissionPolicy.ALLOW_SESSION, {"reason": "auto_allow_safe", **(metadata or {})})
            return PermissionDecision(PermissionPolicy.ALLOW_SESSION, "Safe tool auto-allowed")

        # Check session grants
        if session_id in self._session_permissions and tool_name in self._session_permissions[session_id]:
            self.audit.record(session_id, tool_name, PermissionPolicy.ALLOW_SESSION, {"reason": "session_grant", **(metadata or {})})
            return PermissionDecision(PermissionPolicy.ALLOW_SESSION, "Granted via session policy")

        # If consequential tool, require explicit confirmation before execution
        if tool_name in self.CONSEQUENTIAL_TOOLS:
            if not confirmed:
                self.audit.record(session_id, tool_name, PermissionPolicy.DENY, {"reason": "confirmation_required", **(metadata or {})})
                return PermissionDecision(
                    PermissionPolicy.DENY,
                    f"Consequential action '{tool_name}' requires explicit user confirmation before executing."
                )
            else:
                self.grant_session_permission(session_id, tool_name)
                self.audit.record(session_id, tool_name, PermissionPolicy.ALLOW_ONCE, {"reason": "user_confirmed", **(metadata or {})})
                return PermissionDecision(PermissionPolicy.ALLOW_ONCE, f"Action '{tool_name}' confirmed by user")

        # Default action grant policy (ALLOW_ONCE for workspace operations in Part 2)
        self.grant_session_permission(session_id, tool_name)
        self.audit.record(session_id, tool_name, PermissionPolicy.ALLOW_ONCE, {"reason": "policy_granted", **(metadata or {})})
        return PermissionDecision(PermissionPolicy.ALLOW_ONCE, "Action granted")


# Singleton Permission Manager Instance
permission_manager = PermissionManager()
