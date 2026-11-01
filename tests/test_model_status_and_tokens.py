import pytest
from apps.runtime.api.routes.models import get_models, update_model_status, get_token_metrics, ModelStatusUpdate, DISABLED_MODELS, ENABLED_MODELS
from apps.runtime.models.token_tracker import token_tracker

@pytest.mark.asyncio
async def test_get_models_and_api_key_status():
    res = await get_models()
    assert "stats" in res
    assert "models" in res
    assert res["stats"]["total_models"] > 0
    assert res["stats"]["enabled_models"] >= 1
    assert "disabled_models" in res["stats"]

    # Check that each model has status and tokens_available
    for m in res["models"]:
        assert m["status"] in ("Enabled", "Disabled")
        assert "tokens_available" in m
        assert "max_context" in m
        assert "perf" in m
        assert "key_available" in m
        if m["status"] == "Disabled":
            assert m["tokens_available"] == 0
        else:
            assert m["tokens_available"] > 0

@pytest.mark.asyncio
async def test_disable_and_enable_model_status():
    target = "llama3.1:8b"
    
    # Disable model
    update_res = await update_model_status(ModelStatusUpdate(tag=target, status="Disabled"))
    assert update_res["status"] == "success"
    assert update_res["model_status"] == "Disabled"
    assert target in DISABLED_MODELS

    models_res = await get_models()
    target_model = next(m for m in models_res["models"] if m["tag"] == target)
    assert target_model["status"] == "Disabled"
    assert target_model["tokens_available"] == 0

    # Enable model
    update_res2 = await update_model_status(ModelStatusUpdate(tag=target, status="Enabled"))
    assert update_res2["status"] == "success"
    assert update_res2["model_status"] == "Enabled"
    assert target not in DISABLED_MODELS

    models_res2 = await get_models()
    target_model2 = next(m for m in models_res2["models"] if m["tag"] == target)
    assert target_model2["status"] == "Enabled"
    assert target_model2["tokens_available"] > 0

@pytest.mark.asyncio
async def test_real_time_token_tracking():
    model = "nvidia/nemotron-3.5-lightning-30b-a3b"
    initial_metrics = token_tracker.get_metrics(model)
    initial_avail = initial_metrics["tokens_available"]
    assert initial_avail > 0

    # Simulate consuming 250 tokens in real-time
    token_tracker.record_usage(model, 250)
    updated_metrics = token_tracker.get_metrics(model)
    assert updated_metrics["tokens_available"] == initial_avail - 250
    assert updated_metrics["tokens_used"] >= 250

    endpoint_res = await get_token_metrics(model)
    assert endpoint_res["tokens_available"] == initial_avail - 250
