import logging
from typing import Dict, Any, Optional
from apps.runtime.tools.execution import ToolResult
from apps.runtime.notifications.channels.manager import channel_manager

logger = logging.getLogger("reteh.tools.channels")


class ChannelTools:
    """Agent tool integrations for OmniRoute messaging: Telegram, Discord, and WhatsApp."""

    @staticmethod
    async def get_status(*args, **kwargs) -> ToolResult:
        """Check status and health of all OmniRoute messaging channels."""
        try:
            status = channel_manager.get_status()
            active = sum(1 for ch in status if ch.get("enabled"))
            return ToolResult(
                tool="channel.status",
                status="success",
                output={"active_channels": active, "channels": status}
            )
        except Exception as e:
            return ToolResult(tool="channel.status", status="error", error=f"Channel status check error: {str(e)}")

    @staticmethod
    async def broadcast(*args, **kwargs) -> ToolResult:
        """Broadcast a message or notification to all enabled channels."""
        message = kwargs.get("message") or kwargs.get("text") or (args[0] if len(args) > 0 else "")
        if not message:
            return ToolResult(tool="channel.broadcast", status="error", error="Missing required parameter: message")

        try:
            results = await channel_manager.broadcast(str(message))
            return ToolResult(
                tool="channel.broadcast",
                status="success",
                output={"broadcast": True, "deliveries": results}
            )
        except Exception as e:
            return ToolResult(tool="channel.broadcast", status="error", error=f"Broadcast failed: {str(e)}")

    @staticmethod
    async def send_telegram(*args, **kwargs) -> ToolResult:
        """Send a message to a Telegram chat."""
        text = kwargs.get("message") or kwargs.get("text") or (args[0] if len(args) > 0 else "")
        chat_id = kwargs.get("chat_id") or kwargs.get("recipient_id") or (args[1] if len(args) > 1 else "")

        if not text:
            return ToolResult(tool="telegram.send_message", status="error", error="Missing parameter: message")

        ch = channel_manager.get_channel("telegram")
        if not ch or not ch.enabled:
            return ToolResult(tool="telegram.send_message", status="error", error="Telegram bot is not configured or enabled")

        try:
            success = await ch.send_message(recipient_id=str(chat_id), text=str(text))
            return ToolResult(
                tool="telegram.send_message",
                status="success" if success else "error",
                output={"sent": success, "chat_id": chat_id, "text": text}
            )
        except Exception as e:
            return ToolResult(tool="telegram.send_message", status="error", error=f"Telegram send error: {str(e)}")

    @staticmethod
    async def send_discord(*args, **kwargs) -> ToolResult:
        """Send a message or alert to Discord."""
        text = kwargs.get("message") or kwargs.get("text") or (args[0] if len(args) > 0 else "")
        channel_id = kwargs.get("channel_id") or kwargs.get("recipient_id") or ""

        if not text:
            return ToolResult(tool="discord.send_message", status="error", error="Missing parameter: message")

        ch = channel_manager.get_channel("discord")
        if not ch or not ch.enabled:
            return ToolResult(tool="discord.send_message", status="error", error="Discord gateway is not configured or enabled")

        try:
            success = await ch.send_message(recipient_id=str(channel_id), text=str(text))
            return ToolResult(
                tool="discord.send_message",
                status="success" if success else "error",
                output={"sent": success, "channel_id": channel_id, "text": text}
            )
        except Exception as e:
            return ToolResult(tool="discord.send_message", status="error", error=f"Discord send error: {str(e)}")

    @staticmethod
    async def send_whatsapp(*args, **kwargs) -> ToolResult:
        """Send a WhatsApp message to a recipient phone number."""
        to = kwargs.get("to") or kwargs.get("phone_number") or kwargs.get("recipient_id") or (args[0] if len(args) > 0 else "")
        text = kwargs.get("message") or kwargs.get("text") or (args[1] if len(args) > 1 else "")

        if not to or not text:
            return ToolResult(tool="whatsapp.send_message", status="error", error="Missing required parameters: to and message")

        ch = channel_manager.get_channel("whatsapp")
        if not ch or not ch.enabled:
            return ToolResult(tool="whatsapp.send_message", status="error", error="WhatsApp gateway is not configured or enabled")

        try:
            success = await ch.send_message(recipient_id=str(to), text=str(text))
            return ToolResult(
                tool="whatsapp.send_message",
                status="success" if success else "error",
                output={"sent": success, "to": to, "text": text}
            )
        except Exception as e:
            return ToolResult(tool="whatsapp.send_message", status="error", error=f"WhatsApp send error: {str(e)}")
