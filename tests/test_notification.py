import sys
import os
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))

import asyncio
from apps.runtime.agents.notification.agent import NotificationAgent

async def main():
    agent = NotificationAgent()
    res = await agent.execute_task("System update completed successfully")
    print("Agent Result:", res)

if __name__ == "__main__":
    asyncio.run(main())
