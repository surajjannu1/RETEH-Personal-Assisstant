from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger("ChannelGateway")


class BaseChannel(ABC):
    """Abstract interface for messaging gateways (Telegram, Discord, Webhooks)"""

    def __init__(self, name: str, enabled: bool = False):
        self.name = name
        self.enabled = enabled
        self._is_running = False

    @abstractmethod
    async def start(self):
        """Starts the background listening loop or webhook listener"""
        pass

    @abstractmethod
    async def stop(self):
        """Gracefully stops the channel connection"""
        pass

    @abstractmethod
    async def send_message(self, recipient_id: str, text: str) -> bool:
        """Sends an outgoing message through the channel"""
        pass

    async def handle_incoming(self, sender_id: str, text: str, context_id: str) -> Optional[str]:
        """
        Routes an incoming message from the channel to RETEH's orchestrator
        and returns the generated response.
        """
        try:
            from apps.runtime.core.orchestrator.orchestrator import orchestrator
            session_id = f"{self.name}_{context_id}"
            resp = await orchestrator.process_chat(message=text, session_id=session_id)
            return resp.content if resp else None
        except Exception as e:
            logger.error(f"[{self.name}] Error handling incoming message from {sender_id}: {e}")
            return f"⚠️ Error processing request: {e}"

    def get_status(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "enabled": self.enabled,
            "running": self._is_running
        }
