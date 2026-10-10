import logging
from typing import Dict, Any, List, Optional
from apps.runtime.tools.execution import ToolResult
from apps.runtime.extensions.google.client import google_client
from apps.runtime.permissions.manager import permission_manager

logger = logging.getLogger("reteh.tools.google")


class GoogleTools:
    """Agent tool integrations for Google Workspace: Gmail, Calendar, and Drive."""

    @staticmethod
    async def gmail_status(*args, **kwargs) -> ToolResult:
        """Check Google Workspace connection status and active user."""
        try:
            status = await google_client.get_status()
            return ToolResult(tool="gmail.status", status="success", output=status)
        except Exception as exc:
            return ToolResult(tool="gmail.status", status="error", error=f"Google status check error: {str(exc)}")

    @staticmethod
    async def list_messages(*args, **kwargs) -> ToolResult:
        """List Gmail messages matching query."""
        query = kwargs.get("query") or (args[0] if len(args) > 0 and isinstance(args[0], str) else "is:unread")
        max_results = kwargs.get("max_results") or kwargs.get("limit") or (args[1] if len(args) > 1 and isinstance(args[1], int) else 10)
        try:
            messages = await google_client.list_messages(query=query, max_results=int(max_results))
            return ToolResult(
                tool="gmail.list_messages",
                status="success",
                output={"count": len(messages), "query": query, "messages": messages}
            )
        except Exception as exc:
            return ToolResult(tool="gmail.list_messages", status="error", error=f"Gmail list_messages error: {str(exc)}")

    @staticmethod
    async def read_message(*args, **kwargs) -> ToolResult:
        """Read a Gmail message by message_id."""
        msg_id = kwargs.get("message_id") or kwargs.get("id") or (args[0] if len(args) > 0 else "")
        if not msg_id:
            return ToolResult(tool="gmail.read_message", status="error", error="Missing required parameter: message_id")
        try:
            msg = await google_client.get_message(str(msg_id))
            return ToolResult(tool="gmail.read_message", status="success", output=msg)
        except Exception as exc:
            return ToolResult(tool="gmail.read_message", status="error", error=f"Gmail read_message error: {str(exc)}")

    @staticmethod
    async def send_message(*args, **kwargs) -> ToolResult:
        """Send an email via Gmail with Permission Manager confirmation enforcement."""
        to = kwargs.get("to") or (args[0] if len(args) > 0 else "")
        subject = kwargs.get("subject") or (args[1] if len(args) > 1 else "")
        body = kwargs.get("body") or (args[2] if len(args) > 2 else "")
        thread_id = kwargs.get("thread_id") or (args[3] if len(args) > 3 else None)
        session_id = kwargs.get("session_id", "default_session")
        confirmed = kwargs.get("confirmed", False)

        if not to or not subject or not body:
            return ToolResult(tool="gmail.send_message", status="error", error="Missing required parameters: to, subject, and body")

        # Enforce security permissions for consequential action
        perm = await permission_manager.check_permission(
            session_id=session_id,
            tool_name="gmail.send_message",
            confirmed=confirmed,
            metadata={"to": to, "subject": subject}
        )
        if not perm.is_allowed:
            return ToolResult(
                tool="gmail.send_message",
                status="permission_denied",
                error=perm.reason,
                output={"confirmation_required": True, "action": "send_email", "to": to, "subject": subject}
            )

        try:
            res = await google_client.send_message(to=str(to), subject=str(subject), body=str(body), thread_id=thread_id)
            return ToolResult(tool="gmail.send_message", status="success", output={"sent": True, "message_id": res.get("id")})
        except Exception as exc:
            return ToolResult(tool="gmail.send_message", status="error", error=f"Gmail send_message error: {str(exc)}")

    @staticmethod
    async def list_calendar_events(*args, **kwargs) -> ToolResult:
        """List upcoming Google Calendar events."""
        time_min = kwargs.get("time_min") or (args[0] if len(args) > 0 and isinstance(args[0], str) else None)
        time_max = kwargs.get("time_max") or (args[1] if len(args) > 1 and isinstance(args[1], str) else None)
        max_results = kwargs.get("max_results") or kwargs.get("limit") or 10
        try:
            events = await google_client.list_events(time_min=time_min, time_max=time_max, max_results=int(max_results))
            return ToolResult(
                tool="calendar.list_events",
                status="success",
                output={"count": len(events), "events": events}
            )
        except Exception as exc:
            return ToolResult(tool="calendar.list_events", status="error", error=f"Calendar list_events error: {str(exc)}")

    @staticmethod
    async def create_calendar_event(*args, **kwargs) -> ToolResult:
        """Create a new Google Calendar event with Permission Manager confirmation enforcement."""
        summary = kwargs.get("summary") or kwargs.get("title") or (args[0] if len(args) > 0 else "")
        start_time = kwargs.get("start_time") or kwargs.get("start") or (args[1] if len(args) > 1 else "")
        end_time = kwargs.get("end_time") or kwargs.get("end") or (args[2] if len(args) > 2 else "")
        description = kwargs.get("description") or kwargs.get("desc") or ""
        attendees = kwargs.get("attendees") or []
        session_id = kwargs.get("session_id", "default_session")
        confirmed = kwargs.get("confirmed", False)

        if not summary or not start_time or not end_time:
            return ToolResult(tool="calendar.create_event", status="error", error="Missing required parameters: summary, start_time, and end_time")

        # Enforce security permissions for consequential action
        perm = await permission_manager.check_permission(
            session_id=session_id,
            tool_name="calendar.create_event",
            confirmed=confirmed,
            metadata={"summary": summary, "attendees": attendees}
        )
        if not perm.is_allowed:
            return ToolResult(
                tool="calendar.create_event",
                status="permission_denied",
                error=perm.reason,
                output={"confirmation_required": True, "action": "create_event", "summary": summary, "attendees": attendees}
            )

        try:
            event = await google_client.create_event(
                summary=str(summary),
                start_time=str(start_time),
                end_time=str(end_time),
                description=str(description),
                attendees=attendees if isinstance(attendees, list) else [str(attendees)]
            )
            return ToolResult(tool="calendar.create_event", status="success", output={"created": True, "event": event})
        except Exception as exc:
            return ToolResult(tool="calendar.create_event", status="error", error=f"Calendar create_event error: {str(exc)}")

    # Method aliases for flexibility
    create_event = create_calendar_event
    list_events = list_calendar_events

    @staticmethod
    async def search_drive_files(*args, **kwargs) -> ToolResult:
        """Search files on Google Drive."""
        query = kwargs.get("query") or kwargs.get("q") or (args[0] if len(args) > 0 and isinstance(args[0], str) else "")
        max_results = kwargs.get("max_results") or kwargs.get("limit") or 10
        try:
            files = await google_client.search_files(query=str(query), max_results=int(max_results))
            return ToolResult(
                tool="drive.search_files",
                status="success",
                output={"count": len(files), "query": query, "files": files}
            )
        except Exception as exc:
            return ToolResult(tool="drive.search_files", status="error", error=f"Drive search_files error: {str(exc)}")
