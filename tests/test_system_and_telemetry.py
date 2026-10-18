import os
import sys
import pytest
from pathlib import Path
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from apps.runtime.main import app
from apps.runtime.logging.service import runtime_logging
from apps.runtime.models.telemetry import model_telemetry

client = TestClient(app)

def test_system_status():
    resp = client.get("/api/system/status")
    assert resp.status_code == 200
    data = resp.json()
    assert "runtime_active" in data
    assert data["runtime_active"] is True
    assert "system_resources" in data
    assert "cpu_usage_percent" in data["system_resources"]
    assert "memory_percent" in data["system_resources"]
    assert "stats" in data

def test_sandbox_lifecycle():
    # 1. Create sandbox
    create_resp = client.post("/api/system/sandboxes", json={
        "description": "Pytest isolated testing sandbox",
        "environment": "Development"
    })
    assert create_resp.status_code == 200
    sb_data = create_resp.json()
    assert sb_data["status"] == "created"
    sb = sb_data["sandbox"]
    sb_id = sb["id"]
    sb_path = Path(sb["path"])
    assert sb_path.exists()
    assert (sb_path / "README.md").exists()

    # 2. Verify in list
    list_resp = client.get("/api/system/sandboxes")
    assert list_resp.status_code == 200
    sandboxes = list_resp.json()["sandboxes"]
    assert any(s["id"] == sb_id for s in sandboxes)

    # 3. Stop sandbox
    stop_resp = client.post(f"/api/system/sandboxes/{sb_id}/stop")
    assert stop_resp.status_code == 200
    assert stop_resp.json()["sandbox"]["status"] == "Stopped"

    # 4. Delete sandbox
    del_resp = client.delete(f"/api/system/sandboxes/{sb_id}")
    assert del_resp.status_code == 200
    assert del_resp.json()["status"] == "deleted"
    assert not sb_path.exists()

def test_system_logs_stream():
    runtime_logging.log("Pytest testing log line alpha", level="INFO", module="TEST")
    resp = client.get("/api/system/logs?limit=50")
    assert resp.status_code == 200
    logs = resp.json()["logs"]
    assert any("Pytest testing log line alpha" in line for line in logs)

    # Test clear logs
    clear_resp = client.post("/api/system/logs/clear")
    assert clear_resp.status_code == 200
    assert clear_resp.json()["status"] == "cleared"

def test_models_telemetry_and_diagnostics():
    # Record a telemetry metric
    model_telemetry.record_request(model="gpt-4o", latency_ms=180.5, success=True, tokens=350)
    
    # Check GET /api/models
    models_resp = client.get("/api/models")
    assert models_resp.status_code == 200
    m_data = models_resp.json()
    assert "stats" in m_data
    assert "requests_24h" in m_data["stats"]
    assert "avg_response_time" in m_data["stats"]
    assert "success_rate" in m_data["stats"]

    # Test provider diagnostics
    test_prov_resp = client.post("/api/models/providers/test", json={
        "ollama_host": "http://localhost:11434"
    })
    assert test_prov_resp.status_code == 200
    p_data = test_prov_resp.json()
    assert p_data["status"] == "success"
    assert "details" in p_data
