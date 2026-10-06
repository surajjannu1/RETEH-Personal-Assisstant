import asyncio
import logging
from typing import Dict, Any, List

from apps.runtime.notifications.channels.base import BaseChannel
from apps.runtime.notifications.channels.telegram_channel import TelegramChannel
from apps.runtime.notifications.channels.discord_channel import DiscordChannel

logger = logging.getLogger("ChannelManager")


class ChannelGatewayManager:
    """
    Central Manager for Omni-Channel Messaging Gateways.
    Coordinates Telegram, Discord, and system notifications.
    """

    def __init__(self):
        self.channels: Dict[str, BaseChannel] = {
            "telegram": TelegramChannel(),
            "discord": DiscordChannel()
        }

    async def start_all(self):
        """Starts all enabled channels"""
        for ch in self.channels.values():
            if ch.enabled:
                await ch.start()

    async def stop_all(self):
        """Stops all active channels"""
        for ch in self.channels.values():
            await ch.stop()

    def get_status(self) -> List[Dict[str, Any]]:
        """Returns the connection and configuration status of each channel"""
        return [ch.get_status() for ch in self.channels.values()]

    async def broadcast(self, text: str) -> Dict[str, bool]:
        """Broadcasts a notification message to all enabled channels"""
        results = {}
        for name, ch in self.channels.items():
            if ch.enabled:
                results[name] = await ch.send_message("", text)
            else:
                results[name] = False
        return results


# Global Singleton Gateway Manager
channel_manager = ChannelGatewayManager()
