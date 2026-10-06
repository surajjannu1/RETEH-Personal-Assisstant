---
name: skill-creator
description: Author, refine, validate, and persist standard SKILL.md operational recipes.
version: 1.0.0
author: RETEH Agent
tags: [meta, skill, learn, self-improve, authoring]
triggers: ["create skill", "learn workflow", "remember how to", "new skill", "save recipe"]
required_tools: [skill.create, skill.update, skill.view, skill.list]
platforms: [windows, linux, darwin]
---

# Skill Creator Skill

## When to Use
Use this skill when you solve a novel or complex task, or when the user asks you to remember a multi-step routine for future reuse.

## Procedure
1. **Scope the Capability**:
   - Determine a concise name (kebab-case, e.g., `docker-compose-deploy`, `api-scraper`).
   - Write a clear, punchy single-sentence description (< 80 characters).
2. **Define Triggers & Tags**:
   - Pick natural language keywords and synonyms that should invoke this skill.
3. **Structure Instructions**:
   - Include `# <Name> Skill`
   - `## When to Use`
   - `## Prerequisites`
   - `## Procedure` (ordered checklist)
   - `## Verification` (how to verify it succeeded)
4. **Persist & Reload**:
   - Call `skill.create` or `skill.update`.
   - The registry automatically detects the new skill and indexes it for future turns.
