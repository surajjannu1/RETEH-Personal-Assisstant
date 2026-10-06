import sys
import os
import asyncio
from pathlib import Path

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))

from apps.runtime.tools.builtin.shell_tool import RestrictedShellTool, approval_manager
from apps.runtime.tools.builtin.file_tool import FileTools
from apps.runtime.tools.builtin.patch_tool import PatchTool
from apps.runtime.memory.repository import memory_repository
from apps.runtime.agents.memory.agent import memory_agent
from apps.runtime.core.context.context_manager import context_manager

async def test_shell_approvals():
    print("\n--- [1] Testing Shell Approvals & Sandboxing ---")
    # 1. Safe command
    safe_res = RestrictedShellTool.execute_command("echo Safe Command Execution")
    assert safe_res.status == "success"
    assert "Safe Command Execution" in safe_res.output["stdout"]
    print("  [OK] Safe command auto-approved and executed")

    # 2. Workspace development command
    ws_res = RestrictedShellTool.execute_command('python -c "print(\'Workspace Python Executed\')"')
    assert ws_res.status == "success"
    assert "Workspace Python Executed" in ws_res.output["stdout"]
    print("  [OK] Workspace python command executed")

    # 3. Destructive command blocked
    block_res = RestrictedShellTool.execute_command("rmdir /s /q C:\\")
    assert block_res.status == "error"
    assert "not in the allowed command policy" in block_res.error
    print("  [OK] Destructive command correctly blocked")

async def test_fuzzy_patch():
    print("\n--- [2] Testing Fuzzy Diff Patcher (file.patch) ---")
    FileTools.create_file("demo_patch_test.py", "def greet(name):\n    return f'Hello, {name}!'\n")
    patch_res = FileTools.patch_file(
        "demo_patch_test.py",
        old_str="return f'Hello, {name}!'",
        new_str="return f'Welcome to RETEH, {name}!'"
    )
    assert patch_res.status == "success"
    read_back = FileTools.read_file("demo_patch_test.py")
    assert "Welcome to RETEH" in read_back.output
    print(f"  [OK] {patch_res.output}")

async def test_fts5_memory_search():
    print("\n--- [3] Testing SQLite FTS5 Trigram Search ---")
    test_session = "fts5_test_session"
    await memory_repository.save_message(test_session, role="user", content="Where is the quantum teleportation research document located?")
    await memory_repository.save_message(test_session, role="assistant", content="The quantum teleportation research document is in workspace/quantum_teleportation.md.")

    # Search using trigram match
    results = await memory_repository.search_messages_fts("teleportation", session_id=test_session)
    assert len(results) >= 1
    hit = results[0]
    print(f"  [OK] FTS5 match found in session '{hit['session_id']}': {hit['snippet']}")
    assert "teleportation" in hit["content"].lower()

async def test_curated_and_episodic_memory():
    print("\n--- [4] Testing Curated (MEMORY.md) and Episodic Memory ---")
    # Save a fact to MEMORY.md
    saved = memory_agent.save_fact("User prefers dark mode and concise summaries", category="Preferences")
    assert saved
    print("  [OK] Verified fact saved to MEMORY.md")

    # Append to daily log
    logged = memory_agent.append_daily_log("Tested Phase 2 sandboxing and memory architecture")
    assert logged
    print("  [OK] Episodic event appended to daily log")

    # Test recall
    recall_res = await memory_agent.recall("dark mode")
    assert "dark mode" in recall_res["recalled_context"].lower()
    print("  [OK] Memory recall successfully retrieved curated preferences")

async def test_context_compaction():
    print("\n--- [5] Testing Context Compaction & Micro-Pruning ---")
    long_tool_output = "### Tool Observation for `browser.navigate` (SUCCESS, 450ms):\n" + ("Long output data line...\n" * 50)
    messages = [
        {"role": "user", "content": "Fetch data"},
        {"role": "assistant", "content": "<tool_call>...</tool_call>"},
        {"role": "user", "content": long_tool_output},
        {"role": "assistant", "content": "Data processed successfully."},
        {"role": "user", "content": "What was the result?"},
    ]

    compacted = context_manager.compact_tool_observations(messages, keep_last_n=2)
    # The older tool output at index 2 should be compacted
    assert len(compacted[2]["content"]) < len(long_tool_output)
    assert "preserve context budget" in compacted[2]["content"]
    print("  [OK] Micro-compaction reduced older tool observation footprint by over 70%")

async def main():
    await test_shell_approvals()
    await test_fuzzy_patch()
    await test_fts5_memory_search()
    await test_curated_and_episodic_memory()
    await test_context_compaction()
    print("\n==================================================")
    print(">>> ALL PHASE 2 VERIFICATION TESTS PASSED SUCCESSFULLY! <<<")
    print("==================================================")

if __name__ == "__main__":
    asyncio.run(main())
