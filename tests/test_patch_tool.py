import sys
import os
from pathlib import Path

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__) + "/.."))
from apps.runtime.tools.builtin.file_tool import FileTools
from apps.runtime.tools.builtin.patch_tool import FuzzyPatcher, PatchTool
from apps.runtime.tools.manager import tool_manager

def test_fuzzy_patch():
    print("[1] Testing FuzzyPatcher...")
    initial_code = """def calculate_total(items):
    total = 0
    for item in items:
        total += item['price']
    return total
"""
    old_block = """    for item in items:
        total += item['price']"""

    new_block = """    for item in items:
        total += item['price'] * (1 - item.get('discount', 0))"""

    patched, success, err = FuzzyPatcher.fuzzy_replace(initial_code, old_block, new_block)
    assert success, f"Patch failed: {err}"
    assert "discount" in patched
    print("  -> Fuzzy replacement succeeded!")

    print("[2] Testing FileTools.patch_file via ToolManager...")
    # Create test file in workspace
    FileTools.create_file("demo_calc.py", initial_code)

    res = tool_manager.execute_tool(
        "file.patch",
        file_path="demo_calc.py",
        old_str=old_block,
        new_str=new_block
    )
    # If execute_tool returns coroutine or ToolResult:
    import inspect, asyncio
    if asyncio.iscoroutine(res):
        res = asyncio.run(res)

    assert res.status == "success", f"Tool error: {res.error}"
    print(f"  -> {res.output}")

    read_back = FileTools.read_file("demo_calc.py")
    assert "discount" in read_back.output
    print("  -> File content verified with discount calculation!")
    print("\n>>> ALL PATCH TESTS PASSED!")

if __name__ == "__main__":
    test_fuzzy_patch()
