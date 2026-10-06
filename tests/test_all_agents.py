import asyncio
import sys
import os

# Add root directory to python path
sys.path.insert(0, os.path.abspath("."))

from apps.runtime.agents.coordinator.agent import CoordinatorAgent
from apps.runtime.agents.coding.agent import CodingAgent
from apps.runtime.agents.research.agent import ResearchAgent
from apps.runtime.agents.memory.agent import MemoryAgent
from apps.runtime.agents.browser.agent import BrowserAgent
from apps.runtime.agents.vision.agent import VisionAgent
from apps.runtime.agents.notification.agent import NotificationAgent

async def run_agent_verification():
    print("--------------------------------------------------")
    print("RETEH AI Agent Suite -- Verification & Diagnostics")
    print("--------------------------------------------------")

    agents = [
        ("CoordinatorAgent", CoordinatorAgent()),
        ("CodingAgent", CodingAgent()),
        ("ResearchAgent", ResearchAgent()),
        ("MemoryAgent", MemoryAgent()),
        ("BrowserAgent", BrowserAgent()),
        ("VisionAgent", VisionAgent()),
        ("NotificationAgent", NotificationAgent()),
    ]

    passed_count = 0

    for name, agent_instance in agents:
        try:
            res = await agent_instance.execute_task(
                task_description=f"Automated verification test for {name}",
                context={"test_run": True, "key": "test_key", "value": "test_val"}
            )
            if res and res.get("status") == "success":
                safe_out = str(res).encode('ascii', errors='replace').decode('ascii')
                if len(safe_out) > 200:
                    safe_out = safe_out[:200] + "...}"
                print(f"[PASSED] {name} (agent_name: '{agent_instance.agent_name}') | Output: {safe_out}")
                passed_count += 1
            else:
                print(f"[FAILED] {name} | Result: {res}")
        except Exception as e:
            print(f"[EXCEPTION] {name} | Error: {e}")

    print("--------------------------------------------------")
    print(f"VERIFICATION SUMMARY: {passed_count}/{len(agents)} Agents Operational & Healthy!")
    print("--------------------------------------------------")

if __name__ == "__main__":
    asyncio.run(run_agent_verification())
