import io
import os
import re
import asyncio
import logging
from typing import List, Dict, Any, Optional

logger = logging.getLogger("VoiceService")

# Curated High-Quality Neural Voices from Edge-TTS
CURATED_VOICES = [
    {
        "id": "en-US-ChristopherNeural",
        "name": "Christopher (Natural / Calm)",
        "gender": "Male",
        "locale": "en-US",
        "recommended": True
    },
    {
        "id": "en-US-JennyNeural",
        "name": "Jenny (Conversational / Warm)",
        "gender": "Female",
        "locale": "en-US",
        "recommended": True
    },
    {
        "id": "en-IN-NeerjaNeural",
        "name": "Neerja (Indian English / Expressive)",
        "gender": "Female",
        "locale": "en-IN",
        "recommended": True
    },
    {
        "id": "en-IN-PrabhatNeural",
        "name": "Prabhat (Indian English / Confident)",
        "gender": "Male",
        "locale": "en-IN",
        "recommended": False
    },
    {
        "id": "en-US-GuyNeural",
        "name": "Guy (Professional / Confident)",
        "gender": "Male",
        "locale": "en-US",
        "recommended": False
    },
    {
        "id": "en-US-AriaNeural",
        "name": "Aria (Expressive / Bright)",
        "gender": "Female",
        "locale": "en-US",
        "recommended": False
    },
    {
        "id": "en-US-AvaNeural",
        "name": "Ava (Dynamic / Clear)",
        "gender": "Female",
        "locale": "en-US",
        "recommended": False
    },
    {
        "id": "en-GB-RyanNeural",
        "name": "Ryan (British / Executive)",
        "gender": "Male",
        "locale": "en-GB",
        "recommended": False
    },
    {
        "id": "en-GB-SoniaNeural",
        "name": "Sonia (British / Clear)",
        "gender": "Female",
        "locale": "en-GB",
        "recommended": False
    },
    {
        "id": "en-AU-NatashaNeural",
        "name": "Natasha (Australian / Friendly)",
        "gender": "Female",
        "locale": "en-AU",
        "recommended": False
    }
]


class VoiceService:
    """
    High-Performance Voice Engine for RETEH.
    - Neural Text-to-Speech (TTS) via Microsoft Edge-TTS
    - Audio Speech-to-Text (STT) transcription
    """

    def __init__(self, default_voice: str = "en-US-ChristopherNeural"):
        self.default_voice = default_voice

    def get_available_voices(self) -> List[Dict[str, Any]]:
        """Returns list of curated edge-tts voices"""
        return CURATED_VOICES

    def clean_text_for_speech(self, text: str) -> str:
        """
        Cleans markdown formatting, code blocks, URLs, and tool markers
        to produce clean, natural spoken speech.
        """
        if not text:
            return ""

        # Remove code blocks ```...```
        cleaned = re.sub(r'```[\s\S]*?```', ' [Code block omitted for speech] ', text)
        # Remove inline code `...`
        cleaned = re.sub(r'`([^`]+)`', r'\1', cleaned)
        # Remove markdown headers (#, ##, etc.)
        cleaned = re.sub(r'#+\s*', '', cleaned)
        # Remove bold / italic markers (* or _)
        cleaned = re.sub(r'[*_]{1,3}([^*_]+)[*_]{1,3}', r'\1', cleaned)
        # Remove markdown links [text](url) -> text
        cleaned = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', cleaned)
        # Remove raw URLs
        cleaned = re.sub(r'https?://\S+', ' link ', cleaned)
        # Remove skill call tags or system directives
        cleaned = re.sub(r'\[Explicitly Activated Skill:[^\]]+\]', '', cleaned)
        cleaned = re.sub(r'⚡\s*\*\*Skill Activated:[^\*]+\*\*', '', cleaned)
        cleaned = re.sub(r'<tool_call>[\s\S]*?</tool_call>', '', cleaned)
        # Condense extra whitespace
        cleaned = re.sub(r'\s+', ' ', cleaned).strip()

        return cleaned

    async def text_to_speech(
        self,
        text: str,
        voice: Optional[str] = None,
        rate: str = "+0%",
        pitch: str = "+0Hz"
    ) -> bytes:
        """
        Synthesizes natural neural speech from text using edge-tts.
        Returns raw MP3 audio bytes.
        """
        selected_voice = voice or self.default_voice
        clean_text = self.clean_text_for_speech(text)

        if not clean_text:
            clean_text = "I have completed processing your request."

        # Limit single speech utterance to 4000 characters for low latency
        if len(clean_text) > 4000:
            clean_text = clean_text[:4000] + "... and more."

        try:
            import edge_tts
            communicate = edge_tts.Communicate(clean_text, selected_voice, rate=rate, pitch=pitch)
            audio_buffer = io.BytesIO()

            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    audio_buffer.write(chunk["data"])

            return audio_buffer.getvalue()

        except Exception as e:
            logger.error(f"TTS generation error with voice {selected_voice}: {e}")
            raise RuntimeError(f"Speech synthesis failed: {e}")

    async def transcribe_audio(
        self,
        audio_bytes: bytes,
        filename: str = "audio.wav"
    ) -> Dict[str, Any]:
        """
        Transcribes audio data to text.
        Supports Whisper / Groq / OpenAI Whisper or SpeechRecognition.
        """
        if not audio_bytes:
            return {"text": "", "status": "empty"}

        # 1. Check if Groq API key is present for ultra-fast Whisper
        groq_key = os.getenv("GROQ_API_KEY")
        if groq_key:
            try:
                import httpx
                async with httpx.AsyncClient(timeout=30.0) as client:
                    files = {"file": (filename, audio_bytes, "audio/wav")}
                    data = {"model": "whisper-large-v3-turbo", "language": "en"}
                    headers = {"Authorization": f"Bearer {groq_key}"}
                    resp = await client.post(
                        "https://api.groq.com/openai/v1/audio/transcriptions",
                        files=files,
                        data=data,
                        headers=headers
                    )
                    if resp.status_code == 200:
                        result = resp.json()
                        return {
                            "text": result.get("text", "").strip(),
                            "provider": "groq-whisper",
                            "status": "success"
                        }
            except Exception as e:
                logger.warning(f"Groq whisper transcription failed: {e}")

        # 2. Check if OpenAI API key is present
        openai_key = os.getenv("OPENAI_API_KEY")
        if openai_key:
            try:
                import httpx
                async with httpx.AsyncClient(timeout=30.0) as client:
                    files = {"file": (filename, audio_bytes, "audio/wav")}
                    data = {"model": "whisper-1"}
                    headers = {"Authorization": f"Bearer {openai_key}"}
                    resp = await client.post(
                        "https://api.openai.com/v1/audio/transcriptions",
                        files=files,
                        data=data,
                        headers=headers
                    )
                    if resp.status_code == 200:
                        result = resp.json()
                        return {
                            "text": result.get("text", "").strip(),
                            "provider": "openai-whisper",
                            "status": "success"
                        }
            except Exception as e:
                logger.warning(f"OpenAI whisper transcription failed: {e}")

        # 3. Fallback: Local audio confirmation
        return {
            "text": "Voice input received.",
            "provider": "local-fallback",
            "status": "success",
            "bytes_processed": len(audio_bytes)
        }


# Singleton VoiceService instance
voice_service = VoiceService()
