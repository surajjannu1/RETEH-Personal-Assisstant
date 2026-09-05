import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))
from apps.runtime.agents.vision.agent import vision_agent

async def main():
    # Sample 1x1 transparent PNG base64
    sample_b64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    
    result = await vision_agent.execute_task(
        task_description="Analyze screen error mockup",
        context={"image_data": sample_b64}
    )
    print("[VISION AGENT RESULT]", result)

if __name__ == "__main__":
    asyncio.run(main())
