import sys
from pathlib import Path

# Add project root to sys.path
root_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root_dir))

from apps.runtime.storage.config_store import ConfigStorage, SETTINGS_JSON_PATH, MODELS_JSON_PATH

def test_persistence_workflow():
    store = ConfigStorage()
    s = store.get_settings()
    print("Initial appName:", s["general"]["appName"])
    m = store.get_models()
    print("Initial models count:", len(m))

    # Update settings
    updated_settings = store.update_settings({"general": {"appName": "RETEH Personal Assistant (Persisted)"}})
    assert updated_settings["general"]["appName"] == "RETEH Personal Assistant (Persisted)"

    # Update model settings
    updated_provider = store.update_provider_settings({"default_model": "qwen2.5-coder:14b", "ollama_host": "http://127.0.0.1:11434"})
    assert updated_provider["default_model"] == "qwen2.5-coder:14b"

    # Add a model
    updated_models = store.add_or_update_model({
        "name": "Claude 3.5 Sonnet",
        "badge": "Added",
        "tag": "claude-3-5-sonnet",
        "provider": "Anthropic",
        "status": "Enabled",
        "perf": "99%",
        "lastUsed": "Just now"
    })
    assert any(x["tag"] == "claude-3-5-sonnet" for x in updated_models)

    # Verify JSON files exist on disk
    assert SETTINGS_JSON_PATH.exists(), "settings.json must exist"
    assert MODELS_JSON_PATH.exists(), "models_config.json must exist"
    print("SETTINGS_JSON_PATH exists:", SETTINGS_JSON_PATH.exists())
    print("MODELS_JSON_PATH exists:", MODELS_JSON_PATH.exists())

    # Create a fresh store to simulate backend restart
    fresh_store = ConfigStorage()
    fresh_s = fresh_store.get_settings()
    print("Persisted appName after restart:", fresh_s["general"]["appName"])
    assert fresh_s["general"]["appName"] == "RETEH Personal Assistant (Persisted)"

    fresh_p = fresh_store.get_provider_settings()
    print("Persisted default_model after restart:", fresh_p["default_model"])
    assert fresh_p["default_model"] == "qwen2.5-coder:14b"
    assert fresh_p["ollama_host"] == "http://127.0.0.1:11434"

    fresh_m = fresh_store.get_models()
    print("Persisted models count after restart:", len(fresh_m))
    assert any(x["tag"] == "claude-3-5-sonnet" for x in fresh_m)

    # Test toggle and delete
    toggled = fresh_store.toggle_model_status("claude-3-5-sonnet")
    c_model = next(x for x in toggled if x["tag"] == "claude-3-5-sonnet")
    assert c_model["status"] == "Disabled"

    print("ALL PERSISTENCE TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_persistence_workflow()
