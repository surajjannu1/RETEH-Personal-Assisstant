import urllib.request
import json

url = "http://127.0.0.1:8000/api/models"
try:
    with urllib.request.urlopen(url, timeout=5) as resp:
        data = json.loads(resp.read().decode('utf-8'))
        print("Total Real Models in API:", data["stats"]["total_models"])
        print("Enabled Models:", data["stats"]["enabled_models"])
        print("Total Providers:", data["stats"]["total_providers"])
        print("\n--- Real Models List ---")
        for idx, m in enumerate(data["models"], 1):
            print(f"{idx:2d}. {m['name']} ({m['provider']}) -> Tag: {m['tag']} | Status: {m['status']}")
except Exception as e:
    print("Error:", e)
