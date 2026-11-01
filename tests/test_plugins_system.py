import pytest
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from apps.runtime.plugins.manager import plugin_manager
from apps.runtime.tools.registry import tool_registry
from apps.runtime.tools.manager import tool_manager

@pytest.mark.asyncio
async def test_plugins_loading_and_persistence():
    plugins = plugin_manager.get_plugins()
    assert len(plugins) >= 5
    
    # Check that Web Search & Scraper is enabled by default
    web_plugin = plugin_manager.get_plugin("plugin-1")
    assert web_plugin is not None
    assert web_plugin["name"] == "Web Search & Scraper"
    assert plugin_manager.is_plugin_enabled("plugin-1") is True
    
    # Check that browser.navigate is enabled
    assert plugin_manager.is_tool_enabled("browser.navigate") is True
    assert tool_registry.get_tool("browser.navigate") is not None

@pytest.mark.asyncio
async def test_plugin_toggle_disables_and_enables_tool():
    # Toggle Web Search plugin (plugin-1) to Disabled
    toggled = plugin_manager.toggle_plugin("plugin-1")
    assert toggled["status"] == "Disabled"
    assert plugin_manager.is_plugin_enabled("plugin-1") is False
    assert plugin_manager.is_tool_enabled("browser.navigate") is False
    
    # tool_registry should no longer return it
    assert tool_registry.get_tool("browser.navigate") is None
    all_schemas = tool_registry.get_all_tool_schemas()
    assert not any(s["name"] == "browser.navigate" for s in all_schemas)
    
    # tool_manager execution should be blocked with an informative error
    result = await tool_manager.execute_tool("browser.navigate", url="https://example.com")
    assert result.status == "error"
    assert "currently disabled in Settings > Plugins" in result.error
    
    # Toggle back to Enabled
    re_toggled = plugin_manager.toggle_plugin("plugin-1")
    assert re_toggled["status"] == "Enabled"
    assert plugin_manager.is_plugin_enabled("plugin-1") is True
    assert plugin_manager.is_tool_enabled("browser.navigate") is True
    assert tool_registry.get_tool("browser.navigate") is not None
