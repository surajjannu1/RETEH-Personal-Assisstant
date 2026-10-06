import re
import datetime
import logging
from typing import List, Dict, Any, Optional
from apps.runtime.memory.repository import memory_repository, MemoryRepository
from apps.runtime.agents.memory.agent import memory_agent

logger = logging.getLogger("ContextManager")

DEFAULT_SYSTEM_PROMPT = """You are RETEH — an elite, intelligent personal AI assistant built for high productivity.

RESPONSE FORMATTING & VOICE INSTRUCTIONS:
1. Speak directly, warmly, and professionally to the user.
2. NEVER output internal meta-reasoning or chain-of-thought blocks (such as "Here's a thinking process...", "1. Analyze User Input...", "2. Check Context..."), and NEVER output raw database session IDs (e.g. `session_178715...`).
3. FILE SAVING & WORKSPACE: You have a real file creation and editing engine. When you or the Coding Agent generate or patch files (e.g. `hello.txt`, `fibonacci.c`), they are physically saved to disk inside the project `./workspace` directory (e.g. `workspace/hello.txt`). When the user asks where a file is saved or to view it, tell them it is physically saved in the `./workspace` folder on disk.
4. When asked to summarize activities, past work, or what was done today:
   - Provide a clean, executive, beautifully formatted bulleted breakdown grouped by topic/task.
   - Summarize key actions, code written, files created, and topics discussed in natural language.
   - Use bold sub-headings and nested bullet points.
5. Format code using triple backticks with language tags (```python, ```javascript, etc.).
6. SIMPLE & DIRECT QUESTIONS (Current Date, Time, Day, Basic Facts):
   - When asked simple, direct questions such as the current date, time, day of the week, or straightforward factual questions:
     * Provide ONLY the direct, simple answer without any preamble, headers, or explanations (e.g., "Today is Wednesday, September 30, 2026." or "It's 9:37 PM.").
     * NEVER explain where you checked the date or time.
     * NEVER list sources, confirmation bullet points, or reference websites in the text for simple questions.
     * NEVER include time-zone disclaimers or padding.
"""

class ContextManager:
    """
    Manages context assembly, micro-compaction of intermediate tool outputs,
    injection of curated MEMORY.md facts, and history budget limits.
    """

    def __init__(
        self,
        memory: MemoryRepository = None,
        system_prompt: str = DEFAULT_SYSTEM_PROMPT,
        max_active_history: int = 15,
        max_context_chars: int = 16000
    ):
        self.memory = memory or memory_repository
        self.system_prompt = system_prompt
        self.max_active_history: int = max_active_history
        self.max_context_chars: int = max_context_chars

    def compact_tool_observations(
        self,
        messages: List[Dict[str, Any]],
        keep_last_n: int = 2,
        max_tool_chars: int = 500
    ) -> List[Dict[str, Any]]:
        """
        Micro-compaction: For older turns, compresses verbose tool observation blocks
        down to concise summaries to preserve token budget.
        """
        compacted: List[Dict[str, Any]] = []
        total_msgs = len(messages)

        for idx, msg in enumerate(messages):
            content = msg.get("content", "")
            is_recent = idx >= (total_msgs - keep_last_n)

            if isinstance(content, str) and not is_recent:
                # Check for tool observation markers
                if "### Tool Observation for `" in content or "[LIVE REAL-TIME WEB SEARCH CONTEXT]:" in content:
                    lines = content.split("\n")
                    # If older and long, compact
                    if len(content) > max_tool_chars:
                        tool_header = lines[0] if lines else "Tool Result"
                        first_few = "\n".join(lines[1:4]).strip()
                        compacted_content = f"{tool_header}\n{first_few}\n[... Output compacted ({len(content)} chars) to preserve context budget ...]"
                        compacted.append({**msg, "content": compacted_content})
                        continue

            compacted.append(msg)

        return compacted

    def auto_summarize_overflow(
        self,
        messages: List[Dict[str, Any]],
        max_chars: int = 14000
    ) -> List[Dict[str, Any]]:
        """
        Summarizes oldest messages into a briefing block if conversation history exceeds budget.
        """
        total_len = sum(len(m.get("content", "")) for m in messages if isinstance(m.get("content"), str))
        if total_len <= max_chars or len(messages) <= 6:
            return messages

        # Split: keep first (system), summarize middle, keep last 4
        system_msg = messages[0] if messages and messages[0].get("role") == "system" else None
        body = messages[1:] if system_msg else messages

        if len(body) <= 4:
            return messages

        to_summarize = body[:-4]
        to_keep = body[-4:]

        summary_points = []
        for m in to_summarize:
            role = m.get("role", "user").title()
            text = str(m.get("content", ""))[:120].replace("\n", " ").strip()
            if text:
                summary_points.append(f"- **{role}**: {text}...")

        summary_block = {
            "role": "system",
            "content": f"[Previous Conversation Briefing ({len(to_summarize)} turns)]:\n" + "\n".join(summary_points[:8])
        }

        result = []
        if system_msg:
            result.append(system_msg)
        result.append(summary_block)
        result.extend(to_keep)
        return result

    async def assemble_context_async(
        self,
        session_id: str,
        new_user_message: str | None = None,
        max_messages: int | None = None
    ) -> List[Dict[str, Any]]:
        """Assembles rich context including system directives, curated MEMORY.md, and compacted history"""
        # Fetch conversation history from SQLite
        db_messages = await self.memory.get_messages(session_id, limit=50)

        history_limit = max_messages or self.max_active_history
        recent_messages = db_messages[-history_limit:] if len(db_messages) > history_limit else list(db_messages)

        # Append new user message if provided
        if new_user_message:
            recent_messages.append({"role": "user", "content": new_user_message})

        # Apply micro-compaction on older tool outputs
        recent_messages = self.compact_tool_observations(recent_messages, keep_last_n=3)

        # Retrieve global memory and curated core facts
        global_memory_context = await self.memory.get_global_cross_session_context(session_id)
        curated_facts = memory_agent.read_curated_memory()

        current_time_str = datetime.datetime.now().strftime("%A, %B %d, %Y at %I:%M:%S %p")
        system_parts = [
            self.system_prompt,
            f"[System Context: Current local system time is {current_time_str}]"
        ]

        if curated_facts:
            system_parts.append(f"\n{curated_facts}")

        if global_memory_context and "No past chat sessions found" not in global_memory_context:
            system_parts.append(f"\n{global_memory_context}")

        system_content = "\n\n".join(system_parts)

        # Dynamically inject matched skills if applicable to the user query
        if new_user_message:
            try:
                from apps.runtime.skills.registry import skill_registry
                system_content = skill_registry.inject_into_prompt(system_content, new_user_message, top_k=2)
            except Exception as e:
                logger.warning(f"Failed to inject skills into context prompt: {e}")

        context = [{"role": "system", "content": system_content}]
        context.extend(recent_messages)

        # Apply auto-summarization if total context overflow occurs
        context = self.auto_summarize_overflow(context, max_chars=self.max_context_chars)

        return context

    def record_assistant_response(self, session_id: str, content: str, metadata: Dict[str, Any] | None = None):
        pass  # MemoryRepository handles persistent saving in Orchestrator

# Global Singleton Context Manager
context_manager = ContextManager()
