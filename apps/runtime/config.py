import os
from pathlib import Path
from dataclasses import dataclass, field

# Zero-dependency helper to load .env variables into os.environ
base_dir = Path(__file__).resolve().parent.parent.parent
env_path = base_dir / ".env"
if env_path.exists():
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, val = line.split("=", 1)
                os.environ[key.strip()] = val.strip()

@dataclass
class Settings:
    app_name: str = "MJ Runtime"
    version: str = "0.1.0"
    env: str = field(default_factory=lambda: os.getenv("MJ_ENV", "development"))
    host: str = field(default_factory=lambda: os.getenv("MJ_HOST", "127.0.0.1"))
    port: int = field(default_factory=lambda: int(os.getenv("MJ_PORT", "8000")))
    log_level: str = field(default_factory=lambda: os.getenv("MJ_LOG_LEVEL", "INFO"))
    
    # Workspace & Storage Paths
    base_dir: Path = field(default_factory=lambda: base_dir)
    
    @property
    def workspace_dir(self) -> Path:
        p = self.base_dir / "workspace"
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def logs_dir(self) -> Path:
        p = self.base_dir / "logs"
        p.mkdir(parents=True, exist_ok=True)
        return p

    @property
    def database_url(self) -> str:
        return os.getenv("DATABASE_URL", f"sqlite:///{self.base_dir}/mj_memory.db")

    # Model Provider Settings
    default_provider: str = field(default_factory=lambda: os.getenv("DEFAULT_MODEL_PROVIDER", "nvidia"))
    ollama_base_url: str = field(default_factory=lambda: os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"))

settings = Settings()
