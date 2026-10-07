from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from apps.runtime.workflows.engine import workflow_engine

router = APIRouter(prefix="/api/workflows", tags=["Workflows"])


class WorkflowCreate(BaseModel):
    name: str
    apps: Optional[str] = "RETEH Agent • System"
    trigger: Optional[str] = "Manual"
    description: Optional[str] = ""
    action_payload: Optional[str] = ""


@router.get("")
async def get_workflows():
    """
    Returns real workflows, live execution history, and real-time statistics
    powered by the background APScheduler engine.
    """
    return {
        "stats": workflow_engine.get_stats(),
        "workflows": workflow_engine.list_workflows(),
        "executionHistory": workflow_engine.list_executions()
    }


@router.post("")
async def create_workflow(payload: WorkflowCreate):
    """Creates a new automated workflow and registers it with the scheduler"""
    wf = workflow_engine.create_workflow(
        name=payload.name,
        apps=payload.apps,
        trigger=payload.trigger,
        description=payload.description,
        action_payload=payload.action_payload
    )
    return {
        "status": "created",
        "workflow": wf.to_dict()
    }


@router.post("/{workflow_id}/run")
async def run_workflow(workflow_id: str):
    """
    Triggers an immediate autonomous execution of a workflow via RETEH's agent loop.
    """
    result = await workflow_engine.execute_workflow(str(workflow_id))
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])

    return result


@router.delete("/{workflow_id}")
async def delete_workflow(workflow_id: str):
    """Deletes a workflow from the scheduler and persistent storage"""
    success = workflow_engine.delete_workflow(str(workflow_id))
    if not success:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return {"status": "deleted", "id": workflow_id}
