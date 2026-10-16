import logging
from typing import Dict, Any, Optional, List
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from apps.runtime.notifications.service import notification_service

logger = logging.getLogger("reteh.api.notifications")

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


class NotificationCreateRequest(BaseModel):
    title: str
    message: str
    type: Optional[str] = "system"
    severity: Optional[str] = "info"
    metadata: Optional[Dict[str, Any]] = None
    notify_os: Optional[bool] = None


class TestToastRequest(BaseModel):
    title: Optional[str] = "RETEH AI Assistant"
    message: Optional[str] = "Native Windows OS notification triggered successfully!"


class ClearRequest(BaseModel):
    read_only: Optional[bool] = True


@router.get("")
async def get_notifications(
    limit: int = Query(50, ge=1, le=200),
    type: Optional[str] = Query(None),
    unread_only: bool = Query(False)
):
    """Fetch persistent notifications, unread metrics, and active category breakdown."""
    try:
        notifications = notification_service.list_notifications(
            limit=limit,
            type_filter=type,
            unread_only=unread_only
        )
        stats = notification_service.get_stats()
        return {
            "status": "success",
            "stats": stats,
            "notifications": notifications
        }
    except Exception as e:
        logger.error(f"Error fetching notifications: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("")
async def create_notification(req: NotificationCreateRequest):
    """Manually dispatch a notification and optionally trigger a Windows desktop toast."""
    try:
        notif = notification_service.emit(
            title=req.title,
            message=req.message,
            type=req.type or "system",
            severity=req.severity or "info",
            metadata=req.metadata,
            notify_os=req.notify_os
        )
        return {"status": "success", "notification": notif}
    except Exception as e:
        logger.error(f"Error creating notification: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/test-toast")
async def trigger_test_toast(req: Optional[TestToastRequest] = None):
    """Trigger a real Windows desktop notification via PowerShell and record it in the database."""
    title = req.title if req and req.title else "RETEH AI Alert"
    message = req.message if req and req.message else "Test desktop toast notification received."
    
    notif = notification_service.emit(
        title=title,
        message=message,
        type="system",
        severity="info",
        notify_os=True
    )
    return {
        "status": "success",
        "message": "Desktop toast dispatched",
        "notification": notif
    }


@router.post("/{notification_id}/read")
async def mark_notification_read(notification_id: str):
    """Mark a specific notification as read."""
    success = notification_service.mark_as_read(notification_id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"status": "success", "id": notification_id}


@router.post("/mark-all-read")
async def mark_all_read():
    """Mark all unread notifications as read."""
    count = notification_service.mark_all_read()
    return {"status": "success", "marked_read_count": count}


@router.delete("/{notification_id}")
async def delete_notification(notification_id: str):
    """Permanently delete a notification entry."""
    success = notification_service.delete_notification(notification_id)
    if not success:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"status": "success", "id": notification_id}


@router.post("/clear")
async def clear_notifications(req: Optional[ClearRequest] = None):
    """Clear notifications (defaults to read-only items)."""
    read_only = req.read_only if req is not None else True
    count = notification_service.clear_all(read_only=read_only)
    return {"status": "success", "deleted_count": count}
