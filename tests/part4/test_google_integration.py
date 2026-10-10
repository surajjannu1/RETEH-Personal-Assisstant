import pytest
from unittest.mock import patch, MagicMock
from apps.runtime.extensions.google.client import GoogleWorkspaceClient
from apps.runtime.tools.registry import tool_registry


@pytest.mark.asyncio
async def test_google_client_status_without_token():
    client = GoogleWorkspaceClient()
    with patch.object(client, "get_valid_token", return_value=None), \
         patch.object(client, "get_credentials", return_value=None):
        status = await client.get_status()
        assert status["connected"] is False
        assert status["email"] is None


@pytest.mark.asyncio
async def test_google_client_verify_and_connect():
    client = GoogleWorkspaceClient()
    mock_profile_resp = {
        "emailAddress": "user@gmail.com",
        "messagesTotal": 120,
        "threadsTotal": 50,
        "historyId": "12345"
    }

    with patch("httpx.AsyncClient.get") as mock_get:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = mock_profile_resp
        mock_get.return_value = mock_response

        with patch.object(client, "_save_auth"):
            result = await client.connect({"access_token": "ya29.dummy_token", "email": "user@gmail.com"})
            assert result["connected"] is True
            assert result["email"] == "user@gmail.com"
            assert result["services"]["gmail"] is True
            assert result["services"]["calendar"] is True


@pytest.mark.asyncio
async def test_google_client_list_messages():
    client = GoogleWorkspaceClient()
    mock_messages_list = {
        "messages": [{"id": "msg_001", "threadId": "th_001"}]
    }
    mock_msg_detail = {
        "id": "msg_001",
        "threadId": "th_001",
        "snippet": "Test email snippet",
        "labelIds": ["INBOX", "UNREAD"],
        "payload": {
            "headers": [
                {"name": "Subject", "value": "Welcome to RETEH"},
                {"name": "From", "value": "team@reteh.ai"},
                {"name": "Date", "value": "Sat, 10 Oct 2026 12:00:00 +0000"}
            ]
        }
    }

    with patch.object(client, "get_valid_token", return_value="ya29.dummy_token"):
        with patch("httpx.AsyncClient.get") as mock_get:
            def side_effect(url, **kwargs):
                resp = MagicMock()
                resp.status_code = 200
                if "messages/msg_001" in url:
                    resp.json.return_value = mock_msg_detail
                else:
                    resp.json.return_value = mock_messages_list
                return resp

            mock_get.side_effect = side_effect
            messages = await client.list_messages(max_results=5)
            assert len(messages) == 1
            assert messages[0]["subject"] == "Welcome to RETEH"
            assert messages[0]["from"] == "team@reteh.ai"


@pytest.mark.asyncio
async def test_google_client_list_events():
    client = GoogleWorkspaceClient()
    mock_events = {
        "items": [
            {
                "id": "evt_1",
                "summary": "Project Sync",
                "start": {"dateTime": "2026-10-10T15:00:00Z"},
                "end": {"dateTime": "2026-10-10T16:00:00Z"},
                "status": "confirmed"
            }
        ]
    }

    with patch.object(client, "get_valid_token", return_value="ya29.dummy_token"):
        with patch("httpx.AsyncClient.get") as mock_get:
            resp = MagicMock()
            resp.status_code = 200
            resp.json.return_value = mock_events
            mock_get.return_value = resp

            events = await client.list_events()
            assert len(events) == 1
            assert events[0]["summary"] == "Project Sync"


def test_google_tools_registered_in_tool_registry():
    tools = tool_registry.list_tools()
    assert "gmail.status" in tools
    assert "gmail.list_messages" in tools
    assert "gmail.read_message" in tools
    assert "gmail.send_message" in tools
    assert "calendar.list_events" in tools
    assert "calendar.create_event" in tools
    assert "drive.search_files" in tools


def test_google_auth_url_generator():
    client = GoogleWorkspaceClient()
    url = client.get_auth_url(client_id="test_client_id.apps.googleusercontent.com")
    assert "accounts.google.com" in url
    assert "test_client_id" in url
    assert "gmail.readonly" in url


@pytest.mark.asyncio
async def test_google_exchange_auth_code_mock():
    client = GoogleWorkspaceClient()
    mock_token_resp = {
        "access_token": "ya29.new_token",
        "refresh_token": "1//refresh_token_abc",
        "expires_in": 3600
    }
    with patch("httpx.AsyncClient.post") as mock_post, \
         patch.object(client, "connect", return_value={"connected": True, "email": "test@gmail.com"}) as mock_conn:
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = mock_token_resp
        mock_post.return_value = mock_resp

        result = await client.exchange_auth_code(
            code="4/0AW_code_xyz",
            redirect_uri="http://localhost:8000/api/integrations/google/callback",
            client_id="my_id",
            client_secret="my_secret"
        )
        assert result["connected"] is True
        mock_conn.assert_called_once()


def test_oauth_state_generation_and_validation():
    client = GoogleWorkspaceClient()
    state = client.generate_state()
    assert state is not None
    assert len(state) > 20
    # First validation succeeds
    assert client.verify_state(state) is True
    # Second validation fails (one-time token)
    assert client.verify_state(state) is False
    # None or unknown state fails
    assert client.verify_state("unknown_state_xyz") is False
    assert client.verify_state(None) is False


def test_encrypted_token_persistence(tmp_path):
    import os
    client = GoogleWorkspaceClient()
    test_auth_file = tmp_path / "test_google_auth.json"
    
    with patch("apps.runtime.extensions.google.client.AUTH_FILE_PATH", str(test_auth_file)):
        data = {
            "access_token": "ya29.secret_token_123",
            "refresh_token": "1//secret_refresh_abc",
            "client_id": "test_cid",
            "client_secret": "test_sec",
            "email": "user@gmail.com"
        }
        client._save_auth(data)
        assert os.path.exists(str(test_auth_file))
        
        # Verify raw file content is encrypted (does NOT contain plaintext token)
        with open(str(test_auth_file), "rb") as f:
            raw_bytes = f.read()
        assert b"ya29.secret_token_123" not in raw_bytes
        assert b"1//secret_refresh_abc" not in raw_bytes
        
        # Verify reading and decrypting works accurately
        decrypted = client._read_stored_auth()
        assert decrypted["access_token"] == "ya29.secret_token_123"
        assert decrypted["refresh_token"] == "1//secret_refresh_abc"
        assert decrypted["email"] == "user@gmail.com"


@pytest.mark.asyncio
async def test_token_revocation_on_disconnect():
    client = GoogleWorkspaceClient()
    with patch.object(client, "get_credentials", return_value={"refresh_token": "1//refresh_to_revoke"}), \
         patch("httpx.AsyncClient.post") as mock_revoke_post, \
         patch("os.path.exists", return_value=False):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_revoke_post.return_value = mock_resp

        res = await client.disconnect()
        assert res["status"] == "disconnected"
        assert res["connected"] is False
        assert res["revoked"] is True
        mock_revoke_post.assert_called_once()


@pytest.mark.asyncio
async def test_consequential_tool_permission_enforcement():
    from apps.runtime.tools.builtin.google_tool import GoogleTools
    from apps.runtime.permissions.manager import permission_manager

    session_id = "test_perm_session_1"
    permission_manager.revoke_session_permissions(session_id)

    # 1. Unconfirmed consequential action is blocked
    result = await GoogleTools.send_message(
        to="recipient@example.com",
        subject="Important Announcement",
        body="Message body",
        session_id=session_id,
        confirmed=False
    )
    assert result.status == "permission_denied"
    assert "requires explicit user confirmation" in result.error
    assert result.output.get("confirmation_required") is True

    # 2. Confirmed consequential action is allowed to proceed
    with patch("apps.runtime.extensions.google.client.google_client.send_message", return_value={"id": "msg_ok_123"}):
        allowed_res = await GoogleTools.send_message(
            to="recipient@example.com",
            subject="Important Announcement",
            body="Message body",
            session_id=session_id,
            confirmed=True
        )
        assert allowed_res.status == "success"
        assert allowed_res.output.get("sent") is True
