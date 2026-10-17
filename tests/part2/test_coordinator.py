import pytest
from apps.runtime.core.orchestrator.orchestrator import orchestrator
from apps.runtime.tools.builtin.file_tool import FileTools

@pytest.mark.asyncio
async def test_action_request_execution_flow():
    # Execute action request via Orchestrator
    res = await orchestrator.process_chat(
        message="Create a file named action_plan.txt with content Plan executed",
        session_id="coord_test_session"
    )

    assert res is not None
    assert "action_plan.txt" in res.content and ("saved" in res.content.lower() or "created" in res.content.lower() or "MJ Execution Plan" in res.content)
    assert res.provider == "agent_coordinator"

    # Verify file was actually created inside sandboxed workspace
    read_res = FileTools.read_file("action_plan.txt")
    assert read_res.status == "success"
