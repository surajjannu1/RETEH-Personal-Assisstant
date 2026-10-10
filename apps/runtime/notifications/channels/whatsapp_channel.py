import os
import json
import logging
from typing import Optional, Dict, Any
import httpx

from apps.runtime.notifications.channels.base import BaseChannel

logger = logging.getLogger("WhatsAppChannel")


class WhatsAppChannel(BaseChannel):
    """
    WhatsApp Omni-Channel Gateway for RETEH.
    Supports Meta Cloud API (WhatsApp Business API) and Twilio WhatsApp API.
    - Webhook verification (GET challenge verification)
    - Inbound message processing via RETEH Orchestrator (POST webhook)
    - Outbound AI agent message delivery
    """

    def __init__(
        self,
        access_token: Optional[str] = None,
        phone_number_id: Optional[str] = None,
        verify_token: Optional[str] = None,
        account_sid: Optional[str] = None,
        auth_token: Optional[str] = None,
        from_number: Optional[str] = None
    ):
        token = access_token or os.getenv("WHATSAPP_ACCESS_TOKEN", "").strip()
        phone_id = phone_number_id or os.getenv("WHATSAPP_PHONE_NUMBER_ID", "").strip()
        v_token = verify_token or os.getenv("WHATSAPP_VERIFY_TOKEN", "reteh_secret_verify").strip()

        # Twilio fallback config
        tw_sid = account_sid or os.getenv("TWILIO_ACCOUNT_SID", "").strip()
        tw_token = auth_token or os.getenv("TWILIO_AUTH_TOKEN", "").strip()
        tw_from = from_number or os.getenv("TWILIO_WHATSAPP_FROM", "").strip()

        is_enabled = bool((token and phone_id) or (tw_sid and tw_token and tw_from))
        super().__init__(name="whatsapp", enabled=is_enabled)

        self.access_token = token
        self.phone_number_id = phone_id
        self.verify_token = v_token

        self.twilio_account_sid = tw_sid
        self.twilio_auth_token = tw_token
        self.twilio_from = tw_from

    def configure(
        self,
        access_token: Optional[str] = None,
        phone_number_id: Optional[str] = None,
        verify_token: Optional[str] = None,
        account_sid: Optional[str] = None,
        auth_token: Optional[str] = None,
        from_number: Optional[str] = None
    ):
        """Update credentials dynamically"""
        if access_token is not None:
            self.access_token = access_token.strip()
        if phone_number_id is not None:
            self.phone_number_id = phone_number_id.strip()
        if verify_token is not None:
            self.verify_token = verify_token.strip()
        if account_sid is not None:
            self.twilio_account_sid = account_sid.strip()
        if auth_token is not None:
            self.twilio_auth_token = auth_token.strip()
        if from_number is not None:
            self.twilio_from = from_number.strip()

        self.enabled = bool(
            (self.access_token and self.phone_number_id) or
            (self.twilio_account_sid and self.twilio_auth_token and self.twilio_from)
        )

    async def start(self):
        if not self.enabled:
            logger.info("WhatsAppChannel disabled (credentials not configured).")
            return
        self._is_running = True
        logger.info("WhatsAppChannel active and listening for webhook traffic.")

    async def stop(self):
        self._is_running = False
        logger.info("WhatsAppChannel stopped.")

    def verify_webhook_token(self, mode: Optional[str], token: Optional[str], challenge: Optional[str]) -> Optional[str]:
        """
        Meta WhatsApp Webhook subscription verification.
        Returns the challenge string if token matches, otherwise None.
        """
        if mode == "subscribe" and token == self.verify_token and challenge:
            logger.info("WhatsApp webhook token successfully verified.")
            return challenge
        return None

    async def send_message(self, recipient_id: str, text: str) -> bool:
        """
        Send WhatsApp message via Meta Cloud API or Twilio WhatsApp.
        """
        if not self.enabled or not recipient_id or not text:
            return False

        # 1. Try Meta Cloud API
        if self.access_token and self.phone_number_id:
            try:
                url = f"https://graph.facebook.com/v19.0/{self.phone_number_id}/messages"
                headers = {
                    "Authorization": f"Bearer {self.access_token}",
                    "Content-Type": "application/json"
                }
                payload = {
                    "messaging_product": "whatsapp",
                    "recipient_type": "individual",
                    "to": recipient_id,
                    "type": "text",
                    "text": {"preview_url": False, "body": text[:4000]}
                }
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.post(url, headers=headers, json=payload)
                    if resp.status_code in [200, 201]:
                        return True
                    logger.error(f"Meta WhatsApp send failed ({resp.status_code}): {resp.text}")
            except Exception as e:
                logger.error(f"Meta WhatsApp send error: {e}")

        # 2. Try Twilio WhatsApp API fallback
        if self.twilio_account_sid and self.twilio_auth_token and self.twilio_from:
            try:
                twilio_url = f"https://api.twilio.com/2010-04-01/Accounts/{self.twilio_account_sid}/Messages.json"
                to_formatted = recipient_id if recipient_id.startswith("whatsapp:") else f"whatsapp:{recipient_id}"
                from_formatted = self.twilio_from if self.twilio_from.startswith("whatsapp:") else f"whatsapp:{self.twilio_from}"

                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.post(
                        twilio_url,
                        auth=(self.twilio_account_sid, self.twilio_auth_token),
                        data={"To": to_formatted, "From": from_formatted, "Body": text[:1600]}
                    )
                    return resp.status_code in [200, 201]
            except Exception as e:
                logger.error(f"Twilio WhatsApp send error: {e}")

        return False

    async def process_incoming_payload(self, payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """
        Parses inbound Meta Cloud API WhatsApp webhook payload,
        executes RETEH Orchestrator chat process, and replies back.
        """
        entries = payload.get("entry", [])
        for entry in entries:
            changes = entry.get("changes", [])
            for change in changes:
                value = change.get("value", {})
                messages = value.get("messages", [])
                contacts = {c.get("wa_id"): c.get("profile", {}).get("name") for c in value.get("contacts", [])}

                for msg in messages:
                    if msg.get("type") == "text":
                        from_user = msg.get("from")
                        msg_body = msg.get("text", {}).get("body", "")
                        sender_name = contacts.get(from_user, from_user)

                        if from_user and msg_body:
                            # Route through RETEH orchestrator
                            answer = await self.handle_incoming(sender_name, msg_body, from_user)
                            if answer:
                                await self.send_message(from_user, answer)
                            return {
                                "from": from_user,
                                "sender_name": sender_name,
                                "query": msg_body,
                                "response": answer
                            }
        return None

    def get_status(self) -> Dict[str, Any]:
        base_status = super().get_status()
        base_status.update({
            "has_meta": bool(self.access_token and self.phone_number_id),
            "has_twilio": bool(self.twilio_account_sid and self.twilio_auth_token),
            "phone_number_id": self.phone_number_id[:4] + "****" if self.phone_number_id else None
        })
        return base_status
