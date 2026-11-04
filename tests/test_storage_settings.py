import pytest
from pathlib import Path
from fastapi.testclient import TestClient
from apps.runtime.main import app
from apps.runtime.storage.config_store import config_storage


@pytest.fixture
def client():
    return TestClient(app)


def test_get_settings_contains_storage(client):
    res = client.get("/api/settings")
    assert res.status_code == 200
    data = res.json()
    assert "storage" in data
    storage = data["storage"]
    assert "dataLocation" in storage
    assert "modelsLocation" in storage
    assert "historyDuration" in storage
    assert "maxCacheSize" in storage


def test_update_storage_settings(client):
    new_data = {
        "storage": {
            "dataLocation": "C:\\RETEH_Test_Data",
            "modelsLocation": "D:\\RETEH_Test_Models",
            "historyDuration": "1 Year",
            "maxCacheSize": "10 GB"
        }
    }
    res = client.post("/api/settings", json=new_data)
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"
    
    # Verify persistence
    res_get = client.get("/api/settings")
    assert res_get.status_code == 200
    cur_storage = res_get.json()["storage"]
    assert cur_storage["dataLocation"] == "C:\\RETEH_Test_Data"
    assert cur_storage["modelsLocation"] == "D:\\RETEH_Test_Models"
    assert cur_storage["historyDuration"] == "1 Year"
    assert cur_storage["maxCacheSize"] == "10 GB"


def test_open_folder_endpoint(client, tmp_path):
    target = tmp_path / "test_reteh_dir"
    res = client.post("/api/settings/open-folder", json={"path": str(target)})
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"
    assert target.exists()


def test_open_folder_empty_path(client):
    res = client.post("/api/settings/open-folder", json={"path": ""})
    assert res.status_code == 400


def test_clear_cache_endpoint(client):
    res = client.post("/api/settings/clear-cache")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "success"
    assert "freed_bytes" in data
    assert "freed_human" in data
