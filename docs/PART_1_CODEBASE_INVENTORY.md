# Part 1: Comprehensive Codebase Inventory & Exploration

This document provides a thorough inventory, file layout, tech stack breakdown, and component-level analysis for all three repositories:
1. **RETEH Personal Assistant** (`d:\Reteh-App`)
2. **Hermes Agent** (`d:\hermes-agent-main`)
3. **OpenClaw** (`d:\openclaw-main (1)`)

---

## 1. RETEH Personal Assistant (`d:\Reteh-App`)

### 1.1 Overview & Role
- **Target Role**: Personal AI Assistant desktop engine designed for local workflows, real-time web research, code generation, file tasks, and Windows desktop notifications.
- **Scale**: ~204 files, ~62 directories.
- **Primary Languages**: Python 3.12+ (FastAPI backend), JavaScript/JSX (React frontend), HTML/CSS (Geist design system).

### 1.2 Directory Structure
```text
d:\Reteh-App\
├── apps/
│   ├── frontend/                 # React 18 + Vite frontend
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── common/       # Header, Sidebar, CommandPaletteModal, FooterStatus, NewWorkflowModal
│   │   │   │   └── views/        # ChatView, ControlCenterView, HomeView, NotificationsCenterView, ProjectsView, SettingsView, WorkflowsView
│   │   │   │       ├── control/  # ControlIntegrations, ControlMemory, ControlModels, ControlOverview, ControlPlugins, ControlPrivacy, ControlRuntime
│   │   │   │       └── settings/ # SettingsAbout, SettingsAI, SettingsAppearance, SettingsBackup, SettingsDeveloper, SettingsGeneral, SettingsModels, SettingsNotifications, SettingsPrivacy, SettingsShortcuts, SettingsStartup, SettingsVoice
│   │   │   ├── context/          # ThemeContext (Dark/Light mode)
│   │   │   ├── services/         # api.js (Axios/fetch client for FastAPI backend)
│   │   │   ├── App.jsx, App.css, index.css, main.jsx
│   │   └── package.json, vite.config.js
│   ├── overlay/                  # Floating Desktop Widget (PySide6 / HTML)
│   │   └── index.html
│   └── runtime/                  # Core Python FastAPI Engine
│       ├── api/                  # FastAPI routers and routes
│       │   └── routes/           # chat.py, health.py, system.py, websocket.py
│       ├── core/                 # Orchestrator, Context, Planner, Event Bus
│       │   ├── context/          # context_manager.py
│       │   ├── events/           # event_bus.py
│       │   ├── orchestrator/     # orchestrator.py, lifecycle.py
│       │   └── planner/          # planner.py, plan.py, task.py
│       ├── models/               # Model Router & Providers
│       │   ├── providers/        # anthropic, google, groq, nvidia, openai, deepseek, mistral, huggingface, openrouter, custom, ollama
│       │   ├── registry.py, router.py, usage.py
│       ├── agents/               # 7-Agent Multi-Agent Engine
│       │   ├── base.py
│       │   ├── coordinator/      # agent.py (Plan execution coordinator)
│       │   ├── research/         # agent.py (DuckDuckGo, Google News RSS, Wikipedia API)
│       │   ├── coding/           # agent.py (LLM code generation & file write)
│       │   ├── browser/          # agent.py (Stub, 14 lines)
│       │   ├── vision/           # agent.py (Pillow/regex header inspector, 62 lines)
│       │   ├── memory/           # agent.py (Stub, 14 lines)
│       │   └── notification/     # agent.py (PowerShell Windows Action Center toasts)
│       ├── tools/                # Execution & Sandboxing
│       │   ├── builtin/          # file_tool.py, shell_tool.py, system_tool.py
│       │   ├── execution.py, manager.py, registry.py, sandbox.py
│       ├── permissions/          # Security & Permission Manager
│       │   ├── audit.py, manager.py, policies.py
│       ├── memory/               # SQLite Persistence Layer
│       │   ├── database.py, repository.py (mj_memory.db)
│       ├── extensions/           # Extensions & MCP (Stubs)
│       │   ├── calendar/, github/, gmail/, mcp/
│       ├── notifications/        # Channel handlers (Stub)
│       │   └── channels/
│       ├── observation/          # Result observation (Stub)
│       ├── verification/         # Post-action assertions (Stub)
│       ├── skills/               # Reusable skills (Stub)
│       ├── workflows/            # Task workflows (Stub)
│       ├── config.py, main.py
├── cli/                          # Command-line interface
│   └── mj.py
├── docs/                         # Architecture documentation
├── workspace/                    # Sandboxed workspace for generated files
├── xignore/                      # Session progress & cheat sheets
├── mj_memory.db                  # Local SQLite database
└── requirements.txt, .env.example
```

### 1.3 Key Features Implemented
- **Dynamic System Date Context**: Automatically injects live local system date and time into the context prompt.
- **Multi-Query Deep Web Search**: Auto-detects real-time queries and queries DuckDuckGo, Google News RSS, and Wikipedia in parallel with deduplication.
- **Failover Model Router**: Automatically falls back to secondary active providers if the primary provider times out or fails.
- **Native Windows Toast Notifications**: Dispatches PowerShell notification balloons directly to the Windows Action Center.
- **Geist-Themed Web UI**: Comprehensive React frontend featuring a Perplexity-style right-side sources drawer, model management modal, and control centers.

---

## 2. Hermes Agent (`d:\hermes-agent-main`)

### 2.1 Overview & Role
- **Target Role**: Autonomous, continuous, self-improving AI agent designed by Nous Research to run across varied execution environments (local machines, Docker containers, remote SSH servers, Singularity HPC clusters, cloud sandboxes) with closed-loop learning.
- **Scale**: ~17,088 files, ~1,212 directories.
- **Primary Languages**: Python 3.11+, React/Ink (TUI), TypeScript/JavaScript, Nix, Docker, Shell.

### 2.2 Directory Structure
```text
d:\hermes-agent-main\
├── 1_HOW_IT_WORKS.md
├── 2_SYSTEM_ARCHITECTURE.md
├── 3_FEATURES.md
├── 4_SECURITY_ARCHITECTURE.md
├── 5_ARCHITECTURE_DESIGN_AND_PERSISTENT_MEMORY.md
└── hermes-agent-main/
    ├── agent/                     # Core Agent Logic & Execution Loop
    │   ├── conversation_loop.py   # Multi-turn streaming execution loop
    │   ├── turn_preflight.py      # Token budget check, prompt cache, skills/memory recall
    │   ├── prompt_builder.py      # Dynamic prompt assembly (OS, git, tools, skills, notes)
    │   ├── prompt_caching.py      # Anthropic/OpenAI prompt cache boundary planning
    │   ├── context_compressor.py  # Context summarization & pruning
    │   ├── micro_compaction.py    # Intermediate tool result stripping
    │   ├── curator.py             # Autonomous background skill curator
    │   ├── credential_pool.py     # API key rotation & failover
    │   ├── memory_manager.py      # Memory manager & Honcho user profile adapter
    │   ├── think_scrubber.py      # <think>...</think> tag scrubber
    │   └── redact.py              # Secret redaction from outputs
    ├── acp_adapter/               # Agent Client Protocol server for IDEs (VS Code, JetBrains, Zed)
    ├── apps/                      # Bootstrap installer, desktop app (Electron/Tauri/Web), shared
    ├── cron/                      # Natural language cron scheduler & incident tracking
    ├── gateway/                   # Unified Messaging Gateway Daemon
    │   ├── run.py                 # Gateway server
    │   ├── authz_mixin.py         # Multi-platform authorization
    │   └── platforms/             # Platform adapters
    ├── plugins/                   # Platform plugins & extensions
    ├── tools/                     # 40+ Built-in Tools & Pluggable Sandboxes
    │   ├── environments/          # Local, Docker, SSH, Singularity, Modal, Daytona, Vercel
    │   ├── approval.py            # Dangerous command approval gating
    │   ├── file_tools.py          # Fuzzy file patcher, search, AST grep
    │   ├── terminal_tool.py       # Terminal process management
    │   ├── browser_tool.py        # CDP browser automation
    │   ├── browser_camofox.py     # Camofox anti-detection stealth browser
    │   ├── vision_tools.py        # Vision image inspection
    │   ├── image_generation_tool.py# Flux / FAL image generation
    │   ├── delegate_tool.py       # Subagent task delegation
    │   ├── kanban_tools.py        # Multi-agent Kanban board
    │   ├── mcp_tool.py            # Model Context Protocol client
    │   └── skills_tool.py         # SKILL.md creation and execution
    ├── tui_gateway/               # JSON-RPC loopback gateway for TUI
    ├── ui-tui/                    # React/Ink terminal interface
    ├── batch_runner.py            # Batch trajectory runner for evaluations
    ├── trajectory_compressor.py   # Dataset fine-tuning distillation
    ├── mini_swe_runner.py         # Mini-SWE benchmark evaluator
    ├── mcp_serve.py               # Model Context Protocol server exporter
    ├── cli.py                     # Main CLI command runner
    ├── run_agent.py               # AIAgent orchestrator entrypoint
    └── hermes_state_*.py          # SQLite WAL + FTS5 full-text persistence engine
```

### 2.3 Key Features Implemented
- **React/Ink Terminal UI**: Rich multiline console with slash commands (`/model`, `/reset`, `/doctor`), syntax highlighting, and live streaming output.
- **Omni-Channel Gateway**: Single long-running daemon driving 20+ channels (Telegram, Discord, Slack, WhatsApp, Signal, Matrix, Teams) with Whisper voice note STT and TTS synthesis.
- **7 Pluggable Sandbox Environments**: Local, Docker, SSH, Singularity (HPC), Modal, Daytona, Vercel Sandbox.
- **Fuzzy File Patcher**: Applies diffs cleanly even when line numbers have shifted.
- **Self-Improving Autonomous Learning**: Automatically creates and updates `SKILL.md` instructions, audited by a background `Curator`.
- **FTS5 Trigram SQLite Search**: Full-text cross-session memory recall.

---

## 3. OpenClaw (`d:\openclaw-main (1)`)

### 3.1 Overview & Role
- **Target Role**: High-concurrency, local-first multi-channel AI gateway and companion device control plane with zero mandatory telemetry, strict memory provenance, and multi-platform native clients.
- **Scale**: ~51,749 files, ~2,090 directories.
- **Primary Languages**: TypeScript/Node.js, Rust (crates), Swift (macOS/iOS apps), Kotlin (Android app), HTML/CSS.

### 3.2 Directory Structure
```text
d:\openclaw-main (1)\openclaw-main\
├── HOW_IT_WORKS.md
├── SYSTEM_ARCHITECTURE.md
├── FEATURES.md
├── SECURITY_ARCHITECTURE.md
├── ARCHITECTURE_AND_PERSISTENT_MEMORY.md
├── VISION.md, README.md, AGENTS.md
├── apps/                          # Native Platform Apps
│   ├── macos/                     # Native Swift menu bar app (audio, screen, hotkeys)
│   ├── ios/                       # Native Swift iOS companion app (camera, location)
│   ├── android/                   # Native Kotlin Android companion app
│   └── linux/                     # Linux desktop integration
├── crates/                        # High-Performance Rust Modules
│   └── openclaw-node-host/        # Headless execution daemon for remote servers/RPis
├── extensions/                    # 20+ Channel Bridges & Protocol Extensions
│   ├── whatsapp/                  # WhatsApp bridge (Baileys)
│   ├── telegram/                  # Telegram bridge (grammY)
│   ├── slack/                     # Slack bridge (Bolt API)
│   ├── discord/                   # Discord bridge (discord.js)
│   ├── signal/                    # Signal bridge (signal-cli)
│   ├── imessage/                  # macOS iMessage bridge
│   ├── matrix/, teams/, wechat/, line/, twitch/, feishu/
├── packages/                      # Monorepo Core Packages
├── src/                           # Gateway Core & Agent Runtime
│   ├── agents/
│   │   ├── agent-steering-queue.ts# Serialized session queues (steer, followup, collect, interrupt)
│   │   ├── admitted-run-context.ts# Writer-claim fencing (activeWriterRunId)
│   │   ├── bootstrap-budget.ts    # Token budgeting & context compaction
│   │   └── bootstrap-files.ts     # AGENTS.md, MEMORY.md, USER.md, SOUL.md assembly
│   ├── channels/
│   │   ├── inbound-debounce-policy.ts # Webhook debounce & burst message batching
│   │   └── mention-gating.ts      # Group chat trigger prevention
│   ├── context-engine/            # Dynamic context assembly & memory retrieval
│   ├── security/
│   │   ├── dm-policy-shared.ts    # DM policy (owner, allowlisted, untrusted)
│   │   └── pairing/               # Interactive device pairing approval codes
│   └── transcripts/               # Transcript streaming and SQLite persistence
├── ui/                            # Web Control UI (Vite + Lit/React + Tailwind)
├── skills/                        # Standardized SKILL.md repository
├── custodian-skills/              # Maintenance & security skills
└── openclaw.mjs                   # Main gateway entrypoint
```

### 3.3 Key Features Implemented
- **Writer Claim Fencing (`activeWriterRunId`)**: Guarantees zero race conditions or stale transcript writes in SQLite during concurrent runs.
- **Session Steering Queues**: Supports 4 queueing behaviors per session: `steer` (mid-turn injection), `followup` (next turn), `collect` (burst grouping), and `interrupt` (abort active turn).
- **Multi-Tier Memory & Background "Dreaming"**:
  - Instruction Tier (`AGENTS.md`)
  - Curated Core (`MEMORY.md`, `USER.md`)
  - Episodic Tier (`memory/YYYY-MM-DD.md`)
  - Prospective Tier (SQLite)
  - Autonomous consolidation pass during idle hours.
- **Strict Provenance & Anti-Poisoning**: Prevents facts from untrusted chat members or webpages from contaminating core memory.
- **3-Tier Sandboxed Code Mode**: Node.js worker VM, isolated QuickJS WebAssembly sandbox, and containerized Crabbox/Docker execution.
- **Companion Device Nodes**: Companion apps for macOS, iOS, Android, and headless Rust node hosts.
- **Native MCP & ACP Protocols**: Full client and server implementations.
