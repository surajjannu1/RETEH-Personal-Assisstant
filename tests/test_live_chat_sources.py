import urllib.request
import json

url = "http://localhost:8000/api/chat"
payload = {
    "message": "What are the Y Combinator startup ideas 2026? [Web Search Mode Enabled]",
    "session_id": "test_deep_search_session_2",
    "provider": "ollama",
    "model": "Llama 3.1 8B (Ollama)"
}

headers = {"Content-Type": "application/json"}
req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'), headers=headers)

try:
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read().decode('utf-8'))
        print("Sample Domains Retrieved:")
        for s in (data.get("sources") or [])[:8]:
            print(f"  • {s['domain']} -> {s['title'][:60]}")
except Exception as e:
    print("Error:", e)
