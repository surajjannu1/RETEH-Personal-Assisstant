from apps.runtime.core.planner.planner import planner
from apps.runtime.core.planner.task import RequestIntent

def test_planner_intent_classification():
    info_intent = planner.classify_intent("What is the capital of France?")
    assert info_intent == RequestIntent.INFORMATIONAL

    action_intent = planner.classify_intent("Create a file named notes.txt with content hello")
    assert action_intent == RequestIntent.ACTION_REQUIRED

def test_planner_plan_creation():
    plan = planner.create_plan("req-123", "Create file test.txt")
    assert plan.request_id == "req-123"
    assert plan.intent == RequestIntent.ACTION_REQUIRED
    assert len(plan.steps) > 0
    assert plan.steps[0].tool_name == "file.write"

    # Test skill creation routing
    skill_plan = planner.create_plan("req-456", "Create a new skill for FastAPI route debugging")
    assert skill_plan.intent == RequestIntent.ACTION_REQUIRED
    assert skill_plan.steps[0].target_agent == "agent_loop"

