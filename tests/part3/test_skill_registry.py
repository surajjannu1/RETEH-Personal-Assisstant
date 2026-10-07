import pytest
import tempfile
from pathlib import Path
from apps.runtime.skills.models import Skill
from apps.runtime.skills.parser import SkillParser
from apps.runtime.skills.registry import SkillRegistry


def test_skill_parser_and_serializer():
    raw_md = """---
name: test-skill
description: A mock skill for unit testing.
version: 1.2.0
author: Tester
tags: [test, mock]
triggers: ["run test", "execute mock"]
required_tools: [shell.execute]
platforms: [windows, linux, darwin]
---

# Test Skill
## Procedure
1. Step one.
2. Step two.
"""
    skill = SkillParser.parse_text(raw_md)
    assert skill.name == "test-skill"
    assert skill.description == "A mock skill for unit testing."
    assert skill.version == "1.2.0"
    assert "test" in skill.tags
    assert "run test" in skill.triggers
    assert "shell.execute" in skill.required_tools
    assert "Step one" in skill.content

    # Re-serialization roundtrip
    serialized = SkillParser.serialize(skill)
    reserialized_skill = SkillParser.parse_text(serialized)
    assert reserialized_skill.name == skill.name
    assert reserialized_skill.version == skill.version
    assert reserialized_skill.triggers == skill.triggers


def test_skill_registry_scanning(tmp_path):
    # Setup temporary directory structure
    builtin_dir = tmp_path / "builtin"
    workspace_dir = tmp_path / "workspace"
    builtin_dir.mkdir()
    workspace_dir.mkdir()

    # Create builtin skill
    b_skill_dir = builtin_dir / "builtin-alpha"
    b_skill_dir.mkdir()
    b_skill_file = b_skill_dir / "SKILL.md"
    b_skill_file.write_text(
        "---\nname: builtin-alpha\ndescription: Builtin alpha\ntriggers: ['alpha trigger']\n---\n# Alpha body",
        encoding="utf-8"
    )

    # Create workspace skill
    w_skill_dir = workspace_dir / "workspace-beta"
    w_skill_dir.mkdir()
    w_skill_file = w_skill_dir / "SKILL.md"
    w_skill_file.write_text(
        "---\nname: workspace-beta\ndescription: Beta workspace\ntriggers: ['beta trigger']\n---\n# Beta body",
        encoding="utf-8"
    )

    registry = SkillRegistry(builtin_dir=builtin_dir, workspace_dir=workspace_dir)
    assert registry.get("builtin-alpha") is not None
    assert registry.get("workspace-beta") is not None

    # Test match_skills
    matches = registry.match_skills("Please do something with alpha trigger now")
    assert len(matches) > 0
    assert matches[0].name == "builtin-alpha"

    # Test prompt injection
    base_prompt = "You are a helpful assistant."
    injected = registry.inject_into_prompt(base_prompt, "Please run beta trigger")
    assert "### Active Specialized Skills:" in injected
    assert "workspace-beta" in injected
    assert "# Beta body" in injected
