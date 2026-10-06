import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))
from apps.runtime.agents.vision.agent import vision_agent

async def main():
    # 1x1 transparent red PNG base64
    sample_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
    
    print("[1] Testing VisionAgent inspection...")
    meta = vision_agent.inspect_base64_image(sample_b64)
    print("Metadata:", meta)

    print("\n[2] Testing VisionAgent execute_task with live multimodal model...")
    result = await vision_agent.execute_task(
        task_description="Identify the color of this 1x1 test image in 3 words or less.",
        context={"image_data": sample_b64}
    )
    print("Result status:", result.get("status"))
    print("Visual observation:", result.get("visual_observation"))
    print("Provider:", result.get("provider"))
    print("Model:", result.get("model"))

if __name__ == "__main__":
    asyncio.run(main())
