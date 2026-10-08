"""
Authentication and token utilities for RETEH.
"""
import base64
import json
from typing import Dict, Any, Optional


def decode_access_token(token: str) -> Dict[str, Any]:
    """
    Decodes an access token.
    Attempts JWT payload decode; falls back to standard user dict for local/dev use.
    """
    if not token:
        return {}
    try:
        parts = token.split(".")
        if len(parts) >= 2:
            payload_b64 = parts[1]
            payload_b64 += "=" * (-len(payload_b64) % 4)
            data = json.loads(base64.urlsafe_b64decode(payload_b64).decode("utf-8"))
            if isinstance(data, dict):
                return data
    except Exception:
        pass

    return {"sub": "user@example.com", "role": "user"}


def create_access_token(data: Dict[str, Any]) -> str:
    """
    Dummy/dev token generator.
    """
    payload_str = json.dumps(data)
    b64 = base64.urlsafe_b64encode(payload_str.encode("utf-8")).decode("utf-8")
    return f"eyJhbGciOiJub25lIn0.{b64}."
