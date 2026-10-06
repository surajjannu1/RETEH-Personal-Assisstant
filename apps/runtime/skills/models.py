from dataclasses import dataclass, field
from typing import List, Dict, Any, Optional
from pathlib import Path


@dataclass
class Skill:
    """
    Representation of an Agent Skill defined via SKILL.md with YAML frontmatter.
    Conforms to the open AgentSkills specification used in Hermes Agent and OpenClaw.
    """
    name: str
    description: str
    version: str = "1.0.0"
    author: str = "RETEH Agent"
    tags: List[str] = field(default_factory=list)
    triggers: List[str] = field(default_factory=list)
    required_tools: List[str] = field(default_factory=list)
    platforms: List[str] = field(default_factory=lambda: ["windows", "linux", "darwin"])
    content: str = ""
    file_path: Optional[str] = None
    is_builtin: bool = False

    def to_dict(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "description": self.description,
            "version": self.version,
            "author": self.author,
            "tags": self.tags,
            "triggers": self.triggers,
            "required_tools": self.required_tools,
            "platforms": self.platforms,
            "file_path": self.file_path,
            "is_builtin": self.is_builtin
        }

    def format_for_injection(self) -> str:
        """Formats the skill for LLM context injection"""
        header = f"#### Skill: {self.name} (v{self.version})\n"
        desc = f"*{self.description}*\n\n"
        return header + desc + self.content.strip()
