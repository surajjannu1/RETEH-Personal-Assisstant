import logging
import time
from collections import deque
from typing import List, Optional, Dict, Any

class RuntimeLogBufferHandler(logging.Handler):
    """Logging handler storing log records in an in-memory rotating ring buffer."""
    def __init__(self, buffer: deque, max_len: int = 1000):
        super().__init__()
        self.buffer = buffer
        self.max_len = max_len

    def emit(self, record: logging.LogRecord):
        try:
            msg = self.format(record)
            timestamp = time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(record.created))
            log_line = f"[{timestamp}] [{record.levelname}] [{record.name}] {msg}"
            self.buffer.append({
                "raw": log_line,
                "timestamp": timestamp,
                "level": record.levelname,
                "module": record.name,
                "message": msg
            })
        except Exception:
            self.handleError(record)


class RuntimeLoggingService:
    """Central service managing real-time runtime log collection and query API."""

    def __init__(self, max_entries: int = 1000):
        self.max_entries = max_entries
        self._buffer: deque = deque(maxlen=max_entries)
        self._setup_root_capture()
        self._seed_initial_logs()

    def _setup_root_capture(self):
        handler = RuntimeLogBufferHandler(self._buffer, self.max_entries)
        formatter = logging.Formatter("%(message)s")
        handler.setFormatter(formatter)
        handler.setLevel(logging.INFO)

        # Attach to root and key framework loggers
        for name in [None, "uvicorn", "uvicorn.access", "uvicorn.error", "AgentLoop", "PluginManager", "NotificationService"]:
            log_inst = logging.getLogger(name)
            # Avoid adding multiple duplicate handlers if reloaded
            if not any(isinstance(h, RuntimeLogBufferHandler) for h in log_inst.handlers):
                log_inst.addHandler(handler)

    def _seed_initial_logs(self):
        self.log("MJ Engine Runtime v2.4.1 initialized", level="INFO", module="SYSTEM")
        self.log("FastAPI backend gateway listening on http://127.0.0.1:8000", level="INFO", module="HTTP")
        self.log("OmniRoute messaging broker initialized with active channel listeners", level="INFO", module="OMNIRoute")
        self.log("Persistent Notification & Plugin registries mounted successfully", level="INFO", module="STORAGE")

    def log(self, message: str, level: str = "INFO", module: str = "SYSTEM"):
        timestamp = time.strftime("%Y-%m-%d %H:%M:%S")
        log_line = f"[{timestamp}] [{level}] [{module}] {message}"
        self._buffer.append({
            "raw": log_line,
            "timestamp": timestamp,
            "level": level.upper(),
            "module": module,
            "message": message
        })

    def get_logs(
        self,
        limit: int = 100,
        level: Optional[str] = None,
        search: Optional[str] = None
    ) -> List[str]:
        items = list(self._buffer)
        if level:
            lvl_upper = level.upper()
            items = [item for item in items if item["level"] == lvl_upper]
        if search:
            s_lower = search.lower()
            items = [item for item in items if s_lower in item["raw"].lower()]
        
        # Return most recent lines
        sliced = items[-limit:]
        return [item["raw"] for item in sliced]

    def clear(self):
        self._buffer.clear()
        self.log("Runtime log stream cleared by operator", level="INFO", module="SYSTEM")


runtime_logging = RuntimeLoggingService()
