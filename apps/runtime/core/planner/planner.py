import re
from typing import List
from apps.runtime.core.planner.task import TaskStep, RequestIntent
from apps.runtime.core.planner.plan import ExecutionPlan

class Planner:
    """Planner analyzing request intent and constructing multi-step execution plans"""

    STOP_WORDS = {"and", "in", "with", "that", "the", "a", "an", "file", "named", "called", "to", "for", "me", "using", "code", "workspace"}

    def _extract_filename(self, message: str) -> str:
        # 0. Strip all URLs and domain names first so they are never parsed as filenames
        clean_msg = re.sub(r'https?://[^\s]+', '', message)
        clean_msg = re.sub(r'\b(?:www\.)[^\s/]+(?:\.[^\s/]+)*\b', '', clean_msg)

        # 1. Look for "file named X" or "file called X" or "in workspace named X"
        match = re.search(r"(?:file|workspace)\s+(?:named|called)\s+['\"]?([a-zA-Z0-9_\-\./\\]+)['\"]?", clean_msg, re.IGNORECASE)
        if match:
            candidate = match.group(1).strip().strip("'\"")
            if candidate.lower() not in self.STOP_WORDS:
                return candidate

        # 2. Look for "create X file" or "make X file" or "save to X"
        match_before = re.search(r"(?:create|make|write|save\s+(?:to|in))\s+(?:a|the)?\s*['\"]?([a-zA-Z0-9_\-\./\\]+)['\"]?\s+file", clean_msg, re.IGNORECASE)
        if match_before:
            candidate = match_before.group(1).strip().strip("'\"")
            if candidate.lower() not in self.STOP_WORDS:
                return candidate

        # 3. Look for explicit filename with standard code/data file extensions
        ext_match = re.search(r"\b([a-zA-Z0-9_\-]+\.(?:txt|py|md|json|js|ts|html|css|csv|sh|c|cpp|yaml|yml|sql))\b", clean_msg, re.IGNORECASE)
        if ext_match:
            candidate = ext_match.group(1)
            if candidate.lower() not in self.STOP_WORDS:
                return candidate

        # 4. Look for "file X"
        match_fallback = re.search(r"file\s+['\"]?([a-zA-Z0-9_\-\./\\]+)['\"]?", clean_msg, re.IGNORECASE)
        if match_fallback:
            candidate = match_fallback.group(1).strip().strip("'\"")
            if candidate.lower() not in self.STOP_WORDS:
                return candidate

        return "output.txt"

    def classify_intent(self, message: str, image_data: str | None = None) -> RequestIntent:
        msg_lower = message.lower().strip()

        # 1. Vision Actions with attached images or vision instructions
        is_image_query = (
            image_data is not None
            or "[attached image" in msg_lower
            or any(k in msg_lower for k in ["analyze this image", "inspect this image", "describe this image", "image in detail", "what do you see in this image"])
            or (any(ext in msg_lower for ext in [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"]) and any(v in msg_lower for v in ["analyze", "inspect", "describe", "look at", "see", "view", "what is in"]))
        )
        if is_image_query:
            return RequestIntent.ACTION_REQUIRED

        # Attached text files or document analysis are informational chat queries
        if "[attached file:" in msg_lower or "attached document" in msg_lower or "[document content:" in msg_lower:
            return RequestIntent.INFORMATIONAL

        # 1.5 Task Execution Mode Active: Always require multi-step autonomous execution
        if "[task execution mode active" in msg_lower or "[task mode active" in msg_lower:
            return RequestIntent.ACTION_REQUIRED

        # 2. Compound Multi-Step Goals (e.g. browse + extract + create file)
        if (
            (any(k in msg_lower for k in ["browse", "navigate", "visit", "open url", "scrape", "search"]) and 
             any(k in msg_lower for k in ["create", "write", "save", "make a file", "put it in", "notes", "findings", "file"]))
            or "and then" in msg_lower
            or ("extract" in msg_lower and "file" in msg_lower)
        ):
            return RequestIntent.ACTION_REQUIRED

        # 3. Explicit File Creation, Checklist / Note Generation, and Workspace Persistence Actions
        if (
            any(k in msg_lower for k in [
                "save to file", "save into file", "save as file", "save to disk", "write to disk",
                "create file in workspace", "save file to", "create a file", "create file", "write a file",
                "write file", "make a file", "make file", "generate a file", "generate file",
                "save to workspace", "save into workspace", "save it to workspace", "save in workspace",
                "save into ./workspace", "save to ./workspace", "save it",
                "not created", "file not created", "didn't create", "did not create", "not saved",
                "create a document", "create a note", "create a checklist", "create document", "create checklist"
            ])
            or (any(v in msg_lower for v in ["create", "write", "save", "make", "generate"]) and any(ext in msg_lower for ext in [".txt", ".js", ".py", ".html", ".css", ".json", ".md", ".c", ".cpp", "document", "checklist", "workspace"]))
        ):
            return RequestIntent.ACTION_REQUIRED

        # 4. System Diagnostic Actions
        if "system" in msg_lower and ("info" in msg_lower or "diagnostic" in msg_lower or "cpu" in msg_lower or "ram" in msg_lower):
            return RequestIntent.ACTION_REQUIRED

        # 5. Browser & Navigation Actions
        if any(k in msg_lower for k in ["browse ", "navigate to ", "open url ", "visit website", "read webpage", "scrape ", "screenshot "]):
            return RequestIntent.ACTION_REQUIRED
        if re.search(r'https?://[^\s]+', message) and any(w in msg_lower for w in ["open", "go to", "check", "read", "browse", "visit", "extract"]):
            return RequestIntent.ACTION_REQUIRED

        # 6. Shell Execution Actions
        if any(msg_lower.startswith(p) for p in ["run command", "execute command", "run shell", "exec "]):
            return RequestIntent.ACTION_REQUIRED

        # 7. Skill & MCP Actions (authoring skills, managing skills, MCP servers)
        if any(k in msg_lower for k in [
            "create a skill", "create skill", "new skill", "author skill", "update skill",
            "make a skill", "save skill", "list skills", "view skill", "connect mcp", "mcp server",
            "connect to mcp", "mcp connect", "add skill"
        ]):
            return RequestIntent.ACTION_REQUIRED

        # 8. GitHub & Repository Integration Actions
        if any(k in msg_lower for k in [
            "github", "my repo", "my repos", "my repositories", "check repo", "list repo",
            "git repo", "git issue", "github issue", "pull request", "pull requests", "github pr",
            "open an issue", "create an issue", "create issue", "check issues", "check my repo"
        ]):
            return RequestIntent.ACTION_REQUIRED

        # 9. Google Workspace Actions (Gmail, Calendar, Drive)
        if any(k in msg_lower for k in [
            "send an email", "send email", "send a mail", "send mail", "draft an email",
            "check my emails", "check emails", "unread emails", "check inbox", "my inbox",
            "schedule a meeting", "schedule meeting", "create calendar event", "add to calendar",
            "schedule an event", "calendar event", "search google drive", "search drive"
        ]):
            return RequestIntent.ACTION_REQUIRED

        # General Conversational Queries
        return RequestIntent.INFORMATIONAL

    def create_plan(self, request_id: str, message: str, image_data: str | None = None) -> ExecutionPlan:
        intent = self.classify_intent(message, image_data=image_data)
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

            # 0. Task Execution Mode: Explicit multi-step autonomous execution plan
            if "[task execution mode active" in msg_lower or "[task mode active" in msg_lower:
                clean_goal = re.sub(r'\[Task Execution Mode Active:[^\]]*\]', '', message).strip()
                clean_goal = re.sub(r'\[Active Project Context:[^\]]*\]', '', clean_goal).strip()
                clean_goal = re.sub(r'\[Project Workspace Path:[^\]]*\]', '', clean_goal).strip()
                steps.append(TaskStep(
                    step_id=1,
                    description=f"Objective Analysis and Task Decomposition: {clean_goal[:100]}",
                    target_agent="planner",
                    permission_required=False
                ))
                steps.append(TaskStep(
                    step_id=2,
                    description=f"Autonomous Tool Execution and Verification: {clean_goal[:100]}",
                    target_agent="agent_loop",
                    permission_required=False
                ))
                steps.append(TaskStep(
                    step_id=3,
                    description="Deliverables Synthesis and Output Verification",
                    target_agent="coding",
                    permission_required=False
                ))

            # A. Skill & Protocol Actions -> Direct to AgentLoop
            elif any(k in msg_lower for k in [
                "create a skill", "create skill", "new skill", "author skill", "update skill",
                "make a skill", "save skill", "list skills", "view skill", "connect mcp", "mcp server",
                "connect to mcp", "mcp connect", "add skill"
            ]):
                steps.append(TaskStep(
                    step_id=1,
                    description=f"Autonomous skill or protocol action for: {message}",
                    target_agent="agent_loop",
                    permission_required=False
                ))

            # B. GitHub & Repository Actions -> Direct to AgentLoop
            elif any(k in msg_lower for k in [
                "github", "my repo", "my repos", "my repositories", "check repo", "list repo",
                "git repo", "git issue", "github issue", "pull request", "pull requests", "github pr",
                "open an issue", "create an issue", "create issue", "check issues", "check my repo"
            ]):
                steps.append(TaskStep(
                    step_id=1,
                    description=f"Autonomous GitHub action for: {message}",
                    target_agent="agent_loop",
                    permission_required=False
                ))

            # C. Google Workspace Actions (Gmail & Calendar) -> Direct to AgentLoop
            elif any(k in msg_lower for k in [
                "send an email", "send email", "send mail", "unread emails", "check my emails", "check inbox",
                "schedule a meeting", "schedule meeting", "calendar event", "create calendar event"
            ]):
                steps.append(TaskStep(
                    step_id=1,
                    description=f"Autonomous Google Workspace action for: {message}",
                    target_agent="agent_loop",
                    permission_required=False
                ))

            # B. Compound Multi-Step Actions (e.g. browse + extract + save file) -> Multi-turn AgentLoop
            elif (
                (any(k in msg_lower for k in ["browse", "navigate", "visit", "open url", "scrape", "search"]) and 
                 any(k in msg_lower for k in ["create", "write", "save", "make a file", "put it in", "notes", "findings", "file"]))
                or "and then" in msg_lower
                or ("extract" in msg_lower and "file" in msg_lower)
            ):
                steps.append(TaskStep(
                    step_id=1,
                    description=f"Autonomous multi-turn execution loop for goal: {message}",
                    target_agent="agent_loop",
                    permission_required=False
                ))

            # B. Vision Analysis Actions
            elif image_data or any(k in msg_lower for k in [
                "analyze this image", "inspect this image", "describe this image", 
                "[attached image", "what is in this image", "describe what you see", 
                "what's in this image", "tell me about this image", "image in detail"
            ]) or (any(ext in msg_lower for ext in [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"]) and any(v in msg_lower for v in ["analyze", "inspect", "describe", "look", "see", "view"])):
                steps.append(TaskStep(
                    step_id=1,
                    description=message,
                    target_agent="vision",
                    tool_name="vision.analyze",
                    tool_args={"image_data": image_data, "prompt": message},
                    permission_required=False
                ))

            # C. Single File Creation / Writing Action or Correction
            elif (
                (any(k in msg_lower for k in ["create", "write", "save", "make", "generate"])
                 and ("file" in msg_lower or "workspace" in msg_lower or "document" in msg_lower or "checklist" in msg_lower or any(ext in msg_lower for ext in [".txt", ".js", ".py", ".html", ".css", ".json", ".md", ".c", ".cpp"])))
                or any(k in msg_lower for k in ["not created", "file not created", "didn't create", "did not create", "not saved", "save to workspace", "save into workspace"])
            ):
                file_name = self._extract_filename(message)
                steps.append(TaskStep(
                    step_id=1,
                    description=f"Generate and write content to '{file_name}' for request: {message}",
                    target_agent="coding",
                    tool_name="file.write",
                    tool_args={"file_path": file_name, "content": None},
                    permission_required=False
                ))

            # D. System Diagnostic Actions
            elif "system" in msg_lower and ("info" in msg_lower or "diagnostic" in msg_lower or "cpu" in msg_lower):
                steps.append(TaskStep(
                    step_id=1,
                    description="Retrieve system diagnostic information",
                    target_agent="research",
                    tool_name="system.info",
                    permission_required=False
                ))

            # E. Browser Navigation Actions
            elif any(k in msg_lower for k in ["browse", "navigate", "open url", "visit", "scrape", "screenshot"]):
                url_match = re.search(r'https?://[^\s<>"]+|www\.[^\s<>"]+', message)
                target_url = url_match.group(0) if url_match else "https://example.com"
                action_name = "browser.screenshot" if "screenshot" in msg_lower else "browser.navigate"
                steps.append(TaskStep(
                    step_id=1,
                    description=f"Browse web page '{target_url}'",
                    target_agent="browser",
                    tool_name=action_name,
                    tool_args={"url": target_url},
                    permission_required=False
                ))

            # F. Fallback Multi-turn Action
            else:
                steps.append(TaskStep(
                    step_id=1,
                    description=message,
                    target_agent="agent_loop",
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
