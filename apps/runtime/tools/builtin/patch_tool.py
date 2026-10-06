import re
import time
import difflib
import logging
from typing import Tuple, Optional, List, Dict, Any
from apps.runtime.tools.sandbox import tool_sandbox, SandboxViolationError
from apps.runtime.tools.execution import ToolResult

logger = logging.getLogger("PatchTool")

class FuzzyPatcher:
    """Fuzzy line and block matcher applying edits even when indentation or whitespace drifts"""

    @classmethod
    def normalize_whitespace(cls, text: str) -> str:
        """Strip trailing spaces and normalize CRLF to LF"""
        return "\n".join(line.rstrip() for line in text.replace("\r\n", "\n").split("\n"))

    @classmethod
    def fuzzy_replace(
        cls,
        content: str,
        old_string: str,
        new_string: str
    ) -> Tuple[str, bool, Optional[str]]:
        """
        Attempts to replace old_string with new_string in content using an escalating chain
        of matching strategies (exact -> normalized whitespace -> fuzzy similarity block).
        """
        if old_string == new_string:
            return content, False, "old_string and new_string are identical"

        # Strategy 1: Exact Match
        if old_string in content:
            new_content = content.replace(old_string, new_string, 1)
            return new_content, True, None

        # Strategy 2: Normalized Line Whitespace Match
        norm_content_lines = [l.strip() for l in content.split("\n")]
        norm_old_lines = [l.strip() for l in old_string.split("\n")]
        n_old = len(norm_old_lines)

        for i in range(len(norm_content_lines) - n_old + 1):
            if norm_content_lines[i:i + n_old] == norm_old_lines:
                # Found matching line window
                orig_lines = content.split("\n")
                # Preserve leading indentation of the first line if applicable
                before = orig_lines[:i]
                after = orig_lines[i + n_old:]
                new_lines = new_string.split("\n")
                combined = before + new_lines + after
                return "\n".join(combined), True, None

        # Strategy 3: SequenceMatcher Fuzzy Sliding Window
        content_lines = content.split("\n")
        old_lines = old_string.split("\n")
        best_ratio = 0.0
        best_window = None

        target_len = len(old_lines)
        target_str = cls.normalize_whitespace(old_string)

        for i in range(max(1, len(content_lines) - target_len + 1)):
            window = "\n".join(content_lines[i:i + target_len])
            norm_window = cls.normalize_whitespace(window)
            ratio = difflib.SequenceMatcher(None, target_str, norm_window).ratio()
            if ratio > best_ratio:
                best_ratio = ratio
                best_window = (i, i + target_len)

        if best_ratio >= 0.75 and best_window:
            i, j = best_window
            before = content_lines[:i]
            after = content_lines[j:]
            new_lines = new_string.split("\n")
            combined = before + new_lines + after
            return "\n".join(combined), True, None

        return content, False, f"Could not find matching target block in file (best similarity: {round(best_ratio * 100, 1)}%)"

    @classmethod
    def apply_unified_diff(cls, content: str, diff_text: str) -> Tuple[str, bool, Optional[str]]:
        """
        Parses unified diff format and applies hunks to content.
        Supports standard unified diffs and Git diff format.
        """
        lines = content.split("\n")
        diff_lines = diff_text.replace("\r\n", "\n").split("\n")

        # Extract hunks (groups of lines starting with '@@')
        hunk_indices = [i for i, line in enumerate(diff_lines) if line.startswith("@@")]
        if not hunk_indices:
            # Check if this is a simple -old / +new block without @@ header
            old_block = "\n".join([l[1:] for l in diff_lines if l.startswith("-")])
            new_block = "\n".join([l[1:] for l in diff_lines if l.startswith("+")])
            if old_block and new_block:
                return cls.fuzzy_replace(content, old_block, new_block)
            return content, False, "No valid unified diff hunks found in patch text"

        hunk_indices.append(len(diff_lines))
        updated_content = content

        for k in range(len(hunk_indices) - 1):
            hunk = diff_lines[hunk_indices[k]:hunk_indices[k + 1]]
            old_hunk_lines = []
            new_hunk_lines = []

            for line in hunk[1:]:  # skip @@ header
                if line.startswith("-"):
                    old_hunk_lines.append(line[1:])
                elif line.startswith("+"):
                    new_hunk_lines.append(line[1:])
                elif line.startswith(" ") or not line:
                    context_line = line[1:] if line.startswith(" ") else line
                    old_hunk_lines.append(context_line)
                    new_hunk_lines.append(context_line)

            old_str = "\n".join(old_hunk_lines)
            new_str = "\n".join(new_hunk_lines)

            if old_str:
                res_content, success, err = cls.fuzzy_replace(updated_content, old_str, new_str)
                if success:
                    updated_content = res_content
                else:
                    return content, False, f"Hunk {k+1} application failed: {err}"

        return updated_content, True, None

class PatchTool:
    """Tool applying fuzzy unified diffs and targeted find-and-replace patches to files in workspace"""

    @classmethod
    def patch_file(
        cls,
        file_path: str,
        patch: Optional[str] = None,
        old_str: Optional[str] = None,
        new_str: Optional[str] = None
    ) -> ToolResult:
        start_time = time.time()
        try:
            target = tool_sandbox.validate_path(file_path)
            if not target.exists():
                return ToolResult(tool="file.patch", status="error", error=f"File not found: '{file_path}'")

            with open(target, "r", encoding="utf-8") as f:
                original_content = f.read()

            # Mode 1: Targeted old_str -> new_str replacement
            if old_str is not None and new_str is not None:
                new_content, success, err = FuzzyPatcher.fuzzy_replace(original_content, old_str, new_str)
                if not success:
                    return ToolResult(tool="file.patch", status="error", error=err or "Target replacement failed")

            # Mode 2: Unified diff patch text
            elif patch:
                new_content, success, err = FuzzyPatcher.apply_unified_diff(original_content, patch)
                if not success:
                    return ToolResult(tool="file.patch", status="error", error=err or "Diff application failed")

            else:
                return ToolResult(
                    tool="file.patch",
                    status="error",
                    error="Invalid arguments: specify either (old_str and new_str) or a unified diff (patch)"
                )

            # Write updated content
            with open(target, "w", encoding="utf-8") as f:
                f.write(new_content)

            elapsed = round((time.time() - start_time) * 1000, 2)
            orig_len = len(original_content.splitlines())
            new_len = len(new_content.splitlines())

            return ToolResult(
                tool="file.patch",
                status="success",
                output=f"Successfully patched '{file_path}' ({orig_len} -> {new_len} lines, {len(new_content)} bytes)",
                duration_ms=elapsed,
                metadata={"file_path": file_path, "lines_before": orig_len, "lines_after": new_len}
            )

        except SandboxViolationError as e:
            return ToolResult(tool="file.patch", status="error", error=str(e))
        except Exception as e:
            return ToolResult(tool="file.patch", status="error", error=f"Patch error: {str(e)}")
