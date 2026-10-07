import os
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from typing import Generator

def get_db_path() -> Path:
    db_path = Path(os.getenv("PROJECTS_DB_PATH", str(Path(__file__).resolve().parents[4] / "workspace" / "projects.db")))
    db_path.parent.mkdir(parents=True, exist_ok=True)
    return db_path

def get_engine():
    db_file = get_db_path()
    return create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False}
    )

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
