import pytest
from apps.runtime.notifications.channels.telegram_channel import TelegramChannel
from apps.runtime.notifications.channels.discord_channel import DiscordChannel
from apps.runtime.notifications.channels.manager import ChannelGatewayManager


def test_telegram_channel_configuration():
    # Channel without token should be disabled
    ch = TelegramChannel(token="")
    assert ch.enabled is False
    status = ch.get_status()
    assert status["name"] == "telegram"
    assert status["enabled"] is False

    # Channel with token should be enabled
    ch_active = TelegramChannel(token="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11")
    assert ch_active.enabled is True


def test_discord_channel_configuration():
    ch = DiscordChannel(webhook_url="")
    assert ch.enabled is False
    status = ch.get_status()
    assert status["name"] == "discord"
    assert status["enabled"] is False

    ch_active = DiscordChannel(webhook_url="https://discord.com/api/webhooks/123/abc")
    assert ch_active.enabled is True


def test_channel_gateway_manager():
    mgr = ChannelGatewayManager()
    statuses = mgr.get_status()
    names = [s["name"] for s in statuses]
    assert "telegram" in names
    assert "discord" in names
