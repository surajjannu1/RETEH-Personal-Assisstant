from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(prefix="/api/projects", tags=["Projects"])

class ProjectCreate(BaseModel):
    name: str
    desc: str
    owner: Optional[str] = "Suraj J."
    dueDate: Optional[str] = "June 30, 2025"

PROJECTS_DB = [
    {"id": 1, "name": "RETEH Desktop App", "desc": "Core desktop application development", "status": "In Progress", "progress": 68, "tasks": "8 / 12", "updated": "2h ago", "owner": "Suraj J.", "startDate": "May 10, 2025", "dueDate": "June 15, 2025", "members": ["Suraj J.", "Neha R.", "Arjun M.", "Pooja K."]},
    {"id": 2, "name": "Personal AI Assistant", "desc": "AI agent with memory and tools", "status": "In Progress", "progress": 55, "tasks": "6 / 11", "updated": "5h ago", "owner": "Suraj J.", "startDate": "Apr 20, 2025", "dueDate": "May 30, 2025", "members": ["Suraj J.", "Neha R."]},
    {"id": 3, "name": "Knowledge Base System", "desc": "RAG + Vector database integration", "status": "Review", "progress": 80, "tasks": "5 / 6", "updated": "1d ago", "owner": "Neha R.", "startDate": "May 01, 2025", "dueDate": "May 20, 2025", "members": ["Neha R.", "Arjun M."]},
    {"id": 4, "name": "Automation Workflows", "desc": "Custom workflows and triggers", "status": "In Progress", "progress": 40, "tasks": "3 / 8", "updated": "2d ago", "owner": "Arjun M.", "startDate": "May 05, 2025", "dueDate": "Jun 05, 2025", "members": ["Arjun M."]},
    {"id": 5, "name": "Website Redesign", "desc": "Marketing website for RETEH", "status": "Planning", "progress": 20, "tasks": "1 / 7", "updated": "3d ago", "owner": "Pooja K.", "startDate": "May 12, 2025", "dueDate": "Jun 20, 2025", "members": ["Pooja K.", "Suraj J."]},
    {"id": 6, "name": "Analytics Dashboard", "desc": "Usage analytics and reporting", "status": "Completed", "progress": 100, "tasks": "9 / 9", "updated": "1w ago", "owner": "Suraj J.", "startDate": "Apr 01, 2025", "dueDate": "May 01, 2025", "members": ["Suraj J."]},
    {"id": 7, "name": "Security & Privacy", "desc": "Encryption, auth and data privacy", "status": "Review", "progress": 75, "tasks": "4 / 5", "updated": "1w ago", "owner": "Neha R.", "startDate": "Apr 15, 2025", "dueDate": "May 15, 2025", "members": ["Neha R."]},
    {"id": 8, "name": "Research & Experiments", "desc": "Ideas, experiments and prototypes", "status": "Planning", "progress": 10, "tasks": "0 / 6", "updated": "2w ago", "owner": "Suraj J.", "startDate": "May 14, 2025", "dueDate": "Jul 01, 2025", "members": ["Suraj J."]},
]

@router.get("")
async def get_projects():
    active_count = len([p for p in PROJECTS_DB if p["status"] == "In Progress"])
    completed_count = len([p for p in PROJECTS_DB if p["status"] == "Completed"])
    return {
        "stats": [
            {"label": "Total Projects", "val": str(len(PROJECTS_DB)), "sub": f"{active_count} active"},
            {"label": "Active Tasks", "val": "24", "sub": "12 completed"},
            {"label": "In Progress", "val": str(active_count), "sub": "2 overdue"},
            {"label": "Completed", "val": str(completed_count), "sub": "This month"}
        ],
        "projects": PROJECTS_DB
    }

@router.post("")
async def create_project(payload: ProjectCreate):
    new_id = max([p["id"] for p in PROJECTS_DB], default=0) + 1
    new_project = {
        "id": new_id,
        "name": payload.name,
        "desc": payload.desc,
        "status": "In Progress",
        "progress": 0,
        "tasks": "0 / 5",
        "updated": "Just now",
        "owner": payload.owner,
        "startDate": "Today",
        "dueDate": payload.dueDate,
        "members": [payload.owner]
    }
    PROJECTS_DB.insert(0, new_project)
    return {"status": "created", "project": new_project}
