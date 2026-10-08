import pytest
from unittest.mock import patch, AsyncMock
from apps.runtime.extensions.github.client import GitHubClient
from apps.runtime.tools.registry import tool_registry


@pytest.mark.asyncio
async def test_github_client_status_without_token():
    client = GitHubClient()
    with patch.object(client, "get_token", return_value=None), \
         patch.object(client, "probe_cli_token", return_value=None):
        status = await client.get_status()
        assert status["connected"] is False
        assert status["user"] is None


@pytest.mark.asyncio
async def test_github_client_verify_and_connect():
    client = GitHubClient()
    mock_user_resp = {
        "login": "testuser",
        "name": "Test User",
        "avatar_url": "https://avatars.githubusercontent.com/u/123",
        "html_url": "https://github.com/testuser",
        "public_repos": 5,
        "total_private_repos": 2,
        "followers": 10,
        "following": 5
    }

    with patch("httpx.AsyncClient.get") as mock_get:
        from unittest.mock import MagicMock
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = mock_user_resp
        mock_get.return_value = mock_response

        with patch.object(client, "_save_auth"):
            result = await client.verify_and_connect("ghp_dummytoken")
            assert result["status"] == "connected"
            assert result["user"]["login"] == "testuser"
            assert result["user"]["public_repos"] == 5


@pytest.mark.asyncio
async def test_github_client_list_repositories():
    client = GitHubClient()
    mock_repos = [
        {
            "id": 101,
            "name": "reteh-repo",
            "full_name": "testuser/reteh-repo",
            "private": False,
            "html_url": "https://github.com/testuser/reteh-repo",
            "description": "RETEH AI Agent Assistant",
            "stargazers_count": 42,
            "forks_count": 3,
            "language": "Python",
            "default_branch": "main",
            "updated_at": "2026-10-08T12:00:00Z"
        }
    ]

    with patch.object(client, "get_token", return_value="ghp_dummytoken"):
        with patch("httpx.AsyncClient.get") as mock_get:
            from unittest.mock import MagicMock
            mock_response = MagicMock()
            mock_response.status_code = 200
            mock_response.json.return_value = mock_repos
            mock_get.return_value = mock_response

            repos = await client.list_repositories()
            assert len(repos) == 1
            assert repos[0]["name"] == "reteh-repo"
            assert repos[0]["stargazers_count"] == 42


def test_github_tools_registered_in_tool_registry():
    assert "github.status" in tool_registry.list_tools()
    assert "github.list_repos" in tool_registry.list_tools()
    assert "github.list_issues" in tool_registry.list_tools()
    assert "github.create_issue" in tool_registry.list_tools()
    assert "github.list_pull_requests" in tool_registry.list_tools()
