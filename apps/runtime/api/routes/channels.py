import logging
from typing import Dict, Any, Optional
from fastapi import APIRouter, HTTPException, Query, Response, Request
from pydantic import BaseModel

from apps.runtime.notifications.channels.manager import channel_manager
from apps.runtime.notifications.channels.telegram_channel import TelegramChannel
from apps.runtime.notifications.channels.discord_channel import DiscordChannel
from apps.runtime.notifications.channels.whatsapp_channel import WhatsAppChannel

logger = logging.getLogger("reteh.api.channels")

router = APIRouter(prefix="/api/channels", tags=["OmniRoute Channels"])


class ChannelConfigRequest(BaseModel):
    channel: str
    config: Dict[str, Any]


class ChannelDisconnectRequest(BaseModel):
    channel: str


class BroadcastRequest(BaseModel):
    message: str


class SendMessageRequest(BaseModel):
    channel: str
    recipient_id: str
    text: str


class SimulateMessageRequest(BaseModel):
    channel: str
    message: str
    sender: Optional[str] = "test_user"
    context_id: Optional[str] = "sim_session_1"


class DiscordInboundRequest(BaseModel):
    sender: str
    content: str
    channel_id: Optional[str] = "general"


@router.get("/status")
async def get_channels_status():
    """Return status and configuration health of all OmniRoute messaging channels."""
    channels = channel_manager.get_status()
    active_count = sum(1 for ch in channels if ch.get("enabled"))
    return {
        "status": "healthy",
        "active_channels": active_count,
        "channels": channels
    }


@router.post("/config")
async def configure_channel(req: ChannelConfigRequest):
    """Configure credentials for Telegram, Discord, or WhatsApp."""
    try:
        updated = await channel_manager.configure_channel(req.channel, req.config)

        try:
            from apps.runtime.notifications.service import notification_service
            notification_service.emit(
                title=f"📡 Channel Connected: {req.channel.capitalize()}",
                message=f"OmniRoute gateway for '{req.channel}' configured and active.",
                type="integration",
                severity="info",
                metadata={"channel": req.channel}
            )
        except Exception:
            pass

        return {
            "status": "configured",
            "channel": req.channel,
            "details": updated
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error configuring channel {req.channel}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to configure channel: {str(e)}")


@router.post("/disconnect")
async def disconnect_channel(req: ChannelDisconnectRequest):
    """Disconnect and revoke credentials for a channel."""
    try:
        status = await channel_manager.disconnect_channel(req.channel)

        try:
            from apps.runtime.notifications.service import notification_service
            notification_service.emit(
                title=f"🔌 Channel Disconnected: {req.channel.capitalize()}",
                message=f"OmniRoute gateway for '{req.channel}' was disconnected.",
                type="integration",
                severity="warning",
                metadata={"channel": req.channel}
            )
        except Exception:
            pass

        return {"status": "disconnected", "channel": req.channel, "details": status}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Error disconnecting channel {req.channel}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/broadcast")
async def broadcast_message(req: BroadcastRequest):
    """Broadcast a notification to all enabled channels."""
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")
    results = await channel_manager.broadcast(req.message)
    return {"status": "dispatched", "results": results}


@router.post("/send")
async def send_direct_message(req: SendMessageRequest):
    """Send an outbound message through a specific channel."""
    ch = channel_manager.get_channel(req.channel)
    if not ch:
        raise HTTPException(status_code=404, detail=f"Channel {req.channel} not found")
    if not ch.enabled:
        raise HTTPException(status_code=400, detail=f"Channel {req.channel} is not enabled or configured")

    success = await ch.send_message(req.recipient_id, req.text)
    return {"status": "sent" if success else "failed", "channel": req.channel, "success": success}


@router.post("/telegram/webhook")
async def telegram_webhook(update: Dict[str, Any]):
    """Telegram Bot Webhook endpoint for inbound messages."""
    ch = channel_manager.get_channel("telegram")
    if not ch or not isinstance(ch, TelegramChannel):
        raise HTTPException(status_code=503, detail="Telegram channel unavailable")

    result = await ch.process_incoming_update(update)
    return {"status": "processed", "result": result}


@router.post("/discord/inbound")
async def discord_inbound(req: DiscordInboundRequest):
    """Discord inbound message webhook / interactions handler."""
    ch = channel_manager.get_channel("discord")
    if not ch or not isinstance(ch, DiscordChannel):
        raise HTTPException(status_code=503, detail="Discord channel unavailable")

    result = await ch.process_incoming_message(
        sender=req.sender,
        text=req.content,
        channel_id=req.channel_id or "general"
    )
    return {"status": "processed", "result": result}


@router.get("/whatsapp/webhook")
async def whatsapp_webhook_verification(
    hub_mode: Optional[str] = Query(None, alias="hub.mode"),
    hub_verify_token: Optional[str] = Query(None, alias="hub.verify_token"),
    hub_challenge: Optional[str] = Query(None, alias="hub.challenge")
):
    """Meta WhatsApp Cloud API Webhook subscription verification."""
    ch = channel_manager.get_channel("whatsapp")
    if not ch or not isinstance(ch, WhatsAppChannel):
        raise HTTPException(status_code=503, detail="WhatsApp channel unavailable")

    challenge = ch.verify_webhook_token(hub_mode, hub_verify_token, hub_challenge)
    if challenge:
        return Response(content=challenge, media_type="text/plain")
    raise HTTPException(status_code=403, detail="Verification token mismatch")


@router.post("/whatsapp/webhook")
async def whatsapp_webhook_message(payload: Dict[str, Any]):
    """Meta WhatsApp Cloud API incoming message webhook."""
    ch = channel_manager.get_channel("whatsapp")
    if not ch or not isinstance(ch, WhatsAppChannel):
        raise HTTPException(status_code=503, detail="WhatsApp channel unavailable")

    result = await ch.process_incoming_payload(payload)
    return {"status": "processed", "result": result}


@router.post("/simulate")
async def simulate_channel_message(req: SimulateMessageRequest):
    """
    Simulates an inbound message arriving from Telegram, Discord, or WhatsApp.
    Invokes RETEH's Agent Loop and Orchestrator, returning the generated response.
    Allows complete testing of OmniRoute without requiring live external tokens.
    """
    ch_name = req.channel.lower().strip()
    if ch_name not in ["telegram", "discord", "whatsapp"]:
        raise HTTPException(status_code=400, detail="Supported channels: telegram, discord, whatsapp")

    try:
        reply = await channel_manager.handle_inbound(
            channel_name=ch_name,
            sender_id=req.sender or "user",
            text=req.message,
            context_id=req.context_id or "sim_session"
        )
        return {
            "channel": ch_name,
            "sender": req.sender,
            "query": req.message,
            "response": reply
        }
    except Exception as e:
        logger.error(f"Error simulating {ch_name} message: {e}")
        raise HTTPException(status_code=500, detail=f"Simulation error: {str(e)}")
