import json
import logging
import mimetypes
import os
import re
import shutil
import sqlite3
import subprocess
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, List

from apps.runtime.auth import decode_access_token

logger = logging.getLogger("ProjectsRoute")
router = APIRouter(prefix="/api/projects", tags=["Projects"])


def get_authenticated_user(request: Request) -> Optional[dict]:
    auth_header = request.headers.get("authorization")
    if not auth_header:
        return None

    scheme, _, token = auth_header.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return None

    try:
        payload = decode_access_token(token)
        email = payload.get("sub")
        if not email:
            return None
        return {"id": email, "email": email, "role": payload.get("role", "user")}
    except Exception:
        return None


def normalize_member_roles(raw_roles) -> List[dict]:
    if isinstance(raw_roles, str):
        try:
            raw_roles = json.loads(raw_roles)
        except (TypeError, ValueError):
            raw_roles = []

    if not isinstance(raw_roles, list):
        return []

    normalized = []
    for item in raw_roles:
        if not isinstance(item, dict):
            continue
        email = str(item.get("email") or item.get("username") or item.get("user") or item.get("member") or "").strip()
        role = str(item.get("role") or "viewer").strip().lower()
        if role not in {"admin", "editor", "viewer"}:
            role = "viewer"
        if email:
            normalized.append({"email": email, "username": email, "role": role})
    return normalized


def build_member_roles(members=None, member_roles=None, owner_email: Optional[str] = None) -> tuple[List[str], List[dict]]:
    member_list = []
    seen = set()
    for member in members or []:
        email = str(member).strip()
        if email and email.lower() != "user" and email.lower() not in seen:
            member_list.append(email)
            seen.add(email.lower())

    role_map = {}
    for item in normalize_member_roles(member_roles):
        email = (item.get("email") or item.get("username") or "").strip()
        if email and email.lower() != "user":
            if email.lower() not in seen:
                member_list.append(email)
                seen.add(email.lower())
            role_map[email.lower()] = item["role"]

    if owner_email:
        owner_email = str(owner_email).strip()
        if owner_email and owner_email.lower() != "user" and owner_email.lower() not in seen:
            member_list.append(owner_email)
            seen.add(owner_email.lower())
            role_map[owner_email.lower()] = "admin"

    member_roles_output = []
    for member in member_list:
        normalized_email = member.lower()
        role = (role_map.get(normalized_email) or ("admin" if normalized_email == (str(owner_email or "").lower()) else "viewer")).lower()
        member_roles_output.append({"email": member, "username": member, "role": role})
    return member_list, member_roles_output


def project_member_role(project_data: dict, current_user_email: Optional[str]) -> Optional[str]:
    if not current_user_email:
        return "admin"

    normalized_user = current_user_email.lower().strip()
    owner = str(project_data.get("owner") or "").lower().strip()
    git_user = str(project_data.get("gitUsername") or "").lower().strip()
    if normalized_user == owner or normalized_user == git_user or not owner:
        return "owner"

    try:
        from apps.runtime.extensions.github.client import get_host_git_config
        host_cfg = get_host_git_config()
        host_name = (host_cfg.get("user_name") or "").lower().strip()
        host_email = (host_cfg.get("user_email") or "").lower().strip()
        if normalized_user in (host_name, host_email) or owner in (host_name, host_email) or git_user in (host_name, host_email):
            return "owner"
    except Exception:
        pass

    for entry in normalize_member_roles(project_data.get("memberRoles")):
        entry_email = str(entry.get("email") or entry.get("username") or "").lower().strip()
        if entry_email == normalized_user:
            return str(entry.get("role") or "viewer").lower()

    members = [str(member).lower().strip() for member in (project_data.get("members") or [])]
    if normalized_user in members:
        return "member"
    return "admin"


def project_is_visible_to_user(project_data: dict, current_user_email: Optional[str]) -> bool:
    if not current_user_email:
        return True

    return project_member_role(project_data, current_user_email) is not None


def project_has_write_access(project_data: dict, current_user_email: Optional[str], current_user_role: Optional[str] = None) -> bool:
    if not current_user_email or current_user_role == "admin":
        return True

    role = project_member_role(project_data, current_user_email)
    return role in {"owner", "admin", "editor"}


def get_db_path() -> Path:
    db_path = Path(os.getenv("PROJECTS_DB_PATH", str(Path(__file__).resolve().parents[4] / "workspace" / "projects.db")))
    db_path.parent.mkdir(parents=True, exist_ok=True)
    return db_path


class ProjectCreate(BaseModel):
    name: str
    desc: Optional[str] = None
    description: Optional[str] = None
    owner: Optional[str] = ""
    gitUsername: Optional[str] = ""
    githubRepoUrl: Optional[str] = ""
    createGithubRepo: Optional[bool] = False
    githubToken: Optional[str] = None
    isPrivateRepo: Optional[bool] = False
    dueDate: Optional[str] = "Next Month"
    status: Optional[str] = "In Progress"
    progress: Optional[int] = 0
    tasks: Optional[str] = "0 / 5"
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    updated: Optional[str] = None
    startDate: Optional[str] = None
    members: Optional[List[str]] = None
    memberRoles: Optional[List[dict]] = None
    taskList: Optional[List[dict]] = None
    notes: Optional[List[str]] = None
    deliverables: Optional[List[str]] = None
    brief: Optional[str] = ""
    attachments: Optional[List[str]] = None
    workspacePath: Optional[str] = ""
    starred: Optional[bool] = False
    archived: Optional[bool] = False


class ProjectUpdate(ProjectCreate):
    name: Optional[str] = None
    desc: Optional[str] = None
    description: Optional[str] = None


def get_db_connection() -> sqlite3.Connection:
    db_path = get_db_path()
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    init_db(conn)
    return conn


def init_db(conn: sqlite3.Connection | None = None) -> None:
    should_close = conn is None
    conn = conn if conn is not None else get_db_connection()
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            desc TEXT,
            owner TEXT,
            dueDate TEXT,
            status TEXT DEFAULT 'In Progress',
            progress INTEGER DEFAULT 0,
            tasks TEXT DEFAULT '0 / 5',
            updated TEXT,
            startDate TEXT,
            members TEXT,
            taskList TEXT DEFAULT '[]',
            notes TEXT DEFAULT '[]',
            deliverables TEXT DEFAULT '[]',
            brief TEXT DEFAULT '',
            attachments TEXT DEFAULT '[]',
            workspacePath TEXT DEFAULT '',
            starred INTEGER DEFAULT 0,
            archived INTEGER DEFAULT 0
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS project_activity (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            project_id INTEGER NOT NULL,
            project_name TEXT NOT NULL,
            action TEXT NOT NULL,
            detail TEXT NOT NULL,
            actor TEXT NOT NULL,
            time TEXT NOT NULL
        )
        """
    )

    existing_columns = [row[1] for row in conn.execute("PRAGMA table_info(projects)").fetchall()]
    for column_name in ["taskList", "notes", "deliverables", "brief", "attachments", "memberRoles", "starred", "archived", "workspacePath", "gitUsername", "githubRepoUrl"]:
        if column_name not in existing_columns:
            default_value = "''" if column_name in {"brief", "workspacePath", "gitUsername", "githubRepoUrl"} else ("0" if column_name in {"starred", "archived"} else "'[]'")
            conn.execute(f"ALTER TABLE projects ADD COLUMN {column_name} TEXT DEFAULT {default_value}")

    conn.commit()
    if should_close:
        conn.close()


def record_project_activity(conn: sqlite3.Connection, project_id: int, project_name: str, action: str, detail: str, actor: Optional[str]) -> None:
    last = conn.execute(
        "SELECT action, detail FROM project_activity WHERE project_id = ? ORDER BY id DESC LIMIT 1",
        (project_id,)
    ).fetchone()
    if last and last["action"] == action and last["detail"] == detail:
        return

    conn.execute(
        "INSERT INTO project_activity (project_id, project_name, action, detail, actor, time) VALUES (?, ?, ?, ?, ?, ?)",
        (project_id, project_name, action, detail, actor or "System", datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
    )


def serialize_project(row: sqlite3.Row) -> dict:
    members = row["members"]
    if isinstance(members, str):
        try:
            parsed_members = json.loads(members)
            members = parsed_members if isinstance(parsed_members, list) else [members]
        except (TypeError, ValueError):
            members = [members] if members else []
    elif members is None:
        members = []

    member_roles_raw = row["memberRoles"] if "memberRoles" in row.keys() else None
    member_roles = normalize_member_roles(member_roles_raw)
    if not member_roles and members:
        owner_email = str(row["owner"] or "").strip()
        member_list, role_list = build_member_roles(members, member_roles, owner_email)
    members = [str(m).strip() for m in members if str(m).strip() and str(m).strip().lower() != "user"]
    member_roles = [r for r in member_roles if str(r.get("email") or "").strip().lower() != "user"]

    task_list_raw = row["taskList"]
    task_list = []
    if isinstance(task_list_raw, str):
        try:
            parsed_task_list = json.loads(task_list_raw)
            task_list = parsed_task_list if isinstance(parsed_task_list, list) else []
        except (TypeError, ValueError):
            task_list = []
    elif isinstance(task_list_raw, list):
        task_list = task_list_raw

    def parse_json_list(value):
        if isinstance(value, str):
            try:
                parsed = json.loads(value)
                return parsed if isinstance(parsed, list) else []
            except (TypeError, ValueError):
                return []
        return value if isinstance(value, list) else []

    notes = parse_json_list(row["notes"])
    deliverables = parse_json_list(row["deliverables"])
    attachments = parse_json_list(row["attachments"])
    desc_val = row["desc"] or ""
    created_at_val = row["startDate"] or "Today"
    updated_at_val = row["updated"] or "Just now"
    clean_owner = "" if str(row["owner"] or "").lower() == "user" else (row["owner"] or "")
    git_username = (row["gitUsername"] if "gitUsername" in row.keys() and row["gitUsername"] else "") or ""
    github_repo_url = (row["githubRepoUrl"] if "githubRepoUrl" in row.keys() and row["githubRepoUrl"] else "") or ""
    if not git_username and clean_owner and "@" not in clean_owner:
        git_username = clean_owner

    return {
        "id": row["id"],
        "name": row["name"],
        "desc": desc_val,
        "description": desc_val,
        "status": row["status"] or "In Progress",
        "progress": row["progress"] or 0,
        "tasks": row["tasks"] or "0 / 5",
        "owner": git_username or clean_owner or "Reena-2005",
        "gitUsername": git_username or clean_owner or "Reena-2005",
        "githubRepoUrl": github_repo_url,
        "created_at": created_at_val,
        "updated_at": updated_at_val,
        "updated": updated_at_val,
        "startDate": created_at_val,
        "dueDate": row["dueDate"] or "Next Month",
        "members": members,
        "memberRoles": member_roles,
        "taskList": task_list,
        "notes": notes,
        "deliverables": deliverables,
        "brief": row["brief"] or "",
        "attachments": attachments,
        "workspacePath": row["workspacePath"] if "workspacePath" in row.keys() and row["workspacePath"] else "",
        "starred": str(row["starred"]).lower() in ("1", "true", "yes") if "starred" in row.keys() and row["starred"] is not None else False,
        "archived": str(row["archived"]).lower() in ("1", "true", "yes") if "archived" in row.keys() and row["archived"] is not None else False,
    }


@router.get("")
async def get_projects(request: Request, owner: Optional[str] = None, member: Optional[str] = None):
    conn = get_db_connection()
    current_user = get_authenticated_user(request)
    normalized_owner = owner.strip() if owner else ""
    normalized_member = member.strip() if member else ""

    if current_user:
        rows = conn.execute("SELECT * FROM projects ORDER BY id DESC").fetchall()
        rows = [row for row in rows if project_is_visible_to_user(serialize_project(row), current_user["email"])]
    elif normalized_member and normalized_member.lower() != "all":
        rows = conn.execute(
            "SELECT * FROM projects WHERE lower(owner) = lower(?) OR lower(members) LIKE lower(?) ORDER BY id DESC",
            (normalized_member, f'%"{normalized_member}"%'),
        ).fetchall()
    elif normalized_owner and normalized_owner.lower() != "all":
        rows = conn.execute(
            "SELECT * FROM projects WHERE lower(owner) = lower(?) ORDER BY id DESC",
            (normalized_owner,),
        ).fetchall()
    else:
        rows = conn.execute(
            "SELECT * FROM projects ORDER BY id DESC"
        ).fetchall()
    conn.close()

    projects = [serialize_project(row) for row in rows]
    active_projects = [p for p in projects if not p.get("archived")]
    active_count = sum(1 for project in active_projects if str(project.get("status") or "").strip().lower() == "in progress")
    completed_count = sum(1 for project in active_projects if str(project.get("status") or "").strip().lower() == "completed")
    pending_tasks = 0
    for project in active_projects:
        if project["tasks"] and "/" in project["tasks"]:
            completed, total, *_ = project["tasks"].split("/")
            if completed.strip().isdigit() and total.strip().isdigit():
                pending_tasks += max(int(total.strip()) - int(completed.strip()), 0)

    activity = []
    if projects:
        project_ids = [project["id"] for project in projects]
        placeholders = ",".join("?" for _ in project_ids)
        activity_conn = get_db_connection()
        activity_rows = activity_conn.execute(
            f"SELECT * FROM project_activity WHERE project_id IN ({placeholders}) ORDER BY id DESC LIMIT 50",
            project_ids,
        ).fetchall()
        activity_conn.close()

        seen_activities = []
        for row in activity_rows:
            item = {
                "id": row["id"],
                "project": row["project_name"],
                "action": row["action"],
                "detail": row["detail"],
                "actor": row["actor"],
                "time": row["time"]
            }
            if not seen_activities or seen_activities[-1]["project"] != item["project"] or seen_activities[-1]["detail"] != item["detail"]:
                seen_activities.append(item)
            if len(seen_activities) >= 10:
                break
        activity = seen_activities

    return {
        "owner_filter": normalized_owner or (current_user["email"] if current_user else "all"),
        "member_filter": normalized_member or "all",
        "stats": [
            {"label": "Total Projects", "val": str(len(active_projects)), "sub": f"{active_count} active"},
            {"label": "Active Tasks", "val": str(pending_tasks), "sub": "Across all projects"},
            {"label": "In Progress", "val": str(active_count), "sub": "Current"},
            {"label": "Completed", "val": str(completed_count), "sub": "This month"},
        ],
        "projects": projects,
        "activity": activity,
    }


@router.get("/git-status")
async def get_projects_git_status():
    """Retrieve host git user and GitHub integration status for project forms."""
    from apps.runtime.extensions.github.client import github_client, get_host_git_config
    host_cfg = get_host_git_config()
    try:
        gh_status = await github_client.get_status()
    except Exception:
        gh_status = {"connected": False, "user": None}
    return {
        "hostGitUsername": host_cfg.get("user_name") or "Reena-2005",
        "hostGitEmail": host_cfg.get("user_email") or "",
        "githubConnected": gh_status.get("connected", False),
        "githubUser": gh_status.get("user")
    }


@router.get("/{project_id}")
async def get_project(request: Request, project_id: int):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    if row is None:
        raise HTTPException(status_code=404, detail="Project not found")

    project = serialize_project(row)
    current_user = get_authenticated_user(request)
    if current_user and not project_is_visible_to_user(project, current_user["email"]):
        raise HTTPException(status_code=404, detail="Project not found")

    return {"project": project}


@router.post("")
async def create_project(request: Request, payload: ProjectCreate):
    from apps.runtime.extensions.github.client import github_client, get_host_git_config
    host_git = get_host_git_config()
    host_git_user = host_git.get("user_name") or "Reena-2005"

    current_user = get_authenticated_user(request)
    git_username = (payload.gitUsername or "").strip()
    if not git_username:
        if payload.owner and "@" not in payload.owner and payload.owner.lower() != "user":
            git_username = payload.owner.strip()
        else:
            git_username = host_git_user

    owner = git_username or (current_user["email"] if current_user else payload.owner) or host_git_user
    if str(owner).lower() == "user":
        owner = git_username

    members = payload.members or ([owner] if owner else [])
    if not isinstance(members, list):
        members = [str(members)]

    members = [str(m).strip() for m in members if str(m).strip() and str(m).strip().lower() != "user"]
    members, member_roles = build_member_roles(members, payload.memberRoles, owner)

    created_at = payload.created_at or payload.startDate or datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    updated_at = payload.updated_at or payload.updated or created_at
    desc_val = payload.desc or payload.description or ""
    task_list = payload.taskList or []
    task_count = len(task_list)
    completed_count = sum(1 for task in task_list if isinstance(task, dict) and task.get("done"))
    task_summary = f"{completed_count} / {task_count}" if payload.taskList is not None else (payload.tasks or "0 / 5")
    task_progress = round(completed_count * 100 / task_count) if payload.taskList is not None and task_count else (0 if payload.taskList is not None else (payload.progress or 0))
    notes = payload.notes or []
    deliverables = payload.deliverables or []
    attachments = payload.attachments or []

    github_repo_url = (payload.githubRepoUrl or "").strip()
    workspace_path = (payload.workspacePath or "").strip()

    if payload.createGithubRepo or git_username:
        slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", payload.name.lower()).strip("-")
        if not slug:
            slug = "project"

        ws_root = Path(__file__).resolve().parents[4] / "workspace" / "projects" / slug
        ws_root.mkdir(parents=True, exist_ok=True)
        workspace_path = f"workspace/projects/{slug}"

        token = payload.githubToken or github_client.get_token()

        if payload.createGithubRepo or token:
            if token:
                try:
                    repo_res = await github_client.create_repository(
                        name=slug,
                        description=desc_val,
                        private=bool(payload.isPrivateRepo),
                        auto_init=True,
                        token=token
                    )
                    github_repo_url = repo_res.get("html_url") or f"https://github.com/{git_username}/{slug}"
                except Exception as exc:
                    logger.warning("Remote GitHub repository creation failed: %s", exc)
                    if not github_repo_url:
                        github_repo_url = f"https://github.com/{git_username}/{slug}"
            else:
                if not github_repo_url:
                    github_repo_url = f"https://github.com/{git_username}/{slug}"

        # Prepare README and project metadata
        readme_content = (
            f"# {payload.name}\n\n"
            f"{desc_val or 'Project repository initialized by RETEH Assistant.'}\n\n"
            f"## Project Details\n"
            f"- **Owner**: @{git_username}\n"
            f"- **Status**: {payload.status or 'In Progress'}\n"
            f"- **Due Date**: {payload.dueDate or 'Next Month'}\n"
            f"- **Members**: {', '.join(members) if members else 'None'}\n"
            f"- **Created**: {created_at}\n\n"
            f"## Overview\n"
            f"{payload.brief or desc_val or 'Project workspace initialized and managed via RETEH Personal Assistant.'}\n\n"
            f"---\n"
            f"*Created and synchronized with [RETEH Personal Assistant](https://github.com/{git_username})*\n"
        )

        project_data_payload = {
            "name": payload.name,
            "slug": slug,
            "description": desc_val,
            "owner": owner,
            "gitUsername": git_username,
            "status": payload.status or "In Progress",
            "dueDate": payload.dueDate or "Next Month",
            "progress": task_progress,
            "tasks": task_summary,
            "taskList": task_list,
            "members": members,
            "memberRoles": member_roles,
            "notes": notes,
            "deliverables": deliverables,
            "brief": payload.brief or "",
            "createdAt": created_at,
            "updatedAt": updated_at,
            "githubRepoUrl": github_repo_url,
            "workspacePath": workspace_path,
        }
        project_json_content = json.dumps(project_data_payload, indent=2)

        # Directly commit project files to GitHub repository via REST API
        if token and github_repo_url:
            try:
                await github_client.create_or_update_file(
                    repo=f"{git_username}/{slug}",
                    path="README.md",
                    content=readme_content,
                    commit_message=f"Initialize {payload.name} documentation via RETEH"
                )
                logger.info("Successfully saved README.md to GitHub: %s/%s", git_username, slug)
            except Exception as exc:
                logger.warning("Failed to save README.md to GitHub: %s", exc)

            try:
                await github_client.create_or_update_file(
                    repo=f"{git_username}/{slug}",
                    path="project.json",
                    content=project_json_content,
                    commit_message=f"Add project configuration and metadata"
                )
                logger.info("Successfully saved project.json to GitHub: %s/%s", git_username, slug)
            except Exception as exc:
                logger.warning("Failed to save project.json to GitHub: %s", exc)

            # Automatically invite collaborators to GitHub repo (GitHub sends official email invitations)
            for m_item in member_roles:
                m_user = m_item.get("username") or m_item.get("email") or ""
                m_user = m_user.strip().lstrip("@")
                if m_user and m_user.lower() not in (git_username.lower(), str(owner or "").lower(), "user") and "@" not in m_user:
                    try:
                        await github_client.add_collaborator(
                            repo=f"{git_username}/{slug}",
                            username=m_user,
                            permission=m_item.get("role", "push")
                        )
                        logger.info("Invited collaborator @%s to GitHub repo %s/%s", m_user, git_username, slug)
                    except Exception as c_exc:
                        logger.warning("Could not invite collaborator @%s on GitHub: %s", m_user, c_exc)

        # Write files locally and synchronize local git workspace
        try:
            git_env = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GCM_INTERACTIVE": "never"}
            readme_file = ws_root / "README.md"
            readme_file.write_text(readme_content, encoding="utf-8")

            project_file = ws_root / "project.json"
            project_file.write_text(project_json_content, encoding="utf-8")

            git_dir = ws_root / ".git"
            if not git_dir.exists():
                subprocess.run(["git", "init", "-b", "main"], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
                subprocess.run(["git", "config", "user.name", git_username], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
                user_email = host_git.get("user_email") or "reenabhandary555@gmail.com"
                subprocess.run(["git", "config", "user.email", user_email], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)

            if github_repo_url:
                remote_auth_url = f"https://x-access-token:{token}@github.com/{git_username}/{slug}.git" if token else f"https://github.com/{git_username}/{slug}.git"
                subprocess.run(["git", "remote", "remove", "origin"], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
                subprocess.run(["git", "remote", "add", "origin", remote_auth_url], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
                subprocess.run(["git", "add", "."], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
                subprocess.run(["git", "commit", "-m", f"Initial commit for {payload.name}"], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
        except Exception as exc:
            logger.warning("Local git repository workspace sync error: %s", exc)

    conn = get_db_connection()
    cursor = conn.execute(
        """
        INSERT INTO projects (name, desc, owner, dueDate, status, progress, tasks, updated, startDate, members, memberRoles, taskList, notes, deliverables, brief, attachments, workspacePath, starred, archived, gitUsername, githubRepoUrl)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            payload.name,
            desc_val,
            owner,
            payload.dueDate or "Next Month",
            payload.status or "In Progress",
            task_progress,
            task_summary,
            updated_at,
            created_at,
            json.dumps(members),
            json.dumps(member_roles),
            json.dumps(task_list),
            json.dumps(notes),
            json.dumps(deliverables),
            payload.brief or "",
            json.dumps(attachments),
            workspace_path,
            int(bool(payload.starred)),
            int(bool(payload.archived)),
            git_username,
            github_repo_url,
        ),
    )
    conn.commit()
    project_id = cursor.lastrowid
    activity_detail = f"Project created with GitHub repository ({github_repo_url})" if github_repo_url else "Project created"
    record_project_activity(conn, project_id, payload.name, "created", activity_detail, git_username or owner)
    conn.commit()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    try:
        from apps.runtime.notifications.service import notification_service
        notif_msg = f"Project '{payload.name}' created with Git user @{git_username}."
        if github_repo_url:
            notif_msg += f" GitHub Repository: {github_repo_url}"
        notification_service.emit(
            title=f"📁 Project Created: {payload.name}",
            message=notif_msg,
            type="project",
            severity="info",
            metadata={"project_id": project_id, "name": payload.name, "githubRepoUrl": github_repo_url}
        )
    except Exception:
        pass

    return {"status": "created", "project": serialize_project(row)}


@router.put("/{project_id}")
async def update_project(request: Request, project_id: int, payload: ProjectUpdate):
    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if existing is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    current_user = get_authenticated_user(request)
    existing_project = serialize_project(existing)
    if current_user and current_user.get("role") != "admin" and not project_has_write_access(existing_project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=403, detail="Permission denied")

    payload_data = payload.model_dump(exclude_unset=True)
    if not payload_data:
        conn.close()
        raise HTTPException(status_code=400, detail="No update fields provided")

    if "description" in payload_data and "desc" not in payload_data:
        payload_data["desc"] = payload_data.pop("description")
    elif "description" in payload_data:
        payload_data.pop("description")
    if "updated_at" in payload_data and "updated" not in payload_data:
        payload_data["updated"] = payload_data.pop("updated_at")
    elif "updated_at" in payload_data:
        payload_data.pop("updated_at")
    if "created_at" in payload_data and "startDate" not in payload_data:
        payload_data["startDate"] = payload_data.pop("created_at")
    elif "created_at" in payload_data:
        payload_data.pop("created_at")

    if current_user and current_user.get("role") != "admin":
        # Editors and admins may manage the project, but ownership stays with
        # the original creator and cannot be changed through a general update.
        payload_data["owner"] = existing_project.get("owner") or current_user["email"]

    if "owner" in payload_data:
        raw_owner = payload_data["owner"] or (current_user["email"] if current_user else "")
        payload_data["owner"] = "" if raw_owner.lower() == "user" else raw_owner

    if "members" in payload_data or "memberRoles" in payload_data:
        target_members = payload_data.get("members") if "members" in payload_data else existing_project.get("members", [])
        target_member_roles = payload_data.get("memberRoles") if "memberRoles" in payload_data else existing_project.get("memberRoles", [])
        raw_target_owner = payload_data.get("owner") or existing_project.get("owner") or (current_user["email"] if current_user else "")
        target_owner = "" if raw_target_owner.lower() == "user" else raw_target_owner
        normalized_members, normalized_roles = build_member_roles(target_members, target_member_roles, target_owner)
        payload_data["members"] = json.dumps(normalized_members)
        payload_data["memberRoles"] = json.dumps(normalized_roles)
    elif current_user:
        raw_owner = existing_project.get("owner") or current_user["email"] or ""
        clean_owner = "" if raw_owner.lower() == "user" else raw_owner
        normalized_members, normalized_roles = build_member_roles(existing_project.get("members", []), existing_project.get("memberRoles", []), clean_owner)
        payload_data["members"] = json.dumps(normalized_members)
        payload_data["memberRoles"] = json.dumps(normalized_roles)

    if "status" in payload_data and isinstance(payload_data["status"], str):
        st = payload_data["status"].strip().lower()
        if st in ("completed", "done"):
            payload_data["status"] = "Completed"
        elif st in ("in progress", "in-progress", "progress"):
            payload_data["status"] = "In Progress"
        elif st in ("review", "in review"):
            payload_data["status"] = "Review"
        elif st in ("planning", "plan"):
            payload_data["status"] = "Planning"

    if "taskList" in payload_data:
        task_list = payload_data["taskList"] or []
        task_list = task_list if isinstance(task_list, list) else [task_list]
        payload_data["taskList"] = json.dumps(task_list)
        completed_count = sum(1 for task in task_list if isinstance(task, dict) and task.get("done"))
        payload_data["tasks"] = f"{completed_count} / {len(task_list)}"
        payload_data["progress"] = round(completed_count * 100 / len(task_list)) if task_list else 0
        if "status" not in payload_data or payload_data.get("status") == existing_project.get("status"):
            if len(task_list) > 0 and completed_count == len(task_list):
                payload_data["status"] = "Completed"
            elif completed_count > 0 and completed_count < len(task_list):
                if existing_project.get("status") in ("Planning", "Completed"):
                    payload_data["status"] = "In Progress"
            elif completed_count == 0 and len(task_list) > 0 and existing_project.get("status") == "Completed":
                payload_data["status"] = "Planning"

    if "progress" in payload_data and ("status" not in payload_data or payload_data.get("status") == existing_project.get("status")):
        if payload_data["progress"] == 100:
            payload_data["status"] = "Completed"
        elif payload_data["progress"] > 0 and payload_data["progress"] < 100:
            if existing_project.get("status") in ("Planning", "Completed"):
                payload_data["status"] = "In Progress"
        elif payload_data["progress"] == 0 and existing_project.get("status") == "Completed":
            payload_data["status"] = "Planning"

    if payload_data.get("status") == "Completed" and "progress" not in payload_data and "taskList" not in payload_data:
        payload_data["progress"] = 100
    if "notes" in payload_data:
        notes = payload_data["notes"] or []
        payload_data["notes"] = json.dumps(notes if isinstance(notes, list) else [notes])
    if "deliverables" in payload_data:
        deliverables = payload_data["deliverables"] or []
        payload_data["deliverables"] = json.dumps(deliverables if isinstance(deliverables, list) else [deliverables])
    if "brief" in payload_data:
        payload_data["brief"] = payload_data["brief"] or ""
    if "attachments" in payload_data:
        attachments = payload_data["attachments"] or []
        payload_data["attachments"] = json.dumps(attachments if isinstance(attachments, list) else [attachments])
    if "updated" not in payload_data:
        payload_data["updated"] = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    fields = []
    values = []
    for key, value in payload_data.items():
        if key in {"members", "memberRoles", "taskList", "notes", "deliverables", "attachments"}:
            fields.append(f"{key} = ?")
            values.append(value)
        elif key in {"brief", "name", "desc", "owner", "dueDate", "status", "progress", "tasks", "updated", "startDate", "starred", "archived", "workspacePath", "gitUsername", "githubRepoUrl"}:
            if key in {"starred", "archived"}:
                value = int(bool(value))
            fields.append(f"{key} = ?")
            values.append(value)

    values.append(project_id)
    conn.execute(f"UPDATE projects SET {', '.join(fields)} WHERE id = ?", tuple(values))
    conn.commit()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()

    # Detect what actually changed to avoid duplicate or meaningless activity logs
    old_status = str(existing_project.get("status") or "In Progress").strip()
    new_status = str(row["status"] or "In Progress").strip()
    status_changed = old_status.lower() != new_status.lower()

    old_tasks = str(existing_project.get("tasks") or "0 / 0").strip()
    new_tasks = str(row["tasks"] or "0 / 0").strip()
    tasks_changed = old_tasks != new_tasks

    old_name = str(existing_project.get("name") or "").strip()
    new_name = str(row["name"] or "").strip()
    name_changed = old_name != new_name

    old_starred = bool(existing_project.get("starred"))
    new_starred = bool(row["starred"])
    starred_changed = old_starred != new_starred

    old_archived = bool(existing_project.get("archived"))
    new_archived = bool(row["archived"])
    archived_changed = old_archived != new_archived

    old_desc = str(existing_project.get("desc") or "").strip()
    new_desc = str(row["desc"] or "").strip()
    desc_changed = old_desc != new_desc

    old_brief = str(existing_project.get("brief") or "").strip()
    new_brief = str(row["brief"] or "").strip()
    brief_changed = old_brief != new_brief

    try:
        old_notes = json.dumps(existing_project.get("notes") or [], sort_keys=True)
        raw_new_notes = json.loads(row["notes"]) if isinstance(row["notes"], str) else (row["notes"] or [])
        new_notes = json.dumps(raw_new_notes, sort_keys=True)
        notes_changed = old_notes != new_notes
    except Exception:
        notes_changed = False

    try:
        old_deliv = json.dumps(existing_project.get("deliverables") or [], sort_keys=True)
        raw_new_deliv = json.loads(row["deliverables"]) if isinstance(row["deliverables"], str) else (row["deliverables"] or [])
        new_deliv = json.dumps(raw_new_deliv, sort_keys=True)
        deliverables_changed = old_deliv != new_deliv
    except Exception:
        deliverables_changed = False

    has_meaningful_change = (
        status_changed or tasks_changed or name_changed or
        desc_changed or starred_changed or archived_changed or
        brief_changed or notes_changed or deliverables_changed
    )

    if has_meaningful_change:
        if status_changed:
            action = "status updated"
            detail = f"Status changed to {new_status}"
        elif tasks_changed:
            action = "task updated"
            detail = f"Tasks updated ({new_tasks})"
        elif starred_changed:
            action = "starred" if new_starred else "unstarred"
            detail = "Project starred" if new_starred else "Project unstarred"
        elif archived_changed:
            action = "archived" if new_archived else "restored"
            detail = "Project archived" if new_archived else "Project restored"
        elif name_changed:
            action = "renamed"
            detail = f"Renamed to '{new_name}'"
        elif brief_changed:
            action = "brief updated"
            detail = "Project brief was refreshed"
        elif notes_changed:
            action = "note added"
            detail = "Project notes updated"
        elif deliverables_changed:
            action = "deliverable updated"
            detail = "Project deliverables updated"
        elif desc_changed:
            action = "updated"
            detail = "Project description updated"
        else:
            action = "updated"
            detail = "Project details updated"

        record_project_activity(conn, project_id, row["name"], action, detail, current_user["email"] if current_user else None)
        conn.commit()
    conn.close()

    # If project has a GitHub repo, sync collaborators and metadata to GitHub
    if row["githubRepoUrl"]:
        from apps.runtime.extensions.github.client import github_client
        token = github_client.get_token()
        if token:
            slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", row["name"].lower()).strip("-")
            git_user = row["gitUsername"] or "Reena-2005"

            if "members" in payload_data or "memberRoles" in payload_data:
                old_member_roles = existing_project.get("memberRoles") or []
                old_users = set()
                for om in old_member_roles:
                    ou = om.get("username") or om.get("email") or ""
                    ou = ou.strip().lstrip("@")
                    if ou and ou.lower() not in (git_user.lower(), str(row["owner"] or "").lower(), "user") and "@" not in ou:
                        old_users.add(ou.lower())

                new_member_roles = json.loads(row["memberRoles"]) if isinstance(row["memberRoles"], str) else (row["memberRoles"] or [])
                new_users = set()
                for m_item in new_member_roles:
                    m_user = m_item.get("username") or m_item.get("email") or ""
                    m_user = m_user.strip().lstrip("@")
                    if m_user and m_user.lower() not in (git_user.lower(), str(row["owner"] or "").lower(), "user") and "@" not in m_user:
                        new_users.add(m_user.lower())
                        try:
                            await github_client.add_collaborator(
                                repo=f"{git_user}/{slug}",
                                username=m_user,
                                permission=m_item.get("role", "push")
                            )
                            logger.info("Invited/updated collaborator @%s on GitHub repo %s/%s", m_user, git_user, slug)
                        except Exception as c_exc:
                            logger.warning("Could not invite collaborator @%s on GitHub: %s", m_user, c_exc)

                # Remove collaborators that were removed from the project
                removed_users = old_users - new_users
                for r_user in removed_users:
                    try:
                        await github_client.remove_collaborator(
                            repo=f"{git_user}/{slug}",
                            username=r_user
                        )
                        logger.info("Removed collaborator @%s from GitHub repo %s/%s", r_user, git_user, slug)
                    except Exception as r_exc:
                        logger.warning("Could not remove collaborator @%s on GitHub: %s", r_user, r_exc)

            # Sync project.json to GitHub repository
            try:
                updated_meta = serialize_project(row)
                await github_client.create_or_update_file(
                    repo=f"{git_user}/{slug}",
                    path="project.json",
                    content=json.dumps(updated_meta, indent=2),
                    commit_message="Sync project metadata via RETEH Assistant"
                )
            except Exception as j_exc:
                logger.debug("Project.json sync to GitHub failed: %s", j_exc)

    try:
        from apps.runtime.notifications.service import notification_service
        # Only notify once when status or major property actually changed
        if status_changed:
            if new_status == "Completed":
                notification_service.emit(
                    title=f"🎉 Project Completed: {row['name']}",
                    message=f"Project '{row['name']}' has been marked as 100% completed!",
                    type="project",
                    severity="success",
                    metadata={"project_id": project_id, "name": row["name"], "status": "Completed"}
                )
            else:
                notification_service.emit(
                    title=f"📋 Project Updated: {row['name']}",
                    message=f"Project '{row['name']}' status changed from '{old_status}' to '{new_status}'.",
                    type="project",
                    severity="info",
                    metadata={"project_id": project_id, "name": row["name"], "status": new_status}
                )
        elif name_changed:
            notification_service.emit(
                title=f"✏️ Project Renamed: {row['name']}",
                message=f"Project '{old_name}' was renamed to '{new_name}'.",
                type="project",
                severity="info",
                metadata={"project_id": project_id, "name": row["name"]}
            )
    except Exception:
        pass

    return {"status": "updated", "project": serialize_project(row)}


@router.post("/{project_id}/attachments")
async def upload_project_attachment(request: Request, project_id: int, file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(status_code=400, detail="No file uploaded")

    current_user = get_authenticated_user(request)

    conn = get_db_connection()
    existing = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if existing is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    project = serialize_project(existing)
    if current_user and not project_has_write_access(project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=403, detail="Permission denied")

    if current_user and not project_is_visible_to_user(project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    attachments = []
    attachments_raw = existing["attachments"]
    if isinstance(attachments_raw, str):
        try:
            parsed = json.loads(attachments_raw)
            attachments = parsed if isinstance(parsed, list) else []
        except (TypeError, ValueError):
            attachments = []
    elif isinstance(attachments_raw, list):
        attachments = attachments_raw

    safe_name = Path(file.filename).name
    attachment_dir = get_db_path().resolve().parent / "project_attachments" / str(project_id)
    attachment_dir.mkdir(parents=True, exist_ok=True)
    target_path = attachment_dir / safe_name

    if target_path.exists():
        target_path.unlink()

    with target_path.open("wb") as file_buffer:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            file_buffer.write(chunk)

    if safe_name not in attachments:
        attachments.append(safe_name)

    conn.execute(
        "UPDATE projects SET attachments = ?, updated = ? WHERE id = ?",
        (json.dumps(attachments), datetime.now().strftime("%Y-%m-%d %H:%M:%S"), project_id),
    )
    record_project_activity(conn, project_id, project["name"], "attachment added", f"Uploaded {safe_name}", current_user["email"] if current_user else None)
    conn.commit()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    return {"status": "uploaded", "project": serialize_project(row)}


@router.get("/{project_id}/attachments/{file_name}")
async def download_project_attachment(request: Request, project_id: int, file_name: str, download: bool = False):
    current_user = get_authenticated_user(request)
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()
    if row is None:
        raise HTTPException(status_code=404, detail="Project not found")

    project = serialize_project(row)
    if current_user and not project_is_visible_to_user(project, current_user["email"]):
        raise HTTPException(status_code=404, detail="Project not found")
    if file_name not in project["attachments"]:
        raise HTTPException(status_code=404, detail="Attachment not found")

    safe_name = Path(file_name).name
    target_path = get_db_path().resolve().parent / "project_attachments" / str(project_id) / safe_name
    if not target_path.is_file():
        raise HTTPException(status_code=404, detail="Attachment file not found")

    media_type, _ = mimetypes.guess_type(safe_name)
    if not media_type:
        ext = safe_name.split(".")[-1].lower() if "." in safe_name else ""
        if ext == "pdf":
            media_type = "application/pdf"
        elif ext in ("png", "jpg", "jpeg", "webp", "gif", "svg"):
            media_type = f"image/{'svg+xml' if ext == 'svg' else ('jpeg' if ext == 'jpg' else ext)}"
        elif ext in ("txt", "md", "json", "py", "js", "html", "css", "csv"):
            media_type = "text/plain"
        else:
            media_type = "application/octet-stream"

    disp_type = "attachment" if download else "inline"
    return FileResponse(
        target_path,
        filename=safe_name,
        media_type=media_type,
        content_disposition_type=disp_type
    )


@router.delete("/{project_id}/attachments/{file_name}")
async def delete_project_attachment(request: Request, project_id: int, file_name: str):
    current_user = get_authenticated_user(request)
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    project = serialize_project(row)
    if current_user and not project_has_write_access(project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=403, detail="Permission denied")
    if file_name not in project["attachments"]:
        conn.close()
        raise HTTPException(status_code=404, detail="Attachment not found")

    attachments = [name for name in project["attachments"] if name != file_name]
    conn.execute("UPDATE projects SET attachments = ?, updated = ? WHERE id = ?", (json.dumps(attachments), datetime.now().strftime("%Y-%m-%d %H:%M:%S"), project_id))
    record_project_activity(conn, project_id, project["name"], "attachment removed", f"Removed {Path(file_name).name}", current_user["email"] if current_user else None)
    conn.commit()
    updated_row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    safe_name = Path(file_name).name
    target_path = get_db_path().resolve().parent / "project_attachments" / str(project_id) / safe_name
    if target_path.is_file():
        target_path.unlink()
    return {"status": "deleted", "project": serialize_project(updated_row)}


@router.delete("/{project_id}")
async def delete_project(request: Request, project_id: int, delete_github_repo: bool = True):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    current_user = get_authenticated_user(request)
    project = serialize_project(row)
    if current_user and current_user.get("role") != "admin" and not project_has_write_access(project, current_user["email"], current_user.get("role")):
        conn.close()
        raise HTTPException(status_code=403, detail="Permission denied")

    if current_user and current_user.get("role") != "admin" and not project_is_visible_to_user(project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    # Delete remote GitHub repo if requested and linked
    github_delete_result = None
    github_delete_error = None
    if delete_github_repo and project.get("githubRepoUrl"):
        from apps.runtime.extensions.github.client import github_client
        token = github_client.get_token()
        if token:
            slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", project["name"].lower()).strip("-")
            git_user = project.get("gitUsername") or "Reena-2005"
            try:
                del_res = await github_client.delete_repository(repo=f"{git_user}/{slug}", token=token)
                github_delete_result = del_res.get("status")
                logger.info("Successfully deleted remote GitHub repository: %s/%s", git_user, slug)
            except Exception as exc:
                github_delete_error = str(exc)
                logger.warning("Failed to delete remote GitHub repository %s/%s: %s", git_user, slug, exc)

    record_project_activity(conn, project_id, project["name"], "deleted", "Project deleted", current_user["email"] if current_user else None)
    conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
    conn.commit()
    conn.close()

    attachment_root = get_db_path().resolve().parent / "project_attachments"
    attachment_dir = (attachment_root / str(project_id)).resolve()
    if attachment_dir.parent == attachment_root.resolve() and attachment_dir.exists():
        shutil.rmtree(attachment_dir)

    # Clean local workspace directory
    ws_path = project.get("workspacePath")
    if ws_path:
        path_obj = Path(ws_path)
        if not path_obj.is_absolute():
            base = get_db_path().resolve().parent
            path_obj = (base / path_obj).resolve()
        if path_obj.exists() and path_obj.is_dir():
            try:
                def handle_remove_readonly(func, path, exc):
                    import stat
                    os.chmod(path, stat.S_IWRITE)
                    func(path)
                shutil.rmtree(path_obj, onerror=handle_remove_readonly)
            except Exception as exc:
                logger.warning("Could not delete workspace directory %s: %s", path_obj, exc)

    try:
        from apps.runtime.notifications.service import notification_service
        notif_msg = f"Project '{project['name']}' was permanently removed."
        if github_delete_result == "deleted":
            notif_msg += " Remote GitHub repository was also deleted."
        elif github_delete_error:
            notif_msg += f" Note on GitHub: {github_delete_error}"
        notification_service.emit(
            title=f"🗑️ Project Deleted: {project['name']}",
            message=notif_msg,
            type="project",
            severity="warning" if not github_delete_error else "info",
            metadata={"project_id": project_id, "name": project["name"]}
        )
    except Exception:
        pass

    return {
        "status": "deleted",
        "deleted": True,
        "id": project_id,
        "githubRepoDeleted": github_delete_result == "deleted",
        "githubMessage": github_delete_error
    }


@router.post("/{project_id}/generate-plan")
async def generate_project_plan(request: Request, project_id: int):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    current_user = get_authenticated_user(request)
    project = serialize_project(row)
    if current_user and not project_has_write_access(project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=403, detail="Permission denied")

    name = project["name"]
    desc = project["desc"] or project.get("description") or "Project implementation"
    brief = project.get("brief") or ""
    existing_tasks = project.get("taskList") or []
    existing_deliverables = project.get("deliverables") or []

    # Prompt the AI Orchestrator / Model to generate a tailored plan
    planning_prompt = f"""You are an elite software architect and engineering lead.
Analyze this project and generate 4 to 6 concrete, actionable technical tasks and 3 to 4 milestones/deliverables.

PROJECT DETAILS:
- Title: {name}
- Overview: {desc}
- Brief / Architecture Charter: {brief or 'Not provided'}
- Existing Deliverables: {json.dumps(existing_deliverables)}
- Existing Tasks: {json.dumps([t.get('title') for t in existing_tasks])}

Respond ONLY in valid JSON format with this exact structure:
{{
  "tasks": [
    {{"title": "Specific actionable task", "priority": "high"|"medium"|"low"}}
  ],
  "deliverables": [
    "Milestone or deliverable name"
  ],
  "summary": "1-sentence summary of the architectural strategy"
}}
Do NOT wrap with markdown quotes or other commentary if possible."""

    generated_tasks = []
    generated_deliverables = []
    plan_summary = ""

    try:
        from apps.runtime.core.orchestrator.orchestrator import orchestrator
        model_res = await orchestrator.process_chat(
            message=planning_prompt,
            session_id=f"project_plan_{project_id}"
        )
        content = (model_res.content or "").strip()
        if "```json" in content:
            content = content.split("```json", 1)[1].split("```", 1)[0].strip()
        elif "```" in content:
            content = content.split("```", 1)[1].split("```", 1)[0].strip()

        start_idx = content.find("{")
        end_idx = content.rfind("}")
        if start_idx != -1 and end_idx != -1:
            parsed = json.loads(content[start_idx:end_idx + 1])
            if isinstance(parsed.get("tasks"), list):
                for idx, t in enumerate(parsed["tasks"]):
                    if isinstance(t, dict) and t.get("title"):
                        generated_tasks.append({
                            "id": int(datetime.now().timestamp() * 1000) + idx + 1,
                            "title": str(t["title"]).strip(),
                            "done": False,
                            "priority": str(t.get("priority") or "medium").lower() if str(t.get("priority", "")).lower() in {"high", "medium", "low"} else "medium"
                        })
            if isinstance(parsed.get("deliverables"), list):
                for d in parsed["deliverables"]:
                    if isinstance(d, str) and d.strip():
                        generated_deliverables.append(d.strip())
            if parsed.get("summary"):
                plan_summary = str(parsed["summary"]).strip()
    except Exception as e:
        print(f"[GeneratePlan] LLM parsing failed or unavailable: {e}")

    # Fallback if model didn't return valid tasks
    if not generated_tasks:
        generated_tasks = [
            {"id": int(datetime.now().timestamp() * 1000) + 1, "title": f"Requirements specification & scope for {name}", "done": False, "priority": "high"},
            {"id": int(datetime.now().timestamp() * 1000) + 2, "title": f"System architecture & schema design for {name}", "done": False, "priority": "high"},
            {"id": int(datetime.now().timestamp() * 1000) + 3, "title": f"Core feature implementation ({desc[:40]})", "done": False, "priority": "medium"},
            {"id": int(datetime.now().timestamp() * 1000) + 4, "title": "Automated unit and integration test suite", "done": False, "priority": "medium"},
            {"id": int(datetime.now().timestamp() * 1000) + 5, "title": "Security audit, performance tuning & staging review", "done": False, "priority": "high"},
            {"id": int(datetime.now().timestamp() * 1000) + 6, "title": "Production deployment, release notes & monitoring", "done": False, "priority": "low"},
        ]

    if not generated_deliverables:
        generated_deliverables = [
            f"{name} Architecture Blueprint",
            "Functional Prototype & API Spec",
            "Test & QA Verification Sign-off",
            "Deployment Guide & Release Notes"
        ]

    # Merge avoiding exact duplicates
    existing_titles = {t.get("title", "").strip().lower() for t in existing_tasks}
    new_tasks = [t for t in generated_tasks if t["title"].strip().lower() not in existing_titles]
    merged_tasks = existing_tasks + new_tasks

    completed_count = sum(1 for t in merged_tasks if t.get("done"))
    total_count = len(merged_tasks)
    task_summary = f"{completed_count} / {total_count}" if total_count else "0 / 0"
    progress = round(completed_count * 100 / total_count) if total_count else 0

    merged_deliverables = list(dict.fromkeys(existing_deliverables + generated_deliverables))

    summary_suffix = f" Strategy: {plan_summary}" if plan_summary else ""
    generated_note = f"AI Action Plan generated on {datetime.now().strftime('%Y-%m-%d %H:%M')}: Added {len(new_tasks)} structured tasks and {len(generated_deliverables)} milestones.{summary_suffix}"
    merged_notes = (project.get("notes") or []) + [generated_note]

    conn.execute(
        """
        UPDATE projects SET taskList = ?, tasks = ?, progress = ?, deliverables = ?, notes = ?, updated = ?
        WHERE id = ?
        """,
        (
            json.dumps(merged_tasks),
            task_summary,
            progress,
            json.dumps(merged_deliverables),
            json.dumps(merged_notes),
            datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            project_id,
        ),
    )
    record_project_activity(conn, project_id, name, "plan generated", f"AI generated {len(new_tasks)} tasks and {len(generated_deliverables)} deliverables", current_user["email"] if current_user else "AI Agent")
    conn.commit()
    updated_row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    try:
        from apps.runtime.notifications.service import notification_service
        notification_service.emit(
            title=f"⚡ Plan Generated: {name}",
            message=f"AI generated {len(new_tasks)} tasks and {len(generated_deliverables)} deliverables for '{name}'.",
            type="project",
            severity="success",
            metadata={"project_id": project_id, "name": name, "tasks_count": len(new_tasks)}
        )
    except Exception:
        pass

    return {"status": "generated", "project": serialize_project(updated_row)}


@router.post("/{project_id}/tasks/{task_id}/execute")
async def execute_project_task(request: Request, project_id: int, task_id: int):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    current_user = get_authenticated_user(request)
    project = serialize_project(row)
    if current_user and not project_has_write_access(project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=403, detail="Permission denied")

    task_list = project.get("taskList") or []
    target_task = None
    target_idx = -1
    for idx, t in enumerate(task_list):
        if t.get("id") == task_id or str(t.get("id")) == str(task_id):
            target_task = t
            target_idx = idx
            break

    if target_task is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Task not found in project")

    task_title = target_task.get("title", "Project Task")
    brief = project.get("brief") or ""
    deliverables = project.get("deliverables") or []

    # Prompt the agent to autonomously execute the task
    exec_prompt = f"""You are an autonomous senior software engineer and system architect.
Your objective is to execute the following project task with production-quality code, technical details, and verification steps.

PROJECT CONTEXT:
- Project Name: {project['name']}
- Overview: {project['desc']}
- Brief / Architecture Charter: {brief or 'N/A'}
- Milestones / Deliverables: {json.dumps(deliverables)}

TASK TO EXECUTE:
"{task_title}"

INSTRUCTIONS:
1. Provide a concrete execution summary.
2. If code, configuration, or technical schemas are required, write complete, production-ready code blocks.
3. Outline verification steps showing how this task was tested or validated.
Keep your response structured, concise, and highly actionable."""

    execution_output = ""
    try:
        from apps.runtime.core.orchestrator.orchestrator import orchestrator
        res = await orchestrator.process_chat(
            message=exec_prompt,
            session_id=f"project_{project_id}"
        )
        execution_output = res.content or "Task executed successfully."
    except Exception as e:
        execution_output = f"Execution completed with note: {str(e)}"

    # Mark task as completed
    target_task["done"] = True
    task_list[target_idx] = target_task

    completed_count = sum(1 for t in task_list if t.get("done"))
    total_count = len(task_list)
    task_summary = f"{completed_count} / {total_count}" if total_count else "0 / 0"
    progress = round(completed_count * 100 / total_count) if total_count else 0

    next_status = project.get("status") or "In Progress"
    if total_count > 0 and completed_count == total_count:
        next_status = "Completed"
    elif completed_count > 0 and completed_count < total_count:
        if next_status in ("Planning", "Completed"):
            next_status = "In Progress"

    # Add audit log note
    note_snippet = (execution_output.split("\n")[0] if execution_output else "Completed").strip()[:100]
    exec_note = f"🤖 AI Executed Task '{task_title}' on {datetime.now().strftime('%Y-%m-%d %H:%M')}: {note_snippet}"
    merged_notes = (project.get("notes") or []) + [exec_note]

    conn.execute(
        """
        UPDATE projects SET taskList = ?, tasks = ?, progress = ?, status = ?, notes = ?, updated = ?
        WHERE id = ?
        """,
        (
            json.dumps(task_list),
            task_summary,
            progress,
            next_status,
            json.dumps(merged_notes),
            datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            project_id,
        ),
    )
    record_project_activity(conn, project_id, project["name"], "task executed", f"AI autonomously executed: {task_title}", current_user["email"] if current_user else "AI Agent")
    conn.commit()
    updated_row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    return {
        "status": "executed",
        "project": serialize_project(updated_row),
        "task_id": task_id,
        "execution_result": execution_output
    }


class WorkspaceBindRequest(BaseModel):
    workspacePath: str
    create_if_missing: Optional[bool] = True


@router.post("/{project_id}/bind-workspace")
async def bind_project_workspace(request: Request, project_id: int, payload: WorkspaceBindRequest):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    current_user = get_authenticated_user(request)
    project = serialize_project(row)
    if current_user and not project_has_write_access(project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=403, detail="Permission denied")

    raw_path = (payload.workspacePath or "").strip()
    if not raw_path:
        conn.close()
        raise HTTPException(status_code=400, detail="Workspace path cannot be empty")

    path_obj = Path(raw_path)
    if not path_obj.is_absolute():
        base = get_db_path().resolve().parent
        path_obj = (base / path_obj).resolve()

    if payload.create_if_missing and not path_obj.exists():
        path_obj.mkdir(parents=True, exist_ok=True)
    elif not path_obj.exists():
        conn.close()
        raise HTTPException(status_code=400, detail=f"Directory does not exist: {raw_path}")

    resolved_str = str(path_obj)
    conn.execute(
        "UPDATE projects SET workspacePath = ?, updated = ? WHERE id = ?",
        (resolved_str, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), project_id),
    )
    record_project_activity(conn, project_id, project["name"], "workspace bound", f"Linked workspace to {resolved_str}", current_user["email"] if current_user else None)
    conn.commit()
    updated_row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    return {
        "status": "bound",
        "workspacePath": resolved_str,
        "project": serialize_project(updated_row),
    }


@router.get("/{project_id}/workspace-files")
async def get_project_workspace_files(request: Request, project_id: int):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()
    if row is None:
        raise HTTPException(status_code=404, detail="Project not found")

    current_user = get_authenticated_user(request)
    project = serialize_project(row)
    if current_user and not project_is_visible_to_user(project, current_user["email"]):
        raise HTTPException(status_code=404, detail="Project not found")

    ws_path = project.get("workspacePath")
    if not ws_path or not Path(ws_path).exists() or not Path(ws_path).is_dir():
        return {
            "bound": False,
            "workspacePath": ws_path or "",
            "files": [],
            "message": "No valid workspace folder bound to this project."
        }

    root = Path(ws_path).resolve()
    ignored_dirs = {".git", ".venv", "node_modules", "__pycache__", ".idea", ".vscode", "dist", "build"}
    files_list = []

    try:
        for p in root.rglob("*"):
            if any(part in ignored_dirs for part in p.parts):
                continue
            if p.is_file():
                rel_path = str(p.relative_to(root)).replace("\\", "/")
                stat = p.stat()
                files_list.append({
                    "name": rel_path,
                    "filename": p.name,
                    "size": stat.st_size,
                    "modified": datetime.fromtimestamp(stat.st_mtime).strftime("%Y-%m-%d %H:%M"),
                    "extension": p.suffix.lower()
                })
                if len(files_list) >= 200:
                    break
    except Exception as e:
        return {"bound": True, "workspacePath": str(root), "files": [], "error": str(e)}

    return {
        "bound": True,
        "workspacePath": str(root),
        "files": files_list
    }


@router.get("/{project_id}/workspace-file-content")
async def get_workspace_file_content(request: Request, project_id: int, file_path: str):
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()
    if row is None:
        raise HTTPException(status_code=404, detail="Project not found")

    current_user = get_authenticated_user(request)
    project = serialize_project(row)
    if current_user and not project_is_visible_to_user(project, current_user["email"]):
        raise HTTPException(status_code=404, detail="Project not found")

    ws_path = project.get("workspacePath")
    if not ws_path:
        raise HTTPException(status_code=400, detail="No workspace folder bound to project")

    root = Path(ws_path).resolve()
    target_file = (root / file_path).resolve()

    # Prevent directory traversal
    if not target_file.is_relative_to(root) or not target_file.is_file():
        raise HTTPException(status_code=404, detail="File not found in workspace")

    if target_file.stat().st_size > 500 * 1024:
        raise HTTPException(status_code=400, detail="File too large to preview (>500KB)")

    try:
        content = target_file.read_text(encoding="utf-8", errors="replace")
        return {
            "name": file_path,
            "filename": target_file.name,
            "size": target_file.stat().st_size,
            "content": content
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not read file: {str(e)}")


@router.post("/{project_id}/sync-github")
async def sync_project_to_github(request: Request, project_id: int):
    """Save/sync the project's files (README.md, project.json, etc.) directly to the GitHub repository."""
    from apps.runtime.extensions.github.client import github_client, get_host_git_config
    conn = get_db_connection()
    row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if row is None:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    current_user = get_authenticated_user(request)
    project = serialize_project(row)
    if current_user and not project_has_write_access(project, current_user["email"]):
        conn.close()
        raise HTTPException(status_code=403, detail="Permission denied")

    token = github_client.get_token()
    if not token:
        conn.close()
        raise HTTPException(status_code=400, detail="GitHub integration is not connected. Please connect GitHub in Control Center.")

    host_git = get_host_git_config()
    git_username = project.get("gitUsername") or project.get("owner") or host_git.get("user_name") or "Reena-2005"
    slug = re.sub(r"[^a-zA-Z0-9_-]+", "-", project["name"].lower()).strip("-") or "project"

    # 1. Ensure remote repo exists
    repo_res = await github_client.create_repository(
        name=slug,
        description=project.get("desc") or project.get("description") or "",
        private=False,
        auto_init=True,
        token=token
    )
    github_repo_url = repo_res.get("html_url") or f"https://github.com/{git_username}/{slug}"

    # 2. Prepare README.md & project.json
    readme_content = (
        f"# {project['name']}\n\n"
        f"{project.get('desc') or project.get('description') or 'Project repository initialized by RETEH Assistant.'}\n\n"
        f"## Project Details\n"
        f"- **Owner**: @{git_username}\n"
        f"- **Status**: {project.get('status') or 'In Progress'}\n"
        f"- **Due Date**: {project.get('dueDate') or 'Next Month'}\n"
        f"- **Members**: {', '.join(project.get('members') or []) or 'None'}\n"
        f"- **Created**: {project.get('startDate') or project.get('created_at') or ''}\n\n"
        f"## Overview\n"
        f"{project.get('brief') or project.get('desc') or 'Project workspace initialized and managed via RETEH Personal Assistant.'}\n\n"
        f"---\n"
        f"*Created and synchronized with [RETEH Personal Assistant](https://github.com/{git_username})*\n"
    )

    project_data_payload = {
        "id": project.get("id"),
        "name": project["name"],
        "slug": slug,
        "description": project.get("desc") or project.get("description") or "",
        "owner": project.get("owner"),
        "gitUsername": git_username,
        "status": project.get("status") or "In Progress",
        "dueDate": project.get("dueDate") or "Next Month",
        "progress": project.get("progress", 0),
        "tasks": project.get("tasks", "0 / 0"),
        "taskList": project.get("taskList") or [],
        "members": project.get("members") or [],
        "memberRoles": project.get("memberRoles") or [],
        "notes": project.get("notes") or [],
        "deliverables": project.get("deliverables") or [],
        "brief": project.get("brief") or "",
        "createdAt": project.get("startDate") or project.get("created_at"),
        "updatedAt": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "githubRepoUrl": github_repo_url,
        "workspacePath": project.get("workspacePath") or f"workspace/projects/{slug}",
    }
    project_json_content = json.dumps(project_data_payload, indent=2)

    # 3. Commit both files directly to GitHub
    await github_client.create_or_update_file(
        repo=f"{git_username}/{slug}",
        path="README.md",
        content=readme_content,
        commit_message=f"Sync {project['name']} documentation via RETEH"
    )

    await github_client.create_or_update_file(
        repo=f"{git_username}/{slug}",
        path="project.json",
        content=project_json_content,
        commit_message=f"Sync {project['name']} project configuration"
    )

    # Automatically invite collaborators on GitHub (GitHub sends official email invitations)
    for m_item in (project.get("memberRoles") or []):
        m_user = m_item.get("username") or m_item.get("email") or ""
        m_user = m_user.strip().lstrip("@")
        if m_user and m_user.lower() not in (git_username.lower(), str(project.get("owner") or "").lower(), "user") and "@" not in m_user:
            try:
                await github_client.add_collaborator(
                    repo=f"{git_username}/{slug}",
                    username=m_user,
                    permission=m_item.get("role", "push")
                )
                logger.info("Invited collaborator @%s to GitHub repo %s/%s", m_user, git_username, slug)
            except Exception as c_exc:
                logger.warning("Could not invite collaborator @%s on GitHub: %s", m_user, c_exc)

    # 4. Update DB
    conn.execute(
        "UPDATE projects SET githubRepoUrl = ?, updated = ? WHERE id = ?",
        (github_repo_url, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), project_id)
    )
    conn.commit()
    updated_row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    conn.close()

    # 5. Sync local workspace if exists
    ws_root = Path(__file__).resolve().parents[4] / "workspace" / "projects" / slug
    try:
        git_env = {**os.environ, "GIT_TERMINAL_PROMPT": "0", "GCM_INTERACTIVE": "never"}
        ws_root.mkdir(parents=True, exist_ok=True)
        (ws_root / "README.md").write_text(readme_content, encoding="utf-8")
        (ws_root / "project.json").write_text(project_json_content, encoding="utf-8")
        remote_auth_url = f"https://x-access-token:{token}@github.com/{git_username}/{slug}.git"
        subprocess.run(["git", "init", "-b", "main"], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
        subprocess.run(["git", "config", "user.name", git_username], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
        subprocess.run(["git", "remote", "remove", "origin"], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
        subprocess.run(["git", "remote", "add", "origin", remote_auth_url], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
        subprocess.run(["git", "add", "."], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
        subprocess.run(["git", "commit", "-m", f"Sync project files for {project['name']}"], cwd=str(ws_root), capture_output=True, timeout=5, env=git_env, shell=True)
    except Exception as exc:
        logger.warning("Local workspace git sync error in sync_project_to_github: %s", exc)

    return {
        "status": "synced",
        "githubRepoUrl": github_repo_url,
        "files": ["README.md", "project.json"],
        "project": serialize_project(updated_row)
    }



