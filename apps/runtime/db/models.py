import json
from datetime import datetime
from typing import Any, Dict, List, Optional
from sqlalchemy import Column, Integer, String, Text
from apps.runtime.db.session import Base

class ProjectORM(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String, nullable=False)
    desc = Column(Text, nullable=True, default="")
    owner = Column(String, nullable=True, default="")
    dueDate = Column(String, nullable=True, default="Next Month")
    status = Column(String, nullable=True, default="In Progress")
    progress = Column(Integer, nullable=True, default=0)
    tasks = Column(String, nullable=True, default="0 / 5")
    updated = Column(String, nullable=True)
    startDate = Column(String, nullable=True)
    members = Column(Text, nullable=True, default="[]")
    memberRoles = Column(Text, nullable=True, default="[]")
    taskList = Column(Text, nullable=True, default="[]")
    notes = Column(Text, nullable=True, default="[]")
    deliverables = Column(Text, nullable=True, default="[]")
    brief = Column(Text, nullable=True, default="")
    attachments = Column(Text, nullable=True, default="[]")
    workspacePath = Column(String, nullable=True, default="")
    starred = Column(Integer, nullable=True, default=0)
    archived = Column(Integer, nullable=True, default=0)

    @property
    def description(self) -> str:
        return self.desc or ""

    @description.setter
    def description(self, value: str):
        self.desc = value

    @property
    def created_at(self) -> str:
        return self.startDate or ""

    @created_at.setter
    def created_at(self, value: str):
        self.startDate = value

    @property
    def updated_at(self) -> str:
        return self.updated or ""

    @updated_at.setter
    def updated_at(self, value: str):
        self.updated = value

    def to_dict(self) -> Dict[str, Any]:
        def parse_json(val: Any) -> Any:
            if isinstance(val, str):
                try:
                    return json.loads(val)
                except (TypeError, ValueError):
                    return []
            return val or []

        return {
            "id": self.id,
            "name": self.name,
            "desc": self.desc or "",
            "description": self.desc or "",
            "owner": "" if (self.owner or "").lower() == "user" else (self.owner or ""),
            "dueDate": self.dueDate or "Next Month",
            "status": self.status or "In Progress",
            "progress": self.progress or 0,
            "tasks": self.tasks or "0 / 5",
            "startDate": self.startDate or "Today",
            "created_at": self.startDate or "Today",
            "updated": self.updated or "Just now",
            "updated_at": self.updated or "Just now",
            "members": parse_json(self.members),
            "memberRoles": parse_json(self.memberRoles),
            "taskList": parse_json(self.taskList),
            "notes": parse_json(self.notes),
            "deliverables": parse_json(self.deliverables),
            "brief": self.brief or "",
            "attachments": parse_json(self.attachments),
            "workspacePath": self.workspacePath or "",
            "starred": bool(self.starred),
            "archived": bool(self.archived),
        }


class ProjectActivityORM(Base):
    __tablename__ = "project_activity"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    project_id = Column(Integer, nullable=False)
    project_name = Column(String, nullable=False)
    action = Column(String, nullable=False)
    detail = Column(Text, nullable=False)
    actor = Column(String, nullable=False, default="System")
    time = Column(String, nullable=False)
