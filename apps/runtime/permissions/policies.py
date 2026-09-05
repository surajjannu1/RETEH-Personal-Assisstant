from enum import Enum

class PermissionPolicy(str, Enum):
    ALLOW_ONCE = "allow_once"
    ALLOW_SESSION = "allow_session"
    DENY = "deny"

class PermissionDecision:
    def __init__(self, policy: PermissionPolicy, reason: str = ""):
        self.policy = policy
        self.reason = reason
        self.is_allowed = policy in [PermissionPolicy.ALLOW_ONCE, PermissionPolicy.ALLOW_SESSION]
