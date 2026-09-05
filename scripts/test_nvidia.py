import sys
import os
from pathlib import Path

# Add project root to sys.path
root_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root_dir))

# Automatically load .env file if present
env_file = root_dir / ".env"
if env_file.exists():
    with open(env_file, "r") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                key, value = line.split("=", 1)
                os.environ[key.strip()] = value.strip()

import asyncio
from apps.runtime.models.providers.nvidia_provider import NvidiaProvider

async def main():
    api_key = sys.argv[1] if len(sys.argv) > 1 else os.getenv("NVIDIA_API_KEY")
    
    if not api_key or api_key.startswith("your_"):
        print("Error: NVIDIA_API_KEY is not configured.")
        print("Usage: python scripts/test_nvidia.py <NVIDIA_API_KEY>")
        return

    print("=" * 60)
    print(" Testing NVIDIA NIM Live API Request...")
    print(" Model: nvidia/llama-3.1-nemotron-70b-instruct")
    print("=" * 60)

    sys.stdout.reconfigure(encoding='utf-8')
    provider = NvidiaProvider()
    messages = [
        {"role": "system", "content": "You are MJ AI assistant."},
        {"role": "user", "content": "Hello! Introduce yourself in 2 short sentences."}
    ]

    response = await provider.generate(messages=messages, api_key=api_key)

    print("\n--- LIVE RESPONSE FROM NVIDIA NIM ---")
    print("Provider:", response.provider)
    print("Model:", response.model)
    print("Latency:", f"{response.metrics.latency_ms:.2f} ms")
    print("Tokens:", f"Prompt: {response.metrics.prompt_tokens}, Completion: {response.metrics.completion_tokens}, Total: {response.metrics.total_tokens}")
    print("\nContent:\n", response.content)
    print("=" * 60)

if __name__ == "__main__":
    asyncio.run(main())
