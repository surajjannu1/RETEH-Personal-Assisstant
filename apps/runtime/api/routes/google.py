import os
import logging
from typing import Dict, Any, List, Optional
from fastapi import APIRouter, HTTPException, Query, Request
from fastapi.responses import HTMLResponse, RedirectResponse, JSONResponse
from pydantic import BaseModel, Field
from apps.runtime.extensions.google.client import google_client

logger = logging.getLogger("reteh.api.routes.google")

router = APIRouter(prefix="/api/integrations/google", tags=["Google Workspace"])


class ConnectGoogleRequest(BaseModel):
    access_token: Optional[str] = Field(None, description="Google OAuth access token")
    refresh_token: Optional[str] = Field(None, description="Google OAuth refresh token")
    client_id: Optional[str] = Field(None, description="Google Cloud OAuth Client ID")
    client_secret: Optional[str] = Field(None, description="Google Cloud OAuth Client Secret")
    email: Optional[str] = Field(None, description="Authenticated Google Account Email")
    expires_in: Optional[int] = Field(3600, description="Token expiration in seconds")


class SendEmailRequest(BaseModel):
    to: str = Field(..., description="Recipient email address")
    subject: str = Field(..., description="Email subject line")
    body: str = Field(..., description="Plain text email body")
    thread_id: Optional[str] = Field(None, description="Optional Gmail thread ID to reply to")


class CreateEventRequest(BaseModel):
    summary: str = Field(..., description="Event title / summary")
    start_time: str = Field(..., description="Start time (ISO 8601: YYYY-MM-DDTHH:MM:SSZ or YYYY-MM-DD)")
    end_time: str = Field(..., description="End time (ISO 8601: YYYY-MM-DDTHH:MM:SSZ or YYYY-MM-DD)")
    description: Optional[str] = Field("", description="Event description")
    attendees: Optional[List[str]] = Field(None, description="List of attendee email addresses")


@router.get("/status")
async def get_google_status():
    """Returns real-time Google Workspace authentication and service status."""
    try:
        return await google_client.get_status()
    except Exception as e:
        logger.error(f"Error checking Google status: {e}")
        return {"connected": False, "error": str(e), "services": {"gmail": False, "calendar": False, "drive": False}}


@router.get("/auth-url")
async def get_google_auth_url(
    client_id: Optional[str] = Query(None, description="Google Cloud OAuth Client ID"),
    redirect_uri: Optional[str] = Query("http://localhost:8000/api/integrations/google/callback")
):
    """Generates Google OAuth 2.0 authorization URL for user consent."""
    stored = google_client._read_stored_auth() or {}
    cid = (client_id or os.environ.get("GOOGLE_CLIENT_ID") or stored.get("client_id") or "").strip()
    if not cid:
        raise HTTPException(
            status_code=400,
            detail="GOOGLE_CLIENT_ID is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env."
        )
    url = google_client.get_auth_url(client_id=client_id, redirect_uri=redirect_uri)
    return {"auth_url": url, "redirect_uri": redirect_uri}


@router.get("/login")
async def google_login_redirect(
    client_id: Optional[str] = Query(None),
    redirect_uri: Optional[str] = Query("http://localhost:8000/api/integrations/google/callback")
):
    """Directly redirects browser to Google OAuth consent screen."""
    stored = google_client._read_stored_auth() or {}
    cid = (client_id or os.environ.get("GOOGLE_CLIENT_ID") or stored.get("client_id") or "").strip()
    if not cid:
        html_missing = """<!DOCTYPE html>
<html>
<head>
  <title>RETEH — Google OAuth Configuration Required</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0c0c0e; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
    .card { background: #18181b; border: 1px solid rgba(234, 179, 8, 0.4); border-radius: 14px; padding: 32px; max-width: 520px; text-align: left; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }
    h2 { color: #eab308; margin-top: 0; display: flex; align-items: center; gap: 8px; }
    p { color: #a1a1aa; font-size: 14px; line-height: 1.6; }
    code { background: #27272a; padding: 3px 6px; border-radius: 4px; color: #38bdf8; font-family: monospace; }
    .box { background: #27272a; padding: 14px; border-radius: 8px; font-size: 13px; margin: 16px 0; color: #e4e4e7; font-family: monospace; border: 1px solid #3f3f46; }
    a { display: inline-block; margin-top: 10px; background: #4285F4; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 500; }
  </style>
</head>
<body>
  <div class="card">
    <h2>⚠️ GOOGLE_CLIENT_ID Not Configured</h2>
    <p>Google OAuth requires a <b>Client ID</b> from Google Cloud Console. To enable Google Workspace login, add your credentials to your <code>.env</code> file:</p>
    <div class="box">
      GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com<br/>
      GOOGLE_CLIENT_SECRET=your_client_secret
    </div>
    <p>In Google Cloud Console &gt; <b>Credentials &gt; OAuth 2.0 Client IDs</b>, ensure your <b>Authorized redirect URI</b> is set to:<br/>
    <code>http://localhost:8000/api/integrations/google/callback</code></p>
    <a href="http://localhost:3000/">Return to RETEH</a>
  </div>
</body>
</html>"""
        return HTMLResponse(content=html_missing, status_code=400)

    url = google_client.get_auth_url(client_id=client_id, redirect_uri=redirect_uri)
    return RedirectResponse(url=url)


@router.get("/callback")
async def google_oauth_callback(
    request: Request,
    code: Optional[str] = Query(None, description="Google OAuth authorization code"),
    error: Optional[str] = Query(None, description="Google OAuth error response"),
    state: Optional[str] = Query(None, description="State token")
):
    """
    Google Cloud OAuth 2.0 redirect callback endpoint.
    Receives authorization code from Google, exchanges it for access & refresh tokens,
    and returns a confirmation page that redirects back to RETEH.
    """
    callback_uri = str(request.url).split("?")[0]

    # Case 1: Error returned from Google consent
    if error:
        logger.warning(f"Google OAuth error returned: {error}")
        html_error = f"""<!DOCTYPE html>
<html>
<head>
  <title>RETEH — Google OAuth Error</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0c0c0e; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }}
    .card {{ background: #18181b; border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 14px; padding: 32px; max-width: 480px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }}
    h2 {{ color: #ef4444; margin-top: 0; }}
    p {{ color: #a1a1aa; font-size: 14px; line-height: 1.5; }}
    a {{ display: inline-block; margin-top: 20px; background: #27272a; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-size: 14px; }}
  </style>
</head>
<body>
  <div class="card">
    <h2>Google Authorization Failed</h2>
    <p>Google returned an error during sign-in: <code>{error}</code></p>
    <a href="http://localhost:3000/">Return to RETEH</a>
  </div>
</body>
</html>"""
        return HTMLResponse(content=html_error, status_code=400)

    # Case 2: Endpoint visited directly without a code (e.g. testing in browser)
    if not code:
        html_ready = f"""<!DOCTYPE html>
<html>
<head>
  <title>RETEH — Google OAuth Callback Ready</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0c0c0e; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }}
    .card {{ background: #18181b; border: 1px solid rgba(16, 185, 129, 0.4); border-radius: 14px; padding: 32px; max-width: 520px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }}
    .icon {{ font-size: 40px; margin-bottom: 12px; }}
    h2 {{ color: #10b981; margin: 0 0 8px 0; }}
    p {{ color: #a1a1aa; font-size: 14px; line-height: 1.6; margin: 8px 0; }}
    code {{ background: rgba(255,255,255,0.08); padding: 4px 8px; border-radius: 6px; font-size: 13px; color: #60a5fa; }}
    .btn {{ display: inline-block; margin-top: 24px; background: #3b82f6; color: #fff; padding: 10px 22px; border-radius: 8px; text-decoration: none; font-weight: 500; font-size: 14px; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="icon">⚡</div>
    <h2>Google OAuth Callback Active</h2>
    <p>This endpoint is online and listening for Google Cloud OAuth 2.0 authorization redirects at:</p>
    <p><code>{callback_uri}</code></p>
    <p style="font-size: 12px; color: #71717a;">Add this exact URL to your Google Cloud Console's <b>Authorized redirect URIs</b>.</p>
    <a href="http://localhost:3000/" class="btn">Return to RETEH Dashboard</a>
  </div>
</body>
</html>"""
        return HTMLResponse(content=html_ready, status_code=200)

    # Case 3: Validate CSRF OAuth state token if provided
    if state and not (google_client.verify_state(state) or state == "reteh_google_auth"):
        logger.warning(f"Google OAuth CSRF validation failed: state '{state}' is invalid or expired.")
        html_csrf = f"""<!DOCTYPE html>
<html>
<head>
  <title>RETEH — OAuth Security Error</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0c0c0e; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }}
    .card {{ background: #18181b; border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 14px; padding: 32px; max-width: 480px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }}
    h2 {{ color: #ef4444; margin-top: 0; }}
    p {{ color: #a1a1aa; font-size: 14px; line-height: 1.5; }}
    a {{ display: inline-block; margin-top: 20px; background: #27272a; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-size: 14px; }}
  </style>
</head>
<body>
  <div class="card">
    <h2>Security Verification Failed</h2>
    <p>The OAuth state token is invalid or expired. Please initiate sign-in again from RETEH.</p>
    <a href="http://localhost:3000/">Return to RETEH</a>
  </div>
</body>
</html>"""
        return HTMLResponse(content=html_csrf, status_code=403)

    # Case 4: Code received from Google Cloud! Exchange it for tokens.
    try:
        res = await google_client.exchange_auth_code(code=code, redirect_uri=callback_uri)
        email = res.get("email", "Google User")
        html_success = f"""<!DOCTYPE html>
<html>
<head>
  <title>RETEH — Google Workspace Connected</title>
  <meta http-equiv="refresh" content="3;url=http://localhost:3000/">
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0c0c0e; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }}
    .card {{ background: #18181b; border: 1px solid rgba(16, 185, 129, 0.4); border-radius: 14px; padding: 36px; max-width: 480px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }}
    .badge {{ background: rgba(16, 185, 129, 0.15); color: #10b981; font-weight: 600; padding: 4px 12px; border-radius: 999px; font-size: 13px; display: inline-block; margin-bottom: 12px; }}
    h2 {{ color: #ffffff; margin: 0 0 8px 0; }}
    p {{ color: #a1a1aa; font-size: 14px; line-height: 1.6; margin: 6px 0; }}
    .email {{ color: #60a5fa; font-weight: 600; }}
    .btn {{ display: inline-block; margin-top: 24px; background: #10b981; color: #000; padding: 10px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">✓ Successfully Authorized</div>
    <h2>Google Workspace Connected!</h2>
    <p>Authenticated as <span class="email">{email}</span></p>
    <p>Gmail, Google Calendar, and Drive tools are now active in RETEH. Redirecting to dashboard...</p>
    <a href="http://localhost:3000/" class="btn">Go to RETEH Dashboard</a>
  </div>
</body>
</html>"""
        return HTMLResponse(content=html_success, status_code=200)
    except Exception as e:
        logger.error(f"Error during Google OAuth code exchange: {e}")
        html_fail = f"""<!DOCTYPE html>
<html>
<head>
  <title>RETEH — Code Exchange Error</title>
  <style>
    body {{ font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0c0c0e; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }}
    .card {{ background: #18181b; border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 14px; padding: 32px; max-width: 500px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.5); }}
    h2 {{ color: #ef4444; margin: 0 0 8px 0; }}
    p {{ color: #a1a1aa; font-size: 14px; line-height: 1.6; }}
    .hint {{ background: rgba(255,255,255,0.05); padding: 12px; border-radius: 8px; text-align: left; font-size: 12px; color: #d4d4d8; margin: 16px 0; }}
    a {{ display: inline-block; margin-top: 16px; background: #27272a; color: #fff; padding: 10px 20px; border-radius: 8px; text-decoration: none; font-size: 14px; }}
  </style>
</head>
<body>
  <div class="card">
    <h2>Token Exchange Failed</h2>
    <p>{str(e)}</p>
    <div class="hint">
      <b>Troubleshooting Tip:</b><br/>
      Ensure <code>GOOGLE_CLIENT_ID</code> and <code>GOOGLE_CLIENT_SECRET</code> are entered in RETEH or defined in your <code>.env</code> file so the authorization code can be exchanged for permanent tokens.
    </div>
    <a href="http://localhost:3000/">Return to RETEH</a>
  </div>
</body>
</html>"""
        return HTMLResponse(content=html_fail, status_code=400)


@router.post("/connect")
async def connect_google(payload: ConnectGoogleRequest):
    """Authenticate or store Google Workspace tokens."""
    try:
        res = await google_client.connect(payload.model_dump())
        return {"status": "connected" if res.get("connected") else "pending", "data": res}
    except Exception as e:
        logger.error(f"Failed to connect Google Workspace: {e}")
        raise HTTPException(status_code=400, detail=f"Failed to connect Google Workspace: {str(e)}")


@router.post("/disconnect")
async def disconnect_google():
    """Disconnect and revoke Google Workspace tokens."""
    try:
        return await google_client.disconnect()
    except Exception as e:
        logger.error(f"Failed to disconnect Google Workspace: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# GMAIL ENDPOINTS
# ==========================================

@router.get("/gmail/messages")
async def list_gmail_messages(
    q: str = Query("is:unread", description="Gmail search query"),
    limit: int = Query(10, ge=1, le=50, description="Max messages to fetch")
):
    """Fetch Gmail messages matching search criteria."""
    try:
        messages = await google_client.list_messages(query=q, max_results=limit)
        return {"count": len(messages), "query": q, "messages": messages}
    except PermissionError as pe:
        raise HTTPException(status_code=401, detail=str(pe))
    except Exception as e:
        logger.error(f"Error fetching Gmail messages: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/gmail/messages/{message_id}")
async def get_gmail_message(message_id: str):
    """Fetch full body content of a specific Gmail message."""
    try:
        return await google_client.get_message(message_id)
    except PermissionError as pe:
        raise HTTPException(status_code=401, detail=str(pe))
    except Exception as e:
        logger.error(f"Error fetching message {message_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/gmail/send")
async def send_gmail_message(payload: SendEmailRequest):
    """Send an email via Gmail API."""
    try:
        res = await google_client.send_message(
            to=payload.to,
            subject=payload.subject,
            body=payload.body,
            thread_id=payload.thread_id
        )
        return {"status": "sent", "message_id": res.get("id"), "thread_id": res.get("threadId")}
    except PermissionError as pe:
        raise HTTPException(status_code=401, detail=str(pe))
    except Exception as e:
        logger.error(f"Failed to send email: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# CALENDAR ENDPOINTS
# ==========================================

@router.get("/calendar/events")
async def list_calendar_events(
    time_min: Optional[str] = Query(None, description="Start range (ISO 8601)"),
    time_max: Optional[str] = Query(None, description="End range (ISO 8601)"),
    limit: int = Query(10, ge=1, le=50, description="Max events to fetch")
):
    """Fetch upcoming events from user's primary Google Calendar."""
    try:
        events = await google_client.list_events(time_min=time_min, time_max=time_max, max_results=limit)
        return {"count": len(events), "events": events}
    except PermissionError as pe:
        raise HTTPException(status_code=401, detail=str(pe))
    except Exception as e:
        logger.error(f"Error fetching calendar events: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/calendar/events")
async def create_calendar_event(payload: CreateEventRequest):
    """Create a new appointment in user's primary calendar."""
    try:
        event = await google_client.create_event(
            summary=payload.summary,
            start_time=payload.start_time,
            end_time=payload.end_time,
            description=payload.description or "",
            attendees=payload.attendees
        )
        return {"status": "created", "event": event}
    except PermissionError as pe:
        raise HTTPException(status_code=401, detail=str(pe))
    except Exception as e:
        logger.error(f"Failed to create calendar event: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================
# DRIVE ENDPOINTS
# ==========================================

@router.get("/drive/files")
async def search_drive_files(
    q: str = Query("", description="File name search query"),
    limit: int = Query(10, ge=1, le=50, description="Max files to return")
):
    """Search files and documents on Google Drive."""
    try:
        files = await google_client.search_files(query=q, max_results=limit)
        return {"count": len(files), "query": q, "files": files}
    except PermissionError as pe:
        raise HTTPException(status_code=401, detail=str(pe))
    except Exception as e:
        logger.error(f"Error searching drive files: {e}")
        raise HTTPException(status_code=500, detail=str(e))
