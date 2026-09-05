from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
import time

router = APIRouter(prefix="/api/workflows", tags=["Workflows"])

class WorkflowCreate(BaseModel):
    name: str
    apps: str
    trigger: Optional[str] = "Manual"
    description: Optional[str] = ""

WORKFLOWS_DB = [
    {"id": 1, "name": "Daily Standup Summary", "apps": "Gmail • Notion • Slack", "status": "Active", "lastRun": "10 min ago", "executions": 7, "successRate": "100%"},
    {"id": 2, "name": "Resume Screen & Match", "apps": "Drive • ATS API • Sheets", "status": "Active", "lastRun": "25 min ago", "executions": 5, "successRate": "95%"},
    {"id": 3, "name": "Recruiter Email Alerts", "apps": "Gmail • AI Agent • Slack", "status": "Scheduled", "lastRun": "Today, 2:00 PM", "executions": 0, "successRate": "-"},
    {"id": 4, "name": "Lead Enrichment Pipeline", "apps": "Typeform • Clearbit • HubSpot", "status": "Active", "lastRun": "1 hr ago", "executions": 12, "successRate": "92%"},
    {"id": 5, "name": "Content Repurposer", "apps": "Notion • OpenAI • Drive", "status": "Draft", "lastRun": "-", "executions": 0, "successRate": "-"},
    {"id": 6, "name": "Weekly Performance Report", "apps": "Analytics • Sheets • Gmail", "status": "Scheduled", "lastRun": "Tomorrow, 9:00 AM", "executions": 0, "successRate": "-"},
    {"id": 7, "name": "Error Monitor & Notifier", "apps": "Sentry • Slack • Email", "status": "Active", "lastRun": "5 min ago", "executions": 24, "successRate": "98%"},
    {"id": 8, "name": "Social Media Auto Post", "apps": "Notion • Buffer • Drive", "status": "Draft", "lastRun": "-", "executions": 0, "successRate": "-"},
]

EXECUTION_HISTORY = [
    {"name": "Daily Standup Summary", "time": "10:20 AM", "status": "Success", "duration": "2.4s"},
    {"name": "Recruiter Email Alerts", "time": "10:15 AM", "status": "Success", "duration": "1.8s"},
    {"name": "Lead Enrichment Pipeline", "time": "10:05 AM", "status": "Partial", "duration": "3.6s"},
    {"name": "Resume Screen & Match", "time": "9:55 AM", "status": "Success", "duration": "2.1s"},
    {"name": "Error Monitor & Notifier", "time": "9:45 AM", "status": "Failed", "duration": "0.9s"},
]

@router.get("")
async def get_workflows():
    active_count = len([w for w in WORKFLOWS_DB if w["status"] == "Active"])
    running_count = len([w for w in WORKFLOWS_DB if w["status"] in ["Active", "Scheduled"]])
    return {
        "stats": [
            {"label": "Total Workflows", "val": str(len(WORKFLOWS_DB)), "sub": f"{active_count} active"},
            {"label": "Running Now", "val": "3", "sub": "2 scheduled"},
            {"label": "Executions (Today)", "val": "28", "sub": "+12% vs yesterday"},
            {"label": "Success Rate", "val": "96%", "sub": "+5% vs last 7 days"}
        ],
        "workflows": WORKFLOWS_DB,
        "executionHistory": EXECUTION_HISTORY
    }

@router.post("")
async def create_workflow(payload: WorkflowCreate):
    new_id = max([w["id"] for w in WORKFLOWS_DB], default=0) + 1
    new_wf = {
        "id": new_id,
        "name": payload.name,
        "apps": payload.apps or "MJ Runtime • System",
        "status": "Active",
        "lastRun": "Just now",
        "executions": 0,
        "successRate": "100%"
    }
    WORKFLOWS_DB.insert(0, new_wf)
    return {"status": "created", "workflow": new_wf}

@router.post("/{workflow_id}/run")
async def run_workflow(workflow_id: int):
    wf = next((w for w in WORKFLOWS_DB if w["id"] == workflow_id), None)
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow not found")

    wf["lastRun"] = "Just now"
    if isinstance(wf["executions"], int):
        wf["executions"] += 1
    else:
        wf["executions"] = 1
        
    execution = {
        "name": wf["name"],
        "time": "Just now",
        "status": "Success",
        "duration": "1.2s"
    }
    EXECUTION_HISTORY.insert(0, execution)
    return {"status": "executed", "workflow": wf, "execution": execution}
