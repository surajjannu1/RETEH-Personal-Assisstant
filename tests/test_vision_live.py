import asyncio
import os
import sys
from dotenv import load_dotenv

load_dotenv()
sys.path.insert(0, os.path.abspath("."))

from apps.runtime.models.providers.nvidia_provider import NvidiaProvider

async def test():
    prov = NvidiaProvider()
    print("NVIDIA Provider available:", await prov.is_available())
    # 1x1 transparent red PNG
    sample_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    messages = [
        {
            "role": "user",
            "content": [
                {"type": "text", "text": "What color is this 1x1 image? Answer in 3 words or less."},
                {"type": "image_url", "image_url": {"url": sample_b64}}
            ]
        }
    ]
    res = await prov.generate(messages, model="meta/llama-3.2-11b-vision-instruct")
    print("Response status:", res.finish_reason)
    print("Content:", res.content)

if __name__ == "__main__":
    asyncio.run(test())
