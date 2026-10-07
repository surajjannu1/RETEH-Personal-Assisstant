import pytest
from pathlib import Path
from apps.runtime.workflows.models import Workflow, WorkflowExecution
from apps.runtime.workflows.engine import WorkflowSchedulerEngine


def test_workflow_model_serialization():
    wf = Workflow(
        id="test-1",
        name="Test Workflow",
        description="Testing scheduler",
        schedule_type="interval",
        interval_minutes=30
    )
    d = wf.to_dict()
    assert d["id"] == "test-1"
    assert d["name"] == "Test Workflow"
    assert d["lastRun"] == "Never"


def test_workflow_engine_lifecycle(tmp_path: Path):
    test_file = tmp_path / "test_workflows.json"
    engine = WorkflowSchedulerEngine(data_file=test_file)

    # Initial seed check
    workflows = engine.list_workflows()
    assert len(workflows) >= 2

    # Create new workflow
    created = engine.create_workflow(
        name="Automated Test Job",
        trigger="Daily",
        action_payload="Perform sanity assertions"
    )
    assert created.name == "Automated Test Job"
    assert created.schedule_type == "cron"

    # Verify listing and stats
    stats = engine.get_stats()
    assert any(s["label"] == "Total Workflows" for s in stats)

    # Delete workflow
    assert engine.delete_workflow(created.id) is True
    assert engine.delete_workflow("non-existent-999") is False
