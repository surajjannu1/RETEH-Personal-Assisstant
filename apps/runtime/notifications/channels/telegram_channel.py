import os
import asyncio
import logging
from typing import Optional, Dict, Any
import httpx

from apps.runtime.notifications.channels.base import BaseChannel

logger = logging.getLogger("TelegramChannel")


class TelegramChannel(BaseChannel):
    """
    Native Telegram Bot Adapter for RETEH.
    - Long-polling over official Telegram Bot API
    - Supports markdown replies, debouncing, and direct agent interaction
    """

    def __init__(self, token: Optional[str] = None):
        bot_token = token or os.getenv("TELEGRAM_BOT_TOKEN", "").strip()
        super().__init__(name="telegram", enabled=bool(bot_token))
        self.token = bot_token
        self.api_base = f"https://api.telegram.org/bot{self.token}" if self.token else ""
        self._poll_task: Optional[asyncio.Task] = None
        self._last_update_id = 0

    def configure(self, token: Optional[str] = None):
        """Update Telegram bot token dynamically"""
        if token is not None:
            self.token = token.strip()
            self.api_base = f"https://api.telegram.org/bot{self.token}" if self.token else ""
            self.enabled = bool(self.token)

    async def process_incoming_update(self, update: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Process inbound Telegram update (from webhook or manual trigger)"""
        msg = update.get("message", {})
        text = msg.get("text", "")
        chat = msg.get("chat", {})
        chat_id = str(chat.get("id", ""))
        sender = msg.get("from", {}).get("username", "user")

        if text and chat_id:
            answer = await self.handle_incoming(sender, text, chat_id)
            if answer:
                await self.send_message(chat_id, answer)
            return {
                "chat_id": chat_id,
                "sender": sender,
                "query": text,
                "response": answer
            }
        return None

    async def start(self):
        if not self.enabled or not self.token:
            logger.info("TelegramChannel disabled (no TELEGRAM_BOT_TOKEN configured).")
            return

        if self._is_running:
            return

        self._is_running = True
        logger.info("TelegramChannel starting polling loop...")
        self._poll_task = asyncio.create_task(self._polling_loop())

    async def stop(self):
        self._is_running = False
        if self._poll_task:
            self._poll_task.cancel()
            try:
                await self._poll_task
            except asyncio.CancelledError:
                pass
        logger.info("TelegramChannel stopped.")

    async def send_message(self, recipient_id: str, text: str) -> bool:
        if not self.token or not self.api_base:
            return False

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                res = await client.post(
                    f"{self.api_base}/sendMessage",
                    json={
                        "chat_id": recipient_id,
                        "text": text[:4000],
                        "parse_mode": "Markdown"
                    }
                )
                return res.status_code == 200
        except Exception as e:
            logger.error(f"Telegram send_message failed: {e}")
            return False

    async def _polling_loop(self):
        async with httpx.AsyncClient(timeout=35.0) as client:
            while self._is_running:
                try:
                    params = {
                        "offset": self._last_update_id + 1,
                        "timeout": 25
                    }
                    resp = await client.get(f"{self.api_base}/getUpdates", params=params)
                    if resp.status_code == 200:
                        data = resp.json()
                        updates = data.get("result", [])
                        for update in updates:
                            self._last_update_id = update["update_id"]
                            msg = update.get("message", {})
                            text = msg.get("text", "")
                            chat = msg.get("chat", {})
                            chat_id = str(chat.get("id", ""))
                            sender = msg.get("from", {}).get("username", "user")

                            if text and chat_id:
                                # Handle message through orchestrator
                                answer = await self.handle_incoming(sender, text, chat_id)
                                if answer:
                                    await self.send_message(chat_id, answer)

                    await asyncio.sleep(0.5)
                except asyncio.CancelledError:
                    break
                except Exception as e:
                    logger.debug(f"Telegram polling retry: {e}")
                    await asyncio.sleep(5)
