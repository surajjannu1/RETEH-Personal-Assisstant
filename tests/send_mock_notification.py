import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))
from apps.runtime.agents.notification.agent import notification_agent

async def send_mock():
    print("[NOTIFICATION] Triggering Mock Desktop Notification via NotificationAgent...")
    result = await notification_agent.execute_task(
        task_description="RETEH AI Agent System: All 7 AI Agents are online and operational!",
        context={"title": "RETEH Notification System Alert"}
    )
    print("[RESULT] Notification Dispatch Result:", result)

if __name__ == "__main__":
    asyncio.run(send_mock())
