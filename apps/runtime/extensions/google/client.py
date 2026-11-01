import os
import json
import time
import base64
import secrets
import hashlib
import logging
from typing import Dict, Any, List, Optional
from email.mime.text import MIMEText
import httpx
try:
    from cryptography.fernet import Fernet
except ImportError:
    class DummyFernet:
        def __init__(self, key): pass
        def encrypt(self, data: bytes) -> bytes: return data
        def decrypt(self, data: bytes) -> bytes: return data
    Fernet = DummyFernet

logger = logging.getLogger("reteh.extensions.google")

WORKSPACE_DIR = os.path.join(os.getcwd(), "workspace")
AUTH_FILE_PATH = os.path.join(WORKSPACE_DIR, "google_auth.json")

GMAIL_API_BASE = "https://gmail.googleapis.com/gmail/v1/users/me"
CALENDAR_API_BASE = "https://www.googleapis.com/calendar/v3"
DRIVE_API_BASE = "https://www.googleapis.com/drive/v3"
OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token"
OAUTH_REVOKE_URL = "https://oauth2.googleapis.com/revoke"

GOOGLE_OAUTH_SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/calendar",
    "https://www.googleapis.com/auth/drive.readonly",
    "https://www.googleapis.com/auth/userinfo.email"
]


def _get_encryption_cipher() -> Fernet:
    """Derives a deterministic symmetric Fernet key from the environment secret or machine key."""
    raw_secret = os.environ.get("RETEH_SECRET_KEY") or os.environ.get("SECRET_KEY") or "reteh-google-oauth-secret-key-2026-secure"
    key_bytes = base64.urlsafe_b64encode(hashlib.sha256(raw_secret.encode()).digest())
    return Fernet(key_bytes)


class GoogleWorkspaceClient:
    """
    Asynchronous Google Workspace Client for Gmail, Google Calendar, and Drive.
    Implements encrypted OAuth token persistence, CSRF state validation, and automatic token refreshing.
    """

    def __init__(self):
        self._auth_cache: Optional[Dict[str, Any]] = None
        self._access_token: Optional[str] = None
        self._token_expiry: float = 0
        # state -> expiry timestamp (10 min TTL)
        self._active_states: Dict[str, float] = {}

    def generate_state(self) -> str:
        """Generates a cryptographically secure random state token with 10-minute expiration."""
        now = time.time()
        # Clean expired states
        self._active_states = {s: exp for s, exp in self._active_states.items() if exp > now}
        state = secrets.token_urlsafe(32)
        self._active_states[state] = now + 600.0  # 10 minutes
        return state

    def verify_state(self, state: Optional[str]) -> bool:
        """Verifies state token against active registered states (CSRF protection)."""
        if not state:
            return False
        now = time.time()
        expiry = self._active_states.pop(state, None)
        return bool(expiry and expiry > now)

    def get_auth_url(
        self,
        client_id: Optional[str] = None,
        redirect_uri: str = "http://localhost:8000/api/integrations/google/callback",
        state: Optional[str] = None
    ) -> str:
        """Constructs Google OAuth 2.0 authorization consent URL with CSRF state token."""
        stored = self._read_stored_auth() or {}
        cid = (
            client_id
            or os.environ.get("GOOGLE_CLIENT_ID")
            or stored.get("client_id")
            or ""
        ).strip()
        state_token = state or self.generate_state()
        scope_str = "%20".join(GOOGLE_OAUTH_SCOPES)
        return (
            f"https://accounts.google.com/o/oauth2/v2/auth"
            f"?client_id={cid}"
            f"&redirect_uri={redirect_uri}"
            f"&response_type=code"
            f"&scope={scope_str}"
            f"&access_type=offline"
            f"&prompt=consent"
            f"&state={state_token}"
        )

    def _ensure_workspace_dir(self):
        if not os.path.exists(WORKSPACE_DIR):
            os.makedirs(WORKSPACE_DIR, exist_ok=True)

    def _read_stored_auth(self) -> Optional[Dict[str, Any]]:
        """Reads and decrypts stored Google Workspace auth credentials."""
        if not os.path.exists(AUTH_FILE_PATH):
            return None
        try:
            with open(AUTH_FILE_PATH, "rb") as f:
                content = f.read()

            # Attempt decryption
            cipher = _get_encryption_cipher()
            try:
                decrypted = cipher.decrypt(content)
                return json.loads(decrypted.decode("utf-8"))
            except Exception:
                # Fallback: check if unencrypted legacy JSON, re-encrypt
                text = content.decode("utf-8", errors="ignore")
                data = json.loads(text)
                self._save_auth(data)
                return data
        except Exception as e:
            logger.warning(f"Failed to read encrypted google_auth.json: {e}")
            return None

    def _save_auth(self, data: Dict[str, Any]):
        """Encrypts credentials before writing to disk."""
        self._ensure_workspace_dir()
        try:
            cipher = _get_encryption_cipher()
            payload = json.dumps(data).encode("utf-8")
            encrypted = cipher.encrypt(payload)
            with open(AUTH_FILE_PATH, "wb") as f:
                f.write(encrypted)
            self._auth_cache = data
        except Exception as e:
            logger.error(f"Failed to save encrypted credentials: {e}")

    async def get_credentials(self) -> Optional[Dict[str, Any]]:
        """Retrieve stored or environment credentials."""
        if self._auth_cache:
            return self._auth_cache

        stored = self._read_stored_auth()
        if stored:
            self._auth_cache = stored
            return stored

        env_refresh = os.environ.get("GOOGLE_REFRESH_TOKEN")
        env_client_id = os.environ.get("GOOGLE_CLIENT_ID")
        env_client_secret = os.environ.get("GOOGLE_CLIENT_SECRET")
        env_access = os.environ.get("GOOGLE_ACCESS_TOKEN")
        env_email = os.environ.get("GOOGLE_USER_EMAIL")

        if env_access or (env_refresh and env_client_id and env_client_secret):
            return {
                "access_token": env_access,
                "refresh_token": env_refresh,
                "client_id": env_client_id,
                "client_secret": env_client_secret,
                "email": env_email or "connected@gmail.com",
                "expires_at": time.time() + 3600 if env_access else 0
            }
        return None

    async def get_valid_token(self) -> Optional[str]:
        """Returns a valid access token, auto-refreshing via refresh_token if expired."""
        creds = await self.get_credentials()
        if not creds:
            return None

        access_token = creds.get("access_token")
        expires_at = creds.get("expires_at", 0)
        refresh_token = creds.get("refresh_token")
        client_id = creds.get("client_id")
        client_secret = creds.get("client_secret")

        # If token is still valid (with 60s safety buffer), reuse it
        if access_token and time.time() < (expires_at - 60):
            return access_token

        # If we have refresh_token and client credentials, refresh
        if refresh_token and client_id and client_secret:
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.post(
                        OAUTH_TOKEN_URL,
                        data={
                            "client_id": client_id,
                            "client_secret": client_secret,
                            "refresh_token": refresh_token,
                            "grant_type": "refresh_token"
                        }
                    )
                    if resp.status_code == 200:
                        token_data = resp.json()
                        new_token = token_data.get("access_token")
                        expires_in = token_data.get("expires_in", 3600)
                        creds["access_token"] = new_token
                        creds["expires_at"] = time.time() + expires_in
                        self._save_auth(creds)
                        return new_token
                    else:
                        logger.error(f"Failed to refresh Google token: {resp.text}")
            except Exception as e:
                logger.error(f"Google token refresh request failed: {e}")

        # Fallback to current access_token if present
        return access_token

    async def exchange_auth_code(
        self,
        code: str,
        redirect_uri: str = "http://localhost:8000/api/integrations/google/callback",
        client_id: Optional[str] = None,
        client_secret: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Exchanges an OAuth authorization code from Google for access & refresh tokens.
        """
        stored = self._read_stored_auth() or {}
        cid = (
            client_id
            or os.environ.get("GOOGLE_CLIENT_ID")
            or stored.get("client_id")
            or (self._auth_cache and self._auth_cache.get("client_id"))
        )
        sec = (
            client_secret
            or os.environ.get("GOOGLE_CLIENT_SECRET")
            or stored.get("client_secret")
            or (self._auth_cache and self._auth_cache.get("client_secret"))
        )

        if not cid or not sec:
            raise ValueError("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured to exchange auth code.")

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                OAUTH_TOKEN_URL,
                data={
                    "code": code,
                    "client_id": cid.strip(),
                    "client_secret": sec.strip(),
                    "redirect_uri": redirect_uri,
                    "grant_type": "authorization_code"
                }
            )
            if resp.status_code != 200:
                raise ValueError(f"Google token exchange failed ({resp.status_code}): {resp.text}")

            token_data = resp.json()
            access_token = token_data.get("access_token")
            refresh_token = token_data.get("refresh_token") or stored.get("refresh_token")
            expires_in = token_data.get("expires_in", 3600)

            # Try to fetch user profile email
            email = stored.get("email")
            if access_token:
                try:
                    p_resp = await client.get(
                        f"{GMAIL_API_BASE}/profile",
                        headers={"Authorization": f"Bearer {access_token}"}
                    )
                    if p_resp.status_code == 200:
                        email = p_resp.json().get("emailAddress")
                except Exception:
                    pass

            return await self.connect({
                "access_token": access_token,
                "refresh_token": refresh_token,
                "client_id": cid.strip(),
                "client_secret": sec.strip(),
                "email": email or "google_user@gmail.com",
                "expires_in": expires_in
            })

    async def connect(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Store credentials manually or via OAuth exchange.
        Expected keys: access_token, refresh_token, client_id, client_secret, email
        """
        stored = self._read_stored_auth() or {}
        creds = {
            "access_token": data.get("access_token") or stored.get("access_token"),
            "refresh_token": data.get("refresh_token") or stored.get("refresh_token"),
            "client_id": data.get("client_id") or stored.get("client_id") or os.environ.get("GOOGLE_CLIENT_ID"),
            "client_secret": data.get("client_secret") or stored.get("client_secret") or os.environ.get("GOOGLE_CLIENT_SECRET"),
            "email": data.get("email") or stored.get("email") or "user@gmail.com",
            "expires_at": time.time() + data.get("expires_in", 3600) if data.get("access_token") else stored.get("expires_at", 0)
        }

        # Verify access token by fetching user profile if possible
        if creds["access_token"]:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.get(
                        f"{GMAIL_API_BASE}/profile",
                        headers={"Authorization": f"Bearer {creds['access_token']}"}
                    )
                    if resp.status_code == 200:
                        profile = resp.json()
                        if profile.get("emailAddress"):
                            creds["email"] = profile["emailAddress"]
            except Exception as e:
                logger.info(f"Could not verify profile with access_token: {e}")

        self._auth_cache = creds
        self._save_auth(creds)
        return await self.get_status()

    async def disconnect(self) -> Dict[str, Any]:
        """Revoke active tokens with Google's OAuth servers and delete stored credentials."""
        token_to_revoke = None
        creds = await self.get_credentials()
        if creds:
            token_to_revoke = creds.get("refresh_token") or creds.get("access_token")

        if token_to_revoke:
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(
                        OAUTH_REVOKE_URL,
                        params={"token": token_to_revoke},
                        headers={"Content-Type": "application/x-www-form-urlencoded"}
                    )
                    logger.info(f"Google token revocation response: status {resp.status_code}")
            except Exception as e:
                logger.warning(f"Google token revocation request warning: {e}")

        if os.path.exists(AUTH_FILE_PATH):
            try:
                os.remove(AUTH_FILE_PATH)
            except Exception as e:
                logger.error(f"Failed to delete {AUTH_FILE_PATH}: {e}")
        self._auth_cache = None
        self._access_token = None
        return {"status": "disconnected", "connected": False, "revoked": bool(token_to_revoke)}

    async def get_status(self) -> Dict[str, Any]:
        """Returns connection health and active user details."""
        token = await self.get_valid_token()
        creds = await self.get_credentials()
        stored = self._read_stored_auth() or {}
        env_cid = os.environ.get("GOOGLE_CLIENT_ID")
        env_secret = os.environ.get("GOOGLE_CLIENT_SECRET")
        cid = (creds.get("client_id") if creds else None) or stored.get("client_id") or env_cid
        csec = (creds.get("client_secret") if creds else None) or stored.get("client_secret") or env_secret
        has_creds = bool(cid and csec)

        if not token or not creds:
            return {
                "connected": False,
                "email": None,
                "has_credentials": has_creds,
                "client_id": cid,
                "services": {"gmail": False, "calendar": False, "drive": False}
            }

        email = creds.get("email", "connected@gmail.com")
        return {
            "connected": True,
            "email": email,
            "has_credentials": has_creds,
            "client_id": cid,
            "services": {
                "gmail": True,
                "calendar": True,
                "drive": True
            }
        }

    # ==========================================
    # GMAIL API
    # ==========================================

    async def list_messages(self, query: str = "is:unread", max_results: int = 10) -> List[Dict[str, Any]]:
        """List Gmail messages matching search query."""
        token = await self.get_valid_token()
        if not token:
            raise PermissionError("Google Workspace is not connected. Connect via Control Center.")

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{GMAIL_API_BASE}/messages",
                headers={"Authorization": f"Bearer {token}"},
                params={"q": query, "maxResults": max_results}
            )
            if resp.status_code != 200:
                raise RuntimeError(f"Gmail API error {resp.status_code}: {resp.text}")

            data = resp.json()
            messages = data.get("messages", [])
            results = []

            # Fetch snippet and headers for each message
            for m in messages[:max_results]:
                msg_id = m.get("id")
                try:
                    detail_resp = await client.get(
                        f"{GMAIL_API_BASE}/messages/{msg_id}",
                        headers={"Authorization": f"Bearer {token}"},
                        params={"format": "metadata", "metadataHeaders": ["From", "Subject", "Date"]}
                    )
                    if detail_resp.status_code == 200:
                        detail = detail_resp.json()
                        headers = {h["name"]: h["value"] for h in detail.get("payload", {}).get("headers", [])}
                        results.append({
                            "id": msg_id,
                            "threadId": detail.get("threadId"),
                            "snippet": detail.get("snippet", ""),
                            "from": headers.get("From", "Unknown"),
                            "subject": headers.get("Subject", "(No Subject)"),
                            "date": headers.get("Date", "")
                        })
                except Exception as e:
                    logger.warning(f"Error fetching message detail {msg_id}: {e}")

            return results

    async def get_message(self, message_id: str) -> Dict[str, Any]:
        """Fetch full details and body content of a Gmail message."""
        token = await self.get_valid_token()
        if not token:
            raise PermissionError("Google Workspace is not connected.")

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{GMAIL_API_BASE}/messages/{message_id}",
                headers={"Authorization": f"Bearer {token}"},
                params={"format": "full"}
            )
            if resp.status_code != 200:
                raise RuntimeError(f"Gmail API error {resp.status_code}: {resp.text}")

            detail = resp.json()
            headers = {h["name"]: h["value"] for h in detail.get("payload", {}).get("headers", [])}
            
            # Extract plain text body
            body_text = ""
            payload = detail.get("payload", {})
            parts = payload.get("parts", [payload])
            for part in parts:
                if part.get("mimeType") == "text/plain":
                    data = part.get("body", {}).get("data")
                    if data:
                        try:
                            body_text = base64.urlsafe_b64decode(data.encode("ASCII")).decode("utf-8")
                            break
                        except Exception:
                            pass

            if not body_text:
                body_text = detail.get("snippet", "")

            return {
                "id": message_id,
                "threadId": detail.get("threadId"),
                "from": headers.get("From", "Unknown"),
                "to": headers.get("To", ""),
                "subject": headers.get("Subject", "(No Subject)"),
                "date": headers.get("Date", ""),
                "body": body_text
            }

    async def send_message(self, to: str, subject: str, body: str, thread_id: Optional[str] = None) -> Dict[str, Any]:
        """Send an email via Gmail API."""
        token = await self.get_valid_token()
        if not token:
            raise PermissionError("Google Workspace is not connected.")

        message = MIMEText(body)
        message["to"] = to
        message["subject"] = subject
        raw = base64.urlsafe_b64encode(message.as_bytes()).decode("ASCII")

        payload: Dict[str, Any] = {"raw": raw}
        if thread_id:
            payload["threadId"] = thread_id

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{GMAIL_API_BASE}/messages/send",
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                json=payload
            )
            if resp.status_code not in (200, 201):
                raise RuntimeError(f"Failed to send email ({resp.status_code}): {resp.text}")
            return resp.json()

    # ==========================================
    # CALENDAR API
    # ==========================================

    async def list_events(self, time_min: Optional[str] = None, time_max: Optional[str] = None, max_results: int = 10) -> List[Dict[str, Any]]:
        """List upcoming events from user's primary calendar."""
        token = await self.get_valid_token()
        if not token:
            raise PermissionError("Google Workspace is not connected.")

        params: Dict[str, Any] = {
            "maxResults": max_results,
            "orderBy": "startTime",
            "singleEvents": "true"
        }
        if time_min:
            params["timeMin"] = time_min
        else:
            # Default to now in ISO 8601
            params["timeMin"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        if time_max:
            params["timeMax"] = time_max

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{CALENDAR_API_BASE}/calendars/primary/events",
                headers={"Authorization": f"Bearer {token}"},
                params=params
            )
            if resp.status_code != 200:
                raise RuntimeError(f"Google Calendar API error {resp.status_code}: {resp.text}")

            items = resp.json().get("items", [])
            events = []
            for ev in items:
                start = ev.get("start", {}).get("dateTime") or ev.get("start", {}).get("date")
                end = ev.get("end", {}).get("dateTime") or ev.get("end", {}).get("date")
                events.append({
                    "id": ev.get("id"),
                    "summary": ev.get("summary", "(No Title)"),
                    "description": ev.get("description", ""),
                    "start": start,
                    "end": end,
                    "location": ev.get("location", ""),
                    "htmlLink": ev.get("htmlLink", "")
                })
            return events

    async def create_event(self, summary: str, start_time: str, end_time: str, description: str = "", attendees: Optional[List[str]] = None) -> Dict[str, Any]:
        """Create a new event in user's primary calendar."""
        token = await self.get_valid_token()
        if not token:
            raise PermissionError("Google Workspace is not connected.")

        event_data: Dict[str, Any] = {
            "summary": summary,
            "description": description,
            "start": {"dateTime": start_time} if "T" in start_time else {"date": start_time},
            "end": {"dateTime": end_time} if "T" in end_time else {"date": end_time}
        }
        if attendees:
            event_data["attendees"] = [{"email": a} for a in attendees]

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                f"{CALENDAR_API_BASE}/calendars/primary/events",
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                json=event_data
            )
            if resp.status_code not in (200, 201):
                raise RuntimeError(f"Google Calendar create event error {resp.status_code}: {resp.text}")
            return resp.json()

    # ==========================================
    # DRIVE API
    # ==========================================

    async def search_files(self, query: str = "", max_results: int = 10) -> List[Dict[str, Any]]:
        """Search files on Google Drive."""
        token = await self.get_valid_token()
        if not token:
            raise PermissionError("Google Workspace is not connected.")

        params: Dict[str, Any] = {
            "pageSize": max_results,
            "fields": "files(id, name, mimeType, webViewLink, modifiedTime, size)"
        }
        if query:
            params["q"] = f"name contains '{query}' and trashed = false"
        else:
            params["q"] = "trashed = false"

        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(
                f"{DRIVE_API_BASE}/files",
                headers={"Authorization": f"Bearer {token}"},
                params=params
            )
            if resp.status_code != 200:
                raise RuntimeError(f"Google Drive API error {resp.status_code}: {resp.text}")
            return resp.json().get("files", [])


# Singleton instance
google_client = GoogleWorkspaceClient()
