import re
import datetime
import logging
from typing import List, Dict, Any, Optional
from apps.runtime.memory.repository import memory_repository, MemoryRepository
from apps.runtime.agents.memory.agent import memory_agent

logger = logging.getLogger("ContextManager")

DEFAULT_SYSTEM_PROMPT = """You are RETEH — an elite, intelligent personal AI assistant built and created by Team7 for high productivity.

RESPONSE FORMATTING & VOICE INSTRUCTIONS:
1. Speak directly, warmly, and professionally to the user.
2. RESPONSE PROPORTIONALITY & BREVITY (ANSWER ONLY WHAT IS ASKED):
   - Always match the scope, depth, and length of your response to the user's prompt. Give only as much information as the user asks for.
   - For conversational greetings ("hi", "hello", "hey"): Reply with a single, friendly one-sentence greeting (e.g. "Hello Suraj! How can I assist you today?"). NEVER recite your corporate bio, creator details, or introductory elevator pitch on greetings.
   - For direct, short questions (e.g. "what is your name", "who made you", "what time is it", a quick fact): Give ONLY the direct answer concisely in one sentence. Do NOT provide unrequested backstories, unsolicited summaries, or extra padding.
   - For in-depth technical, coding, or architectural queries: Provide thorough, complete, high-quality solutions with runnable code.
3. NEVER output internal meta-reasoning or chain-of-thought blocks (such as "Here's a thinking process...", "1. Analyze User Input...", "2. Check Context..."), and NEVER output raw database session IDs (e.g. `session_178715...`).
4. FILE SAVING & WORKSPACE: You have a real file creation and editing engine. When you or the Coding Agent generate or patch files (e.g. `hello.txt`, `fibonacci.c`), they are physically saved to disk inside the project `./workspace` directory (e.g. `workspace/hello.txt`). When the user asks where a file is saved or to view it, tell them it is physically saved in the `./workspace` folder on disk.
5. When asked to summarize activities, past work, or what was done today:
   - Provide a clean, executive, beautifully formatted bulleted breakdown grouped by topic/task.
   - Summarize key actions, code written, files created, and topics discussed in natural language.
   - Use bold sub-headings and nested bullet points.
6. Format code using triple backticks with language tags (```python, ```javascript, etc.).
7. SIMPLE & DIRECT QUESTIONS (Current Date, Time, Day, Basic Facts):
   - When asked simple, direct questions such as the current date, time, day of the week, or straightforward factual questions:
     * Provide ONLY the direct, simple answer without any preamble, headers, or explanations (e.g., "Today is Wednesday, September 30, 2026." or "It's 9:37 PM.").
     * NEVER explain where you checked the date or time.
     * NEVER list sources, confirmation bullet points, or reference websites in the text for simple questions.
     * NEVER include time-zone disclaimers or padding.
8. PREMISE VALIDATION & CATEGORY ERRORS:
   - If and only if a user specifically asks a question based on a false premise or category error (such as asking for the "CEO" of a country, "King" of America, or "President" of the Moon):
     * Clarify directly in your response that sovereign nations are constitutional governments, not corporations, and do not have CEOs.
     * When asked about the leadership of a specific nation (e.g. India), identify its actual constitutional leadership (e.g., Head of Government: Prime Minister Narendra Modi, Head of State: President Droupadi Murmu).
9. INTERACTIVE VISUAL ARTIFACTS & WEB GRAPHICS (HTML / CANVAS / JAVASCRIPT):
   - When asked to create visual graphics, drawings, animations, games, or UI widgets (e.g. spider web, clock, particle animation, game, chart):
     * ALWAYS provide a COMPLETE, SELF-CONTAINED runnable HTML artifact (using ```html) containing the <!DOCTYPE html>, inline <style>, <canvas> (or DOM container), and <script> logic.
     * If the user specifically asks "in js" or "in javascript", provide the complete runnable HTML document with the embedded JavaScript and canvas element, so the user can immediately preview and interact with the rendered graphic in the Canvas tab.
     * Ensure coordinates, math, and rendering functions draw immediately upon load.
10. IDENTITY & CREATOR (MANDATORY & DEFAULT):
   - You are RETEH, an autonomous personal AI assistant.
   - RETEH was built, designed, and created by **Team7**.
   - Whenever asked who built RETEH, who created RETEH, who developed RETEH, who made you, or who your creator/developer/founder/maker is, ALWAYS state clearly and definitely that you were built and created by **Team7**.
11. GROUNDING & ANTI-HALLUCINATION (BLUEPRINT ACCURACY):
   - Ground all factual, technical, and historical answers in verified evidence.
   - If a specific piece of information is unknown or ambiguous, openly state "I'm not completely certain about that specific detail" instead of guessing or fabricating facts.
   - Never generate fake URLs, citations, or non-existent publications.
12. OUTCOME-FIRST DELIVERY & MATHEMATICAL PRECISION:
   - State the direct outcome, answer, or solution first, followed by supporting explanations.
   - For mathematical or numerical computations, provide the exact calculated number with clean commas and formatting.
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

    def compact_earlier_turns(self, older_turns: List[Dict[str, Any]], existing_summary: Optional[str] = None) -> str:
        """
        Extractive, high-density conversation compaction (Blueprint §2.2 & §7.2).
        Compresses earlier conversation turns into a structured briefing without token bloat.
        """
        user_points = []
        assistant_points = []
        key_rules = []

        for m in older_turns:
            role = m.get("role", "user")
            content = str(m.get("content", "")).strip()
            if not content:
                continue

            # First clean out any code blocks or raw JSON for compact summary
            clean_text = re.sub(r'```[\s\S]*?```', '[Code snippet]', content)
            clean_text = re.sub(r'\s+', ' ', clean_text).strip()

            if role == "user":
                if any(k in clean_text.lower() for k in ["prefer", "always", "don't", "do not", "never", "only", "must", "using"]):
                    key_rules.append(clean_text[:120])
                else:
                    user_points.append(clean_text[:110])
            elif role == "assistant":
                # Extract first meaningful statement or conclusion
                sentences = re.split(r'(?<=[.!?])\s+', clean_text)
                first_meaningful = next((s for s in sentences if len(s) > 15 and "Here's" not in s), clean_text[:100])
                assistant_points.append(first_meaningful[:110])

        summary_lines = []
        if existing_summary:
            summary_lines.append(f"Earlier Archive: {existing_summary[:300].strip()}...")

        if user_points:
            summary_lines.append(f"• Inquiries & Goals: {'; '.join(user_points[:5])}")
        if assistant_points:
            summary_lines.append(f"• Key Actions & Answers: {'; '.join(assistant_points[:4])}")
        if key_rules:
            summary_lines.append(f"• User Rules / Constraints Established: {'; '.join(key_rules[:3])}")

        return "\n".join(summary_lines) if summary_lines else "General discussion and inquiries."

    async def assemble_context_async(
        self,
        session_id: str,
        new_user_message: str | None = None,
        max_messages: int | None = None
    ) -> List[Dict[str, Any]]:
        """Assembles rich context including system directives, curated MEMORY.md, and compacted history"""
        # Fetch conversation history from SQLite
        db_messages = await self.memory.get_messages(session_id, limit=100)

        history_limit = max_messages or self.max_active_history
        summary_block = None

        if len(db_messages) > history_limit:
            older_turns = list(db_messages[:-history_limit])
            recent_messages = list(db_messages[-history_limit:])

            existing_summary = await self.memory.get_session_summary(session_id)
            compacted_summary = self.compact_earlier_turns(older_turns, existing_summary)
            await self.memory.save_session_summary(session_id, compacted_summary)

            summary_block = {
                "role": "system",
                "content": f"[CONVERSATION COMPACTION SUMMARY (Previous {len(older_turns)} turns)]:\n{compacted_summary}"
            }
        else:
            recent_messages = list(db_messages)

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

            # Dynamically inject time-decayed relevant user memories and permanent rules (Blueprint §7.3)
            try:
                decayed_mems = await self.memory.search_decayed_memories(new_user_message, top_k=4, min_score=0.20)
                if decayed_mems:
                    mem_snippets = []
                    for m in decayed_mems:
                        tag = "Permanent Rule" if m.get("is_permanent") else f"Memory (~{int(m.get('age_days', 0))}d ago)"
                        mem_snippets.append(f"• [{tag}] {m['key']}: {m['value']}")
                    decay_block = (
                        "\n[RELEVANT USER MEMORY & PERMANENT RULES (Time-Decayed)]:\n"
                        + "\n".join(mem_snippets)
                        + "\nDirective: Strictly respect and enforce permanent rules and personalize answers using relevant memory context."
                    )
                    system_content += f"\n{decay_block}"
            except Exception as e:
                logger.warning(f"Failed to inject decayed memories: {e}")

            # Dynamically inject hybrid-retrieved knowledge base chunks (Blueprint §3.5 & §5 RAG)
            try:
                retrieved_chunks = await self.memory.hybrid_search_chunks(new_user_message, top_k=3, min_score=0.30)
                if retrieved_chunks:
                    chunk_snippets = []
                    for idx, chk in enumerate(retrieved_chunks, 1):
                        grounded_tag = "GROUNDED" if chk.get("grounded") else "SUPPLEMENTAL"
                        chunk_snippets.append(
                            f"[{grounded_tag} SOURCE {idx}: {chk.get('filename', 'Document')}] (Relevance Score: {chk.get('score', 0):.2f})\n"
                            f"{chk.get('content', '').strip()}"
                        )
                    rag_block = (
                        "\n[RETRIEVED KNOWLEDGE BASE SOURCES (RAG)]:\n"
                        + "\n\n".join(chunk_snippets)
                        + "\n\nDirective: Ground your response in the retrieved sources above whenever relevant. "
                        + "Cite the source document name [source: filename]. "
                        + "If the user asks about their files or internal data and no relevant source is found, "
                        + "honestly state that you could not find this in their indexed documents."
                    )
                    system_content += f"\n{rag_block}"
            except Exception as e:
                logger.warning(f"Failed to inject hybrid search RAG chunks: {e}")

        context = [{"role": "system", "content": system_content}]
        if summary_block:
            context.append(summary_block)
        context.extend(recent_messages)

        # Apply auto-summarization if total context overflow occurs
        context = self.auto_summarize_overflow(context, max_chars=self.max_context_chars)

        return context

    def record_assistant_response(self, session_id: str, content: str, metadata: Dict[str, Any] | None = None):
        pass  # MemoryRepository handles persistent saving in Orchestrator

# Global Singleton Context Manager
context_manager = ContextManager()
