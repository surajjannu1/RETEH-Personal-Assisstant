import time
from dataclasses import dataclass, field
from typing import Dict, List, Any

@dataclass
class Message:
    role: str
    content: str
    timestamp: float = field(default_factory=time.time)
    metadata: Dict[str, Any] = field(default_factory=dict)

@dataclass
class Session:
    session_id: str
    messages: List[Message] = field(default_factory=list)
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)
    metadata: Dict[str, Any] = field(default_factory=dict)

class ContextStore:
    """In-memory session and conversation history store for Part 1 runtime"""

    def __init__(self):
        self._sessions: Dict[str, Session] = {}

    def get_or_create_session(self, session_id: str) -> Session:
        if session_id not in self._sessions:
            self._sessions[session_id] = Session(session_id=session_id)
        return self._sessions[session_id]

    def add_message(self, session_id: str, role: str, content: str, metadata: Dict[str, Any] | None = None) -> Message:
        session = self.get_or_create_session(session_id)
        msg = Message(role=role, content=content, metadata=metadata or {})
        session.messages.append(msg)
        session.updated_at = time.time()
        return msg

    def get_messages(self, session_id: str, limit: int = 50) -> List[Dict[str, str]]:
        session = self.get_or_create_session(session_id)
        selected = session.messages[-limit:] if limit > 0 else session.messages
        return [{"role": m.role, "content": m.content} for m in selected]

    def clear_session(self, session_id: str):
        if session_id in self._sessions:
            self._sessions[session_id].messages.clear()
            self._sessions[session_id].updated_at = time.time()

# Global Singleton Context Store
context_store = ContextStore()
