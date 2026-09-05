import urllib.request
import urllib.parse
import json
import xml.etree.ElementTree as ET
import re

def fetch_duckduckgo_results(query, max_results=8):
    results = []
    try:
        encoded_q = urllib.parse.quote_plus(query)
        url = f"https://html.duckduckgo.com/html/?q={encoded_q}"
        req = urllib.request.Request(
            url, 
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            html = resp.read().decode('utf-8', errors='ignore')
        
        # Regex parse DuckDuckGo HTML results
        # Match result links: <a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.com...">Title</a>
        link_matches = re.findall(r'<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>(.*?)</a>', html, re.DOTALL)
        snippet_matches = re.findall(r'<a[^>]+class="result__snippet"[^>]*>(.*?)</a>', html, re.DOTALL)
        
        for idx, (raw_href, raw_title) in enumerate(link_matches[:max_results]):
            clean_title = re.sub(r'<[^>]+>', '', raw_title).strip()
            
            # Extract real destination URL from DuckDuckGo redirect link
            actual_url = raw_href
            if "uddg=" in raw_href:
                match = re.search(r'uddg=([^&]+)', raw_href)
                if match:
                    actual_url = urllib.parse.unquote(match.group(1))
            elif raw_href.startswith("//"):
                actual_url = "https:" + raw_href
                
            domain = urllib.parse.urlparse(actual_url).netloc.replace("www.", "").lower()
            snippet = re.sub(r'<[^>]+>', '', snippet_matches[idx]).strip() if idx < len(snippet_matches) else f"Web result for {query} from {domain}."
            
            if domain and actual_url.startswith("http"):
                results.append({
                    "title": clean_title,
                    "url": actual_url,
                    "domain": domain,
                    "snippet": snippet
                })
    except Exception as e:
        print("DDG search error:", e)
    return results

def fetch_rss_with_real_domains(query, max_results=8):
    results = []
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
                domain = source_name.lower().replace(" ", "") + ".com"
            else:
                domain = urllib.parse.urlparse(link).netloc.replace("www.", "").lower()

            results.append({
                "title": title.split(" - ")[0] if " - " in title else title,
                "url": link,
                "domain": domain if domain else "web",
                "snippet": f"Article from {source_name or domain} regarding {query}."
            })
    except Exception as e:
        print("RSS search error:", e)
    return results

if __name__ == "__main__":
    print("--- DuckDuckGo Real Web Results ---")
    ddg_res = fetch_duckduckgo_results("Y Combinator request for startups 2026", max_results=5)
    for r in ddg_res:
        print(f"Domain: {r['domain']} | Title: {r['title']}")
        print(f"URL: {r['url']}\n")

    print("--- RSS Real Source Domain Results ---")
    rss_res = fetch_rss_with_real_domains("Y Combinator startup ideas 2026", max_results=5)
    for r in rss_res:
        print(f"Domain: {r['domain']} | Title: {r['title']}\n")
