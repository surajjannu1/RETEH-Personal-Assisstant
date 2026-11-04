import re
import pytest
from typing import Dict, Any, List, Optional


class VoiceStateMachine:
    """
    Simulated implementation of RETEH's Hands-Free Voice State Machine
    matching the logic in VoiceAssistantContext.jsx.
    """

    STATES = [
        "IDLE",
        "WAKE_DETECTED",
        "GREETING",
        "LISTENING",
        "TRANSCRIBING",
        "THINKING",
        "SPEAKING",
        "FOLLOW_UP"
    ]

    WAKE_WORD_PATTERN = re.compile(
        r'\b(?:hey|hi|hello|ok|okay)?\s*(?:reteh|rethe|retech|retesh|retex|retec|reth|rether|retail|retel|retai|reta|rete|rethi|retha|retti|rety|ready|rateh|rate|radar|rita|ritha|ruteh|rathi|ratey|written|writer|rotate|reader|reddit|peter|assistant)\b',
        re.IGNORECASE
    )

    def __init__(
        self,
        wake_phrase: str = "Hey RETEH",
        auto_listen: bool = True,
        interrupt_reteh: bool = True,
        silence_timeout_sec: float = 5.0,
        response_format: str = "Conversational"
    ):
        self.state = "IDLE"
        self.wake_phrase = wake_phrase
        self.auto_listen = auto_listen
        self.interrupt_reteh = interrupt_reteh
        self.silence_timeout_sec = silence_timeout_sec
        self.response_format = response_format
        self.is_mic_muted = False
        self.retry_count = 0
        self.last_transcript = ""
        self.logs: List[Dict[str, str]] = []

    def log(self, state: str, detail: str):
        self.logs.append({"state": state, "detail": detail})

    def toggle_mic_mute(self):
        self.is_mic_muted = not self.is_mic_muted
        if self.is_mic_muted:
            self.state = "IDLE"
        self.log(self.state, f"Microphone muted={self.is_mic_muted}")

    def matches_wake_phrase(self, text: str) -> bool:
        if self.is_mic_muted or not self.auto_listen:
            return False
        lower = text.lower()
        target = self.wake_phrase.lower()
        return target in lower or bool(self.WAKE_WORD_PATTERN.search(lower))

    def extract_command(self, transcript: str) -> str:
        cleaned = self.WAKE_WORD_PATTERN.sub(' ', transcript)
        if self.wake_phrase:
            esc = re.escape(self.wake_phrase)
            cleaned = re.sub(rf'\b{esc}\b', ' ', cleaned, flags=re.IGNORECASE)
        return re.sub(r'^[,\.:;!?-]+', '', cleaned).rstrip(',.:;!?-').strip()

    def clean_text_for_speech(self, text: str) -> str:
        if not text:
            return ""
        cleaned = re.sub(r'```[\s\S]*?```', ' [Code omitted] ', text)
        cleaned = re.sub(r'`([^`]+)`', r'\1', cleaned)
        cleaned = re.sub(r'\|[^\n]+\|\n\|[-:| ]+\|\n(\|[^\n]+\|\n?)*', ' [Table details omitted] ', cleaned)
        cleaned = re.sub(r'\[([^\]]+)\]\([^\)]+\)', r'\1', cleaned)
        cleaned = re.sub(r'https?://\S+', 'link', cleaned)
        cleaned = re.sub(r'#+\s*', '', cleaned)
        cleaned = re.sub(r'[*_]{1,3}([^*_]+)[*_]{1,3}', r'\1', cleaned)
        cleaned = re.sub(r'^[\s*\-•\d.]+', '', cleaned, flags=re.MULTILINE)
        cleaned = re.sub(r'\s+', ' ', cleaned).strip()

        if self.response_format == "Conversational":
            sentences = re.findall(r'[^.!?]+[.!?]+', cleaned)
            if len(sentences) > 3:
                cleaned = ' '.join(sentences[:3])

        return cleaned or "I have completed your request."

    def on_wake_word_detected(self, one_shot_command: Optional[str] = None):
        self.retry_count = 0
        if one_shot_command:
            self.state = "THINKING"
            self.last_transcript = one_shot_command
            self.log("THINKING", f"One-shot command: {one_shot_command}")
            return

        self.state = "WAKE_DETECTED"
        self.log("WAKE_DETECTED", "Wake phrase detected")
        # Followed by GREETING
        self.state = "GREETING"
        self.log("GREETING", 'Speaking "How can I help you?"')
        # Transitions to LISTENING
        self.state = "LISTENING"
        self.log("LISTENING", "Awaiting user spoken prompt")

    def on_speech_input_received(self, text: str):
        if self.state in ["LISTENING", "FOLLOW_UP"]:
            command = self.extract_command(text)
            if command:
                self.state = "TRANSCRIBING"
                self.last_transcript = command
                self.log("TRANSCRIBING", f"Transcribed: {command}")
                # Transition to THINKING
                self.state = "THINKING"
                self.log("THINKING", "Dispatched to Ollama chat orchestrator")
        elif self.state == "SPEAKING" and self.interrupt_reteh:
            # User interrupted AI speech
            self.log("INTERRUPT", "User speech interrupted AI playback")
            self.state = "LISTENING"

    def on_silence_timeout(self) -> str:
        if self.state == "LISTENING":
            if self.retry_count == 0:
                self.retry_count = 1
                self.state = "TRANSCRIBING"
                self.log("TRANSCRIBING", 'Retrying prompt: "Sorry, I didn\'t catch that."')
                self.state = "LISTENING"
                return "retry"
            else:
                self.state = "IDLE"
                self.log("IDLE", "Silence timeout reached after retry. Returning to IDLE.")
                return "idle"
        return self.state

    def on_llm_response(self, text: str):
        if self.state == "THINKING":
            cleaned = self.clean_text_for_speech(text)
            self.state = "SPEAKING"
            self.log("SPEAKING", f"Speaking response: {cleaned[:40]}...")

    def on_speech_finished(self):
        if self.state == "SPEAKING":
            # Enter 8-second follow-up window
            self.state = "FOLLOW_UP"
            self.log("FOLLOW_UP", "Follow-up window active (8s)")

    def on_follow_up_timeout(self):
        if self.state == "FOLLOW_UP":
            self.state = "IDLE"
            self.log("IDLE", "Follow-up window expired. Back to IDLE.")


# --- PYTEST TEST SUITE ---

def test_initial_state_and_wake_detection():
    sm = VoiceStateMachine(wake_phrase="Hey RETEH")
    assert sm.state == "IDLE"
    assert sm.matches_wake_phrase("Hey RETEH")
    assert sm.matches_wake_phrase("hey reteh")
    assert sm.matches_wake_phrase("hey rethe")  # User phonetic pronunciation match
    assert sm.matches_wake_phrase("rethe")
    assert sm.matches_wake_phrase("okay retail")  # Phonetic tolerance

    # Normal wake sequence
    sm.on_wake_word_detected()
    assert sm.state == "LISTENING"
    assert any(log["state"] == "WAKE_DETECTED" for log in sm.logs)
    assert any(log["state"] == "GREETING" for log in sm.logs)


def test_one_shot_wake_command():
    sm = VoiceStateMachine(wake_phrase="Hey RETEH")
    sm.on_wake_word_detected(one_shot_command="what is the weather today?")
    assert sm.state == "THINKING"
    assert sm.last_transcript == "what is the weather today?"


def test_speech_to_thinking_and_speaking_cycle():
    sm = VoiceStateMachine(wake_phrase="Hey RETEH")
    sm.on_wake_word_detected()
    assert sm.state == "LISTENING"

    # User speaks request
    sm.on_speech_input_received("Explain quantum mechanics in simple terms")
    assert sm.state == "THINKING"
    assert sm.last_transcript == "Explain quantum mechanics in simple terms"

    # LLM returns response
    sm.on_llm_response("Quantum mechanics is the study of matter and energy at the atomic level.")
    assert sm.state == "SPEAKING"

    # Speech finishes
    sm.on_speech_finished()
    assert sm.state == "FOLLOW_UP"

    # Follow-up timeout returns to IDLE
    sm.on_follow_up_timeout()
    assert sm.state == "IDLE"


def test_echo_guard_and_interrupt():
    sm = VoiceStateMachine(wake_phrase="Hey RETEH", interrupt_reteh=True)
    sm.state = "SPEAKING"

    # Interrupt RETEH triggers transition to LISTENING
    sm.on_speech_input_received("Wait stop")
    assert sm.state == "LISTENING"
    assert any(log["state"] == "INTERRUPT" for log in sm.logs)


def test_silence_timeout_and_retry():
    sm = VoiceStateMachine(wake_phrase="Hey RETEH")
    sm.on_wake_word_detected()
    assert sm.state == "LISTENING"

    # First silence timeout triggers retry
    res1 = sm.on_silence_timeout()
    assert res1 == "retry"
    assert sm.state == "LISTENING"
    assert sm.retry_count == 1

    # Second silence timeout returns to IDLE
    res2 = sm.on_silence_timeout()
    assert res2 == "idle"
    assert sm.state == "IDLE"


def test_global_mic_mute():
    sm = VoiceStateMachine(wake_phrase="Hey RETEH")
    sm.toggle_mic_mute()
    assert sm.is_mic_muted is True
    assert sm.matches_wake_phrase("Hey RETEH") is False

    sm.toggle_mic_mute()
    assert sm.is_mic_muted is False
    assert sm.matches_wake_phrase("Hey RETEH") is True


def test_conversational_text_cleaner():
    sm = VoiceStateMachine(response_format="Conversational")
    raw_markdown = """
# Architecture Overview
Here is how RETEH works:
```python
def run_assistant():
    return True
```
| Feature | Status |
|---|---|
| Edge-TTS | Enabled |

Check out [Documentation](https://reteh.ai). First sentence is here. Second sentence is here. Third sentence is here. Fourth sentence should be trimmed.
    """
    cleaned = sm.clean_text_for_speech(raw_markdown)
    assert "```" not in cleaned
    assert "[Code omitted]" in cleaned
    assert "https://" not in cleaned
    assert "#" not in cleaned
    assert "First sentence is here." in cleaned
    assert "Fourth sentence" not in cleaned  # Trimmed for conversational brevity
