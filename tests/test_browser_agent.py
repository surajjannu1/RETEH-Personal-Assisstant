import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))
from apps.runtime.agents.browser.agent import browser_agent
from apps.runtime.tools.manager import tool_manager

async def main():
    print("[1] Testing BrowserAgent directly on https://example.com...")
    res = await browser_agent.execute_task(
        task_description="Navigate to https://example.com and read the page",
        context={"url": "https://example.com"}
    )
    print("Agent status:", res.get("status"))
    print("Page title:", res.get("title"))
    print("Content preview:", (res.get("content") or "")[:200])

    print("\n[2] Testing browser.navigate via ToolManager...")
    t_res = await tool_manager.execute_tool("browser.navigate", url="https://example.com")
    print("ToolResult status:", t_res.status)
    print("Duration ms:", t_res.duration_ms)
    print("Engine:", t_res.metadata.get("engine"))
    print("Output preview:", (t_res.output or "")[:200])

if __name__ == "__main__":
    asyncio.run(main())
