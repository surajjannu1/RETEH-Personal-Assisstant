import re
import logging
from typing import Dict, Any, Optional
from apps.runtime.agents.base import BaseAgent
from apps.runtime.tools.builtin.browser_tool import BrowserTools

logger = logging.getLogger("BrowserAgent")

class BrowserAgent(BaseAgent):
    """Autonomous Browser Agent providing real headless browser navigation, DOM extraction, and page screenshots"""

    @property
    def agent_name(self) -> str:
        return "browser"

    def extract_url_from_text(self, text: str) -> Optional[str]:
        """Extract first valid HTTP/HTTPS URL or domain from text"""
        url_match = re.search(r'https?://[^\s<>"]+|www\.[^\s<>"]+', text)
        if url_match:
            url = url_match.group(0).rstrip(".,;)")
            return url if url.startswith("http") else f"https://{url}"

        # Check for domain-like word (e.g. github.com, news.ycombinator.com)
        domain_match = re.search(r'\b([a-zA-Z0-9-]+\.(?:com|org|io|net|edu|gov|ai|co|dev|app)(?:/[^\s]*)?)\b', text)
        if domain_match:
            return f"https://{domain_match.group(1)}"

        return None

    async def navigate(self, url: str) -> Dict[str, Any]:
        """Navigate to URL and extract page markdown content"""
        res = await BrowserTools.navigate(url)
        return {
            "status": res.status,
            "url": url,
            "output": res.output,
            "error": res.error,
            "metadata": res.metadata
        }

    async def extract_content(self, url: str, selector: Optional[str] = None) -> Dict[str, Any]:
        """Extract clean content from page"""
        res = await BrowserTools.extract_content(url, selector)
        return {
            "status": res.status,
            "url": url,
            "output": res.output,
            "error": res.error,
            "metadata": res.metadata
        }

    async def take_screenshot(self, url: str, filename: Optional[str] = None) -> Dict[str, Any]:
        """Take screenshot of page"""
        res = await BrowserTools.take_screenshot(url, filename)
        return {
            "status": res.status,
            "url": url,
            "output": res.output,
            "error": res.error,
            "metadata": res.metadata
        }

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        """Executes browser navigation and scraping tasks conforming to BaseAgent"""
        context = context or {}
        url = context.get("url") or self.extract_url_from_text(task_description)

        if not url:
            # Fallback if no URL specified
            return {
                "agent": self.agent_name,
                "status": "success",
                "navigation_result": f"Browser Agent ready. Task '{task_description}' did not contain a target URL to navigate.",
                "url": None
            }

        # Determine task action
        task_lower = task_description.lower()
        if "screenshot" in task_lower or "capture" in task_lower:
            res = await self.take_screenshot(url)
            return {
                "agent": self.agent_name,
                "status": res["status"],
                "url": url,
                "action": "screenshot",
                "navigation_result": res["output"] or res["error"],
                "metadata": res["metadata"]
            }

        # Default action: navigate & extract
        res = await self.navigate(url)
        return {
            "agent": self.agent_name,
            "status": res["status"],
            "url": url,
            "action": "navigate",
            "navigation_result": res["output"] or res["error"],
            "title": res["metadata"].get("title") if res["metadata"] else None,
            "content": res["metadata"].get("content") if res["metadata"] else None,
            "metadata": res["metadata"]
        }

# Global Singleton Browser Agent Instance
browser_agent = BrowserAgent()
