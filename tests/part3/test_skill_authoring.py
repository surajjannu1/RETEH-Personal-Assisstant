import pytest
from pathlib import Path
from apps.runtime.skills.tools import SkillTools
from apps.runtime.skills.registry import skill_registry


def test_skill_tools_lifecycle(tmp_path):
    # Temporarily point workspace_dir to tmp_path
    original_workspace = skill_registry.workspace_dir
    skill_registry.workspace_dir = tmp_path
    skill_registry.reload()

    try:
        # 1. Author new skill
        create_res = SkillTools.create_skill(
            name="docker-deploy",
            description="Deploy services with Docker Compose",
            procedure="## Procedure\n1. Check docker-compose.yml\n2. Run docker compose up -d\n3. Verify logs",
            tags=["docker", "devops"],
            triggers=["deploy docker", "start containers"]
        )
        assert create_res["status"] == "success"
        assert (tmp_path / "docker-deploy" / "SKILL.md").exists()

        # 2. Verify skill is discovered and listed
        list_res = SkillTools.list_skills()
        skill_names = [s["name"] for s in list_res["skills"]]
        assert "docker-deploy" in skill_names

        # 3. View skill
        view_res = SkillTools.view_skill("docker-deploy")
        assert view_res["name"] == "docker-deploy"
        assert "docker compose up -d" in view_res["content"]

        # 4. Update skill
        update_res = SkillTools.update_skill(
            name="docker-deploy",
            procedure="## Procedure\n1. Updated procedure\n2. Check health",
            description="Updated description"
        )
        assert update_res["status"] == "success"
        assert update_res["skill"]["version"] == "1.0.1"

        updated_view = SkillTools.view_skill("docker-deploy")
        assert "Updated procedure" in updated_view["content"]
        assert updated_view["description"] == "Updated description"

        # 5. Guard: Builtin skills cannot be mutated
        # "coding-agent" is a builtin skill
        builtin_update = SkillTools.update_skill(
            name="coding-agent",
            procedure="Malicious overwrite"
        )
        assert "error" in builtin_update
        assert "builtin" in builtin_update["error"].lower()

    finally:
        skill_registry.workspace_dir = original_workspace
        skill_registry.reload()


def test_python_call_parsing_and_list_procedure(tmp_path):
    from apps.runtime.core.orchestrator.agent_loop import agent_loop

    sample_output = '''
Skill Creation:

```python
skill.create(
    name="fastapi-route-debug",
    description="Debug FastAPI routes efficiently",
    procedure=[
        "Enable debug mode",
        "Inspect parameters",
        "Verify status codes"
    ],
    tags=["fastapi", "debug"]
)
```
'''
    calls = agent_loop.parse_tool_calls(sample_output)
    assert len(calls) == 1
    assert calls[0].tool_name == "skill.create"
    assert calls[0].arguments["name"] == "fastapi-route-debug"
    assert isinstance(calls[0].arguments["procedure"], list)

    # Now verify create_skill handles the list procedure smoothly
    original_workspace = skill_registry.workspace_dir
    skill_registry.workspace_dir = tmp_path
    skill_registry.reload()

    try:
        res = SkillTools.create_skill(**calls[0].arguments)
        assert res["status"] == "success"
        view = SkillTools.view_skill("fastapi-route-debug")
        assert "Enable debug mode" in view["content"]
        assert "Verify status codes" in view["content"]
    finally:
        skill_registry.workspace_dir = original_workspace
        skill_registry.reload()

