import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))
from apps.runtime.core.orchestrator.agent_loop import agent_loop
from apps.runtime.core.orchestrator.orchestrator import orchestrator

async def test_agent_loop_browsing():
    print("==================================================")
    print("TEST 1: Autonomous Multi-Turn Agent Loop (Browsing Goal)")
    print("==================================================")
    
    goal = "Browse https://example.com and tell me in 2 sentences what this domain is used for."
    res = await agent_loop.run(user_goal=goal, max_turns=4)
    
    print(f"Turns taken: {res.turns_taken}")
    print(f"Total latency: {res.total_latency_ms} ms")
    print(f"Steps executed ({len(res.steps)}):")
    for s in res.steps:
        print(f"  - Turn {s.turn_index}: Tool `{s.tool_name}` ({s.status}) took {s.duration_ms}ms")
    print("\n[Final Answer]:")
    print(res.final_content)
    assert res.turns_taken >= 1
    assert len(res.steps) >= 1 or len(res.final_content) > 0
    print("\n>>> TEST 1 PASSED!")

async def test_orchestrator_integration():
    print("\n==================================================")
    print("TEST 2: Orchestrator process_chat with Browser Action")
    print("==================================================")
    
    chat_res = await orchestrator.process_chat("Browse https://example.com")
    print(f"Provider: {chat_res.provider}, Model: {chat_res.model}")
    print("Content preview:")
    print(chat_res.content[:300] + "...")
    assert "Example Domain" in chat_res.content or "example.com" in chat_res.content
    print("\n>>> TEST 2 PASSED!")

async def main():
    await test_agent_loop_browsing()
    await test_orchestrator_integration()

if __name__ == "__main__":
    asyncio.run(main())
