import os
import re
import datetime
import logging
from pathlib import Path
from typing import Dict, Any, List, Optional
from apps.runtime.agents.base import BaseAgent
from apps.runtime.memory.repository import memory_repository, MemoryRepository
from apps.runtime.tools.sandbox import tool_sandbox

logger = logging.getLogger("MemoryAgent")

class MemoryAgent(BaseAgent):
    """
    Hierarchical Memory Agent managing Curated Core Memory (MEMORY.md, USER.md),
    Episodic Daily Interaction Logs (memory/YYYY-MM-DD.md), and SQLite FTS5 trigram search.
    """

    def __init__(self, repo: MemoryRepository = None):
        self.repo = repo or memory_repository
        self.workspace_dir = tool_sandbox.workspace_path
        self._ensure_memory_store_initialized()

    @property
    def agent_name(self) -> str:
        return "memory"

    def _ensure_memory_store_initialized(self):
        """Initializes curated MEMORY.md, USER.md, and memory/ directory in workspace if not present"""
        try:
            memory_dir = self.workspace_dir / "memory"
            memory_dir.mkdir(parents=True, exist_ok=True)

            core_memory_file = self.workspace_dir / "MEMORY.md"
            if not core_memory_file.exists():
                with open(core_memory_file, "w", encoding="utf-8") as f:
                    f.write("# RETEH Curated Core Memory\n\n## User Preferences & Directives\n- Assistant Persona: RETEH\n")

            user_file = self.workspace_dir / "USER.md"
            if not user_file.exists():
                with open(user_file, "w", encoding="utf-8") as f:
                    f.write("# User Profile\n\n## Overview\n- Name: User\n- Platform: Windows Desktop\n")
        except Exception as e:
            logger.warning(f"Could not initialize memory files: {e}")

    def read_curated_memory(self) -> str:
        """Reads durable facts and directives from MEMORY.md and USER.md"""
        parts = []
        try:
            core_file = self.workspace_dir / "MEMORY.md"
            if core_file.exists():
                with open(core_file, "r", encoding="utf-8") as f:
                    content = f.read().strip()
                if content:
                    parts.append(f"### Curated Memory (MEMORY.md):\n{content}")

            user_file = self.workspace_dir / "USER.md"
            if user_file.exists():
                with open(user_file, "r", encoding="utf-8") as f:
                    content = f.read().strip()
                if content:
                    parts.append(f"### User Profile (USER.md):\n{content}")
        except Exception as e:
            logger.warning(f"Error reading curated memory files: {e}")

        return "\n\n".join(parts)

    def save_fact(self, fact: str, category: str = "General") -> bool:
        """Appends verified fact or directive to MEMORY.md"""
        try:
            core_file = self.workspace_dir / "MEMORY.md"
            clean_fact = fact.strip().lstrip("-*• ")
            entry = f"- [{category}] {clean_fact}\n"
            with open(core_file, "a", encoding="utf-8") as f:
                f.write(entry)
            return True
        except Exception as e:
            logger.warning(f"Failed to append fact to MEMORY.md: {e}")
            return False

    def append_daily_log(self, text: str) -> bool:
        """Appends an interaction summary to today's episodic log (memory/YYYY-MM-DD.md)"""
        try:
            today_str = datetime.date.today().isoformat()
            log_file = self.workspace_dir / "memory" / f"{today_str}.md"
            now_time = datetime.datetime.now().strftime("%H:%M:%S")

            header = f"# Daily Episodic Log — {today_str}\n\n" if not log_file.exists() else ""
            entry = f"{header}### [{now_time}]\n{text.strip()}\n\n"
            with open(log_file, "a", encoding="utf-8") as f:
                f.write(entry)
            return True
        except Exception as e:
            logger.warning(f"Failed to append to daily log: {e}")
            return False

    async def recall(self, query: str, limit: int = 8) -> Dict[str, Any]:
        """
        Cross-tier memory recall:
        1. FTS5 Trigram SQLite search across historical turns
        2. Keyword match in MEMORY.md
        3. Stored key-value memories in SQLite
        """
        clean_q = query.strip()
        fts_hits = await self.repo.search_messages_fts(clean_q, limit=limit)
        kv_memories = await self.repo.list_memories()

        # Filter relevant KV memories
        matched_kv = {
            k: v for k, v in kv_memories.items()
            if clean_q.lower() in k.lower() or clean_q.lower() in v.lower()
        }

        # Check MEMORY.md matches
        curated_text = self.read_curated_memory()
        matched_curated_lines = [
            line.strip() for line in curated_text.split("\n")
            if clean_q.lower() in line.lower() and line.strip().startswith("-")
        ]

        summary_parts = []
        if matched_curated_lines:
            summary_parts.append("Durable Facts:\n" + "\n".join(matched_curated_lines[:5]))
        if matched_kv:
            summary_parts.append("Key-Value Memories:\n" + "\n".join(f"• {k}: {v}" for k, v in matched_kv.items()))
        if fts_hits:
            summary_parts.append("Past Conversation Turns (FTS5):\n" + "\n".join(
                f"• [{h['role'].title()} in {h['session_id']}]: {h['snippet']}"
                for h in fts_hits[:5]
            ))

        formatted_recall = "\n\n".join(summary_parts) if summary_parts else f"No past memories found matching query '{query}'."

        return {
            "status": "success",
            "query": query,
            "recalled_context": formatted_recall,
            "fts_hits_count": len(fts_hits),
            "fts_hits": fts_hits,
            "matched_facts": matched_curated_lines,
            "matched_kv": matched_kv
        }

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        context = context or {}

        # 1. Save specific Key-Value memory
        if "key" in context and "value" in context:
            await self.repo.save_memory(key=context["key"], value=context["value"], category=context.get("category", "general"))
            self.save_fact(f"{context['key']}: {context['value']}", category=context.get("category", "General"))
            return {
                "agent": self.agent_name,
                "status": "success",
                "memory_saved": context["key"],
                "output": f"Saved memory key '{context['key']}' successfully."
            }

        # 2. Recall or Search memory
        query = context.get("query") or context.get("search")
        if not query and ("recall" in task_description.lower() or "search" in task_description.lower() or "find" in task_description.lower()):
            # Extract query from task_description
            query = re.sub(r'^(recall|search|find|lookup)\s+', '', task_description, flags=re.IGNORECASE).strip()

        if query:
            rec_res = await self.recall(query)
            return {
                "agent": self.agent_name,
                "status": "success",
                "query": query,
                "output": rec_res["recalled_context"],
                "recall_data": rec_res
            }

        # 3. Default action
        return {
            "agent": self.agent_name,
            "status": "success",
            "action": "Memory Agent evaluated context",
            "output": "Memory store active with FTS5 indexing, MEMORY.md, and daily episodic logs."
        }

# Global Singleton Memory Agent Instance
memory_agent = MemoryAgent()
