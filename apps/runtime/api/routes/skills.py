from fastapi import APIRouter, HTTPException
from typing import Dict, Any, List, Optional
from apps.runtime.skills.registry import skill_registry

router = APIRouter(prefix="/api/skills", tags=["skills"])


@router.get("", response_model=Dict[str, Any])
@router.get("/", response_model=Dict[str, Any])
async def list_skills(tag: Optional[str] = None):
    """
    Returns all registered operational skills (builtins and workspace skills)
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
