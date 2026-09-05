import urllib.request
import urllib.parse
import json
import xml.etree.ElementTree as ET
import re

def generate_search_queries(user_query):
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

def fetch_web_sources_for_query(query, max_results=10):
    results = []
    seen = set()

    # 1. Google News RSS Search
    try:
        encoded_q = urllib.parse.quote_plus(query)
        url = f"https://news.google.com/rss/search?q={encoded_q}&hl=en-US&gl=US&ceid=US:en"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            xml_data = resp.read()
        
        root = ET.fromstring(xml_data)
        for item in root.findall(".//channel/item")[:max_results]:
            title = item.find("title").text if item.find("title") is not None else ""
            link = item.find("link").text if item.find("link") is not None else ""
            source = item.find("source").text if item.find("source") is not None else "web"
            domain = urllib.parse.urlparse(link).netloc.replace("www.", "") or source.lower()

            if link and link not in seen:
                seen.add(link)
                results.append({
                    "title": title.split(" - ")[0] if " - " in title else title,
                    "url": link,
                    "domain": domain if domain else "news.google.com",
                    "snippet": f"Coverage from {source} regarding {query}."
                })
    except Exception as e:
        pass

    # 2. Wikipedia API Search
    if len(results) < max_results:
        try:
            encoded_q = urllib.parse.quote_plus(query)
            url = f"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={encoded_q}&format=json"
            req = urllib.request.Request(url, headers={"User-Agent": "RETEH-DeepResearch/1.0"})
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

def deep_multi_search(user_query):
    queries = generate_search_queries(user_query)
    query_groups = []
    all_sources = []
    seen_urls = set()

    for q in queries:
        sources = fetch_web_sources_for_query(q, max_results=8)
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

    # Add simulated opened primary pages for deep research display
    domain_match = re.search(r'site:([a-zA-Z0-9.\-]+)', user_query)
    primary_domain = domain_match.group(1) if domain_match else ("ycombinator.com/rfs" if "y combinator" in user_query.lower() else None)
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

if __name__ == "__main__":
    res = deep_multi_search("Y Combinator startup ideas 2026")
    print(f"Deep Research Completed: {len(res['all_sources'])} total sources across {len(res['query_groups'])} query groups!")
    for g in res["query_groups"]:
        print(f" Group: [{g['type']}] '{g['query']}' -> count: {g.get('count', 1)}")
