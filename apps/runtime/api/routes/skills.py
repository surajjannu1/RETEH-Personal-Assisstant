from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Dict, Any, List, Optional
from apps.runtime.skills.registry import skill_registry
from apps.runtime.skills.marketplace import (
    get_marketplace_skills,
    get_skill_detail,
    install_skill_package
)

router = APIRouter(prefix="/api/skills", tags=["skills"])


class InstallSkillPayload(BaseModel):
    name: str
    repo: Optional[str] = None
    installCommand: Optional[str] = None
    url: Optional[str] = None


@router.get("", response_model=Dict[str, Any])
@router.get("/", response_model=Dict[str, Any])
async def list_skills(tag: Optional[str] = None):
    """
    Returns all registered operational skills (builtins, workspace, and installed ecosystem skills)
    for slash-command autocomplete and skill explorer.
    """
    try:
        skills = skill_registry.list_skills(tag=tag)
        return {
            "status": "success",
            "total": len(skills),
            "skills": skills
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/market", response_model=Dict[str, Any])
async def list_marketplace(q: Optional[str] = Query(None, description="Search query")):
    """
    Retrieves available open skills from the skills.sh ecosystem leaderboard and directory.
    """
    try:
        skills = get_marketplace_skills(query=q)
        return {
            "status": "success",
            "total": len(skills),
            "query": q,
            "skills": skills
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/market/detail", response_model=Dict[str, Any])
async def market_detail(id: str = Query(..., description="Skill package identifier")):
    """
    Fetches detailed metadata, installation links, and description for a specific skills.sh package.
    """
    try:
        detail = get_skill_detail(skill_id=id)
        return {
            "status": "success",
            "skill": detail
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/install", response_model=Dict[str, Any])
@router.post("/market/install", response_model=Dict[str, Any])
async def install_skill(payload: InstallSkillPayload):
    """
    Downloads and installs a skill from the skills.sh ecosystem using its installation command,
    registers it into the agent runtime, and returns the active skill record.
    """
    try:
        if not payload.name:
            raise HTTPException(status_code=400, detail="Skill name is required")

        installed_skill = install_skill_package(
            name=payload.name,
            repo=payload.repo,
            install_command=payload.installCommand
        )
        return {
            "status": "success",
            "message": f"Skill '{payload.name}' installed successfully from skills.sh!",
            "skill": installed_skill
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{name}", response_model=Dict[str, Any])
async def get_skill(name: str):
    """
    Returns full metadata and Markdown procedure of a specific skill.
    """
    skill = skill_registry.get(name)
    if not skill:
        raise HTTPException(status_code=404, detail=f"Skill '{name}' not found")
    return {
        "status": "success",
        "skill": skill.to_dict(),
        "content": skill.content
    }
