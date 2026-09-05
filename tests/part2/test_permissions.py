import pytest
from apps.runtime.permissions.manager import PermissionManager
from apps.runtime.permissions.audit import PermissionAuditTrail

@pytest.mark.asyncio
async def test_permission_manager():
    audit = PermissionAuditTrail()
    perm_mgr = PermissionManager(audit=audit)

    # Safe tool auto-allowed
    dec1 = await perm_mgr.check_permission("sess_1", "file.read")
    assert dec1.is_allowed

    # Session permission grant
    perm_mgr.grant_session_permission("sess_1", "custom.action")
    dec2 = await perm_mgr.check_permission("sess_1", "custom.action")
    assert dec2.is_allowed

    history = audit.get_history("sess_1")
    assert len(history) >= 2
