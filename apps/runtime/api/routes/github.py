"""
GitHub Integration API Routes.
"""
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

from apps.runtime.extensions.github.client import github_client

router = APIRouter(prefix="/api/integrations/github", tags=["GitHub Integration"])


class ConnectRequest(BaseModel):
    token: Optional[str] = None
    use_cli: Optional[bool] = False


class CreateIssueRequest(BaseModel):
    repo: str
    title: str
    body: Optional[str] = ""


class CreateRepoRequest(BaseModel):
    name: str
    description: Optional[str] = ""
    private: Optional[bool] = False
    auto_init: Optional[bool] = True
    token: Optional[str] = None


class CreateFileRequest(BaseModel):
    repo: str
    path: str
    content: str
    message: Optional[str] = ""


@router.get("/status")
async def get_github_status():
    """Retrieve current GitHub connection status and profile details."""
    try:
        return await github_client.get_status()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/connect")
async def connect_github(payload: ConnectRequest):
    """Connect GitHub via provided Personal Access Token or local gh CLI auth."""
    try:
        result = await github_client.verify_and_connect(token=payload.token, use_cli=bool(payload.use_cli))
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to connect GitHub: {str(exc)}")


@router.post("/disconnect")
async def disconnect_github():
    """Disconnect GitHub integration."""
    try:
        return await github_client.disconnect()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/repos")
async def get_repositories(limit: int = Query(default=30, ge=1, le=100)):
    """List repositories for authenticated GitHub user."""
    try:
        return await github_client.list_repositories(limit=limit)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/repos")
async def create_repository(payload: CreateRepoRequest):
    """Create a new GitHub repository."""
    try:
        return await github_client.create_repository(
            name=payload.name,
            description=payload.description or "",
            private=bool(payload.private),
            auto_init=bool(payload.auto_init if payload.auto_init is not None else True),
            token=payload.token
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/contents")
async def create_or_update_file(payload: CreateFileRequest):
    """Create or update a file in a GitHub repository."""
    try:
        return await github_client.create_or_update_file(
            repo=payload.repo,
            path=payload.path,
            content=payload.content,
            commit_message=payload.message or ""
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/issues")
async def get_issues(repo: str = Query(..., description="Repository in format owner/repo"), state: str = "open"):
    """List issues for a repository."""
    try:
        return await github_client.list_issues(repo=repo, state=state)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.post("/issues")
async def create_issue(payload: CreateIssueRequest):
    """Create an issue in a repository."""
    try:
        return await github_client.create_issue(repo=payload.repo, title=payload.title, body=payload.body or "")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/pulls")
async def get_pull_requests(repo: str = Query(..., description="Repository in format owner/repo"), state: str = "open"):
    """List pull requests for a repository."""
    try:
        return await github_client.list_pull_requests(repo=repo, state=state)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))
