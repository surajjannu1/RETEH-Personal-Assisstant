"""
GitHub Extension Client for RETEH Assistant.
Provides credential resolution (ENV, gh CLI, stored config),
user profile verification, repo browsing, issue management, and PR tracking.
"""
from __future__ import annotations

import json
import logging
import os
import subprocess
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger(__name__)

AUTH_CONFIG_FILE = Path(__file__).resolve().parents[4] / "workspace" / "github_auth.json"
GITHUB_API_BASE = "https://api.github.com"


class GitHubClient:
    """Manages GitHub authentication and REST API interactions."""

    def __init__(self) -> None:
        self._cached_cli_token: Optional[str] = None
        self._token: Optional[str] = None
        self._user_data: Optional[Dict[str, Any]] = None
        self._load_stored_auth()

    def _load_stored_auth(self) -> None:
        """Load stored token/state from disk if available."""
        try:
            if AUTH_CONFIG_FILE.exists():
                data = json.loads(AUTH_CONFIG_FILE.read_text(encoding="utf-8"))
                self._token = data.get("token")
                self._user_data = data.get("user")
        except Exception as exc:
            logger.warning("Failed to load GitHub auth config: %s", exc)

    def _save_auth(self, token: Optional[str], user_data: Optional[Dict[str, Any]]) -> None:
        """Persist auth state to disk."""
        self._token = token
        self._user_data = user_data
        try:
            AUTH_CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
            if token and user_data:
                payload = {
                    "token": token,
                    "user": user_data,
                    "connected_at": user_data.get("connected_at")
                }
                AUTH_CONFIG_FILE.write_text(json.dumps(payload, indent=2), encoding="utf-8")
            elif AUTH_CONFIG_FILE.exists():
                AUTH_CONFIG_FILE.unlink()
        except Exception as exc:
            logger.warning("Failed to write GitHub auth config: %s", exc)

    def probe_cli_token(self) -> Optional[str]:
        """Query GitHub CLI `gh auth token` if gh is installed on the host."""
        if self._cached_cli_token:
            return self._cached_cli_token

        try:
            res = subprocess.run(
                ["gh", "auth", "token"],
                capture_output=True,
                text=True,
                encoding="utf-8",
                errors="replace",
                timeout=4,
                shell=True
            )
            if res.returncode == 0:
                token = res.stdout.strip()
                if token:
                    self._cached_cli_token = token
                    return token
        except Exception as exc:
            logger.debug("gh CLI token probe failed: %s", exc)
        return None

    def get_token(self) -> Optional[str]:
        """
        Credential Ladder:
        1. Manually connected / stored token
        2. Environment variables GITHUB_TOKEN or GH_TOKEN
        3. Local gh CLI auth token
        """
        if self._token:
            return self._token

        env_token = (os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN") or "").strip()
        if env_token:
            return env_token

        cli_token = self.probe_cli_token()
        if cli_token:
            return cli_token

        return None

    def _get_headers(self, token: Optional[str] = None) -> Dict[str, str]:
        t = token or self.get_token()
        headers = {
            "Accept": "application/vnd.github+json",
            "User-Agent": "RETEH-Personal-Assistant/1.0",
            "X-GitHub-Api-Version": "2022-11-28"
        }
        if t:
            headers["Authorization"] = f"token {t}"
        return headers

    async def verify_and_connect(self, token: Optional[str] = None, use_cli: bool = False) -> Dict[str, Any]:
        """Verify token against GitHub API and persist connection."""
        resolved_token = token
        if use_cli or not resolved_token:
            resolved_token = self.probe_cli_token() or self.get_token()

        if not resolved_token:
            raise ValueError("No GitHub token provided and gh CLI authentication was not found.")

        headers = self._get_headers(resolved_token)
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(f"{GITHUB_API_BASE}/user", headers=headers)
            if res.status_code == 401:
                raise ValueError("Invalid GitHub token. Please verify permissions or generate a new Personal Access Token.")
            elif res.status_code != 200:
                raise ValueError(f"GitHub API error ({res.status_code}): {res.text}")

            user = res.json()
            from datetime import datetime
            clean_user = {
                "login": user.get("login"),
                "name": user.get("name") or user.get("login"),
                "avatar_url": user.get("avatar_url"),
                "html_url": user.get("html_url"),
                "public_repos": user.get("public_repos", 0),
                "total_private_repos": user.get("total_private_repos", 0),
                "followers": user.get("followers", 0),
                "following": user.get("following", 0),
                "connected_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            }

            self._save_auth(resolved_token, clean_user)
            return {"status": "connected", "user": clean_user}

    async def disconnect(self) -> Dict[str, str]:
        """Clear connected authentication."""
        self._cached_cli_token = None
        self._save_auth(None, None)
        return {"status": "disconnected"}

    async def get_status(self) -> Dict[str, Any]:
        """Get live connection status."""
        active_token = self.get_token()
        if not active_token:
            has_cli = bool(self.probe_cli_token())
            return {
                "connected": False,
                "cli_available": has_cli,
                "user": None
            }

        # If user data is already cached, check rate limit or verify quickly
        headers = self._get_headers(active_token)
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                res = await client.get(f"{GITHUB_API_BASE}/user", headers=headers)
                if res.status_code == 200:
                    user = res.json()
                    clean_user = {
                        "login": user.get("login"),
                        "name": user.get("name") or user.get("login"),
                        "avatar_url": user.get("avatar_url"),
                        "html_url": user.get("html_url"),
                        "public_repos": user.get("public_repos", 0),
                        "followers": user.get("followers", 0),
                    }
                    self._user_data = clean_user
                    return {
                        "connected": True,
                        "cli_available": bool(self.probe_cli_token()),
                        "user": clean_user
                    }
        except Exception as exc:
            logger.warning("GitHub live status ping failed: %s", exc)

        return {
            "connected": bool(self._user_data),
            "cli_available": bool(self.probe_cli_token()),
            "user": self._user_data
        }

    async def list_repositories(self, limit: int = 30) -> List[Dict[str, Any]]:
        """List repositories for authenticated user."""
        token = self.get_token()
        if not token:
            raise ValueError("GitHub integration is not connected.")

        headers = self._get_headers(token)
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(
                f"{GITHUB_API_BASE}/user/repos",
                headers=headers,
                params={"sort": "updated", "per_page": limit, "affiliation": "owner,collaborator"}
            )
            if res.status_code != 200:
                raise ValueError(f"Failed to fetch repositories: {res.text}")

            repos = res.json()
            return [
                {
                    "id": r.get("id"),
                    "name": r.get("name"),
                    "full_name": r.get("full_name"),
                    "private": r.get("private"),
                    "html_url": r.get("html_url"),
                    "description": r.get("description"),
                    "stargazers_count": r.get("stargazers_count", 0),
                    "forks_count": r.get("forks_count", 0),
                    "language": r.get("language"),
                    "default_branch": r.get("default_branch"),
                    "updated_at": r.get("updated_at")
                }
                for r in repos
            ]

    async def list_issues(self, repo: str, state: str = "open") -> List[Dict[str, Any]]:
        """List issues for a repository (owner/repo)."""
        token = self.get_token()
        if not token:
            raise ValueError("GitHub integration is not connected.")

        headers = self._get_headers(token)
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(
                f"{GITHUB_API_BASE}/repos/{repo}/issues",
                headers=headers,
                params={"state": state, "per_page": 20}
            )
            if res.status_code != 200:
                raise ValueError(f"Failed to fetch issues: {res.text}")

            issues = res.json()
            return [
                {
                    "id": i.get("id"),
                    "number": i.get("number"),
                    "title": i.get("title"),
                    "state": i.get("state"),
                    "html_url": i.get("html_url"),
                    "user": i.get("user", {}).get("login"),
                    "created_at": i.get("created_at"),
                    "comments": i.get("comments", 0)
                }
                for i in issues if "pull_request" not in i
            ]

    async def create_issue(self, repo: str, title: str, body: str = "") -> Dict[str, Any]:
        """Create a new issue on a repository."""
        token = self.get_token()
        if not token:
            raise ValueError("GitHub integration is not connected.")

        headers = self._get_headers(token)
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.post(
                f"{GITHUB_API_BASE}/repos/{repo}/issues",
                headers=headers,
                json={"title": title, "body": body}
            )
            if res.status_code not in (200, 201):
                raise ValueError(f"Failed to create issue: {res.text}")

            i = res.json()
            return {
                "number": i.get("number"),
                "title": i.get("title"),
                "html_url": i.get("html_url"),
                "state": i.get("state")
            }

    async def list_pull_requests(self, repo: str, state: str = "open") -> List[Dict[str, Any]]:
        """List pull requests for a repository."""
        token = self.get_token()
        if not token:
            raise ValueError("GitHub integration is not connected.")

        headers = self._get_headers(token)
        async with httpx.AsyncClient(timeout=10.0) as client:
            res = await client.get(
                f"{GITHUB_API_BASE}/repos/{repo}/pulls",
                headers=headers,
                params={"state": state, "per_page": 20}
            )
            if res.status_code != 200:
                raise ValueError(f"Failed to fetch pull requests: {res.text}")

            pulls = res.json()
            return [
                {
                    "id": p.get("id"),
                    "number": p.get("number"),
                    "title": p.get("title"),
                    "state": p.get("state"),
                    "html_url": p.get("html_url"),
                    "user": p.get("user", {}).get("login"),
                    "created_at": p.get("created_at")
                }
                for p in pulls
            ]


# Global singleton instance
github_client = GitHubClient()
