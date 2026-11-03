import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from apps.runtime.extensions.github.client import github_client

@pytest.mark.asyncio
async def test_add_collaborator_invited():
    with patch.object(github_client, "get_token", return_value="ghp_mock_token_123"):
        with patch("httpx.AsyncClient.put") as mock_put:
            mock_resp = MagicMock()
            mock_resp.status_code = 201
            mock_resp.json.return_value = {"id": 1001, "html_url": "https://github.com/org/repo/invitations"}
            mock_put.return_value = mock_resp

            res = await github_client.add_collaborator(
                repo="my-org/my-project",
                username="collaborator_user",
                permission="editor"
            )

            assert res["status"] == "invited"
            assert res["username"] == "collaborator_user"
            assert res["permission"] == "push"
            assert res["invitation_id"] == 1001

@pytest.mark.asyncio
async def test_add_collaborator_permission_mapping():
    with patch.object(github_client, "get_token", return_value="ghp_mock_token_123"):
        with patch("httpx.AsyncClient.put") as mock_put:
            mock_resp = MagicMock()
            mock_resp.status_code = 204
            mock_put.return_value = mock_resp

            # Admin mapping
            res_admin = await github_client.add_collaborator("org/repo", "admin_user", permission="admin")
            assert res_admin["permission"] == "admin"
            assert res_admin["status"] == "already_collaborator"

            # Viewer mapping
            res_viewer = await github_client.add_collaborator("org/repo", "viewer_user", permission="viewer")
            assert res_viewer["permission"] == "pull"

@pytest.mark.asyncio
async def test_remove_collaborator():
    with patch.object(github_client, "get_token", return_value="ghp_mock_token_123"):
        with patch("httpx.AsyncClient.delete") as mock_del:
            mock_resp = MagicMock()
            mock_resp.status_code = 204
            mock_del.return_value = mock_resp

            res = await github_client.remove_collaborator("org/repo", "old_member")
            assert res["status"] == "removed"
            assert res["username"] == "old_member"

@pytest.mark.asyncio
async def test_delete_repository_safeguards():
    with patch.object(github_client, "get_token", return_value="ghp_mock_token_123"):
        with patch("httpx.AsyncClient.delete") as mock_del:
            # 1. Successful deletion
            mock_resp = MagicMock()
            mock_resp.status_code = 204
            mock_del.return_value = mock_resp

            res = await github_client.delete_repository("org/repo")
            assert res["status"] == "deleted"

            # 2. 403 Missing delete_repo scope raises clear error
            mock_resp_403 = MagicMock()
            mock_resp_403.status_code = 403
            mock_del.return_value = mock_resp_403

            with pytest.raises(ValueError) as excinfo:
                await github_client.delete_repository("org/repo")
            assert "delete_repo" in str(excinfo.value)

