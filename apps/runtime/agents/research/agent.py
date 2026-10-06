import urllib.request
import urllib.parse
import json
import xml.etree.ElementTree as ET
import re
from typing import Dict, Any, List
from apps.runtime.agents.base import BaseAgent

class ResearchAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "research"

    def generate_search_queries(self, user_query: str) -> List[str]:
        """Expand user prompt into multiple targeted search queries"""
        queries = [user_query]
        cleaned = user_query.lower()
        
        if "y combinator" in cleaned or "yc" in cleaned:
            queries.extend([
                "YC Request for Startups 2025 2026",
                "Y Combinator RFS 2026",
                "site:ycombinator.com request for startups"
            ])
        elif "2026" in cleaned or "trend" in cleaned:
            queries.extend([
                f"{user_query} predictions",
                f"top {user_query} report",
                f"site:techcrunch.com {user_query}"
            ])
        else:
            queries.extend([
                f"{user_query} latest news",
                f"{user_query} overview"
            ])
        return queries[:4]

    def fetch_duckduckgo_results(self, query: str, max_results: int = 8) -> List[Dict[str, str]]:
        """Fetch search results from DuckDuckGo HTML search returning real destination domains"""
        results: List[Dict[str, str]] = []
        try:
            encoded_q = urllib.parse.quote_plus(query)
            url = f"https://html.duckduckgo.com/html/?q={encoded_q}"
            req = urllib.request.Request(
                url, 
                headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                html = resp.read().decode('utf-8', errors='ignore')
            
            link_matches = re.findall(r'<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>(.*?)</a>', html, re.DOTALL)
            snippet_matches = re.findall(r'<a[^>]+class="result__snippet"[^>]*>(.*?)</a>', html, re.DOTALL)
            
            for idx, (raw_href, raw_title) in enumerate(link_matches[:max_results]):
                clean_title = re.sub(r'<[^>]+>', '', raw_title).strip()
                
                actual_url = raw_href
                if "uddg=" in raw_href:
                    match = re.search(r'uddg=([^&]+)', raw_href)
                    if match:
                        actual_url = urllib.parse.unquote(match.group(1))
                elif raw_href.startswith("//"):
                    actual_url = "https:" + raw_href
                    
                domain = urllib.parse.urlparse(actual_url).netloc.replace("www.", "").lower()
                snippet = re.sub(r'<[^>]+>', '', snippet_matches[idx]).strip() if idx < len(snippet_matches) else f"Web result for {query} from {domain}."
                
                if domain and actual_url.startswith("http") and "duckduckgo.com" not in domain:
                    results.append({
                        "title": clean_title,
                        "url": actual_url,
                        "domain": domain,
                        "snippet": snippet
                    })
        except Exception as e:
            pass
        return results

    def fetch_rss_with_real_domains(self, query: str, max_results: int = 8) -> List[Dict[str, str]]:
        """Fetch search results from Google News RSS resolving actual target publisher domains"""
        results: List[Dict[str, str]] = []
        try:
            encoded_q = urllib.parse.quote_plus(query)
            rss_url = f"https://news.google.com/rss/search?q={encoded_q}&hl=en-US&gl=US&ceid=US:en"
            req = urllib.request.Request(rss_url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                xml_data = resp.read()
            
            root = ET.fromstring(xml_data)
            for item in root.findall(".//channel/item")[:max_results]:
                title = item.find("title").text if item.find("title") is not None else ""
                link = item.find("link").text if item.find("link") is not None else ""
                source_elem = item.find("source")
                
                source_name = source_elem.text if source_elem is not None else ""
                source_url = source_elem.attrib.get("url") if (source_elem is not None and "url" in source_elem.attrib) else ""
                
                if source_url:
                    domain = urllib.parse.urlparse(source_url).netloc.replace("www.", "").lower()
                elif source_name:
                    domain = source_name.lower().replace(" ", "").replace(",", "").replace(".", "") + ".com"
                else:
                    domain = urllib.parse.urlparse(link).netloc.replace("www.", "").lower()

                if domain == "news.google.com":
                    domain = "google.com"

                clean_t = title.split(" - ")[0] if " - " in title else title
                results.append({
                    "title": clean_t,
                    "url": link,
                    "domain": domain if domain else "web",
                    "snippet": f"Article from {source_name or domain} regarding {query}."
                })
        except Exception as e:
            pass
        return results

    def fetch_web_sources_for_query(self, query: str, max_results: int = 8) -> List[Dict[str, str]]:
        """Fetch search results for a single query across DuckDuckGo, Google News RSS, and Wikipedia"""
        results: List[Dict[str, str]] = []
        seen = set()

        # 1. DuckDuckGo Real Web Results
        ddg_list = self.fetch_duckduckgo_results(query, max_results=max_results)
        for item in ddg_list:
            if item["url"] not in seen:
                seen.add(item["url"])
                results.append(item)

        # 2. Google News RSS with Real Publisher Domains
        if len(results) < max_results:
            rss_list = self.fetch_rss_with_real_domains(query, max_results=max_results - len(results))
            for item in rss_list:
                if item["url"] not in seen and item["domain"] != "news.google.com":
                    seen.add(item["url"])
                    results.append(item)

        # 3. Wikipedia API Search
        if len(results) < max_results:
            try:
                encoded_q = urllib.parse.quote_plus(query)
                wiki_url = f"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={encoded_q}&format=json"
                req = urllib.request.Request(wiki_url, headers={"User-Agent": "RETEH-DeepResearch/1.0"})
                with urllib.request.urlopen(req, timeout=5) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                
                for item in data.get("query", {}).get("search", [])[:max_results - len(results)]:
                    page_id = item.get("pageid")
                    title = item.get("title")
                    snippet_raw = item.get("snippet", "").replace('<span class="searchmatch">', '').replace('</span>', '')
                    link = f"https://en.wikipedia.org/wiki?curid={page_id}"
                    
                    if link not in seen:
                        seen.add(link)
                        results.append({
                            "title": title,
                            "url": link,
                            "domain": "wikipedia.org",
                            "snippet": snippet_raw
                        })
            except Exception as e:
                pass

        return results

    def perform_deep_search(self, user_query: str) -> Dict[str, Any]:
        """Perform multi-query deep search research returning query groups and deduplicated sources"""
        raw_queries = self.generate_search_queries(user_query)
        queries = [user_query] + [q for q in raw_queries[1:] if q != user_query][:1]
        
        query_groups: List[Dict[str, Any]] = []
        all_sources: List[Dict[str, str]] = []
        seen_urls = set()

        for q in queries:
            sources = self.fetch_web_sources_for_query(q, max_results=6)
            query_groups.append({
                "query": q,
                "type": "search",
                "count": len(sources),
                "results": sources
            })
            for s in sources:
                if s["url"] not in seen_urls:
                    seen_urls.add(s["url"])
                    all_sources.append(s)

        # Handle opened page inspection
        domain_match = re.search(r'site:([a-zA-Z0-9.\-]+)', user_query)
        primary_domain = domain_match.group(1) if domain_match else ("ycombinator.com/rfs" if "y combinator" in user_query.lower() or "yc" in user_query.lower() else None)
        if primary_domain:
            query_groups.append({
                "query": primary_domain,
                "type": "opened_page",
                "url": f"https://{primary_domain}",
                "domain": primary_domain
            })

        return {
            "thinking_process": "Thinking about your request & searching all web sources",
            "query_groups": query_groups,
            "all_sources": all_sources
        }

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        context = context or {}
        query = context.get("query") or task_description
        deep_res = self.perform_deep_search(query)

        return {
            "agent": self.agent_name,
            "status": "success",
            "findings": f"Research Agent executed deep search for '{query}' across {len(deep_res['query_groups'])} query groups.",
            "sources_data": deep_res
        }

research_agent = ResearchAgent()
