import urllib.request
import urllib.parse
import json
import xml.etree.ElementTree as ET

def search_wikipedia(query, max_results=4):
    try:
        encoded_q = urllib.parse.quote_plus(query)
        url = f"https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={encoded_q}&format=json"
        req = urllib.request.Request(url, headers={"User-Agent": "RETEH-AI-Agent/1.0"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        
        results = []
        for item in data.get("query", {}).get("search", [])[:max_results]:
            page_id = item.get("pageid")
            title = item.get("title")
            snippet = item.get("snippet", "").replace('<span class="searchmatch">', '').replace('</span>', '')
            link = f"https://en.wikipedia.org/wiki?curid={page_id}"
            results.append({
                "title": title,
                "url": link,
                "domain": "wikipedia.org",
                "snippet": snippet
            })
        return results
    except Exception as e:
        print("Wiki Error:", e)
        return []

def search_google_news_rss(query, max_results=4):
    try:
        encoded_q = urllib.parse.quote_plus(query)
        url = f"https://news.google.com/rss/search?q={encoded_q}&hl=en-US&gl=US&ceid=US:en"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            xml_data = resp.read()
        
        root = ET.fromstring(xml_data)
        results = []
        for item in root.findall(".//channel/item")[:max_results]:
            title = item.find("title").text if item.find("title") is not None else ""
            link = item.find("link").text if item.find("link") is not None else ""
            source = item.find("source").text if item.find("source") is not None else "news.google.com"
            domain = urllib.parse.urlparse(link).netloc.replace("www.", "") or source.lower()
            
            results.append({
                "title": title,
                "url": link,
                "domain": domain if domain else "news.google.com",
                "snippet": f"Latest news article regarding {query} from {source}."
            })
        return results
    except Exception as e:
        print("Google News RSS Error:", e)
        return []

if __name__ == "__main__":
    print("Testing Google News RSS Search...")
    gn_res = search_google_news_rss("2026 AI trends")
    print(f"Google News results: {len(gn_res)}")
    for r in gn_res:
        print(" ->", r["title"], "|", r["domain"], "|", r["url"])
    
    print("\nTesting Wikipedia Search...")
    w_res = search_wikipedia("Artificial intelligence 2026")
    print(f"Wiki results: {len(w_res)}")
    for r in w_res:
        print(" ->", r["title"], "|", r["domain"], "|", r["url"])
