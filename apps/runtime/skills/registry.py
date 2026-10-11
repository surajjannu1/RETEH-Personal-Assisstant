import os
import re
import sys
import logging
from pathlib import Path
from typing import Dict, List, Optional, Any
from apps.runtime.skills.models import Skill
from apps.runtime.skills.parser import SkillParser

logger = logging.getLogger("SkillRegistry")


class SkillRegistry:
    """
    Central discovery and management registry for Agent Skills.
    Scans:
      - Builtin skills: `apps/runtime/skills/builtin/`
      - Workspace/User skills: `workspace/skills/`
    Provides matching, indexing, and LLM prompt injection.
    """

    def __init__(
        self,
        builtin_dir: Optional[Path] = None,
        workspace_dir: Optional[Path] = None
    ):
        base_dir = Path(__file__).resolve().parent
        self.builtin_dir = builtin_dir or (base_dir / "builtin")
        # Default workspace is at repo root / workspace / skills
        repo_root = base_dir.parents[2]
        self.workspace_dir = workspace_dir or (repo_root / "workspace" / "skills")
        self.agents_dir = repo_root / ".agents" / "skills"
        self._skills: Dict[str, Skill] = {}
        self.reload()

    def get_current_platform(self) -> str:
        if sys.platform.startswith("win"):
            return "windows"
        elif sys.platform.startswith("darwin"):
            return "darwin"
        return "linux"

    def reload(self) -> None:
        """Scans directories and registers all valid SKILL.md documents."""
        self._skills.clear()
        current_platform = self.get_current_platform()

        # 1. Scan Builtin Skills
        if self.builtin_dir.exists():
            for root, _, files in os.walk(self.builtin_dir):
                for f in files:
                    if f.lower() == "skill.md":
                        skill_path = Path(root) / f
                        try:
                            skill = SkillParser.parse_file(skill_path, is_builtin=True)
                            if not skill.platforms or current_platform in [p.lower() for p in skill.platforms]:
                                self._skills[skill.name.lower()] = skill
                        except Exception as e:
                            logger.error(f"Failed to load builtin skill at {skill_path}: {e}")

        # 2. Scan Workspace Skills (can override or add to builtins)
        if self.workspace_dir.exists():
            for root, _, files in os.walk(self.workspace_dir):
                for f in files:
                    if f.lower() == "skill.md":
                        skill_path = Path(root) / f
                        try:
                            skill = SkillParser.parse_file(skill_path, is_builtin=False)
                            if not skill.platforms or current_platform in [p.lower() for p in skill.platforms]:
                                self._skills[skill.name.lower()] = skill
                        except Exception as e:
                            logger.error(f"Failed to load workspace skill at {skill_path}: {e}")

        # 3. Scan .agents/skills (ecosystem skills installed via skills.sh)
        if hasattr(self, "agents_dir") and self.agents_dir.exists():
            for root, _, files in os.walk(self.agents_dir):
                for f in files:
                    if f.lower() == "skill.md":
                        skill_path = Path(root) / f
                        try:
                            skill = SkillParser.parse_file(skill_path, is_builtin=False)
                            if not skill.platforms or current_platform in [p.lower() for p in skill.platforms]:
                                self._skills[skill.name.lower()] = skill
                        except Exception as e:
                            logger.error(f"Failed to load agent ecosystem skill at {skill_path}: {e}")

        logger.info(f"SkillRegistry loaded {len(self._skills)} active skills.")

    def get(self, name: str) -> Optional[Skill]:
        """Lookup skill by name (case-insensitive)."""
        if not name:
            return None
        skill = self._skills.get(name.lower().strip())
        if not skill:
            self.reload()
            skill = self._skills.get(name.lower().strip())
        return skill

    def list_skills(self, tag: Optional[str] = None) -> List[Dict[str, Any]]:
        """Returns a list of registered skills with metadata summary."""
        self.reload()
        results = []
        for s in self._skills.values():
            if tag and tag.lower() not in [t.lower() for t in s.tags]:
                continue
            results.append({
                "name": s.name,
                "description": s.description,
                "version": s.version,
                "tags": s.tags,
                "triggers": s.triggers,
                "is_builtin": s.is_builtin
            })
        return results

    def match_skills(self, user_goal: str, top_k: int = 3) -> List[Skill]:
        """
        Calculates relevance scores for available skills against the user's goal.
        Matches against:
          - Trigger keywords/phrases (high score)
          - Tags (medium score)
          - Words in name and description (base score)
        """
        if not user_goal:
            return []

        # Check for explicit skill directive from slash commands
        explicit_match = re.search(r"\[Explicitly Activated Skill:\s*([a-zA-Z0-9_\-]+)\]", user_goal, re.IGNORECASE)
        if explicit_match:
            explicit_name = explicit_match.group(1).lower()
            if explicit_name in self._skills:
                return [self._skills[explicit_name]]

        goal_lower = user_goal.lower()
        scored: List[tuple[float, Skill]] = []

        for skill in self._skills.values():
            score = 0.0

            # 1. Exact or partial trigger match
            for trigger in skill.triggers:
                trig_clean = trigger.lower().strip()
                if trig_clean and trig_clean in goal_lower:
                    score += 5.0

            # 2. Tag match
            for tag in skill.tags:
                tag_clean = tag.lower().strip()
                if tag_clean and tag_clean in goal_lower:
                    score += 2.5

            # 3. Name in goal
            name_clean = skill.name.lower().replace("-", " ").replace("_", " ")
            if name_clean in goal_lower:
                score += 3.0

            # 4. Description overlap
            desc_words = [w for w in skill.description.lower().split() if len(w) > 4]
            overlap = sum(1 for w in desc_words if w in goal_lower)
            score += overlap * 0.5

            if score > 0.0:
                scored.append((score, skill))

        # Sort descending by score
        scored.sort(key=lambda x: x[0], reverse=True)
        return [skill for _, skill in scored[:top_k]]

    def inject_into_prompt(self, base_system_prompt: str, user_goal: str, top_k: int = 2) -> str:
        """
        Dynamically matches relevant skills and appends their structured procedures
        into the LLM system prompt.
        """
        matched = self.match_skills(user_goal, top_k=top_k)
        if not matched:
            return base_system_prompt

        skill_blocks = []
        for skill in matched:
            skill_blocks.append(skill.format_for_injection())

        injection = (
            "\n\n### Active Specialized Skills:\n"
            "The following verified operational recipes apply to the current task. "
            "Follow their recommended workflow and criteria:\n\n" +
            "\n\n---\n\n".join(skill_blocks) + "\n"
        )
        return base_system_prompt + injection


# Global Singleton Registry Instance
skill_registry = SkillRegistry()
