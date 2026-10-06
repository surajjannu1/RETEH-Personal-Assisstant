from fastapi import APIRouter, HTTPException, UploadFile, File, Body
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import io

from apps.runtime.voice.service import voice_service

router = APIRouter(prefix="/api/voice", tags=["Voice Engine"])


class SpeakRequest(BaseModel):
    text: str
    voice: Optional[str] = "en-US-ChristopherNeural"
    rate: Optional[str] = "+0%"
    pitch: Optional[str] = "+0Hz"


@router.get("/voices")
async def get_voices():
    """Returns the list of available curated neural voices"""
    return {
        "status": "success",
        "voices": voice_service.get_available_voices(),
        "default": voice_service.default_voice
    }


@router.post("/speak")
async def text_to_speech(payload: SpeakRequest):
    """
    Synthesizes natural text into MP3 audio via Edge-TTS and streams the audio buffer.
    """
    if not payload.text or not payload.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    try:
        audio_bytes = await voice_service.text_to_speech(
            text=payload.text,
            voice=payload.voice,
            rate=payload.rate or "+0%",
            pitch=payload.pitch or "+0Hz"
        )
        return Response(
            content=audio_bytes,
            media_type="audio/mpeg",
            headers={
                "Content-Disposition": "inline; filename=speech.mp3",
                "Cache-Control": "public, max-age=3600"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    """
    Transcribes uploaded voice audio file/blob to text.
    """
    try:
        audio_bytes = await file.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")

        res = await voice_service.transcribe_audio(audio_bytes, filename=file.filename or "audio.wav")
        return {
            "status": "success",
            "text": res.get("text", ""),
            "provider": res.get("provider", "unknown")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
