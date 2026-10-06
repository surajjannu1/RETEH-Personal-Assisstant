import pytest
import pytest_asyncio
from apps.runtime.voice.service import VoiceService, voice_service


def test_clean_text_for_speech():
    raw = (
        "# Main Heading\n"
        "Here is some **bold text** and `inline_code`.\n"
        "```python\nprint('hello')\n```\n"
        "Check [this link](https://example.com) for details. [Explicitly Activated Skill: test]"
    )
    cleaned = voice_service.clean_text_for_speech(raw)
    assert "#" not in cleaned
    assert "`" not in cleaned
    assert "[Explicitly Activated Skill" not in cleaned
    assert "https://" not in cleaned
    assert "bold text" in cleaned
    assert "inline_code" in cleaned


def test_list_voices():
    voices = voice_service.get_available_voices()
    assert len(voices) >= 4
    voice_ids = [v["id"] for v in voices]
    assert "en-US-ChristopherNeural" in voice_ids
    assert "en-US-JennyNeural" in voice_ids


@pytest.mark.asyncio
async def test_text_to_speech_synthesis():
    audio_bytes = await voice_service.text_to_speech("Testing voice synthesis.", voice="en-US-ChristopherNeural")
    assert isinstance(audio_bytes, bytes)
    assert len(audio_bytes) > 500  # Non-trivial audio bytes returned


@pytest.mark.asyncio
async def test_transcribe_fallback():
    dummy_audio = b"\x00\x01\x02\x03" * 20
    res = await voice_service.transcribe_audio(dummy_audio)
    assert "text" in res
    assert res.get("status") == "success"
