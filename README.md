# MJ — Autonomous AI Agent System

MJ is a modular, event-driven, multi-agent AI engine designed to understand user intent, plan multi-step workflows, seek necessary user permissions, execute local and remote tools, observe and verify outcomes, maintain context/memory, and proactively deliver notifications.

## Project Structure

```text
.
├── apps/
│   ├── frontend/         # Presentation Layer (Reserved for existing UI integration)
│   └── runtime/          # Core Engine & Backend Runtime (Python / FastAPI)
│       ├── api/          # FastAPI routes (chat, health, system, WebSockets)
│       ├── core/         # Orchestrator, Context, Planner, Event Bus
│       ├── models/       # Model Router, Cloud API & Ollama providers
│       ├── agents/       # Multi-agent engine (Coordinator, Research, Coding, Browser, Vision, Memory, Notification)
│       ├── tools/        # Tool registry, Execution Sandbox (File, System, Shell)
│       ├── permissions/  # Security & Permission Manager (ALLOW_ONCE, ALLOW_SESSION, DENY)
│       ├── memory/       # SQLite persistence layer
│       ├── extensions/   # Extensions system & MCP protocol (GitHub, Gmail, Calendar)
│       ├── observation/  # Result observation & verification engines
│       ├── verification/ # Post-action assertion & safety verification
│       ├── notifications/# Desktop/Overlay notification system & channel handlers
│       ├── logging/      # Structured logging, metrics, and security audit trail
│       ├── skills/       # Reusable skills registry & loader
│       └── workflows/    # Task workflow engine, scheduler, and triggers
├── docs/                 # Architecture & feature documentation
├── logs/                 # Operational & audit log directory
├── .env.example          # Environment variable template
├── requirements.txt      # Python dependencies
└── main.py / runtime     # Application entrypoint
```

## Quick Start

### 1. Setup Environment
```bash
python -m venv venv
# On Windows
.\venv\Scripts\activate
# On Linux/macOS
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

### 2. Launch Development Runtime
```bash
uvicorn apps.runtime.main:app --reload --port 8000
```

## Architecture Layers (5-Part Implementation Plan)

- **Part 1 — Core Runtime, Chat & Models**: Foundation, API handlers, streaming, context, model router (Cloud APIs & Ollama).
- **Part 2 — Agents, Planning, Tools, Permissions & Memory**: Task planner, coordinator, specialized agent suite, sandboxed tools, permission gating, SQLite memory.
- **Part 3 — Extensions & MCP**: Unified extension architecture, Model Context Protocol integration (GitHub, Gmail, Calendar).
- **Part 4 — Observation, Events & Notifications**: Central event bus, WebSockets, verification pipeline, desktop notifications, live monitoring.
- **Part 5 — Security, Skills & Automation**: Security hardening, prompt-injection defense, workflow scheduler, automated testing, packaging.

---

## Voice & Speech: Hands-Free "Hey RETEH" Voice Activation

RETEH includes a real-time hands-free voice activation engine and neural text-to-speech system powered by Microsoft Edge-TTS and on-device speech processing.

### 1. Hands-Free Voice State Machine Flow
Saying `"Hey RETEH"` out loud triggers the hands-free voice loop:
```text
[IDLE] ──(Hear "Hey RETEH")──> [WAKE_DETECTED] ──> [GREETING: "How can I help you?"]
                                                            │
[IDLE] <──(Silence Timeout / 8s)── [FOLLOW_UP] <── [SPEAKING] <── [THINKING: Ollama] <── [TRANSCRIBING] <── [LISTENING]
```

- **IDLE**: Continuously listens locally for the configured wake phrase (default: `"Hey RETEH"`). Audio is processed strictly on-device.
- **WAKE_DETECTED**: Plays a pleasant ascending chime, displays the active overlay HUD, and updates the status bar to `Hey RETEH: Active`.
- **GREETING**: Speaks `"How can I help you?"` aloud using the configured Edge-TTS neural voice, speaking style, speed, and volume.
- **LISTENING**: Records the user's spoken request from the chosen microphone input device. Real-time audio waveform is rendered in the Mic Stream Visualizer.
- **TRANSCRIBING**: Transcribes the speech. If empty or ambiguous, prompts once: `"Sorry, I didn't catch that. Please say it again."`.
- **THINKING**: Sends the query to the active Ollama / Chat orchestrator pipeline, maintaining full workspace memory, project context, and agent execution.
- **SPEAKING**: Conversational response is streamed sentence-by-sentence to TTS. Code blocks, markdown tables, and syntax markers are omitted for spoken naturalness.
- **FOLLOW_UP**: Stays active in an 8-second window so you can ask follow-up questions without repeating `"Hey RETEH"`.
- **Echo Guard & Interrupt**: Wake recognition is muted while RETEH speaks unless `Interrupt RETEH` is enabled, allowing you to cut in and speak at any time.

### 2. Testing with the "Test hotword" Button
To test wake-word recognition without speaking into an active session:
1. Open **Settings > AI & Voice > Voice & Speech**.
2. Locate the **Wake Word Hotphrase** field in the **Voice Input** card.
3. Click the **"Test hotword"** button directly adjacent to the input field.
4. The button will change to `Listening...`. Speak your hotphrase (e.g. `"Hey RETEH"`).
5. Upon successful detection, the button immediately displays `Heard it ✓` in green with a confirmation chime. If no speech is detected within 5 seconds, it shows `Try again`.

### 3. Voice Settings Configuration
- **Voice Output**: Select your Neural Voice (e.g., *Christopher*, *Jenny*, *Neerja*), adjust Speaking Style, set Speech Speed (with `Reset to 1.0x` shortcut), and tune Playback Volume.
- **Voice Input**: Choose your hardware Input Audio Device, adjust Input Sensitivity, toggle Noise Suppression, and observe the live **Mic Stream Visualizer**.
- **Voice Behavior**: Configure Interrupt RETEH, Silence Cutoff Timeout (3s, 5s, 8s, 10s), Preferred Language, and Conversational Response Format.
- **Status Bar Indicator**: View the live always-visible indicator in the footer (`Listening for wake word`, `Active`, `Thinking`, `Speaking`, `Mic off`) and use the quick toggle to globally mute or un-mute the microphone.

