import os
import asyncio
import logging
from typing import Optional, Dict, Any
import httpx

from apps.runtime.notifications.channels.base import BaseChannel

logger = logging.getLogger("DiscordChannel")


class DiscordChannel(BaseChannel):
    """
    Discord Webhook & Bot Gateway for RETEH.
    - Sends notifications, execution alerts, and task outcomes to Discord channels.
    """

    def __init__(self, webhook_url: Optional[str] = None):
        hook = webhook_url or os.getenv("DISCORD_WEBHOOK_URL", "").strip()
        super().__init__(name="discord", enabled=bool(hook))
        self.webhook_url = hook

    async def start(self):
        if not self.enabled:
            logger.info("DiscordChannel disabled (no DISCORD_WEBHOOK_URL configured).")
            return
        self._is_running = True
        logger.info("DiscordChannel active.")

    async def stop(self):
        self._is_running = False
        logger.info("DiscordChannel stopped.")

    async def send_message(self, recipient_id: str = "", text: str = "") -> bool:
        if not self.webhook_url:
            return False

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
