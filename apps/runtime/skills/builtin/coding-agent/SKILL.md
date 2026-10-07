---
name: coding-agent
description: Systematic code investigation, surgical diff patching, and regression verification.
version: 1.0.0
author: RETEH Agent
tags: [code, development, debug, patch, refactor]
triggers: ["code", "bug", "fix", "implement", "patch", "refactor", "test", "function"]
required_tools: [file.read, file.patch, file.write, shell.execute]
platforms: [windows, linux, darwin]
---

# Coding Agent Skill

## When to Use
Use this skill whenever tasked with writing, debugging, refactoring, or testing code in a project repository.

## Procedure
1. **Analyze First**:
   - Locate and read the relevant source files before making any modifications.
   - Trace imports and call sites to avoid unintended side effects.
2. **Surgical Edits**:
   - Prefer `file.patch` with targeted unified diffs or find-and-replace rather than completely overwriting files with `file.write`.
   - Preserve existing style, docstrings, and comments.
3. **Verification**:
   - Run existing unit tests or write focused tests to prove the fix or feature works as intended.
   - Use `shell.execute` safely to run tests (e.g., `pytest <test_file>`).
4. **Cleanliness**:
   - Ensure no temporary files or stray debug statements remain.
