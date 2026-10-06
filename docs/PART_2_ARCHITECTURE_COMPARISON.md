# Part 2: Comprehensive Architecture Comparison

This document provides a systematic, multi-dimensional comparison between **Hermes Agent**, **OpenClaw**, and **RETEH Personal Assistant**.

---

## 1. High-Level Comparison Matrix

| Architectural Dimension | RETEH (`d:\Reteh-App`) | Hermes Agent (`d:\hermes-agent-main`) | OpenClaw (`d:\openclaw-main (1)`) |
| :--- | :--- | :--- | :--- |
| **Primary Language & Runtime** | Python 3.12+ (FastAPI, Uvicorn) | Python 3.11+ (AsyncIO, Mixins) | TypeScript / Node.js 22+ & Rust |
| **User Interfaces** | React Web UI + PySide6 Floating Overlay + Basic CLI | React/Ink Terminal TUI + Web Dashboard + CLI + ACP IDE Server | Vite Web Control UI + Interactive TUI + Native macOS/iOS/Android Apps |
| **Messaging & Ingress Channels** | 0 external channels (Local HTTP `/api/chat` only) | 20+ channels (Telegram, Discord, Slack, WhatsApp, Signal, Matrix, Teams, etc.) | 20+ channels (WhatsApp, Telegram, Discord, Slack, iMessage, Signal, Teams, etc.) |
| **Voice & Multimodal Support** | Base64 header inspection only (mocked) | Whisper STT for inbound voice notes + Edge/ElevenLabs/OpenAI TTS | Native audio transcription, voice note delivery, companion camera streaming |
| **Execution Sandboxes** | 1 local directory (`workspace/`) with hardcoded 9-command allowlist | 7 backends: Local OS, Docker, SSH, Singularity (HPC), Modal, Daytona, Vercel | 3 backends: In-process Node VM, QuickJS WASM sandbox, Crabbox/Docker |
| **Tool Calling Paradigm** | Rigid 2-path planner (`ACTION_REQUIRED` vs conversational prompt) | Dynamic multi-turn native LLM tool calling with argument validation | Serialized agent loop with progressive drafting and multi-tool continuations |
| **Memory Architecture** | Basic SQLite (`id`, `session_id`, `role`, `content`, `timestamp`) | SQLite WAL + FTS5 full-text search + Honcho user profile adapter | Multi-tier (`MEMORY.md`, `USER.md`, daily logs `YYYY-MM-DD.md`, SQLite) + "Dreaming" |
| **Memory Poisoning Defense** | Transient API error string purging | Sanitized prompt intake & secret scrubbing | Strict provenance tracking (`owner`, `agent`, `untrusted`) preventing untrusted writes |
| **Context Optimization** | Plain history trimming | Prompt cache planning (Anthropic/OpenAI) + micro-compaction + auto-summarization | Token budgeting + history compaction + context pruning |
| **Self-Improvement & Skills** | Empty stubs in `apps/runtime/skills/` | Autonomous self-authoring (`SKILL.md`) + background `Curator` lifecycle | Skill parser from `SKILL.md` + custodian skills |
| **Subagent Delegation** | Static in-memory agent classes | Isolated subagent task delegation (`delegate_task`) + Multi-agent Kanban boards | Multi-agent execution lanes & subagent announce protocols |
| **Scheduled Tasks** | Empty stub in `apps/runtime/workflows/` | Natural language Cron engine (`cron/scheduler.py`) + incident recovery | Built-in cron scheduler + heartbeat wakeups |
| **Model Context Protocol** | Empty stub in `extensions/mcp/` | Full MCP Client connector + MCP Server export (`mcp_serve.py`) | Full MCP Client + MCP Server implementation |
| **IDE Integration** | None | Agent Client Protocol (ACP) adapter for VS Code, JetBrains, Zed | Agent Client Protocol (ACP) support |
| **Concurrency Control** | Basic async request handling | Session DB locks & state holders | Per-session steering queues + Writer-Claim Fencing (`activeWriterRunId`) |

---

## 2. In-Depth Subsystem Analysis

### 2.1 Ingress, Gateways & Messaging Channels
- **RETEH**: Currently restricted to local single-user interactions over HTTP (`POST /api/chat`) and WebSocket. Notifications are sent only via local Windows Action Center toasts.
- **Hermes Agent**: Operates a unified long-running messaging gateway daemon (`gateway/run.py`). It simultaneously maintains connections to over 20 messaging platforms (Telegram, Discord, Slack, WhatsApp, Signal, Matrix, Teams, Lark, Feishu, etc.). Inbound voice memos are automatically passed to Whisper for transcription, and agent responses can be converted to speech.
- **OpenClaw**: Features dedicated extension bridges in `extensions/` for WhatsApp (via Baileys), Telegram (via grammY), Slack (via Bolt), Discord, Signal, and iMessage. Features include webhook debounce policies, burst message batching, and mention gating to prevent accidental invocation in busy group chats.

```mermaid
graph LR
    subgraph "RETEH"
        R_UI["Local Web UI / CLI"] --> R_API["FastAPI /api/chat"]
    end

    subgraph "Hermes Agent"
        H_GW["Gateway Daemon"] --> H_TG["Telegram"]
        H_GW --> H_DC["Discord"]
        H_GW --> H_SL["Slack"]
        H_GW --> H_WA["WhatsApp"]
        H_GW --> H_VOICE["Whisper STT / TTS"]
    end

    subgraph "OpenClaw"
        O_GW["Gateway Control Plane"] --> O_DEBOUNCE["Debounce & Mention Gate"]
        O_DEBOUNCE --> O_BRIDGES["20+ Extension Bridges"]
        O_DEBOUNCE --> O_NODES["Companion Device Nodes"]
    end
```

---

### 2.2 Execution Sandboxing & Environment Safety
- **RETEH**:
  - Sandboxing is enforced strictly by checking if paths resolve within `d:\Reteh-App\workspace`.
  - Shell command execution (`shell_tool.py`) is restricted to a **hardcoded allowlist of 9 command prefixes** (`dir`, `ls`, `echo`, `pwd`, `cd`, `git status`, `git log`, `python --version`, `pytest`). Any command outside this list (e.g. `npm`, `pip`, `docker`, `curl`, `python script.py`) is immediately rejected.
- **Hermes Agent**:
  - Decouples execution into **7 pluggable sandbox backends**: Local OS, Docker, remote SSH hosts, Singularity (for HPC/academic clusters), Modal, Daytona, and Vercel Sandbox.
  - Commands pass through an approval detection gate (`tools/approval.py`). Dangerous patterns prompt the user for interactive approval while safe commands proceed automatically. Output secrets (API tokens, keys) are stripped before entering model context.
- **OpenClaw**:
  - Implements **3-tier sandboxing**:
    1. In-process Node.js VM worker.
    2. QuickJS WebAssembly sandbox with no host file system or process spawning access.
    3. Crabbox/Docker OS containers.
  - Interactive approval prompts allow operators to review commands before execution.

---

### 2.3 Memory Systems, Indexing & Consolidation
- **RETEH**:
  - Basic SQLite database (`mj_memory.db`) with `conversations` and `messages` tables.
  - Lacks full-text search indexing, semantic embeddings, fact extraction, and long-term user profile files.
  - Features an error-filtering mechanism to prevent transient API timeout strings from corrupting chat history.
- **Hermes Agent**:
  - SQLite database running in **WAL mode with FTS5 trigram indexing**. This allows fast cross-session full-text search across thousands of past turns (`tools/session_search_tool.py`).
  - Integrates Honcho user modeling to track user preferences across separate conversations.
- **OpenClaw**:
  - Implements a **deterministic 5-tier memory hierarchy**:
    1. *Instruction Tier*: `AGENTS.md` and `SOUL.md` (agent persona and rules).
    2. *Curated Core*: `MEMORY.md` and `USER.md` (verified facts and user preferences).
    3. *Episodic Tier*: Daily Markdown logs in `memory/YYYY-MM-DD.md`.
    4. *Prospective Tier*: SQLite standing intents.
    5. *Review Tier*: `DREAMS.md` for human inspection.
  - **Autonomous "Dreaming"**: During idle hours, a background consolidation pass audits daily logs, deduplicates facts, and promotes verified insights to `MEMORY.md`.
  - **Memory Provenance**: Senders are tagged as `owner`, `agent`, or `untrusted`, preventing prompt injections from untrusted group chats or web pages from writing into core memory.

---

### 2.4 Tool Calling & Agent Execution Loops
- **RETEH**:
  - Uses a rigid two-branch pattern in `orchestrator.py`: if `plan.intent == RequestIntent.ACTION_REQUIRED`, it delegates to the coordinator agent to execute a pre-generated plan; otherwise, it sends the conversational history to the LLM.
  - Does not support recursive multi-turn tool calling where the model dynamically decides which tools to invoke sequentially based on tool results.
- **Hermes Agent**:
  - Features an autonomous multi-turn conversation loop (`agent/conversation_loop.py`). The model streams reasoning (handling `<think>` tags), emits JSON-schema tool calls, receives sanitized tool outputs, and continues reasoning until the task is complete.
  - Includes prompt caching boundary planning for Anthropic and OpenAI, and micro-compaction to strip intermediate tool outputs.
- **OpenClaw**:
  - Employs an agent steering queue with writer-claim fencing (`activeWriterRunId`).
  - Progressive text streaming with live typing indicators and reactions (`👀`, `✅`, `❌`).

---

### 2.5 Multi-Agent Orchestration & Subagent Delegation
- **RETEH**:
  - Contains 7 static agent classes in `apps/runtime/agents/` (Coordinator, Coding, Research, Browser, Vision, Memory, Notification).
  - Browser and Memory agents are currently 14-line stubs; Vision agent performs only image header parsing.
- **Hermes Agent**:
  - Dynamically spawns isolated subagents via `delegate_task`, giving them dedicated scratch workspaces and summarizing results back to the parent agent.
  - Features a multi-agent Kanban board (`tools/kanban_tools.py`) with task dependencies, blocker tracking, and review checkpoints.
- **OpenClaw**:
  - Employs isolated agent runtimes and subagent announcement protocols across concurrent execution lanes.

---

### 2.6 Autonomous Learning & Dynamic Skills
- **RETEH**:
  - `apps/runtime/skills/` is currently an empty stub.
- **Hermes Agent**:
  - Self-authoring skill system: when solving novel engineering problems, the agent creates a reusable `SKILL.md` using `skill_manager_tool.py`.
  - Includes an autonomous **Curator** (`agent/curator.py`) that runs during idle periods to audit skill usage statistics, prune unused instructions, and update the skill library.
- **OpenClaw**:
  - Standardized `SKILL.md` repository with YAML frontmatter, custodian skills, and dynamic tool schema generation.

---

### 2.7 Standardized Protocols (MCP & ACP)
- **RETEH**:
  - `apps/runtime/extensions/mcp/` is an empty stub.
- **Hermes Agent**:
  - Full **Model Context Protocol (MCP)** client support to connect to external MCP servers.
  - Full **MCP Server export** (`mcp_serve.py`), allowing external tools to invoke Hermes tools.
  - **Agent Client Protocol (ACP)** adapter (`acp_adapter/server.py`) for IDE integration (VS Code, JetBrains, Zed).
- **OpenClaw**:
  - Full MCP client and server integration.
  - ACP support for code editors.
