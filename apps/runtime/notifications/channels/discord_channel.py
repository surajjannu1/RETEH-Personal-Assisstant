import os
import asyncio
import logging
from typing import Optional, Dict, Any
import httpx

from apps.runtime.notifications.channels.base import BaseChannel

logger = logging.getLogger("DiscordChannel")


class DiscordChannel(BaseChannel):
    """
    Discord OmniRoute Webhook & Bot Gateway for RETEH.
    - Sends notifications, execution alerts, and AI agent replies
    - Supports interactive chat via Discord bot token or webhook
    - Inbound message handling via interactions / webhook
    """

    def __init__(self, webhook_url: Optional[str] = None, bot_token: Optional[str] = None):
        hook = webhook_url or os.getenv("DISCORD_WEBHOOK_URL", "").strip()
        token = bot_token or os.getenv("DISCORD_BOT_TOKEN", "").strip()
        super().__init__(name="discord", enabled=bool(hook or token))
        self.webhook_url = hook
        self.bot_token = token

    def configure(self, webhook_url: Optional[str] = None, bot_token: Optional[str] = None):
        """Update Discord credentials dynamically"""
        if webhook_url is not None:
            self.webhook_url = webhook_url.strip()
        if bot_token is not None:
            self.bot_token = bot_token.strip()
        self.enabled = bool(self.webhook_url or self.bot_token)

    async def start(self):
        if not self.enabled:
            logger.info("DiscordChannel disabled (no DISCORD_WEBHOOK_URL or DISCORD_BOT_TOKEN configured).")
            return
        self._is_running = True
        logger.info("DiscordChannel active.")

    async def stop(self):
        self._is_running = False
        logger.info("DiscordChannel stopped.")

    async def send_message(self, recipient_id: str = "", text: str = "") -> bool:
        if not self.enabled or not text:
            return False

        # 1. If recipient_id is provided and bot_token is set, send to channel ID
        if recipient_id and self.bot_token:
            try:
                headers = {"Authorization": f"Bot {self.bot_token}"}
                url = f"https://discord.com/api/v10/channels/{recipient_id}/messages"
                async with httpx.AsyncClient(timeout=10.0) as client:
                    res = await client.post(url, headers=headers, json={"content": text[:2000]})
                    if res.status_code in [200, 201]:
                        return True
                    logger.warning(f"Discord bot channel send failed ({res.status_code}): {res.text}")
            except Exception as e:
                logger.error(f"Discord bot send error: {e}")

        # 2. Webhook delivery fallback
        if self.webhook_url:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    payload = {
                        "username": "RETEH Assistant",
                        "content": text[:2000]
                    }
                    res = await client.post(self.webhook_url, json=payload)
                    return res.status_code in [200, 204]
            except Exception as e:
                logger.error(f"Discord webhook failed: {e}")
                return False

        return False

    async def process_incoming_message(self, sender: str, text: str, channel_id: str = "") -> Optional[Dict[str, Any]]:
        """
        Processes inbound Discord message, executes RETEH agent orchestrator,
        and posts the assistant answer back to Discord.
        """
        if not text:
            return None

        context_id = channel_id or "default"
        answer = await self.handle_incoming(sender, text, context_id)
        if answer:
            await self.send_message(channel_id, answer)

        return {
            "channel_id": channel_id,
            "sender": sender,
            "query": text,
            "response": answer
        }

    def get_status(self) -> Dict[str, Any]:
        base_status = super().get_status()
        base_status.update({
            "has_webhook": bool(self.webhook_url),
            "has_bot_token": bool(self.bot_token),
            "webhook_preview": self.webhook_url[:20] + "..." if self.webhook_url else None
        })
        return base_status
