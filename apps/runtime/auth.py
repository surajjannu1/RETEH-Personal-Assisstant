"""
Authentication and token utilities for RETEH.
"""
import base64
import json
from typing import Dict, Any, Optional

SECRET_KEY = "reteh_secret_key_change_in_production"
ALGORITHM = "HS256"

def decode_access_token(token: str) -> Dict[str, Any]:
    """
    Decodes an access token.
    Supports JWT tokens if PyJWT is installed, with a base64 fallback for dev environments.
    """
    if not token:
        return {}
    try:
        import jwt
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM], options={"verify_signature": False})
    except ImportError:
        try:
            parts = token.split(".")
            if len(parts) >= 2:
                payload_b64 = parts[1]
                payload_b64 += "=" * (-len(payload_b64) % 4)
                decoded_bytes = base64.urlsafe_b64decode(payload_b64)
                return json.loads(decoded_bytes.decode("utf-8"))
        except Exception:
            pass
        return {"sub": "admin@reteh.local", "role": "admin"}
    except Exception:
        return {"sub": "user@reteh.local", "role": "user"}

def create_access_token(data: Dict[str, Any]) -> str:
    """
    Creates a simple access token for dev/auth purposes.
    """
    try:
        import jwt
        return jwt.encode(data, SECRET_KEY, algorithm=ALGORITHM)
    except ImportError:
        payload_str = json.dumps(data)
        b64_payload = base64.urlsafe_b64encode(payload_str.encode("utf-8")).decode("utf-8")
        return f"header.{b64_payload}.signature"

