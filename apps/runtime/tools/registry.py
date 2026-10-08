from typing import Callable, Dict, Any, List, Optional
from apps.runtime.tools.builtin.file_tool import FileTools
from apps.runtime.tools.builtin.system_tool import SystemTools
from apps.runtime.tools.builtin.shell_tool import RestrictedShellTool
from apps.runtime.tools.builtin.browser_tool import BrowserTools

class ToolRegistry:
    """Central registry of executable tools, parameter schemas, and metadata"""

    def __init__(self):
        self._tools: Dict[str, Callable[..., Any]] = {}
        self._schemas: Dict[str, Dict[str, Any]] = {}
        self._register_builtins()

    def _register_builtins(self):
        # File tools
        self.register_tool(
            name="file.create",
            func=FileTools.create_file,
            description="Create a new file with initial content in the sandboxed workspace",
            parameters={
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Relative path to file in workspace"},
                    "content": {"type": "string", "description": "Initial file text content"}
                },
                "required": ["file_path"]
            }
        )
        self.register_tool(
            name="file.read",
            func=FileTools.read_file,
            description="Read content from a file in the workspace",
            parameters={
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Relative path to file in workspace"}
                },
                "required": ["file_path"]
            }
        )
        self.register_tool(
            name="file.write",
            func=FileTools.write_file,
            description="Write or overwrite content to a file in the workspace",
            parameters={
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Relative path to file in workspace"},
                    "content": {"type": "string", "description": "New content to write"}
                },
                "required": ["file_path", "content"]
            }
        )
        self.register_tool(
            name="file.patch",
            func=FileTools.patch_file,
            description="Apply a targeted find-and-replace patch or unified diff to an existing file in the workspace",
            parameters={
                "type": "object",
                "properties": {
                    "file_path": {"type": "string", "description": "Relative path to file in workspace"},
                    "patch": {"type": "string", "description": "Unified diff text or hunk to apply"},
                    "old_str": {"type": "string", "description": "Existing text in file to replace"},
                    "new_str": {"type": "string", "description": "Replacement text to insert"}
                },
                "required": ["file_path"]
            }
        )

        # System tools
        self.register_tool(
            name="system.info",
            func=SystemTools.get_system_info,
            description="Retrieve host system diagnostic information (OS, CPU, memory, platform)",
            parameters={"type": "object", "properties": {}}
        )

        # Shell tools
        self.register_tool(
            name="shell.execute",
            func=RestrictedShellTool.execute_command,
            description="Execute an allowed command within the workspace shell",
            parameters={
                "type": "object",
                "properties": {
                    "command": {"type": "string", "description": "Shell command string to execute"}
                },
                "required": ["command"]
            }
        )

        # Browser tools
        self.register_tool(
            name="browser.navigate",
            func=BrowserTools.navigate,
            description="Navigate to a web URL, scrape its content, and return clean readable markdown and key links",
            parameters={
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "The destination URL to navigate to (e.g. https://example.com)"},
                    "max_chars": {"type": "integer", "description": "Maximum characters of text content to extract (default 6000)"}
                },
                "required": ["url"]
            }
        )
        self.register_tool(
            name="browser.extract",
            func=BrowserTools.extract_content,
            description="Extract text content or targeted section from a webpage",
            parameters={
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "Target webpage URL"},
                    "selector": {"type": "string", "description": "Optional CSS selector to target specific DOM element"}
                },
                "required": ["url"]
            }
        )
        self.register_tool(
            name="browser.screenshot",
            func=BrowserTools.take_screenshot,
            description="Capture a screenshot of a webpage and save to workspace screenshots directory",
            parameters={
                "type": "object",
                "properties": {
                    "url": {"type": "string", "description": "Webpage URL to capture"},
                    "filename": {"type": "string", "description": "Optional custom filename for screenshot image"}
                },
                "required": ["url"]
            }
        )

        # Vision tools
        from apps.runtime.agents.vision.agent import vision_agent
        self.register_tool(
            name="vision.analyze",
            func=vision_agent.analyze_image,
            description="Analyze an image (Base64 data URI, local file path, or URL) using a multimodal Vision LLM",
            parameters={
                "type": "object",
                "properties": {
                    "image_input": {"type": "string", "description": "Base64 data URI or local image path"},
                    "prompt": {"type": "string", "description": "Instructions on what to look for or analyze in the image"}
                },
                "required": ["image_input"]
            }
        )

        # Research tools
        from apps.runtime.agents.research.agent import research_agent
        self.register_tool(
            name="research.search",
            func=research_agent.perform_deep_search,
            description="Perform real-time multi-query deep web search across DuckDuckGo, Google News RSS, and Wikipedia",
            parameters={
                "type": "object",
                "properties": {
                    "user_query": {"type": "string", "description": "The topic or question to research online"}
                },
                "required": ["user_query"]
            }
        )

        # Memory tools
        from apps.runtime.agents.memory.agent import memory_agent
        self.register_tool(
            name="memory.search",
            func=memory_agent.recall,
            description="Search persistent memory, past conversation turns (FTS5), and curated facts",
            parameters={
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "The keyword or topic to search for in past memory"}
                },
                "required": ["query"]
            }
        )
        self.register_tool(
            name="memory.save",
            func=memory_agent.save_fact,
            description="Save a durable fact, user preference, or project directive to MEMORY.md",
            parameters={
                "type": "object",
                "properties": {
                    "fact": {"type": "string", "description": "The verified fact or preference to persist"},
                    "category": {"type": "string", "description": "Category name (e.g. Preferences, Directives, Architecture)"}
                },
                "required": ["fact"]
            }
        )

        # Skill tools
        from apps.runtime.skills.tools import SkillTools
        self.register_tool(
            name="skill.list",
            func=SkillTools.list_skills,
            description="List available operational skills with tags and triggers",
            parameters={
                "type": "object",
                "properties": {
                    "tag": {"type": "string", "description": "Optional tag to filter skills"}
                }
            }
        )
        self.register_tool(
            name="skill.view",
            func=SkillTools.view_skill,
            description="View full instructions, procedure, and metadata of a specific skill",
            parameters={
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Name of the skill to view"}
                },
                "required": ["name"]
            }
        )
        self.register_tool(
            name="skill.create",
            func=SkillTools.create_skill,
            description="Author and persist a new reusable operational skill (SKILL.md) in the workspace",
            parameters={
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Kebab-case skill identifier (e.g. docker-deploy)"},
                    "description": {"type": "string", "description": "Short punchy capability summary"},
                    "procedure": {"type": "string", "description": "Markdown instructions and step-by-step procedure"},
                    "tags": {"type": "array", "items": {"type": "string"}, "description": "Keywords or category tags"},
                    "triggers": {"type": "array", "items": {"type": "string"}, "description": "User phrases that invoke this skill"}
                },
                "required": ["name", "description", "procedure"]
            }
        )
        self.register_tool(
            name="skill.update",
            func=SkillTools.update_skill,
            description="Update an existing workspace skill's procedure, description, or triggers",
            parameters={
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Name of the workspace skill to update"},
                    "procedure": {"type": "string", "description": "Updated markdown instructions"},
                    "description": {"type": "string", "description": "Updated capability summary"},
                    "tags": {"type": "array", "items": {"type": "string"}, "description": "Updated tags"},
                    "triggers": {"type": "array", "items": {"type": "string"}, "description": "Updated triggers"}
                },
                "required": ["name"]
            }
        )

        # MCP tools
        from apps.runtime.extensions.mcp.tools import MCPTools
        self.register_tool(
            name="mcp.list_servers",
            func=MCPTools.list_servers,
            description="List all configured/connected external Model Context Protocol (MCP) servers and their tools",
            parameters={"type": "object", "properties": {}}
        )
        self.register_tool(
            name="mcp.connect_server",
            func=MCPTools.connect_server,
            description="Connect to an external MCP server via stdio command or SSE URL and bridge its tools",
            parameters={
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Identifier name for this server"},
                    "command": {"type": "string", "description": "Command binary to execute (e.g. npx, python)"},
                    "args": {"type": "array", "items": {"type": "string"}, "description": "Arguments for command"},
                    "url": {"type": "string", "description": "SSE endpoint URL (if using SSE transport)"},
                    "transport": {"type": "string", "description": "'stdio' or 'sse' (default 'stdio')"}
                },
                "required": ["name"]
            }
        )
        self.register_tool(
            name="mcp.disconnect_server",
            func=MCPTools.disconnect_server,
            description="Disconnect an external MCP server and unregister its bridged tools",
            parameters={
                "type": "object",
                "properties": {
                    "name": {"type": "string", "description": "Identifier name of server to disconnect"}
                },
                "required": ["name"]
            }
        )

        # GitHub Integration Tools
        from apps.runtime.tools.builtin.github_tool import GitHubTools
        self.register_tool(
            name="github.status",
            func=GitHubTools.get_status,
            description="Check GitHub connection status and retrieve authenticated user profile",
            parameters={"type": "object", "properties": {}}
        )
        self.register_tool(
            name="github.list_repos",
            func=GitHubTools.list_repositories,
            description="List repositories belonging to or collaborated on by the authenticated GitHub user",
            parameters={
                "type": "object",
                "properties": {
                    "limit": {"type": "integer", "description": "Maximum number of repositories to return (default 20)"}
                }
            }
        )
        self.register_tool(
            name="github.list_issues",
            func=GitHubTools.list_issues,
            description="List open or closed issues for a specific repository (e.g. 'owner/repo')",
            parameters={
                "type": "object",
                "properties": {
                    "repo": {"type": "string", "description": "Repository in format 'owner/repo'"},
                    "state": {"type": "string", "description": "'open', 'closed', or 'all' (default 'open')"}
                },
                "required": ["repo"]
            }
        )
        self.register_tool(
            name="github.create_issue",
            func=GitHubTools.create_issue,
            description="Create a new issue on a GitHub repository",
            parameters={
                "type": "object",
                "properties": {
                    "repo": {"type": "string", "description": "Repository in format 'owner/repo'"},
                    "title": {"type": "string", "description": "Issue title"},
                    "body": {"type": "string", "description": "Optional markdown issue body description"}
                },
                "required": ["repo", "title"]
            }
        )
        self.register_tool(
            name="github.list_pull_requests",
            func=GitHubTools.list_pull_requests,
            description="List pull requests for a repository (e.g. 'owner/repo')",
            parameters={
                "type": "object",
                "properties": {
                    "repo": {"type": "string", "description": "Repository in format 'owner/repo'"},
                    "state": {"type": "string", "description": "'open', 'closed', or 'all' (default 'open')"}
                },
                "required": ["repo"]
            }
        )

    def register_tool(
        self,
        name: str,
        func: Callable[..., Any],
        description: str = "",
        parameters: Optional[Dict[str, Any]] = None
    ):
        self._tools[name] = func
        self._schemas[name] = {
            "name": name,
            "description": description,
            "parameters": parameters or {"type": "object", "properties": {}}
        }

    def unregister_tool(self, name: str) -> bool:
        """Removes a tool and its schema from the registry."""
        resolved = self.resolve_tool_name(name)
        if resolved and resolved in self._tools:
            del self._tools[resolved]
            if resolved in self._schemas:
                del self._schemas[resolved]
            return True
        return False

    def resolve_tool_name(self, name: str, args: Optional[Dict[str, Any]] = None) -> Optional[str]:
        """Resolves tool name supporting canonical aliases, prefix matching, and argument-based heuristics"""
        if not name:
            return None
        clean_name = name.strip()
        if clean_name in self._tools:
            return clean_name

        args = args or {}
        lower = clean_name.lower()

        # 1. Canonical Aliases
        aliases = {
            "browser": "browser.navigate",
            "navigate": "browser.navigate",
            "web_navigate": "browser.navigate",
            "scrape": "browser.navigate",
            "open_url": "browser.navigate",
            "read_page": "browser.navigate",
            "screenshot": "browser.screenshot",
            "browser_screenshot": "browser.screenshot",
            "search": "research.search",
            "web_search": "research.search",
            "google_search": "research.search",
            "research": "research.search",
            "deep_search": "research.search",
            "vision": "vision.analyze",
            "analyze_image": "vision.analyze",
            "inspect_image": "vision.analyze",
            "shell": "shell.execute",
            "bash": "shell.execute",
            "terminal": "shell.execute",
            "run_command": "shell.execute",
            "execute_command": "shell.execute",
            "cmd": "shell.execute",
            "system": "system.info",
            "sys_info": "system.info",
            "info": "system.info",
            "system_info": "system.info",
            "create_file": "file.create",
            "read_file": "file.read",
            "write_file": "file.write",
            "patch": "file.patch",
            "apply_patch": "file.patch",
            "patch_file": "file.patch",
            "recall": "memory.search",
            "search_memory": "memory.search",
            "memory_search": "memory.search",
            "save_memory": "memory.save",
            "memory_save": "memory.save",
            "skills": "skill.list",
            "skill_list": "skill.list",
            "list_skills": "skill.list",
            "skill_view": "skill.view",
            "view_skill": "skill.view",
            "skill_create": "skill.create",
            "create_skill": "skill.create",
            "skill_update": "skill.update",
            "update_skill": "skill.update",
            "mcp_list": "mcp.list_servers",
            "mcp_servers": "mcp.list_servers",
            "list_mcp_servers": "mcp.list_servers",
            "mcp_connect": "mcp.connect_server",
            "connect_mcp": "mcp.connect_server",
            "mcp_disconnect": "mcp.disconnect_server",
            "disconnect_mcp": "mcp.disconnect_server",
            "github_status": "github.status",
            "github_repos": "github.list_repos",
            "list_repos": "github.list_repos",
            "list_repositories": "github.list_repos",
            "github_issues": "github.list_issues",
            "list_issues": "github.list_issues",
            "create_issue": "github.create_issue",
            "github_pulls": "github.list_pull_requests",
            "github_prs": "github.list_pull_requests",
            "list_prs": "github.list_pull_requests"
        }
        if lower in aliases:
            return aliases[lower]

        # 2. File and GitHub tool dispatch based on arguments
        if lower in ["github", "git"]:
            if any(k in args for k in ["list_repos", "repos", "repositories"]):
                return "github.list_repos"
            if any(k in args for k in ["create_issue", "new_issue"]):
                return "github.create_issue"
            if any(k in args for k in ["list_issues", "issues"]):
                return "github.list_issues"
            if any(k in args for k in ["list_pull_requests", "pulls", "prs", "pull_requests"]):
                return "github.list_pull_requests"
            if "status" in args:
                return "github.status"
            return "github.list_repos"

        if lower in ["file", "files"]:
            if "content" in args:
                return "file.write"
            return "file.read"

        # 3. Prefix / Suffix match (e.g. "navigate" -> "browser.navigate", "browser_navigate" -> "browser.navigate")
        normalized = lower.replace("_", ".")
        if normalized in self._tools:
            return normalized

        for registered in self._tools:
            if registered.endswith(f".{lower}") or registered.startswith(f"{lower}."):
                return registered

        return None

    def get_tool(self, name: str) -> Callable[..., Any] | None:
        resolved = self.resolve_tool_name(name)
        return self._tools.get(resolved) if resolved else None

    def get_tool_schema(self, name: str) -> Dict[str, Any] | None:
        resolved = self.resolve_tool_name(name)
        return self._schemas.get(resolved) if resolved else None

    def list_tools(self) -> List[str]:
        return list(self._tools.keys())

    def get_all_tool_schemas(self) -> List[Dict[str, Any]]:
        return list(self._schemas.values())

    def get_tools_prompt_description(self) -> str:
        """Returns clean markdown formatted prompt describing all available tools and parameters"""
        lines = ["### Available Tools:"]
        for schema in self._schemas.values():
            name = schema["name"]
            desc = schema["description"]
            props = schema["parameters"].get("properties", {})
            req = schema["parameters"].get("required", [])
            args_str = ", ".join(f"{k}: {props[k].get('type', 'any')}{'*' if k in req else ''}" for k in props)
            lines.append(f"- **`{name}({args_str})`**: {desc}")
        return "\n".join(lines)

# Singleton Tool Registry Instance
tool_registry = ToolRegistry()
