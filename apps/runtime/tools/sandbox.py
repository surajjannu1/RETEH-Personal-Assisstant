import os
import logging
from pathlib import Path
from typing import Dict, Any, Optional
from apps.runtime.config import settings

logger = logging.getLogger("ToolSandbox")

class SandboxViolationError(Exception):
    """Raised when an operation attempts to breach workspace sandboxing bounds"""
    pass

class ToolSandbox:
    """Enforces file system and execution sandboxing within MJ workspace"""

    def __init__(self, workspace_path: Path | None = None):
        self.workspace_path = (workspace_path or settings.workspace_dir).resolve()
        self.workspace_path.mkdir(parents=True, exist_ok=True)

    def validate_path(self, target_path: str | Path) -> Path:
        str_path = str(target_path).strip().replace("\\", "/")
        if str_path.startswith("./"):
            str_path = str_path[2:]
        if str_path.startswith("workspace/"):
            str_path = str_path[10:]
        elif str_path.startswith("/workspace/"):
            str_path = str_path[11:]
        elif str_path in ("workspace", "/workspace"):
            str_path = "."
        str_path = str_path.lstrip("/")

        p = Path(str_path)
        if p.is_absolute():
            resolved = p.resolve()
        else:
            resolved = (self.workspace_path / p).resolve()
        
        # Check path traversal
        try:
            resolved.relative_to(self.workspace_path)
        except ValueError:
            raise SandboxViolationError(f"Access denied: Path '{target_path}' is outside workspace '{self.workspace_path}'")

        return resolved

# Singleton Sandbox Instance
tool_sandbox = ToolSandbox()


class DockerSandbox:
    """
    Executes untrusted shell & code actions in ephemeral, hardened Docker containers (Strategy A).
    - Preserves persistent memory: Only the /workspace directory is mounted.
    - Isolated: Host .env, host system files, and SQLite memory databases are NEVER mounted.
    - Ephemeral: Spawns a fresh container per action and guarantees removal.
    """

    def __init__(
        self,
        image: str = "reteh-sandbox:latest",
        workspace_path: Path | None = None
    ):
        self.image = image
        self.workspace_path = (workspace_path or settings.workspace_dir).resolve()
        self.workspace_path.mkdir(parents=True, exist_ok=True)
        self._client = None

    @property
    def client(self):
        """Lazy-loaded Docker client with connection check."""
        if self._client is None:
            try:
                import docker
                self._client = docker.from_env()
                self._client.ping()
            except Exception as e:
                logger.debug(f"Docker client initialization failed: {e}")
                self._client = None
        return self._client

    def is_available(self) -> bool:
        """Checks if Docker daemon is running and responsive."""
        try:
            return self.client is not None and self.client.ping()
        except Exception:
            return False

    def is_image_available(self) -> bool:
        """Checks if the sandbox image is locally available."""
        if not self.is_available():
            return False
        try:
            self.client.images.get(self.image)
            return True
        except Exception:
            return False

    def execute_command(
        self,
        command: str,
        timeout: float = 30.0,
        network_enabled: bool = False,
        env_vars: Optional[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        """
        Executes an untrusted command inside an ephemeral container.
        Strategy A: Container is spawned, executes command, captures output, and is destroyed.
        """
        if not self.is_available():
            return {
                "status": "error",
                "exit_code": -1,
                "output": "Docker daemon is unavailable. Please ensure Docker Desktop is running.",
                "stdout": "",
                "stderr": "Docker daemon is unavailable"
            }

        ws_host_path = str(self.workspace_path).replace("\\", "/")
        volumes = {
            ws_host_path: {"bind": "/workspace", "mode": "rw"}
        }

        # Safe execution environment variables (no host secrets)
        safe_env = {
            "HOME": "/home/sandboxuser",
            "TERM": "xterm",
            "PYTHONUNBUFFERED": "1",
            **(env_vars or {})
        }

        container = None
        try:
            # Ephemeral hardened container
            container = self.client.containers.create(
                image=self.image,
                command=["/bin/bash", "-c", command],
                volumes=volumes,
                working_dir="/workspace",
                network_mode="bridge" if network_enabled else "none",
                mem_limit="512m",
                nano_cpus=1_000_000_000,   # Max 1 CPU core
                pids_limit=100,            # Mitigate fork bombs
                cap_drop=["ALL"],          # Drop all Linux capabilities
                user="1000:1000",          # Run as non-root sandboxuser
                environment=safe_env,
                detach=True
            )

            container.start()
            res = container.wait(timeout=int(timeout))
            exit_code = res.get("StatusCode", 1)

            logs = container.logs(stdout=True, stderr=True).decode("utf-8", errors="replace")

            return {
                "status": "success" if exit_code == 0 else "error",
                "exit_code": exit_code,
                "output": logs,
                "stdout": logs,
                "stderr": "" if exit_code == 0 else logs
            }

        except Exception as e:
            err_msg = str(e)
            logger.error(f"Sandbox container execution error: {err_msg}")
            return {
                "status": "error",
                "exit_code": -1,
                "output": f"Execution error: {err_msg}",
                "stdout": "",
                "stderr": err_msg
            }
        finally:
            # Guarantee container cleanup (Strategy A: Ephemeral)
            if container:
                try:
                    container.remove(force=True)
                except Exception as ce:
                    logger.debug(f"Error removing container: {ce}")

# Singleton Docker Sandbox Instance
docker_sandbox = DockerSandbox()
