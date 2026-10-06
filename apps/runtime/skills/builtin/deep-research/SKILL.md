---
name: deep-research
description: Multi-source web search, fact cross-referencing, and synthesized knowledge report.
version: 1.0.0
author: RETEH Agent
tags: [research, search, web, investigation, fact-check]
triggers: ["research", "search online", "look up", "find information", "latest news", "investigate"]
required_tools: [research.search, browser.navigate, browser.extract]
platforms: [windows, linux, darwin]
---

# Deep Research Skill

## When to Use
Use this skill when answering complex questions that require real-time external data, verifying facts, or compiling technical summaries.

## Procedure
1. **Query Formulation**:
   - Deconstruct the user query into distinct targeted keyword searches.
   - Use `research.search` across news, encyclopedia, and web sources.
2. **Deep Inspection**:
   - When a search result points to a crucial authoritative URL, navigate to it using `browser.navigate` to extract the full context.
3. **Cross-Referencing**:
   - Compare statements across multiple sources. Never rely solely on a single unverified blog or forum.
4. **Structured Synthesis**:
   - Group findings by theme.
   - Cite source URLs and date of publication where relevant.
