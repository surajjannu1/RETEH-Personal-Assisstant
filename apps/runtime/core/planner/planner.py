import re
from typing import List
from apps.runtime.core.planner.task import TaskStep, RequestIntent
from apps.runtime.core.planner.plan import ExecutionPlan

class Planner:
    """Planner analyzing request intent and constructing multi-step execution plans"""

    STOP_WORDS = {"and", "in", "with", "that", "the", "a", "an", "file", "named", "called", "to", "for", "me", "using", "code"}

    def _extract_filename(self, message: str) -> str:
        # 1. Look for explicit filename with extension (e.g. hello.txt, fib.c, script.py)
        ext_match = re.search(r"([a-zA-Z0-9_\-]+\.[a-zA-Z0-9]+)", message)
        if ext_match:
            candidate = ext_match.group(1).lower()
            if candidate not in self.STOP_WORDS:
                return ext_match.group(1)

        # 2. Look for "create X file" or "make X file" (e.g. "create a hello file", "create hello.txt file")
        match_before = re.search(r"(?:create|make|write)\s+(?:a|the)?\s*['\"]?([a-zA-Z0-9_\-\./]+)['\"]?\s+file", message, re.IGNORECASE)
        if match_before:
            candidate = match_before.group(1).strip().strip("'\"").lower()
            if candidate not in self.STOP_WORDS:
                return match_before.group(1).strip().strip("'\"")

        # 3. Look for "file named X" or "file called X" or "file X"
        match = re.search(r"file\s+(?:named|called)\s+['\"]?([a-zA-Z0-9_\-\./]+)['\"]?", message, re.IGNORECASE)
        if not match:
            match = re.search(r"file\s+['\"]?([a-zA-Z0-9_\-\./]+)['\"]?", message, re.IGNORECASE)

        if match:
            candidate = match.group(1).strip().strip("'\"").lower()
            if candidate not in self.STOP_WORDS:
                return match.group(1).strip().strip("'\"")

        return "output.txt"

    def classify_intent(self, message: str) -> RequestIntent:
        msg_lower = message.lower().strip()

        # Attached files or document analysis are informational chat queries
        if "[attached file:" in msg_lower or "attached document" in msg_lower:
            return RequestIntent.INFORMATIONAL

        # 1. Explicit Action Requests (Sandboxed File Tools, System Diagnostic Actions)
        if ("create" in msg_lower or "write" in msg_lower or "make" in msg_lower) and "file" in msg_lower:
            return RequestIntent.ACTION_REQUIRED

        if "system" in msg_lower and ("info" in msg_lower or "diagnostic" in msg_lower or "cpu" in msg_lower or "ram" in msg_lower):
            return RequestIntent.ACTION_REQUIRED

        # 2. History & General Conversational Queries (Use LLM with persistent SQLite context)
        return RequestIntent.INFORMATIONAL

    def create_plan(self, request_id: str, message: str) -> ExecutionPlan:
        intent = self.classify_intent(message)
        steps: List[TaskStep] = []
        requires_permissions = False

        if intent == RequestIntent.INFORMATIONAL:
            steps.append(TaskStep(
                step_id=1,
                description="Process chat query via LLM model router",
                target_agent="research",
                permission_required=False
            ))
        else:
            msg_lower = message.lower()
            if ("create" in msg_lower or "write" in msg_lower) and "file" in msg_lower:
                file_name = self._extract_filename(message)

                steps.append(TaskStep(
                    step_id=1,
                    description=f"Generate and write code to '{file_name}' for request: {message}",
                    target_agent="coding",
                    tool_name="file.write",
                    tool_args={"file_path": file_name, "content": None},
                    permission_required=True
                ))
                requires_permissions = True

            elif "system" in msg_lower:
                steps.append(TaskStep(
                    step_id=1,
                    description="Retrieve system diagnostic information",
                    target_agent="research",
                    tool_name="system.info",
                    permission_required=False
                ))

            else:
                steps.append(TaskStep(
                    step_id=1,
                    description="Execute action request",
                    target_agent="coordinator",
                    permission_required=False
                ))

        return ExecutionPlan(
            request_id=request_id,
            intent=intent,
            steps=steps,
            requires_permissions=requires_permissions
        )

# Singleton Planner Instance
planner = Planner()
