import os
import re
import html
import asyncio
import logging
from typing import Dict, Any, List, Optional
from urllib.parse import urlparse, urljoin
from pathlib import Path
from apps.runtime.tools.execution import ToolResult
from apps.runtime.config import settings

logger = logging.getLogger("BrowserTool")

USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"

class HtmlTextExtractor:
    """Extracts clean readable markdown text, titles, headings, and links from raw HTML"""

    @staticmethod
    def clean_html(raw_html: str, max_chars: int = 8000) -> Dict[str, Any]:
        if not raw_html:
            return {"title": "", "content": "", "headings": [], "links": []}

        # 1. Extract Page Title
        title_match = re.search(r"<title[^>]*>(.*?)</title>", raw_html, re.IGNORECASE | re.DOTALL)
        title = html.unescape(title_match.group(1)).strip() if title_match else ""

        # 2. Extract Headings (h1, h2, h3)
        headings = []
        for h_match in re.finditer(r"<(h[1-3])[^>]*>(.*?)</\1>", raw_html, re.IGNORECASE | re.DOTALL):
            tag = h_match.group(1).lower()
            text = html.unescape(re.sub(r"<[^>]+>", "", h_match.group(2))).strip()
            if text and len(text) < 200:
                headings.append(f"{'#' if tag=='h1' else '##' if tag=='h2' else '###'} {text}")

        # 3. Extract Key Hyperlinks
        links = []
        for a_match in re.finditer(r'<a[^>]+href="([^"#][^"]*)"[^>]*>(.*?)</a>', raw_html, re.IGNORECASE | re.DOTALL):
            href = a_match.group(1).strip()
            link_text = html.unescape(re.sub(r"<[^>]+>", "", a_match.group(2))).strip()
            if link_text and len(link_text) > 2 and not any(k in href for k in ["javascript:", "mailto:", ".css", ".js"]):
                links.append({"text": link_text[:80], "url": href})
            if len(links) >= 15:
                break

        # 4. Remove scripts, styles, svg, and head
        clean = re.sub(r"<(script|style|svg|noscript|header|footer|nav)[^>]*>.*?</\1>", " ", raw_html, flags=re.IGNORECASE | re.DOTALL)
        clean = re.sub(r"<!--.*?-->", " ", clean, flags=re.DOTALL)

        # 5. Convert blocks to line breaks
        clean = re.sub(r"</(p|div|tr|li|section|article|h[1-6])>", "\n\n", clean, flags=re.IGNORECASE)
        clean = re.sub(r"<br\s*/?>", "\n", clean, flags=re.IGNORECASE)

        # 6. Strip all remaining tags
        text = re.sub(r"<[^>]+>", " ", clean)
        text = html.unescape(text)

        # 7. Normalize whitespace
        lines = [re.sub(r"[ \t]+", " ", line).strip() for line in text.split("\n")]
        filtered_lines = []
        consecutive_blank = 0
        for line in lines:
            if not line:
                consecutive_blank += 1
                if consecutive_blank <= 1:
                    filtered_lines.append("")
            else:
                consecutive_blank = 0
                filtered_lines.append(line)

        formatted_content = "\n".join(filtered_lines).strip()
        if len(formatted_content) > max_chars:
            formatted_content = formatted_content[:max_chars] + f"\n\n[... Truncated from {len(formatted_content)} chars ...]"

        return {
            "title": title,
            "content": formatted_content,
            "headings": headings[:10],
            "links": links
        }

class BrowserTools:
    """Browser automation and web navigation tools with Playwright and HTTP fallback engines"""

    @classmethod
    async def _try_playwright_navigate(cls, url: str, wait_until: str = "domcontentloaded", timeout_ms: int = 15000) -> Optional[Dict[str, Any]]:
        """Attempt navigation via Playwright headless Chromium if available"""
        try:
            from playwright.async_api import async_playwright
            async with async_playwright() as p:
                browser = await p.chromium.launch(headless=True)
                page = await browser.new_page(user_agent=USER_AGENT)
                res = await page.goto(url, wait_until=wait_until, timeout=timeout_ms)
                status_code = res.status if res else 200
                page_title = await page.title()
                raw_html = await page.content()
                await browser.close()

                extracted = HtmlTextExtractor.clean_html(raw_html)
                return {
                    "url": url,
                    "title": page_title or extracted["title"],
                    "status_code": status_code,
                    "engine": "playwright_chromium",
                    "content": extracted["content"],
                    "headings": extracted["headings"],
                    "links": extracted["links"]
                }
        except Exception as e:
            logger.debug(f"Playwright navigation unavailable or failed: {e}. Falling back to HTTP engine.")
            return None

    @classmethod
    async def _http_navigate(cls, url: str, timeout_sec: float = 12.0) -> Dict[str, Any]:
        """Fetch page content via resilient async HTTP client with desktop headers"""
        import httpx
        if not url.startswith("http://") and not url.startswith("https://"):
            url = f"https://{url}"

        headers = {
            "User-Agent": USER_AGENT,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
            "Sec-Ch-Ua": '"Chromium";v="128", "Not;A=Brand";v="24", "Google Chrome";v="128"',
            "Sec-Ch-Ua-Mobile": "?0",
            "Sec-Ch-Ua-Platform": '"Windows"',
            "Sec-Fetch-Dest": "document",
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Site": "none",
            "Sec-Fetch-User": "?1",
            "Upgrade-Insecure-Requests": "1"
        }

        async with httpx.AsyncClient(timeout=timeout_sec, follow_redirects=True, headers=headers) as client:
            res = await client.get(url)
            domain = urlparse(str(res.url)).netloc

            # Gracefully handle Cloudflare / Bot-shield 403 Forbidden
            if res.status_code == 403:
                return {
                    "url": str(res.url),
                    "title": f"{domain} (Access Restricted)",
                    "status_code": 403,
                    "engine": "http_scraper",
                    "content": (
                        f"The webpage at '{url}' returned HTTP 403 Forbidden. "
                        f"This domain ({domain}) is protected by anti-bot verification or Cloudflare protection, "
                        "which restricts automated scraping without an interactive browser session. "
                        f"If you need information regarding {domain}, please ask directly or use web search."
                    ),
                    "headings": [],
                    "links": []
                }

            res.raise_for_status()
            extracted = HtmlTextExtractor.clean_html(res.text)
            return {
                "url": str(res.url),
                "title": extracted["title"] or domain,
                "status_code": res.status_code,
                "engine": "http_scraper",
                "content": extracted["content"],
                "headings": extracted["headings"],
                "links": extracted["links"]
            }

    @classmethod
    async def navigate(cls, url: str, max_chars: int = 6000) -> ToolResult:
        """Navigate to a URL and retrieve clean readable markdown content and metadata"""
        try:
            # 1. Try Playwright headless if installed
            result_data = await cls._try_playwright_navigate(url)

            # 2. Fallback to HTTP engine
            if not result_data:
                result_data = await cls._http_navigate(url)

            summary = (
                f"### Page: {result_data['title']}\n"
                f"**URL:** {result_data['url']} (Status: {result_data['status_code']}, Engine: {result_data['engine']})\n\n"
                f"{result_data['content']}"
            )

            return ToolResult(
                tool="browser.navigate",
                status="success",
                output=summary,
                metadata=result_data
            )
        except Exception as e:
            return ToolResult(
                tool="browser.navigate",
                status="error",
                error=f"Failed to navigate to '{url}': {str(e)}"
            )

    @classmethod
    async def extract_content(cls, url: str, selector: Optional[str] = None) -> ToolResult:
        """Extract content from URL with optional CSS selector targeting"""
        nav_res = await cls.navigate(url)
        if nav_res.status != "success":
            return nav_res

        meta = nav_res.metadata
        return ToolResult(
            tool="browser.extract",
            status="success",
            output=meta.get("content", ""),
            metadata=meta
        )

    @classmethod
    async def take_screenshot(cls, url: str, filename: Optional[str] = None) -> ToolResult:
        """Take a screenshot of a webpage using Playwright headless Chromium"""
        try:
            from playwright.async_api import async_playwright
            workspace_dir = settings.workspace_dir
            screenshot_dir = workspace_dir / "screenshots"
            screenshot_dir.mkdir(parents=True, exist_ok=True)

            safe_name = filename or f"screenshot_{urlparse(url).netloc.replace('.', '_')}.png"
            dest_path = screenshot_dir / safe_name

            async with async_playwright() as p:
                browser = await p.chromium.launch(headless=True)
                page = await browser.new_page(user_agent=USER_AGENT, viewport={"width": 1280, "height": 800})
                await page.goto(url, wait_until="domcontentloaded", timeout=20000)
                await page.screenshot(path=str(dest_path), full_page=False)
                await browser.close()

            return ToolResult(
                tool="browser.screenshot",
                status="success",
                output=f"Screenshot captured successfully and saved to: {dest_path.relative_to(workspace_dir)}",
                metadata={"file_path": str(dest_path), "relative_path": str(dest_path.relative_to(workspace_dir))}
            )
        except ImportError:
            return ToolResult(
                tool="browser.screenshot",
                status="error",
                error="Playwright is not installed. To enable screenshots, run: pip install playwright && playwright install chromium"
            )
        except Exception as e:
            return ToolResult(
                tool="browser.screenshot",
                status="error",
                error=f"Screenshot capture failed: {str(e)}"
            )
