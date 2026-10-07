import json
import time
from datetime import datetime
from typing import Optional, List, Dict, Any

from apps.runtime.tools.execution import ToolResult
from apps.runtime.api.routes.projects import (
    get_db_connection,
    serialize_project,
    record_project_activity,
    build_member_roles,
)


class ProjectTools:
    """Built-in tools for interacting with Projects and Tasks from AI Agents."""

    @staticmethod
    def list_projects(owner: Optional[str] = None, status: Optional[str] = None) -> ToolResult:
        start_time = time.time()
        try:
            conn = get_db_connection()
            query = "SELECT * FROM projects"
            params = []
            clauses = []
            if owner:
                clauses.append("lower(owner) = lower(?)")
                params.append(owner)
            if status:
                clauses.append("lower(status) = lower(?)")
                params.append(status)

            if clauses:
                query += " WHERE " + " AND ".join(clauses)
            query += " ORDER BY id DESC"

            rows = conn.execute(query, tuple(params)).fetchall()
            conn.close()

            projects = [serialize_project(r) for r in rows]
            summary = [
                {
                    "id": p["id"],
                    "name": p["name"],
                    "status": p["status"],
                    "progress": f"{p['progress']}%",
                    "tasks": p["tasks"],
                    "owner": p["owner"],
                    "pending_tasks": [t["title"] for t in (p.get("taskList") or []) if not t.get("done")],
                }
                for p in projects
            ]

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(
                tool="project.list",
                status="success",
                output=summary,
                duration_ms=elapsed,
            )
        except Exception as e:
            return ToolResult(tool="project.list", status="error", error=str(e))

    @staticmethod
    def get_project(project_id: Optional[int] = None, name: Optional[str] = None) -> ToolResult:
        start_time = time.time()
        try:
            conn = get_db_connection()
            if project_id is not None:
                row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            elif name:
                row = conn.execute("SELECT * FROM projects WHERE lower(name) LIKE lower(?) ORDER BY id DESC LIMIT 1", (f"%{name}%",)).fetchone()
            else:
                conn.close()
                return ToolResult(tool="project.get", status="error", error="Either project_id or name must be provided")

            conn.close()
            if not row:
                return ToolResult(tool="project.get", status="error", error="Project not found")

            project = serialize_project(row)
            elapsed = (time.time() - start_time) * 1000
            return ToolResult(
                tool="project.get",
                status="success",
                output=project,
                duration_ms=elapsed,
            )
        except Exception as e:
            return ToolResult(tool="project.get", status="error", error=str(e))

    @staticmethod
    def create_project(
        name: str,
        desc: str = "",
        owner: str = "",
        dueDate: str = "Next Month",
        status: str = "In Progress",
        members: Optional[List[str]] = None,
        tasks: Optional[List[str]] = None,
    ) -> ToolResult:
        start_time = time.time()
        try:
            clean_owner = "" if (owner or "").lower() == "user" else (owner or "")
            member_list = [m for m in (members or []) if m and m.lower() != "user"]
            if clean_owner and clean_owner not in member_list:
                member_list.append(clean_owner)

            member_list, member_roles = build_member_roles(member_list, None, clean_owner)

            task_list = []
            if tasks:
                for idx, t in enumerate(tasks, start=1):
                    task_list.append({"id": int(time.time() * 1000) + idx, "title": str(t), "done": False})

            task_count = len(task_list)
            task_summary = f"0 / {task_count}" if task_count > 0 else "0 / 0"
            created_at = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

            conn = get_db_connection()
            cursor = conn.execute(
                """
                INSERT INTO projects (name, desc, owner, dueDate, status, progress, tasks, updated, startDate, members, memberRoles, taskList, notes, deliverables, brief, attachments, starred, archived)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
                """,
                (
                    name,
                    desc,
                    owner,
                    dueDate,
                    status,
                    0,
                    task_summary,
                    created_at,
                    datetime.now().strftime("%Y-%m-%d"),
                    json.dumps(member_list),
                    json.dumps(member_roles),
                    json.dumps(task_list),
                    json.dumps([]),
                    json.dumps([]),
                    "",
                    json.dumps([]),
                ),
            )
            conn.commit()
            project_id = cursor.lastrowid
            record_project_activity(conn, project_id, name, "created", f"Created by agent for {owner}", "AI Agent")
            conn.commit()
            row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            conn.close()

            project = serialize_project(row)
            elapsed = (time.time() - start_time) * 1000
            return ToolResult(
                tool="project.create",
                status="success",
                output=f"Created project '{name}' (ID: {project_id}) with {task_count} tasks.",
                duration_ms=elapsed,
            )
        except Exception as e:
            return ToolResult(tool="project.create", status="error", error=str(e))

    @staticmethod
    def add_task(title: str, project_id: Optional[int] = None, project_name: Optional[str] = None) -> ToolResult:
        start_time = time.time()
        try:
            conn = get_db_connection()
            if project_id is not None:
                row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            elif project_name:
                row = conn.execute("SELECT * FROM projects WHERE lower(name) LIKE lower(?) ORDER BY id DESC LIMIT 1", (f"%{project_name}%",)).fetchone()
            else:
                conn.close()
                return ToolResult(tool="project.add_task", status="error", error="Either project_id or project_name must be provided")

            if not row:
                conn.close()
                return ToolResult(tool="project.add_task", status="error", error="Project not found")

            project = serialize_project(row)
            task_list = project.get("taskList") or []
            new_task = {"id": int(time.time() * 1000), "title": title, "done": False}
            task_list.append(new_task)

            completed = sum(1 for t in task_list if t.get("done"))
            total = len(task_list)
            tasks_str = f"{completed} / {total}"
            progress = round(completed * 100 / total) if total > 0 else 0

            conn.execute(
                "UPDATE projects SET taskList = ?, tasks = ?, progress = ?, updated = ? WHERE id = ?",
                (json.dumps(task_list), tasks_str, progress, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), project["id"]),
            )
            record_project_activity(conn, project["id"], project["name"], "task added", f"Added task: {title}", "AI Agent")
            conn.commit()
            conn.close()

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(
                tool="project.add_task",
                status="success",
                output=f"Added task '{title}' to project '{project['name']}' (Total: {tasks_str}).",
                duration_ms=elapsed,
            )
        except Exception as e:
            return ToolResult(tool="project.add_task", status="error", error=str(e))

    @staticmethod
    def update_task(
        project_id: Optional[int] = None,
        project_name: Optional[str] = None,
        task_id: Optional[int] = None,
        task_title: Optional[str] = None,
        done: bool = True,
    ) -> ToolResult:
        start_time = time.time()
        try:
            conn = get_db_connection()
            if project_id is not None:
                row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            elif project_name:
                row = conn.execute("SELECT * FROM projects WHERE lower(name) LIKE lower(?) ORDER BY id DESC LIMIT 1", (f"%{project_name}%",)).fetchone()
            else:
                conn.close()
                return ToolResult(tool="project.update_task", status="error", error="Either project_id or project_name must be provided")

            if not row:
                conn.close()
                return ToolResult(tool="project.update_task", status="error", error="Project not found")

            project = serialize_project(row)
            task_list = project.get("taskList") or []
            updated = False
            target_title = task_title

            for t in task_list:
                if (task_id is not None and t.get("id") == task_id) or (task_title and str(task_title).lower() in str(t.get("title", "")).lower()):
                    t["done"] = bool(done)
                    target_title = t.get("title")
                    updated = True
                    break

            if not updated:
                conn.close()
                return ToolResult(tool="project.update_task", status="error", error="Matching task not found in project")

            completed = sum(1 for t in task_list if t.get("done"))
            total = len(task_list)
            tasks_str = f"{completed} / {total}"
            progress = round(completed * 100 / total) if total > 0 else 0

            conn.execute(
                "UPDATE projects SET taskList = ?, tasks = ?, progress = ?, updated = ? WHERE id = ?",
                (json.dumps(task_list), tasks_str, progress, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), project["id"]),
            )
            action_label = "completed" if done else "reopened"
            record_project_activity(conn, project["id"], project["name"], f"task {action_label}", f"Task '{target_title}' marked as {action_label}", "AI Agent")
            conn.commit()
            conn.close()

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(
                tool="project.update_task",
                status="success",
                output=f"Task '{target_title}' in project '{project['name']}' is now marked as {'done' if done else 'pending'} ({progress}% complete).",
                duration_ms=elapsed,
            )
        except Exception as e:
            return ToolResult(tool="project.update_task", status="error", error=str(e))

    @staticmethod
    def add_note(note: str, project_id: Optional[int] = None, project_name: Optional[str] = None) -> ToolResult:
        start_time = time.time()
        try:
            conn = get_db_connection()
            if project_id is not None:
                row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            elif project_name:
                row = conn.execute("SELECT * FROM projects WHERE lower(name) LIKE lower(?) ORDER BY id DESC LIMIT 1", (f"%{project_name}%",)).fetchone()
            else:
                conn.close()
                return ToolResult(tool="project.add_note", status="error", error="Either project_id or project_name must be provided")

            if not row:
                conn.close()
                return ToolResult(tool="project.add_note", status="error", error="Project not found")

            project = serialize_project(row)
            notes = project.get("notes") or []
            notes.append(note)

            conn.execute(
                "UPDATE projects SET notes = ?, updated = ? WHERE id = ?",
                (json.dumps(notes), datetime.now().strftime("%Y-%m-%d %H:%M:%S"), project["id"]),
            )
            record_project_activity(conn, project["id"], project["name"], "note added", f"Added note: {note}", "AI Agent")
            conn.commit()
            conn.close()

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(
                tool="project.add_note",
                status="success",
                output=f"Added note to project '{project['name']}': {note}",
                duration_ms=elapsed,
            )
        except Exception as e:
            return ToolResult(tool="project.add_note", status="error", error=str(e))
