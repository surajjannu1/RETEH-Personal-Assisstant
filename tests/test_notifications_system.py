import pytest
from fastapi.testclient import TestClient
from apps.runtime.main import app
from apps.runtime.notifications.service import notification_service


@pytest.fixture
def client():
    return TestClient(app)


def test_notifications_fetch_and_stats(client):
    res = client.get("/api/notifications")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"
    assert "stats" in data
    assert "notifications" in data
    assert isinstance(data["notifications"], list)
    assert "unread" in data["stats"]
    assert "total" in data["stats"]


def test_create_and_read_notification(client):
    # Emit a test notification
    create_res = client.post("/api/notifications", json={
        "title": "Unit Test Major Change",
        "message": "Testing notification pipeline integrity.",
        "type": "system",
        "severity": "info",
        "notify_os": False
    })
    assert create_res.status_code == 200
    notif = create_res.json()["notification"]
    notif_id = notif["id"]
    assert notif["read"] is False

    # Mark as read
    read_res = client.post(f"/api/notifications/{notif_id}/read")
    assert read_res.status_code == 200
    assert read_res.json()["status"] == "success"

    # Verify read status
    get_res = client.get("/api/notifications")
    updated = next((n for n in get_res.json()["notifications"] if str(n["id"]) == str(notif_id)), None)
    assert updated is not None
    assert updated["read"] is True


def test_mark_all_read(client):
    # Create two unread notifications
    client.post("/api/notifications", json={"title": "Unread 1", "message": "msg 1", "notify_os": False})
    client.post("/api/notifications", json={"title": "Unread 2", "message": "msg 2", "notify_os": False})

    res = client.post("/api/notifications/mark-all-read")
    assert res.status_code == 200
    assert res.json()["status"] == "success"

    # Check unread count
    stats_res = client.get("/api/notifications")
    assert stats_res.json()["stats"]["unread"] == 0


def test_major_change_workflow_notification(client):
    # Trigger a workflow creation
    wf_res = client.post("/api/workflows", json={
        "name": "Integration Audit Workflow",
        "trigger": "Manual",
        "description": "Triggered by notification test"
    })
    assert wf_res.status_code == 200

    # Verify notification was dispatched
    get_res = client.get("/api/notifications?type=workflow")
    assert get_res.status_code == 200
    notifs = get_res.json()["notifications"]
    wf_notif = next((n for n in notifs if "Integration Audit Workflow" in n["title"]), None)
    assert wf_notif is not None
    assert wf_notif["type"] == "workflow"


def test_delete_notification(client):
    create_res = client.post("/api/notifications", json={
        "title": "Temporary Alert",
        "message": "To be deleted",
        "notify_os": False
    })
    notif_id = create_res.json()["notification"]["id"]

    del_res = client.delete(f"/api/notifications/{notif_id}")
    assert del_res.status_code == 200

    get_res = client.get("/api/notifications")
    deleted = next((n for n in get_res.json()["notifications"] if str(n["id"]) == str(notif_id)), None)
    assert deleted is None
