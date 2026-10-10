# Google Workspace OAuth 2.0 Integration — RETEH

This document details the configuration, security architecture, environment settings, and local testing instructions for the Google Workspace integration.

---

## 1. Google Cloud Console Setup

1. **Create / Select a Project**:
   - Go to [Google Cloud Console](https://console.cloud.google.com/).
   - Create a project or select your existing project.

2. **Enable Required APIs**:
   - Navigate to **APIs & Services > Library**.
   - Enable the following APIs:
     - **Gmail API**
     - **Google Calendar API**
     - **Google Drive API**

3. **Configure OAuth Consent Screen**:
   - Navigate to **APIs & Services > OAuth consent screen**.
   - Choose **External** (or Internal for Google Workspace orgs).
   - Add your test user email under **Test users**.
   - Under **Scopes**, ensure the minimal requested scopes are enabled:
     - `https://www.googleapis.com/auth/gmail.readonly` (Read and search emails)
     - `https://www.googleapis.com/auth/gmail.send` (Draft and send emails)
     - `https://www.googleapis.com/auth/calendar` (View, schedule, and manage events)
     - `https://www.googleapis.com/auth/drive.readonly` (Search and read files)
     - `https://www.googleapis.com/auth/userinfo.email` (User identity verification)

4. **Create OAuth 2.0 Client ID**:
   - Navigate to **APIs & Services > Credentials > Create Credentials > OAuth client ID**.
   - **Application type**: `Web application`.
   - **Name**: `RETEH Personal Assistant`.
   - **Authorized redirect URIs**:
     ```text
     http://localhost:8000/api/integrations/google/callback
     http://localhost:3000/api/integrations/google/callback
     ```
   - Copy your **Client ID** and **Client Secret**.

---

## 2. Environment Variables

Store credentials strictly in `.env` (never exposed to frontend or Git):

```ini
# Google Workspace OAuth 2.0 Credentials
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_client_secret

# Cryptographic Master Key for Token Encryption (Optional, fallback provided)
RETEH_SECRET_KEY=your_secure_random_symmetric_encryption_key
```

---

## 3. Security & Permission Architecture

* **Encrypted Token Persistence**:
  Tokens are stored on disk in `workspace/google_auth.json` encrypted using AES/Fernet with SHA-256 derived key. Raw tokens or secrets are never exposed in logs or API payloads.
* **CSRF OAuth State Validation**:
  Every authorization session generates a 32-byte cryptographically secure state token (`secrets.token_urlsafe(32)`) with a 10-minute TTL. The callback strictly verifies state before token exchange.
* **Permission Manager Consequential Gates**:
  - Safe read tools (`gmail.list_messages`, `gmail.read_message`, `calendar.list_events`, `drive.search_files`) execute automatically.
  - Consequential mutating tools (`gmail.send_message`, `calendar.create_event`) require explicit confirmation (`confirmed=True`) and are logged in the security audit trail.
* **Token Revocation**:
  Clicking **Disconnect** calls Google's token revocation endpoint (`https://oauth2.googleapis.com/revoke`) before wiping local credentials.

---

## 4. Local Testing Instructions

### A. Automatic 1-Click Browser Flow
1. Navigate to `http://localhost:3000/` and open **Control > Integrations**.
2. Click **Configure** on **Google Workspace & Gmail**.
3. Click the **Connect Google Account** button (or visit `http://localhost:8000/api/integrations/google/login`).
4. Select your Google account and grant permissions.
5. Google redirects to `http://localhost:8000/api/integrations/google/callback`, which exchanges the code and redirects back to the dashboard with all services connected.

### B. Unit & Security Tests
Run the test suite:
```powershell
python -m pytest tests/part4/test_google_integration.py -v
```
All 11 tests covering encryption, state validation, token revocation, and consequential permission gates should pass.
