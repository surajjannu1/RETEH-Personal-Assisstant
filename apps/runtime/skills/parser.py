import re
import yaml
from pathlib import Path
from typing import Tuple, Dict, Any, Optional
from apps.runtime.skills.models import Skill


class SkillParser:
    """
    Parses and serializes SKILL.md documents with YAML frontmatter.
    Format:
    ---
    name: my-skill
    description: A brief summary of the skill.
    version: 1.0.0
    tags: [dev, code]
    triggers: ["write code", "fix bug"]
    required_tools: ["file.write", "file.read"]
    platforms: [windows, linux, darwin]
    ---
    # Markdown procedure and instructions...
    """

    FRONTMATTER_PATTERN = re.compile(r"^---\s*\r?\n(.*?)\r?\n---\s*\r?\n(.*)$", re.DOTALL)

    @classmethod
    def parse_text(cls, text: str, file_path: Optional[str] = None, is_builtin: bool = False) -> Skill:
        """Parses raw SKILL.md string content into a Skill instance."""
        match = cls.FRONTMATTER_PATTERN.match(text.strip())
        if not match:
            # Fallback if no frontmatter delimiters: infer basic metadata from headers
            first_line = text.strip().split("\n")[0].lstrip("#").strip()
            name = Path(file_path).parent.name if file_path else (first_line or "unnamed-skill")
            return Skill(
                name=name,
                description=first_line or "Custom agent skill",
                content=text.strip(),
                file_path=file_path,
                is_builtin=is_builtin
            )

        raw_fm, body = match.groups()
        try:
            metadata: Dict[str, Any] = yaml.safe_load(raw_fm) or {}
        except Exception as e:
            metadata = {"name": "invalid-skill", "description": f"Failed to parse frontmatter: {e}"}

        # Normalize fields
        name = str(metadata.get("name") or (Path(file_path).parent.name if file_path else "unnamed-skill"))
        description = str(metadata.get("description") or "").strip()
        version = str(metadata.get("version") or "1.0.0")
        author = str(metadata.get("author") or "RETEH Agent")
        
        tags = metadata.get("tags") or []
        if isinstance(tags, str):
            tags = [t.strip() for t in tags.split(",") if t.strip()]

        triggers = metadata.get("triggers") or []
        if isinstance(triggers, str):
            triggers = [t.strip() for t in triggers.split(",") if t.strip()]

        required_tools = metadata.get("required_tools") or []
        if isinstance(required_tools, str):
            required_tools = [t.strip() for t in required_tools.split(",") if t.strip()]

        platforms = metadata.get("platforms") or ["windows", "linux", "darwin"]
        if isinstance(platforms, str):
            platforms = [p.strip() for p in platforms.split(",") if p.strip()]

        return Skill(
            name=name,
            description=description,
            version=version,
            author=author,
            tags=tags,
            triggers=triggers,
            required_tools=required_tools,
            platforms=platforms,
            content=body.strip(),
            file_path=file_path,
            is_builtin=is_builtin
        )

    @classmethod
    def parse_file(cls, path: Path, is_builtin: bool = False) -> Skill:
        """Reads and parses a SKILL.md file from disk."""
        text = path.read_text(encoding="utf-8", errors="replace")
        return cls.parse_text(text, file_path=str(path), is_builtin=is_builtin)

    @classmethod
    def serialize(cls, skill: Skill) -> str:
        """Serializes a Skill object back into a standard SKILL.md document."""
        metadata = {
            "name": skill.name,
            "description": skill.description,
            "version": skill.version,
            "author": skill.author,
            "tags": skill.tags,
            "triggers": skill.triggers,
            "required_tools": skill.required_tools,
            "platforms": skill.platforms
        }
        yaml_fm = yaml.safe_dump(metadata, sort_keys=False, allow_unicode=True).strip()
        return f"---\n{yaml_fm}\n---\n\n{skill.content.strip()}\n"
