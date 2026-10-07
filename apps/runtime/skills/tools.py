import re
from pathlib import Path
from typing import Dict, Any, List, Optional
from apps.runtime.skills.models import Skill
from apps.runtime.skills.parser import SkillParser
from apps.runtime.skills.registry import skill_registry


class SkillTools:
    """
    Builtin tools allowing the agent to inspect, author, and refine skills dynamically.
    """

    @staticmethod
    def list_skills(tag: Optional[str] = None) -> Dict[str, Any]:
        """List available skills with metadata."""
        skills = skill_registry.list_skills(tag=tag)
        return {
            "total": len(skills),
            "skills": skills
        }

    @staticmethod
    def view_skill(name: str) -> Dict[str, Any]:
        """View complete instructions and metadata for a skill."""
        skill = skill_registry.get(name)
        if not skill:
            return {"error": f"Skill '{name}' not found."}
        return {
            "name": skill.name,
            "description": skill.description,
            "version": skill.version,
            "author": skill.author,
            "tags": skill.tags,
            "triggers": skill.triggers,
            "required_tools": skill.required_tools,
            "platforms": skill.platforms,
            "is_builtin": skill.is_builtin,
            "file_path": skill.file_path,
            "content": skill.content
        }

    @staticmethod
    def create_skill(
        name: str,
        description: str,
        procedure: Any,
        tags: Optional[List[str]] = None,
        triggers: Optional[List[str]] = None,
        required_tools: Optional[List[str]] = None,
        platforms: Optional[List[str]] = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Authors a new SKILL.md document into workspace/skills/<name>/SKILL.md.
        """
        # Clean name
        clean_name = re.sub(r"[^a-zA-Z0-9_\-]", "", name.strip().lower().replace(" ", "-"))
        if not clean_name:
            return {"error": "Invalid skill name. Use letters, numbers, hyphens or underscores."}

        target_dir = skill_registry.workspace_dir / clean_name
        target_dir.mkdir(parents=True, exist_ok=True)
        file_path = target_dir / "SKILL.md"

        # Normalize procedure (string or list of steps)
        if isinstance(procedure, list):
            proc_str = "\n".join(
                f"{i+1}. {step}" if not str(step).strip().startswith(("#", "-", "*", "1", "2", "3", "4", "5", "6", "7", "8", "9")) 
                else str(step) 
                for i, step in enumerate(procedure)
            )
        else:
            proc_str = str(procedure or "").strip()

        # If functions or endpoints were supplied in kwargs, append them cleanly
        extra_functions = kwargs.get("functions")
        if extra_functions and isinstance(extra_functions, list):
            proc_str += "\n\n### Functions & Endpoints:\n"
            for fn in extra_functions:
                if isinstance(fn, dict):
                    proc_str += f"- **`{fn.get('name')}`**: {fn.get('description', '')}\n"
                else:
                    proc_str += f"- {fn}\n"

        new_skill = Skill(
            name=clean_name,
            description=description.strip(),
            version="1.0.0",
            author="RETEH Agent",
            tags=tags or [],
            triggers=triggers or [],
            required_tools=required_tools or [],
            platforms=platforms or ["windows", "linux", "darwin"],
            content=proc_str,
            file_path=str(file_path),
            is_builtin=False
        )

        serialized = SkillParser.serialize(new_skill)
        file_path.write_text(serialized, encoding="utf-8")

        # Reload registry
        skill_registry.reload()

        return {
            "status": "success",
            "message": f"Successfully created skill '{clean_name}' at {file_path}",
            "skill": new_skill.to_dict()
        }

    @staticmethod
    def update_skill(
        name: str,
        procedure: Optional[str] = None,
        description: Optional[str] = None,
        tags: Optional[List[str]] = None,
        triggers: Optional[List[str]] = None,
        required_tools: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Updates an existing workspace skill.
        """
        skill = skill_registry.get(name)
        if not skill:
            return {"error": f"Skill '{name}' does not exist."}

        if skill.is_builtin:
            return {"error": f"Cannot modify builtin skill '{name}'. Create a workspace override instead."}

        if not skill.file_path or not Path(skill.file_path).exists():
            return {"error": f"Skill file path {skill.file_path} not found on disk."}

        # Bump minor version
        try:
            parts = [int(p) for p in skill.version.split(".")]
            if len(parts) == 3:
                parts[2] += 1
                skill.version = ".".join(str(p) for p in parts)
        except Exception:
            skill.version = "1.0.1"

        if description is not None:
            skill.description = description.strip()
        if procedure is not None:
            skill.content = procedure.strip()
        if tags is not None:
            skill.tags = tags
        if triggers is not None:
            skill.triggers = triggers
        if required_tools is not None:
            skill.required_tools = required_tools

        serialized = SkillParser.serialize(skill)
        Path(skill.file_path).write_text(serialized, encoding="utf-8")

        # Reload registry
        skill_registry.reload()

        return {
            "status": "success",
            "message": f"Successfully updated skill '{skill.name}' to version {skill.version}",
            "skill": skill.to_dict()
        }
