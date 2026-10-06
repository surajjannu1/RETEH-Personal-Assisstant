# Architecture & Benchmark Documentation Index

This directory contains the comparative architecture analysis, codebase inventory, and evolutionary roadmap across **RETEH Personal Assistant**, **Hermes Agent** (Nous Research), and **OpenClaw**.

---

## 📑 Documentation Structure

- ### [Part 1: Comprehensive Codebase Inventory & Exploration](file:///d:/Reteh-App/docs/PART_1_CODEBASE_INVENTORY.md)
  Full breakdown of all three codebases, file structures, technologies, scale, languages, and existing component implementations.

- ### [Part 2: Comprehensive Architecture Comparison](file:///d:/Reteh-App/docs/PART_2_ARCHITECTURE_COMPARISON.md)
  Multi-dimensional comparative analysis covering:
  - Ingress Surfaces & Omni-Channel Messaging
  - Execution Sandboxing & Safety (7 Backends vs QuickJS vs Hardcoded Allowlist)
  - Memory Architectures, FTS5 Indexing & Background "Dreaming"
  - Tool Calling Loops & Context Compaction
  - Multi-Agent Orchestration & Autonomous Self-Authoring Skills
  - Standardized Protocols (MCP & ACP)
  - Client Ecosystem & Companion Nodes

- ### [Part 3: RETEH Gap Analysis & Implementation Roadmap](file:///d:/Reteh-App/docs/PART_3_RETEH_GAP_ANALYSIS_AND_ROADMAP.md)
  Actionable gap analysis detailing what is missing or stubbed in RETEH, and a 4-phase prioritized implementation roadmap:
  - **Phase 1**: Core Agent Realization (Vision LLM, Playwright Browser, Multi-Turn Loop)
  - **Phase 2**: Sandboxing & Memory (Interactive Shell Approvals, Fuzzy Diff Patcher, FTS5 Search, Context Compaction)
  - **Phase 3**: Standard Protocols & Autonomous Skills (MCP Client, `SKILL.md` Registry, Curator Loop)
  - **Phase 4**: Omni-Channel Gateway & Automations (Telegram/Discord Bridges, Whisper STT + Edge-TTS Voice, APScheduler)
