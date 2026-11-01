import re
import json
import time
import logging
import sqlite3
from pathlib import Path
from typing import List, Dict, Any, Optional
from apps.runtime.config import settings

logger = logging.getLogger("FactExtractor")

# Curated regex rules for zero-latency, high-precision fact and preference extraction
EXTRACTION_PATTERNS = [
    # 1. Identity & Profile
    (r'(?i)(?:my name is|i am called|call me|you can call me)\s+([A-Za-z0-9_\-\s]{2,40})', "User Name", "Profile"),
    (r'(?i)(?:i am a|i work as a|my role is|i\'m a)\s+([A-Za-z0-9_\-\s]{3,50})(?=\.|\n|,|$)', "User Role", "Profile"),
    (r'(?i)(?:i live in|i am based in|i am from|my timezone is)\s+([A-Za-z0-9_\-\s,]{2,50})(?=\.|\n|$)', "User Location", "Profile"),
    (r'(?i)(?:my github (?:username|handle|id) is|find me on github as)\s+([A-Za-z0-9_\-]{2,40})', "GitHub Handle", "Profile"),

    # 2. Tech Stack & Coding Preferences
    (r'(?i)(?:i prefer|i always use|my favorite|i prefer to use)\s+([^!?\n]+?)(?=\.\s+|\.$|!|\?|\n|$)', "User Preference", "Preference"),
    (r'(?i)(?:my tech stack is|i work with|my primary stack is)\s+([^!?\n]+?)(?=\.\s+|\.$|!|\?|\n|$)', "Primary Tech Stack", "Preference"),
    (r'(?i)(?:i code in|my main language is|i write code in)\s+([^!?\n]+?)(?=\.\s+|\.$|!|\?|\n|$)', "Primary Language", "Preference"),
    (r'(?i)(?:i prefer dark mode|always use dark theme|my theme preference is)\s*([^!?\n]*)', "Theme Preference", "Preference"),

    # 3. Negative Preferences & Constraints (Rules)
    (r'(?i)(?:don\'t use|never use|do not use|avoid using|i hate)\s+([^!?\n]+?)(?=\.\s+|\.$|!|\?|\n|$)', "Negative Preference", "Rule"),
    (r'(?i)(?:always format|never format|keep responses|be concise|detailed answers)\s*([^!?\n]*)', "Assistant Behavior", "Rule"),

    # 4. Project & Domain Context
    (r'(?i)(?:i am building|we are building|my current project is|working on a project called)\s+([^!?\n]+?)(?=\.\s+|\.$|!|\?|\n|$)', "Current Project", "Context"),
    (r'(?i)(?:our database is|we use database|my database of choice is)\s+([^!?\n]+?)(?=\.\s+|\.$|!|\?|\n|$)', "Database Architecture", "Context"),
]

EPHEMERAL_WORDS = {
    "hello", "hi", "hey", "thanks", "thank you", "ok", "okay", "yes", "no",
    "test", "something", "bye", "goodbye", "cool", "great", "nice", "fine",
    "please", "help", "sure", "why", "how", "what", "where", "when"
}

class FactExtractor:
    """
    Intelligent Fact & Preference Extraction Engine.
    Analyzes user conversation turns using rule-based heuristics and optional LLM reflection
    to extract durable user preferences and facts.
    """

    def __init__(self, db_path: Optional[Path | str] = None):
        if db_path is None:
            self.db_path = Path(settings.base_dir / "mj_memory.db")
        else:
            self.db_path = Path(db_path)

    def is_worth_extracting(self, text: str) -> bool:
        """Determines if the text contains substantive content worth analyzing for facts."""
        if not text or len(text.strip()) < 8:
            return False
        clean = text.strip().lower()
        if clean in EPHEMERAL_WORDS:
            return False
        # Catch short conversational courtesies
        if any(clean.startswith(w) for w in ["thanks", "thank you", "hello", "hey", "goodbye", "good morning", "good evening"]) and len(clean.split()) <= 4:
            return False
        # If it's purely a single command or greeting
        if clean.startswith("/") and len(clean.split()) <= 2:
            return False
        return True

    def extract_from_patterns_sync(self, text: str) -> List[Dict[str, str]]:
        """Fast regex heuristic extraction for personal identity, tech stack, preferences, and rules."""
        if not self.is_worth_extracting(text):
            return []

        extracted = []
        for pat, key_prefix, category in EXTRACTION_PATTERNS:
            for match in re.finditer(pat, text):
                raw_val = match.group(1).strip() if match.groups() else match.group(0).strip()
                val = re.sub(r'^[,\s\-\:]+', '', raw_val).strip()

                if len(val) < 2 or len(val) > 160:
                    continue
                if val.lower() in EPHEMERAL_WORDS:
                    continue

                # Clean key formatting
                if key_prefix == "User Preference" or key_prefix == "Negative Preference":
                    key = f"{key_prefix}: {val[:35]}"
                else:
                    key = key_prefix

                extracted.append({
                    "key": key,
                    "value": val,
                    "category": category
                })

        return extracted

    async def extract_from_llm_async(self, user_msg: str, assistant_msg: str = "") -> List[Dict[str, str]]:
        """
        Uses the ModelRouter to perform reflection on the conversation turn and
        extract nuanced durable facts and preferences that regex patterns cannot catch.
        """
        try:
            from apps.runtime.core.router.model_router import model_router
        except ImportError:
            return []

        prompt = (
            "You are RETEH's Autonomous Memory Extraction Daemon.\n"
            "Analyze this user conversation turn and extract any PERMANENT facts, preferences, tech stacks, or rules about the USER.\n"
            "Do NOT extract ephemeral tasks, questions, or temporary code bug details.\n"
            "If no durable facts exist, return exactly: []\n\n"
            f"User says:\n\"\"\"{user_msg}\"\"\"\n"
        )
        if assistant_msg:
            prompt += f"\nAssistant responded:\n\"\"\"{assistant_msg[:300]}\"\"\"\n"

        prompt += (
            "\nReturn ONLY a valid JSON list of objects with fields: 'key', 'value', 'category'.\n"
            "Category must be one of: 'Preference', 'Profile', 'Rule', 'Context'.\n"
            "Example format: [{\"key\": \"Preferred Framework\", \"value\": \"React with Vite\", \"category\": \"Preference\"}]\n"
            "JSON:"
        )

        try:
            resp = await model_router.route_chat(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.0,
                max_tokens=256
            )
            content = resp.content.strip()
            # Clean markdown codeblocks if returned
            if "```json" in content:
                content = content.split("```json", 1)[1].split("```", 1)[0].strip()
            elif "```" in content:
                content = content.split("```", 1)[1].split("```", 1)[0].strip()

            parsed = json.loads(content)
            if isinstance(parsed, list):
                valid_items = []
                for item in parsed:
                    if isinstance(item, dict) and item.get("key") and item.get("value"):
                        cat = item.get("category", "Preference")
                        if cat not in ["Preference", "Profile", "Rule", "Context"]:
                            cat = "Preference"
                        valid_items.append({
                            "key": str(item["key"]).strip()[:60],
                            "value": str(item["value"]).strip()[:200],
                            "category": cat
                        })
                return valid_items
        except Exception as e:
            logger.debug(f"LLM fact extraction skipped or failed: {e}")

        return []

    def commit_facts_sync(self, facts: List[Dict[str, str]]) -> List[Dict[str, Any]]:
        """
        Commits extracted facts into the SQLite memories table, updating existing keys
        and returning the newly created or updated entries.
        """
        if not facts or not self.db_path.exists():
            return []

        now = time.time()
        committed = []

        with sqlite3.connect(str(self.db_path)) as conn:
            for f in facts:
                key = f.get("key", "").strip()
                val = f.get("value", "").strip()
                cat = f.get("category", "Preference").strip()
                if not key or not val:
                    continue

                # Check if exact key and value already exist to prevent redundant updates
                cursor = conn.execute("SELECT value FROM memories WHERE key = ?", (key,))
                row = cursor.fetchone()

                if row and row[0].strip().lower() == val.lower():
                    # Same value already stored; no-op
                    continue

                conn.execute(
                    "INSERT INTO memories (key, value, category, created_at, updated_at) "
                    "VALUES (?, ?, ?, ?, ?) "
                    "ON CONFLICT(key) DO UPDATE SET value=?, category=?, updated_at=?",
                    (key, val, cat, now, now, val, cat, now)
                )
                committed.append({"key": key, "value": val, "category": cat, "updated_at": now})

            conn.commit()

        if committed:
            logger.info(f"Committed {len(committed)} new/updated memory facts to SQLite.")
            self.sync_curated_memory_file_sync(committed)

        return committed

    def sync_curated_memory_file_sync(self, new_facts: List[Dict[str, Any]]) -> None:
        """
        Appends durable preferences and profile facts to workspace/MEMORY.md
        so they are automatically injected into the system prompt context.
        """
        try:
            ws_dir = settings.workspace_dir
            mem_file = ws_dir / "MEMORY.md"
            lines_to_add = []
            for f in new_facts:
                lines_to_add.append(f"- **{f['key']}**: {f['value']} *(Category: {f['category']})*")

            if lines_to_add:
                mode = "a" if mem_file.exists() else "w"
                with open(mem_file, mode, encoding="utf-8") as f:
                    if mode == "w":
                        f.write("# Persistent User Memory & Directives\n\n")
                    f.write("\n" + "\n".join(lines_to_add) + "\n")
        except Exception as e:
            logger.warning(f"Could not sync facts to MEMORY.md: {e}")

# Global singleton
fact_extractor = FactExtractor()
