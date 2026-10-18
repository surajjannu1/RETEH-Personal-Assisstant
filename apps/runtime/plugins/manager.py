import json
import logging
from pathlib import Path
from typing import Dict, List, Any, Optional, Set
from apps.runtime.config import settings

logger = logging.getLogger("PluginManager")

DEFAULT_PLUGINS: List[Dict[str, Any]] = [
    {
        "id": "plugin-1",
        "name": "Web Search & Scraper",
        "version": "v2.3.1",
        "author": "MJ Engine",
        "desc": "Real-time web browsing, Google search, and web page extraction.",
        "status": "Enabled",
        "category": "Search & Web",
        "tools": ["browser.navigate", "browser.extract", "browser.screenshot", "research.search"]
    },
    {
        "id": "plugin-2",
        "name": "Code Interpreter & Sandbox",
        "version": "v1.8.0",
        "author": "MJ Engine",
        "desc": "Execute Python, JavaScript, and shell scripts in secure isolated sandbox.",
        "status": "Enabled",
        "category": "Developer",
        "tools": ["shell.execute", "system.info"]
    },
    {
        "id": "plugin-3",
        "name": "PDF & Document Parser",
        "version": "v1.4.2",
        "author": "MJ Engine",
        "desc": "Extract text, tables, and metadata from PDF, DOCX, and CSV files.",
        "status": "Enabled",
        "category": "Document AI",
        "tools": ["file.read", "file.create", "file.write", "file.patch"]
    },
    {
        "id": "plugin-4",
        "name": "OmniRoute Messaging Gateway",
        "version": "v2.1.0",
        "author": "MJ Engine",
        "desc": "Send messages, read channels, and manage Telegram, Discord, and WhatsApp alerts.",
        "status": "Enabled",
        "category": "Communication",
        "tools": [
            "channel.status", "channel.broadcast",
            "telegram.send_message", "discord.send_message", "whatsapp.send_message"
        ]
    },
    {
        "id": "plugin-5",
        "name": "Google Drive & Workspace Sync",
        "version": "v1.2.3",
        "author": "MJ Engine",
        "desc": "Access Google Drive files, Calendar events, and Gmail inbox.",
        "status": "Enabled",
        "category": "Storage",
        "tools": [
            "gmail.status", "gmail.list_messages", "gmail.read_message", "gmail.send_message",
            "calendar.list_events", "calendar.create_event", "drive.search_files"
        ]
    },
    {
        "id": "plugin-6",
        "name": "GitHub Workflow Sync",
        "version": "v1.0.5",
        "author": "Community",
        "desc": "Sync pull requests, issues, and commit logs with AI agent.",
        "status": "Enabled",
        "category": "Developer",
        "tools": [
            "github.status", "github.list_repos", "github.list_issues",
            "github.create_issue", "github.list_pull_requests"
        ]
    },
    {
        "id": "plugin-7",
        "name": "Model Context Protocol (MCP)",
        "version": "v1.5.0",
        "author": "Anthropic / Open Source",
        "desc": "Connect external MCP tool servers via stdio and SSE bridges.",
        "status": "Enabled",
        "category": "Extensibility",
        "tools": ["mcp.list_servers", "mcp.connect_server", "mcp.disconnect_server"]
    },
    {
        "id": "plugin-8",
        "name": "Audio & Speech Synthesis",
        "version": "v1.1.0",
        "author": "Community",
        "desc": "Voice recognition and text-to-speech engine integration.",
        "status": "Disabled",
        "category": "Media",
        "tools": ["audio.synthesize", "audio.transcribe"]
    }
]


class PluginManager:
    """
    Manages runtime plugins, persistence across restarts via workspace/plugins_config.json,
    and binds active plugin states to tool schemas and execution.
    """

    def __init__(self, config_path: Optional[Path] = None):
        self.config_path = config_path or (Path(settings.workspace_dir) / "plugins_config.json")
        self._plugins: List[Dict[str, Any]] = []
        self._tool_to_plugin_id: Dict[str, str] = {}
        self._load()

    def _load(self):
        """Loads plugin configurations from disk or initializes defaults."""
        plugins_map = {p["id"]: dict(p) for p in DEFAULT_PLUGINS}

        if self.config_path.exists():
            try:
                with open(self.config_path, "r", encoding="utf-8") as f:
                    saved_plugins = json.load(f)
                    if isinstance(saved_plugins, list):
                        for sp in saved_plugins:
                            pid = sp.get("id")
                            if pid and pid in plugins_map:
                                plugins_map[pid].update(sp)
                            elif pid:
                                plugins_map[pid] = sp
            except Exception as e:
                logger.warning(f"Failed to load plugins config from {self.config_path}: {e}")

        self._plugins = list(plugins_map.values())
        self._rebuild_tool_map()
        self._save()

    def _save(self):
        """Persists current plugin state to disk."""
        try:
            self.config_path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.config_path, "w", encoding="utf-8") as f:
                json.dump(self._plugins, f, indent=2)
        except Exception as e:
            logger.error(f"Failed to save plugins to {self.config_path}: {e}")

    def _rebuild_tool_map(self):
        """Maps each tool name to its parent plugin ID."""
        self._tool_to_plugin_id = {}
        for p in self._plugins:
            for t in p.get("tools", []):
                self._tool_to_plugin_id[t] = p["id"]

    def get_plugins(self) -> List[Dict[str, Any]]:
        """Returns full list of plugins."""
        return list(self._plugins)

    def get_plugin(self, plugin_id: str) -> Optional[Dict[str, Any]]:
        """Finds a plugin by ID."""
        return next((p for p in self._plugins if p["id"] == plugin_id), None)

    def get_plugin_for_tool(self, tool_name: str) -> Optional[Dict[str, Any]]:
        """Returns the plugin associated with a specific tool name."""
        pid = self._tool_to_plugin_id.get(tool_name)
        if pid:
            return self.get_plugin(pid)
        return None

    def is_plugin_enabled(self, plugin_id: str) -> bool:
        """Checks if a plugin is currently enabled."""
        p = self.get_plugin(plugin_id)
        return bool(p and p.get("status") == "Enabled")

    def is_tool_enabled(self, tool_name: str) -> bool:
        """
        Checks if a tool is enabled. If a tool belongs to a plugin, returns True
        only if that plugin is Enabled. Tools not mapped to any plugin are always enabled.
        """
        pid = self._tool_to_plugin_id.get(tool_name)
        if not pid:
            return True
        return self.is_plugin_enabled(pid)

    def get_disabled_tools(self) -> Set[str]:
        """Returns set of all tool names that are currently disabled by their plugin status."""
        disabled = set()
        for p in self._plugins:
            if p.get("status") != "Enabled":
                for t in p.get("tools", []):
                    disabled.add(t)
        return disabled

    def toggle_plugin(self, plugin_id: str) -> Optional[Dict[str, Any]]:
        """
        Toggles a plugin's status between 'Enabled' and 'Disabled',
        persists to disk, and emits a system notification.
        """
        p = self.get_plugin(plugin_id)
        if not p:
            return None

        p["status"] = "Disabled" if p.get("status") == "Enabled" else "Enabled"
        self._save()

        try:
            from apps.runtime.notifications.service import notification_service
            notification_service.emit(
                title=f"🧩 Plugin {p['status']}: {p['name']}",
                message=f"Plugin '{p['name']}' ({p.get('category', 'Extension')}) is now {p['status'].lower()}.",
                type="system",
                severity="info",
                metadata={"plugin_id": plugin_id, "name": p["name"], "status": p["status"]}
            )
        except Exception as e:
            logger.debug(f"Could not emit plugin toggle notification: {e}")

        return p


# Global Singleton Plugin Manager Instance
plugin_manager = PluginManager()
