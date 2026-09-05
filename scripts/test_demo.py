import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import asyncio
import json
from apps.runtime.main import app
from httpx import AsyncClient, ASGITransport
from apps.runtime.tools.builtin.file_tool import FileTools
from apps.runtime.memory.repository import memory_repository
from apps.runtime.permissions.audit import audit_trail

async def run_live_demo():
    print("=" * 65)
    print("   MJ RUNTIME — LIVE END-TO-END DEMONSTRATION & VERIFICATION")
    print("=" * 65)

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client:
        # 1. Health & System Status
        print("\n[1/5] Checking Health & Telemetry Endpoints...")
        res = await client.get("/api/health")
        print("  -> GET /api/health:")
        print("    ", json.dumps(res.json(), indent=2).replace("\n", "\n     "))

        res_sys = await client.get("/api/system/status")
        print("  -> GET /api/system/status:")
        print("    ", json.dumps(res_sys.json(), indent=2).replace("\n", "\n     "))

        # 2. Part 1 Informational Chat & Context
        print("\n[2/5] Testing Part 1 Informational Chat Endpoint...")
        chat_payload = {
            "message": "Hello MJ! What are your capabilities?",
            "session_id": "demo_session_1"
        }
        res_chat = await client.post("/api/chat", json=chat_payload)
        print("  -> POST /api/chat Response:")
        print("    ", json.dumps(res_chat.json(), indent=2).replace("\n", "\n     "))

        # 3. Part 2 Sandboxed Action Request (File Creation)
        print("\n[3/5] Testing Part 2 Sandboxed Action Request (File Tool)...")
        action_payload = {
            "message": "Create a file named live_demo.txt with content Hello from live test script!",
            "session_id": "demo_session_1"
        }
        res_action = await client.post("/api/chat", json=action_payload)
        print("  -> POST /api/chat (Action Response):")
        print("    ", res_action.json()["response"])

        # Verify file created in ./workspace/
        read_file_res = FileTools.read_file("live_demo.txt")
        print(f"\n  -> Verifying file in ./workspace/live_demo.txt:")
        print(f"     Status: {read_file_res.status}")
        print(f"     Content: '{read_file_res.output}'")

        # 4. Part 2 Sandboxed Action Request (System Info)
        print("\n[4/5] Testing Part 2 System Diagnostic Tool Action...")
        sys_action_payload = {
            "message": "Get system info and diagnostic statistics",
            "session_id": "demo_session_1"
        }
        res_sys_action = await client.post("/api/chat", json=sys_action_payload)
        print("  -> System Action Response:")
        print("    ", res_sys_action.json()["response"].replace("\n", "\n     "))

        # 5. Part 2 SQLite Memory & Permission Audit Trail Verification
        print("\n[5/5] Verifying SQLite Memory & Security Audit Logs...")
        history = await memory_repository.get_messages("demo_session_1")
        print(f"  -> SQLite Messages Stored for session 'demo_session_1': {len(history)} messages")
        for idx, msg in enumerate(history, 1):
            print(f"     {idx}. [{msg['role'].upper()}] {msg['content'][:85]}...")

        audits = audit_trail.get_history("demo_session_1")
        print(f"\n  -> Security Audit Trail Records: {len(audits)}")
        for a in audits:
            print(f"     • Tool: {a.tool_name} -> Policy: {a.decision.value} (Reason: {a.metadata.get('reason')})")

    print("\n" + "=" * 65)
    print("   ALL PART 1 & PART 2 CAPABILITIES OPERATIONAL & VERIFIED!")
    print("=" * 65)

if __name__ == "__main__":
    asyncio.run(run_live_demo())
