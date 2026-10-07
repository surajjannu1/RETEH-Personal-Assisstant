# Part 3: RETEH Gap Analysis & Implementation Roadmap

This document details all missing components, incomplete stubs, and architectural gaps in **RETEH Personal Assistant** when benchmarked against **Hermes Agent** and **OpenClaw**, followed by an actionable, prioritized implementation roadmap.

---

## 1. Executive Summary: Current Strengths vs. Missing Capabilities

### RETEH's Existing Strengths
- **Polished Presentation Layer**: Fully integrated React 18 frontend with Geist design system, dark/light themes, model management modals, and a Perplexity-style right-side sources drawer.
- **Dynamic Real-Time Web Research**: Parallel search across DuckDuckGo, Google News RSS, and Wikipedia API returning deduplicated live sources in ~1.5s.
- **Multi-Provider Failover**: Resilient `ModelRouter` with automated fallback (NVIDIA NIM -> Gemini -> Groq -> OpenAI -> Ollama).
- **Native OS Notifications**: Windows PowerShell Action Center notification dispatch.
- **Desktop Floating Overlay**: PySide6 desktop companion widget.

### The Core Architectural Gaps
While the frontend and basic chat pipelines are operational, RETEH lacks the **closed-loop reasoning, omni-channel gateway, hardened sandboxing, autonomous learning, and multi-tier memory** found in Hermes and OpenClaw. Several backend modules in RETEH are currently empty stubs or mock implementations.

---

## 2. Detailed Gap Analysis by Subsystem

### 2.1 Incomplete Agent Implementations (Currently Stubs)
1. **Browser Agent** (`apps/runtime/agents/browser/agent.py`):
   - *Current State*: 14 lines returning a static mock dictionary:
     ```python
     return {"agent": self.agent_name, "status": "success", "navigation_result": f"Browser Agent navigated for task: '{task_description}'"}
     ```
   - *What to Add*: Real headless browser automation (via Playwright or Chrome DevTools Protocol) supporting page navigation, DOM inspection, screenshot captures, form interactions, and content scraping.
2. **Vision Agent** (`apps/runtime/agents/vision/agent.py`):
   - *Current State*: 62 lines that inspect image headers and byte sizes using Pillow and regex, returning a mock summary string without calling a Vision LLM.
   - *What to Add*: Forwarding base64 image data to multimodal LLMs (e.g. `gpt-4o`, `claude-3-5-sonnet`, or `meta/llama-3.2-11b-vision-instruct` via NVIDIA NIM).
3. **Memory Agent** (`apps/runtime/agents/memory/agent.py`):
   - *Current State*: 14-line stub.
   - *What to Add*: Fact extraction, user preference retrieval, and cross-session semantic search.

---

### 2.2 Shell Tooling & Execution Safety
- *Current State*:
  - `shell_tool.py` hardcodes an allowlist of **only 9 command prefixes**:
    ```python
    ALLOWED_COMMAND_PREFIXES = ["dir", "ls", "echo", "pwd", "cd", "git status", "git log", "python --version", "pytest"]
    ```
  - Standard developer tools (`npm`, `pip`, `docker`, `curl`, `python script.py`, `git commit`, `cargo`, etc.) are blocked and throw errors.
  - File writing (`file_tool.py`) performs complete file overwrites rather than targeted line edits or fuzzy diff patches.
- *What Hermes & OpenClaw Have*:
  - **Human-in-the-Loop Approval Gates**: Safe read-only commands run automatically, while mutating or dangerous commands trigger an interactive confirmation prompt.
  - **Fuzzy File Patcher**: The model emits unified diffs that are applied reliably even if file line numbers have shifted.
  - **Docker & Container Sandboxing**: Code executes inside an isolated container rather than on the host system.
- *What to Add in RETEH*:
  - Replace the static 9-command allowlist with an **interactive approval system**: safe commands execute automatically, and mutating commands trigger a prompt in the UI/WebSocket.
  - Implement a `patch` tool for unified diffs.
  - Add optional Docker container sandboxing for untrusted script execution.

---

### 2.3 Messaging Gateway & Ingress Channels
- *Current State*:
  - RETEH only accepts input from the local browser UI or CLI via HTTP `/api/chat`.
  - `apps/runtime/notifications/channels/` contains only an empty `__init__.py`.
- *What Hermes & OpenClaw Have*:
  - Unified gateway daemons connecting simultaneously to 20+ channels (Telegram, Discord, Slack, WhatsApp, Signal, Teams, Matrix, iMessage).
  - Inbound audio message transcription (Whisper) and synthesized voice replies (TTS).
  - Inbound debounce and group mention gating.
- *What to Add in RETEH*:
  - Implement a **Telegram Bot** bridge (using `python-telegram-bot`) and a **Discord Bot** bridge in `notifications/channels/`.
  - Add inbound debounce and mention gating for group chat interactions.

---

### 2.4 Advanced Memory, FTS5 Search & Autonomous "Dreaming"
- *Current State*:
  - SQLite database (`mj_memory.db`) stores raw messages in a basic schema. There is no full-text search indexing, no fact extraction, and no long-term profile management.
- *What Hermes & OpenClaw Have*:
  - **SQLite FTS5 Trigram Indexing**: Enables instantaneous full-text search across thousands of past conversation turns.
  - **Multi-Tier Memory Architecture**:
    - `AGENTS.md` (Persona and system directives)
    - `MEMORY.md` & `USER.md` (Curated facts and user preferences)
    - `memory/YYYY-MM-DD.md` (Daily episodic interaction logs)
  - **Autonomous "Dreaming"**: Scheduled background passes that read daily logs, extract preferences, deduplicate facts, and update `MEMORY.md`.
  - **Provenance Tracking**: Tagging inputs as `owner`, `agent`, or `untrusted` to prevent memory poisoning from web data or third-party chat participants.
- *What to Add in RETEH*:
  - Enable FTS5 in `mj_memory.db` for cross-session keyword and phrase search.
  - Introduce markdown-based episodic memory (`memory/YYYY-MM-DD.md`) and a curated user facts file (`MEMORY.md`).
  - Build an idle-time background worker that consolidates daily logs into durable preferences.

---

### 2.5 Context Optimization & Prompt Caching
- *Current State*:
  - RETEH injects the system prompt, dynamic date, and raw history into every request. As conversations grow long, history is simply truncated or risks hitting model context limits.
- *What Hermes & OpenClaw Have*:
  - **Prompt Cache Structuring**: Organizing system prompts and tool schemas into static prefixes to leverage Anthropic and OpenAI prompt caching headers (reducing latency by up to 80% and cost by up to 50%).
  - **Micro-Compaction**: Stripping verbose intermediate tool outputs (e.g. large file contents, directory dumps) once the model has reasoned over them, while keeping final answers intact.
  - **Context Auto-Summarization**: Summarizing older message turns into a high-level briefing when the token window fills up.
- *What to Add in RETEH*:
  - Add token counting and dynamic context compression in `context_manager.py`.
  - Implement intermediate tool output pruning for multi-step execution chains.

---

### 2.6 Standardized Protocols (MCP & ACP)
- *Current State*:
  - `apps/runtime/extensions/mcp/` is an empty `__init__.py`.
  - `apps/runtime/extensions/github/`, `calendar/`, and `gmail/` are all empty `__init__.py` stubs.
- *What Hermes & OpenClaw Have*:
  - **Model Context Protocol (MCP)**: Full client connector (connecting to external MCP servers like GitHub, PostgreSQL, Brave Search) and server exporter.
  - **Agent Client Protocol (ACP)**: Server allowing RETEH to act as an AI pair programmer inside VS Code, JetBrains, or Zed.
- *What to Add in RETEH*:
  - Integrate the official `mcp` Python SDK in `apps/runtime/extensions/mcp/` so users can connect any standard MCP server.
  - Implement real GitHub, Google Calendar, and Gmail integrations.

---

### 2.7 Autonomous Self-Improving Skills Loop
- *Current State*:
  - `apps/runtime/skills/` is an empty stub.
- *What Hermes & OpenClaw Have*:
  - Dynamic skill loading from standard `SKILL.md` documents.
  - **Autonomous Self-Authoring**: The agent can create a new `SKILL.md` when it solves a complex task for the first time.
  - **Background Curator**: An idle process that refines existing skills, removes duplicated instructions, and repairs failing skill workflows.
- *What to Add in RETEH*:
  - Build a `SkillRegistry` that scans a `skills/` directory for YAML frontmatter + Markdown instruction files and exposes them to the coordinator/planner.
  - Add a `skill_create` / `skill_update` tool allowing RETEH to record complex multi-step procedures for future reuse.

---

### 2.8 Voice (Speech-to-Text & Text-to-Speech)
- *Current State*:
  - RETEH frontend has a Settings Voice subview (`SettingsVoice.jsx`), but no backend audio transcription or synthesis engine exists.
- *What Hermes & OpenClaw Have*:
  - Inbound audio memos transcribed using Whisper.
  - Outbound speech generation using Edge-TTS, ElevenLabs, or OpenAI Audio.
- *What to Add in RETEH*:
  - Add a `/api/voice/transcribe` endpoint using `faster-whisper` or OpenAI Whisper API.
  - Add a `/api/voice/speak` endpoint using `edge-tts` (free, high-quality, local) for conversational replies.

---

### 2.9 Scheduled Automations & Background Workflows
- *Current State*:
  - `apps/runtime/workflows/` is an empty stub.
  - `WorkflowsView.jsx` in the frontend displays a UI for workflows, but no scheduling backend exists.
- *What Hermes & OpenClaw Have*:
  - Natural language cron scheduler (`cron/scheduler.py`) supporting periodic background tasks (daily morning digests, repo health checks, automated backups).
  - Periodic heartbeat wakeups and failure retry queues.
- *What to Add in RETEH*:
  - Integrate an AsyncIO background scheduler (such as `APScheduler`) connected to `mj_memory.db`.
  - Connect the Workflows UI (`WorkflowsView.jsx`) to schedule and run recurring agent tasks.

---

## 3. Prioritized Implementation Roadmap

```mermaid
graph TD
    Phase1["Phase 1: Agent Realization & Safety Gating"] --> Phase2["Phase 2: Execution Sandboxing & Memory Upgrade"]
    Phase2 --> Phase3["Phase 3: Protocols & Autonomous Skills"]
    Phase3 --> Phase4["Phase 4: Omni-Channel Gateway & Automations"]

    subgraph "Phase 1: Core Agent Realization"
        P1_1["Connect Vision Agent to Multimodal LLM"]
        P1_2["Implement Playwright Browser Agent"]
        P1_3["Dynamic Multi-Turn LLM Tool Loop"]
    end

    subgraph "Phase 2: Sandboxing & Memory"
        P2_1["Interactive Shell Tool with UI Approval Gating"]
        P2_2["Fuzzy Diff File Patcher"]
        P2_3["SQLite FTS5 Trigram Search & MEMORY.md Core"]
        P2_4["Context Compaction & Prompt Caching"]
    end

    subgraph "Phase 3: Protocols & Skills"
        P3_1["Model Context Protocol (MCP) Client"]
        P3_2["SKILL.md Dynamic Skills Registry"]
        P3_3["Autonomous Skill Creation & Curator Loop"]
    end

    subgraph "Phase 4: Channels & Automations"
        P4_1["Telegram & Discord Messaging Gateway"]
        P4_2["Whisper STT + Edge-TTS Voice Engine"]
        P4_3["APScheduler Cron Engine for WorkflowsView"]
    end
```

### Action Items Breakdown

#### Phase 1: Core Agent Realization (High Impact)
1. **Multimodal Vision**: Update `VisionAgent` (`apps/runtime/agents/vision/agent.py`) to pass base64 image data directly to multimodal vision endpoints (NVIDIA NIM `meta/llama-3.2-11b-vision-instruct`, OpenAI `gpt-4o`, Anthropic `claude-3-5-sonnet`).
2. **Real Browser Automation**: Implement `BrowserAgent` using Playwright or CDP with headless navigation, page text extraction, and screenshot capture.
3. **Multi-Turn Tool Calling**: Upgrade `orchestrator.py` to support native recursive LLM tool calling where the model can execute multiple tools in sequence before generating a final response.

#### Phase 2: Sandboxing & Memory Upgrade
1. **Interactive Shell Approvals**: Replace the hardcoded 9-command allowlist in `shell_tool.py` with an interactive approval mechanism. Safe read-only commands execute immediately; mutating commands request approval through the UI/WebSocket.
2. **Fuzzy File Patcher**: Add a `patch` tool that applies unified diffs with fuzzy line matching.
3. **SQLite FTS5 Search**: Add full-text search indexing to `mj_memory.db` to enable cross-session search.
4. **Episodic & Curated Memory**: Create `memory/YYYY-MM-DD.md` daily logs and a `MEMORY.md` file for persistent user facts.
5. **Context Compaction**: Implement intermediate tool output pruning and prompt caching headers.

#### Phase 3: Standard Protocols & Autonomous Skills
1. **Model Context Protocol (MCP)**: Implement an MCP client in `apps/runtime/extensions/mcp/` using the official `mcp` SDK to support any standard MCP server.
2. **Dynamic Skills Registry**: Create a loader for `SKILL.md` instruction files in `apps/runtime/skills/`.
3. **Self-Improving Skill Authoring**: Enable the agent to create and update skills when solving complex workflows.

#### Phase 4: Omni-Channel Gateway & Automations
1. **Telegram & Discord Gateway**: Implement bot adapters in `apps/runtime/notifications/channels/` with debounce and mention gating.
2. **Voice Engine**: Add `/api/voice/transcribe` (Whisper) and `/api/voice/speak` (Edge-TTS).
3. **Scheduler**: Connect `WorkflowsView.jsx` to an `APScheduler` background service in `apps/runtime/workflows/` to execute recurring cron jobs.
