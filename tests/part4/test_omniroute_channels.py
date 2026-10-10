import pytest
from unittest.mock import patch, MagicMock, AsyncMock
from apps.runtime.notifications.channels.telegram_channel import TelegramChannel
from apps.runtime.notifications.channels.discord_channel import DiscordChannel
from apps.runtime.notifications.channels.whatsapp_channel import WhatsAppChannel
from apps.runtime.notifications.channels.manager import ChannelGatewayManager


# --- WhatsAppChannel Tests ---

def test_whatsapp_channel_initialization_and_config():
    ch = WhatsAppChannel()
    assert ch.enabled is False
    assert ch.get_status()["name"] == "whatsapp"

    ch.configure(access_token="EAAB...", phone_number_id="10987654321")
    assert ch.enabled is True
    assert ch.get_status()["has_meta"] is True


def test_whatsapp_channel_webhook_verification():
    ch = WhatsAppChannel(verify_token="test_secret_token")
    # Matching token
    res = ch.verify_webhook_token(mode="subscribe", token="test_secret_token", challenge="challenge_code_999")
    assert res == "challenge_code_999"

    # Invalid token
    res_bad = ch.verify_webhook_token(mode="subscribe", token="wrong_token", challenge="challenge_code_999")
    assert res_bad is None


@pytest.mark.asyncio
async def test_whatsapp_channel_incoming_payload_processing():
    ch = WhatsAppChannel(access_token="dummy_token", phone_number_id="12345")
    mock_payload = {
        "entry": [
            {
                "changes": [
                    {
                        "value": {
                            "contacts": [{"wa_id": "15551234567", "profile": {"name": "Alice"}}],
                            "messages": [
                                {
                                    "from": "15551234567",
                                    "id": "wamid.123",
                                    "type": "text",
                                    "text": {"body": "Hello RETEH, schedule a meeting tomorrow."}
                                }
                            ]
                        }
                    }
                ]
            }
        ]
    }

    with patch.object(ch, "handle_incoming", new_callable=AsyncMock) as mock_handle, \
         patch.object(ch, "send_message", new_callable=AsyncMock) as mock_send:
        mock_handle.return_value = "Meeting scheduled for tomorrow at 10 AM."
        mock_send.return_value = True

        res = await ch.process_incoming_payload(mock_payload)
        assert res is not None
        assert res["from"] == "15551234567"
        assert res["sender_name"] == "Alice"
        assert res["response"] == "Meeting scheduled for tomorrow at 10 AM."
        mock_send.assert_awaited_once_with("15551234567", "Meeting scheduled for tomorrow at 10 AM.")


# --- DiscordChannel Tests ---

def test_discord_channel_configuration():
    ch = DiscordChannel()
    assert ch.enabled is False

    ch.configure(webhook_url="https://discord.com/api/webhooks/123/xyz")
    assert ch.enabled is True
    assert ch.get_status()["has_webhook"] is True


@pytest.mark.asyncio
async def test_discord_channel_incoming_message():
    ch = DiscordChannel(webhook_url="https://discord.com/api/webhooks/123/xyz")

    with patch.object(ch, "handle_incoming", new_callable=AsyncMock) as mock_handle, \
         patch.object(ch, "send_message", new_callable=AsyncMock) as mock_send:
        mock_handle.return_value = "Here is the project status."
        mock_send.return_value = True

        res = await ch.process_incoming_message(sender="DiscordUser", text="What is the project status?", channel_id="dev-chat")
        assert res is not None
        assert res["sender"] == "DiscordUser"
        assert res["response"] == "Here is the project status."
        mock_send.assert_awaited_once_with("dev-chat", "Here is the project status.")


# --- TelegramChannel Tests ---

@pytest.mark.asyncio
async def test_telegram_channel_incoming_update():
    ch = TelegramChannel(token="12345:TOKEN")
    update_data = {
        "update_id": 1001,
        "message": {
            "message_id": 55,
            "chat": {"id": 98765432},
            "from": {"username": "telegram_coder"},
            "text": "Summarize unread emails"
        }
    }

    with patch.object(ch, "handle_incoming", new_callable=AsyncMock) as mock_handle, \
         patch.object(ch, "send_message", new_callable=AsyncMock) as mock_send:
        mock_handle.return_value = "You have 3 unread emails."
        mock_send.return_value = True

        res = await ch.process_incoming_update(update_data)
        assert res is not None
        assert res["chat_id"] == "98765432"
        assert res["sender"] == "telegram_coder"
        assert res["response"] == "You have 3 unread emails."
        mock_send.assert_awaited_once_with("98765432", "You have 3 unread emails.")


# --- ChannelGatewayManager Tests ---

@pytest.mark.asyncio
async def test_channel_manager_dynamic_configuration_and_broadcast():
    mgr = ChannelGatewayManager()

    with patch.object(mgr, "_save_stored_configs"):
        # Configure WhatsApp
        wa_status = await mgr.configure_channel("whatsapp", {
            "access_token": "token_123",
            "phone_number_id": "phone_123"
        })
        assert wa_status["enabled"] is True

        # Disconnect WhatsApp
        dc_status = await mgr.disconnect_channel("whatsapp")
        assert dc_status["enabled"] is False

        # Broadcast mock
        with patch.object(mgr.channels["telegram"], "send_message", new_callable=AsyncMock) as tg_mock:
            tg_mock.return_value = True
            mgr.channels["telegram"].enabled = True
            res = await mgr.broadcast("System alert: Maintenance in 5 minutes")
            assert "telegram" in res
            assert res["telegram"] is True


@pytest.mark.asyncio
async def test_channel_manager_handle_inbound():
    mgr = ChannelGatewayManager()
    with patch.object(mgr.channels["telegram"], "handle_incoming", new_callable=AsyncMock) as mock_handle:
        mock_handle.return_value = "Processed Telegram command"
        res = await mgr.handle_inbound("telegram", "user_1", "status", "chat_1")
        assert res == "Processed Telegram command"


# --- ChannelTools and ToolRegistry Tests ---

def test_channel_tools_registered_in_registry():
    from apps.runtime.tools.registry import tool_registry
    tools = tool_registry.list_tools()
    assert "channel.status" in tools
    assert "channel.broadcast" in tools
    assert "telegram.send_message" in tools
    assert "discord.send_message" in tools
    assert "whatsapp.send_message" in tools


@pytest.mark.asyncio
async def test_channel_tools_execution():
    from apps.runtime.tools.builtin.channel_tool import ChannelTools
    from apps.runtime.notifications.channels.manager import channel_manager

    # 1. Status
    res = await ChannelTools.get_status()
    assert res.status == "success"
    assert "channels" in res.output

    # 2. Broadcast
    with patch.object(channel_manager, "broadcast", new_callable=AsyncMock) as mock_b:
        mock_b.return_value = {"telegram": True, "discord": False, "whatsapp": False}
        res_b = await ChannelTools.broadcast(message="Build succeeded")
        assert res_b.status == "success"
        assert res_b.output["broadcast"] is True

    # 3. Telegram send
    with patch.object(channel_manager.channels["telegram"], "send_message", new_callable=AsyncMock) as mock_tg:
        mock_tg.return_value = True
        channel_manager.channels["telegram"].enabled = True
        res_tg = await ChannelTools.send_telegram(message="Hello Telegram", chat_id="123")
        assert res_tg.status == "success"
        assert res_tg.output["sent"] is True

    # 4. WhatsApp send
    with patch.object(channel_manager.channels["whatsapp"], "send_message", new_callable=AsyncMock) as mock_wa:
        mock_wa.return_value = True
        channel_manager.channels["whatsapp"].enabled = True
        res_wa = await ChannelTools.send_whatsapp(to="+15551234567", message="Hello WhatsApp")
        assert res_wa.status == "success"
        assert res_wa.output["sent"] is True

