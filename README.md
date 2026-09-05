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
