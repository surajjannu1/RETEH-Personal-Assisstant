import pytest
from apps.runtime.models.router import model_router
from apps.runtime.models.registry import model_registry

@pytest.mark.asyncio
async def test_model_registry_providers():
    providers = model_registry.list_providers()
    assert "cloud_api" in providers
    assert "ollama" in providers

@pytest.mark.asyncio
async def test_model_router_fallback():
    provider = await model_router.select_provider("cloud_api")
    assert provider is not None
    assert provider.provider_name in ["cloud_api", "ollama"]

@pytest.mark.asyncio
async def test_model_generation():
    res = await model_router.route_and_generate(
        messages=[{"role": "user", "content": "Hello MJ"}],
        provider_name="cloud_api"
    )
    assert res is not None
    assert len(res.content) > 0
    assert res.provider in ["cloud_api", "ollama"]
