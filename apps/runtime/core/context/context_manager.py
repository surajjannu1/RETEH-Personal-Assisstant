from typing import List, Dict, Any
from apps.runtime.memory.repository import memory_repository, MemoryRepository

DEFAULT_SYSTEM_PROMPT = """You are RETEH — an elite, intelligent personal AI assistant built for high productivity.

RESPONSE FORMATTING & VOICE INSTRUCTIONS:
1. Speak directly, warmly, and professionally to the user.
2. NEVER output internal meta-reasoning or chain-of-thought blocks (such as "Here's a thinking process...", "1. Analyze User Input...", "2. Check Context..."), and NEVER output raw database session IDs (e.g. `session_178715...`).
3. FILE SAVING & WORKSPACE: You have a real file creation engine. When you or the Coding Agent generate files (e.g. `hello.txt`, `fibonacci.c`), they are physically saved to disk inside the project `./workspace` directory (e.g. `workspace/hello.txt`). When the user asks where a file is saved or to view it, tell them it is physically saved in the `./workspace` folder on disk.
4. When asked to summarize activities, past work, or what was done today:
   - Provide a clean, executive, beautifully formatted bulleted breakdown grouped by topic/task (similar to ChatGPT's clean summaries).
   - Summarize key actions, code written, files created, and topics discussed in natural language.
   - Use bold sub-headings and nested bullet points.
5. Format code using triple backticks with language tags (```python, ```javascript, etc.).
"""

class ContextManager:
    """Manages context assembly by retrieving persistent SQLite memory history and assembling system context"""

    def __init__(self, memory: MemoryRepository = None, system_prompt: str = DEFAULT_SYSTEM_PROMPT):
        self.memory = memory or memory_repository
        self.system_prompt = system_prompt
        self.max_active_history: int = 15  # Keep recent history in context

    async def assemble_context_async(
        self,
        session_id: str,
        new_user_message: str | None = None,
        max_messages: int | None = None
    ) -> List[Dict[str, str]]:
        # Fetch full conversation history for current session from SQLite
        db_messages = await self.memory.get_messages(session_id, limit=50)

        history_limit = max_messages or self.max_active_history
        recent_messages = db_messages[-history_limit:] if len(db_messages) > history_limit else db_messages

        # Add new user message if provided and not already present
        if new_user_message:
            recent_messages.append({"role": "user", "content": new_user_message})

        # Retrieve cross-session persistent memory across all sessions
        global_memory_context = await self.memory.get_global_cross_session_context(session_id)

        system_content = f"{self.system_prompt}\n\n{global_memory_context}"

        context = [{"role": "system", "content": system_content}]
        context.extend(recent_messages)
        return context

    def record_assistant_response(self, session_id: str, content: str, metadata: Dict[str, Any] | None = None):
        pass  # MemoryRepository handles persistent saving in Orchestrator

# Global Singleton Context Manager
context_manager = ContextManager()
