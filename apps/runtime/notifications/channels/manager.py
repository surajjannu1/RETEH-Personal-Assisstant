import os
import json
import asyncio
import logging
from typing import Dict, Any, List, Optional

from apps.runtime.notifications.channels.base import BaseChannel
from apps.runtime.notifications.channels.telegram_channel import TelegramChannel
from apps.runtime.notifications.channels.discord_channel import DiscordChannel
from apps.runtime.notifications.channels.whatsapp_channel import WhatsAppChannel

logger = logging.getLogger("ChannelManager")

WORKSPACE_DIR = os.path.join(os.getcwd(), "workspace")
CHANNELS_CONFIG_FILE = os.path.join(WORKSPACE_DIR, "channels_config.json")


class ChannelGatewayManager:
    """
    Central Manager for OmniRoute Messaging Gateways.
    Coordinates Telegram, Discord, WhatsApp, and bidirectional agent messaging.
    Supports persistent channel configurations and live status synchronization.
    """

    def __init__(self):
        self.channels: Dict[str, BaseChannel] = {
            "telegram": TelegramChannel(),
            "discord": DiscordChannel(),
            "whatsapp": WhatsAppChannel()
        }
        self._load_stored_configs()

    def _ensure_workspace_dir(self):
        if not os.path.exists(WORKSPACE_DIR):
            os.makedirs(WORKSPACE_DIR, exist_ok=True)

    def _load_stored_configs(self):
        """Loads persistent channel credentials from workspace/channels_config.json"""
        if not os.path.exists(CHANNELS_CONFIG_FILE):
            return

        try:
            with open(CHANNELS_CONFIG_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)

            if "telegram" in data and isinstance(self.channels["telegram"], TelegramChannel):
                t_token = data["telegram"].get("bot_token")
                if t_token:
                    self.channels["telegram"].configure(token=t_token)

            if "discord" in data and isinstance(self.channels["discord"], DiscordChannel):
                d_hook = data["discord"].get("webhook_url")
                d_token = data["discord"].get("bot_token")
                self.channels["discord"].configure(webhook_url=d_hook, bot_token=d_token)

            if "whatsapp" in data and isinstance(self.channels["whatsapp"], WhatsAppChannel):
                w_data = data["whatsapp"]
                self.channels["whatsapp"].configure(
                    access_token=w_data.get("access_token"),
                    phone_number_id=w_data.get("phone_number_id"),
                    verify_token=w_data.get("verify_token"),
                    account_sid=w_data.get("account_sid"),
                    auth_token=w_data.get("auth_token"),
                    from_number=w_data.get("from_number")
                )
        except Exception as e:
            logger.warning(f"Could not load channels_config.json: {e}")

    def _save_stored_configs(self):
        """Persists current channel settings securely to workspace/channels_config.json"""
        self._ensure_workspace_dir()
        try:
            data = {}
            if isinstance(self.channels["telegram"], TelegramChannel):
                data["telegram"] = {"bot_token": self.channels["telegram"].token}

            if isinstance(self.channels["discord"], DiscordChannel):
                data["discord"] = {
                    "webhook_url": self.channels["discord"].webhook_url,
                    "bot_token": self.channels["discord"].bot_token
                }

            if isinstance(self.channels["whatsapp"], WhatsAppChannel):
                ch = self.channels["whatsapp"]
                data["whatsapp"] = {
                    "access_token": ch.access_token,
                    "phone_number_id": ch.phone_number_id,
                    "verify_token": ch.verify_token,
                    "account_sid": ch.twilio_account_sid,
                    "auth_token": ch.twilio_auth_token,
                    "from_number": ch.twilio_from
                }

            with open(CHANNELS_CONFIG_FILE, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
        except Exception as e:
            logger.error(f"Failed to save channels_config.json: {e}")

    async def configure_channel(self, name: str, config: Dict[str, Any]) -> Dict[str, Any]:
        """Dynamically configures and restarts a channel"""
        ch_name = name.lower().strip()
        if ch_name not in self.channels:
            raise ValueError(f"Unknown channel: {name}. Available: {list(self.channels.keys())}")

        ch = self.channels[ch_name]
        if ch_name == "telegram" and isinstance(ch, TelegramChannel):
            ch.configure(token=config.get("bot_token"))
        elif ch_name == "discord" and isinstance(ch, DiscordChannel):
            ch.configure(webhook_url=config.get("webhook_url"), bot_token=config.get("bot_token"))
        elif ch_name == "whatsapp" and isinstance(ch, WhatsAppChannel):
            ch.configure(
                access_token=config.get("access_token"),
                phone_number_id=config.get("phone_number_id"),
                verify_token=config.get("verify_token"),
                account_sid=config.get("account_sid"),
                auth_token=config.get("auth_token"),
                from_number=config.get("from_number")
            )

        self._save_stored_configs()

        if ch.enabled and not ch._is_running:
            await ch.start()
        elif not ch.enabled and ch._is_running:
            await ch.stop()

        return ch.get_status()

    async def disconnect_channel(self, name: str) -> Dict[str, Any]:
        """Disconnects and clears credentials for a channel"""
        ch_name = name.lower().strip()
        if ch_name not in self.channels:
            raise ValueError(f"Unknown channel: {name}")

        ch = self.channels[ch_name]
        await ch.stop()
        if ch_name == "telegram" and isinstance(ch, TelegramChannel):
            ch.configure(token="")
        elif ch_name == "discord" and isinstance(ch, DiscordChannel):
            ch.configure(webhook_url="", bot_token="")
        elif ch_name == "whatsapp" and isinstance(ch, WhatsAppChannel):
            ch.configure(access_token="", phone_number_id="", verify_token="", account_sid="", auth_token="", from_number="")

        self._save_stored_configs()
        return ch.get_status()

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
        """Returns connection and configuration status of all OmniRoute channels"""
        return [ch.get_status() for ch in self.channels.values()]

    def get_channel(self, name: str) -> Optional[BaseChannel]:
        return self.channels.get(name.lower().strip())

    async def broadcast(self, text: str) -> Dict[str, bool]:
        """Broadcasts a notification message to all enabled channels"""
        results = {}
        for name, ch in self.channels.items():
            if ch.enabled:
                results[name] = await ch.send_message("", text)
            else:
                results[name] = False
        return results

    async def handle_inbound(self, channel_name: str, sender_id: str, text: str, context_id: str) -> Optional[str]:
        """Routes inbound chat from any OmniRoute app into the agent orchestrator"""
        ch = self.get_channel(channel_name)
        if not ch:
            raise ValueError(f"Channel {channel_name} not found")
        return await ch.handle_incoming(sender_id, text, context_id)


# Global Singleton Gateway Manager
channel_manager = ChannelGatewayManager()
