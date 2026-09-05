import pytest
from apps.runtime.models.registry import model_registry
from apps.runtime.models.router import model_router

def test_registry_contains_all_11_providers():
    providers = model_registry.list_providers()
    expected = ["cloud_api", "openai", "anthropic", "google", "groq", "deepseek", "nvidia", "mistral", "openrouter", "huggingface", "custom", "ollama"]
    for p in expected:
        assert p in providers

@pytest.mark.asyncio
async def test_model_name_to_provider_resolution():
    # Test Anthropic
    anthropic_p = await model_router.select_provider(model_name="claude-3-5-sonnet")
    assert anthropic_p.provider_name == "anthropic"

    # Test Google Gemini
    google_p = await model_router.select_provider(model_name="gemini-2.0-flash")
    assert google_p.provider_name == "google"

    # Test Groq
    groq_p = await model_router.select_provider(model_name="llama-3.3-70b-versatile")
    assert groq_p.provider_name == "groq"

    # Test DeepSeek
    deepseek_p = await model_router.select_provider(model_name="deepseek-chat")
    assert deepseek_p.provider_name == "deepseek"

    # Test NVIDIA NIM
    nvidia_p = await model_router.select_provider(model_name="nvidia/llama-3.1-nemotron-70b-instruct")
    assert nvidia_p.provider_name == "nvidia"

    # Test Mistral
    mistral_p = await model_router.select_provider(model_name="mistral-large-latest")
    assert mistral_p.provider_name == "mistral"

@pytest.mark.asyncio
async def test_provider_mock_generation():
    providers_to_test = ["openai", "anthropic", "google", "groq", "deepseek", "nvidia", "mistral", "openrouter", "huggingface", "custom", "ollama"]
    for p_name in providers_to_test:
        provider = model_registry.get_provider(p_name)
        assert provider is not None
        res = await provider.generate(messages=[{"role": "user", "content": "Test multi-provider"}])
        assert res is not None
        assert res.provider == p_name
        assert len(res.content) > 0
