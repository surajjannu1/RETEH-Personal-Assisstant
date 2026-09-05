from fastapi import APIRouter
from pydantic import BaseModel
from typing import Dict, Any

router = APIRouter(prefix="/api/settings", tags=["Settings"])

GLOBAL_SETTINGS: Dict[str, Any] = {
    "general": {
        "appName": "RETEH Personal Assistant",
        "theme": "dark",
        "accentColor": "indigo",
        "startAtLogin": True,
        "minimizeToTray": True,
        "language": "English (US)"
    },
    "ai": {
        "temperature": 0.7,
        "maxTokens": 4096,
        "systemPrompt": "You are RETEH, an ultra-capable autonomous AI assistant.",
        "streamResponses": True,
        "contextWindow": 16384
    },
    "voice": {
        "voiceInputEnabled": True,
        "ttsEnabled": False,
        "voiceName": "Natural Echo (Female)",
        "autoSendOnSpeechPause": True
    },
    "notifications": {
        "desktopNotifications": True,
        "soundEffects": True,
        "workflowAlerts": True,
        "securityAlerts": True
    },
    "privacy": {
        "saveChatHistory": True,
        "localProcessingOnly": False,
        "analyticsOptOut": True,
        "autoClearCacheDays": 30
    }
}

@router.get("")
async def get_settings():
    return GLOBAL_SETTINGS

@router.post("")
async def update_settings(payload: Dict[str, Any]):
    for section, data in payload.items():
        if section in GLOBAL_SETTINGS and isinstance(data, dict):
            GLOBAL_SETTINGS[section].update(data)
        else:
            GLOBAL_SETTINGS[section] = data
    return {"status": "success", "settings": GLOBAL_SETTINGS}
