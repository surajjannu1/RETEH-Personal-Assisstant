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
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger(__name__)

AUTH_CONFIG_FILE = Path(__file__).resolve().parents[4] / "workspace" / "github_auth.json"
GITHUB_API_BASE = "https://api.github.com"


_HOST_GIT_CONFIG_CACHE: Optional[Dict[str, str]] = None
_HOST_GIT_CONFIG_CACHE_TIME: float = 0.0

def get_host_git_config() -> Dict[str, str]:
    """Retrieve host git user configuration (user.name and user.email) if available with caching."""
    global _HOST_GIT_CONFIG_CACHE, _HOST_GIT_CONFIG_CACHE_TIME
    now = time.time()
    if _HOST_GIT_CONFIG_CACHE is not None and (now - _HOST_GIT_CONFIG_CACHE_TIME) < 600:
        return _HOST_GIT_CONFIG_CACHE

    user_name = ""
    user_email = ""
    try:
        res = subprocess.run(
            ["git", "config", "--get", "user.name"],
            capture_output=True,
            text=True,
            timeout=2,
            shell=True
        )
        if res.returncode == 0:
            user_name = res.stdout.strip()
    except Exception:
        pass

    try:
        res = subprocess.run(
            ["git", "config", "--get", "user.email"],
            capture_output=True,
            text=True,
            timeout=2,
            shell=True
        )
        if res.returncode == 0:
            user_email = res.stdout.strip()
    except Exception:
        pass

    _HOST_GIT_CONFIG_CACHE = {
        "user_name": user_name or "Reena-2005",
        "user_email": user_email
    }
    _HOST_GIT_CONFIG_CACHE_TIME = now
    return _HOST_GIT_CONFIG_CACHE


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

    async def get_status(self, force: bool = False) -> Dict[str, Any]:
        """Get live connection status with 60s memory caching to eliminate cold-mount delays."""
        host_git = get_host_git_config()
        active_token = self.get_token()
        if not active_token:
            has_cli = bool(self.probe_cli_token())
            return {
                "connected": False,
                "cli_available": has_cli,
                "user": None,
                "host_git_username": host_git["user_name"],
                "host_git_email": host_git["user_email"]
            }

        now = time.time()
        last_time = getattr(self, "_last_status_time", 0.0)
        if not force and self._user_data and (now - last_time < 60):
            return {
                "connected": True,
                "cli_available": bool(self.probe_cli_token()),
                "user": self._user_data,
                "host_git_username": host_git["user_name"],
                "host_git_email": host_git["user_email"]
            }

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
                    self._last_status_time = now
                    return {
                        "connected": True,
                        "cli_available": bool(self.probe_cli_token()),
                        "user": clean_user,
                        "host_git_username": host_git["user_name"],
                        "host_git_email": host_git["user_email"]
                    }
        except Exception as exc:
            logger.warning("GitHub live status ping failed: %s", exc)

        return {
            "connected": bool(self._user_data),
            "cli_available": bool(self.probe_cli_token()),
            "user": self._user_data,
            "host_git_username": host_git["user_name"],
            "host_git_email": host_git["user_email"]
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

    async def create_repository(
        self,
        name: str,
        description: str = "",
        private: bool = False,
        auto_init: bool = True,
        token: Optional[str] = None
    ) -> Dict[str, Any]:
        """Create a new GitHub repository for the authenticated user."""
        token = token or self.get_token()
        clean_name = name.strip()
        user_login = (self._user_data or {}).get("login")
        if not user_login:
            user_login = get_host_git_config().get("user_name") or "Reena-2005"

        if not token and not self.probe_cli_token():
            raise ValueError("GitHub integration is not connected. Please connect your GitHub account in Control Center ➔ Integrations.")

        # Strategy 1: Try GitHub REST API
        if token:
            headers = self._get_headers(token)
            payload = {
                "name": clean_name,
                "description": description.strip(),
                "private": bool(private),
                "auto_init": bool(auto_init)
            }
            try:
                async with httpx.AsyncClient(timeout=15.0) as client:
                    res = await client.post(
                        f"{GITHUB_API_BASE}/user/repos",
                        headers=headers,
                        json=payload
                    )
                    if res.status_code in (200, 201):
                        r = res.json()
                        return {
                            "id": r.get("id"),
                            "name": r.get("name"),
                            "full_name": r.get("full_name"),
                            "private": r.get("private"),
                            "html_url": r.get("html_url"),
                            "clone_url": r.get("clone_url"),
                            "ssh_url": r.get("ssh_url"),
                            "description": r.get("description"),
                            "default_branch": r.get("default_branch", "main")
                        }
                    elif res.status_code == 422:
                        try:
                            check_res = await client.get(f"{GITHUB_API_BASE}/repos/{user_login}/{clean_name}", headers=headers)
                            if check_res.status_code == 200:
                                cr = check_res.json()
                                return {
                                    "id": cr.get("id"),
                                    "name": cr.get("name"),
                                    "full_name": cr.get("full_name"),
                                    "private": cr.get("private"),
                                    "html_url": cr.get("html_url"),
                                    "clone_url": cr.get("clone_url"),
                                    "ssh_url": cr.get("ssh_url"),
                                    "description": cr.get("description"),
                                    "default_branch": cr.get("default_branch", "main")
                                }
                        except Exception:
                            pass
                        raise ValueError(f"Repository '{clean_name}' already exists or has an invalid name on your GitHub account.")
                    elif res.status_code == 403 and "Resource not accessible by personal access token" in res.text:
                        # Fine-grained PAT limitation detected; fall through to Strategy 2 or explanatory error
                        logger.warning("REST API create repo hit Fine-Grained PAT restriction, attempting gh CLI...")
            except ValueError:
                raise
            except Exception as e:
                logger.warning(f"REST API create repo encountered error: {e}")

        # Strategy 2: Try GitHub CLI (`gh repo create`)
        try:
            vis_flag = "--private" if private else "--public"
            cmd = ["gh", "repo", "create", clean_name, vis_flag]
            if description:
                cmd.extend(["--description", description])
            if auto_init:
                cmd.append("--add-readme")

            env = dict(os.environ)
            cli_res = subprocess.run(cmd, env=env, capture_output=True, text=True, shell=True)
            if cli_res.returncode == 0:
                html_url = f"https://github.com/{user_login}/{clean_name}"
                return {
                    "name": clean_name,
                    "full_name": f"{user_login}/{clean_name}",
                    "private": bool(private),
                    "html_url": html_url,
                    "clone_url": f"https://github.com/{user_login}/{clean_name}.git",
                    "default_branch": "main"
                }
        except Exception as cli_err:
            logger.warning(f"gh CLI create repo failed: {cli_err}")

        # If both fail due to fine-grained PAT scopes:
        if token and token.startswith("github_pat_"):
            raise ValueError(
                f"GitHub rejected repo creation: Your connected token is a Fine-Grained Personal Access Token (`{token[:15]}...`). "
                "GitHub platform rules strictly forbid Fine-Grained PATs on personal accounts from creating new repositories.\n\n"
                "[!] To fix this and allow RETEH to create repositories:\n"
                "1. Go to https://github.com/settings/tokens (Personal access tokens -> Tokens classic).\n"
                "2. Generate a Classic Token with the 'repo' scope checked ('ghp_...').\n"
                "3. In RETEH, go to Control Center -> Integrations -> GitHub, paste your classic token and click Connect!\n"
                "Or run 'gh auth login' in your terminal to authenticate GitHub CLI with web browser OAuth."
            )
        else:
            raise ValueError(f"Failed to create repository '{clean_name}' on GitHub. Please check your token's 'repo' permissions.")

    async def delete_repository(
        self,
        repo: str,
        token: Optional[str] = None
    ) -> Dict[str, Any]:
        """Delete a GitHub repository for the authenticated user."""
        token = token or self.get_token()
        if not token:
            raise ValueError("GitHub integration is not connected.")

        target_repo = repo.strip()
        if "/" not in target_repo:
            user_login = (self._user_data or {}).get("login") or get_host_git_config().get("user_name") or "Reena-2005"
            target_repo = f"{user_login}/{target_repo}"

        headers = self._get_headers(token)
        async with httpx.AsyncClient(timeout=15.0) as client:
            res = await client.delete(f"{GITHUB_API_BASE}/repos/{target_repo}", headers=headers)
            if res.status_code in (204, 200):
                return {"status": "deleted", "repo": target_repo}
            elif res.status_code == 404:
                return {"status": "not_found", "repo": target_repo}
            elif res.status_code == 403:
                raise ValueError(
                    f"GitHub rejected deleting repository '{target_repo}'. "
                    "Your GitHub Personal Access Token needs the 'delete_repo' scope to delete repositories via API.\n\n"
                    "[!] To enable automatic GitHub repository deletion:\n"
                    "1. Visit https://github.com/settings/tokens (Personal access tokens -> Tokens classic).\n"
                    "2. Click your token, check the 'delete_repo' permission box, and save.\n"
                    "3. RETEH will then automatically delete remote repositories whenever you delete projects."
                )
            else:
                raise ValueError(f"GitHub API error deleting repository ({res.status_code}): {res.text}")

    async def create_or_update_file(
        self,
        repo: str,
        path: str,
        content: str,
        commit_message: str = ""
    ) -> Dict[str, Any]:
        """Create or update a file in a GitHub repository."""
        import base64
        token = self.get_token()
        if not token:
            raise ValueError("GitHub integration is not connected.")

        target_repo = repo.strip()
        if "/" not in target_repo:
            user_login = (self._user_data or {}).get("login") or get_host_git_config().get("user_name") or "Reena-2005"
            target_repo = f"{user_login}/{target_repo}"

        headers = self._get_headers(token)
        clean_path = path.lstrip("/")
        file_url = f"{GITHUB_API_BASE}/repos/{target_repo}/contents/{clean_path}"

        async with httpx.AsyncClient(timeout=15.0) as client:
            sha = None
            try:
                get_res = await client.get(file_url, headers=headers)
                if get_res.status_code == 200:
                    sha = get_res.json().get("sha")
            except Exception:
                pass

            encoded = base64.b64encode(content.encode("utf-8")).decode("utf-8")
            body: Dict[str, Any] = {
                "message": commit_message or f"Add {clean_path}",
                "content": encoded
            }
            if sha:
                body["sha"] = sha

            put_res = await client.put(file_url, headers=headers, json=body)
            if put_res.status_code not in (200, 201):
                raise ValueError(f"Failed to create/update file '{clean_path}' in '{target_repo}': {put_res.text}")

            out = put_res.json()
            return {
                "path": clean_path,
                "html_url": out.get("content", {}).get("html_url"),
                "sha": out.get("content", {}).get("sha"),
                "commit": out.get("commit", {}).get("sha")
            }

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

    async def add_collaborator(
        self,
        repo: str,
        username: str,
        permission: str = "push"
    ) -> Dict[str, Any]:
        """
        Invite a collaborator to the repository.
        GitHub automatically sends an invitation email to that user.
        Permission options: 'pull' (viewer/read), 'push' (editor/write), 'admin'
        """
        token = self.get_token()
        if not token:
            raise ValueError("GitHub integration is not connected.")

        target_repo = repo.strip()
        if "/" not in target_repo:
            user_login = (self._user_data or {}).get("login") or get_host_git_config().get("user_name") or "Reena-2005"
            target_repo = f"{user_login}/{target_repo}"

        headers = self._get_headers(token)
        clean_user = username.strip().lstrip("@")
        if not clean_user:
            return {"status": "skipped", "message": "Empty username"}

        # Map RETEH roles to GitHub permissions
        gh_perm = "push"
        perm_lower = str(permission or "").lower()
        if perm_lower in ("admin", "owner", "maintain"):
            gh_perm = "admin"
        elif perm_lower in ("viewer", "pull", "read"):
            gh_perm = "pull"

        url = f"{GITHUB_API_BASE}/repos/{target_repo}/collaborators/{clean_user}"
        async with httpx.AsyncClient(timeout=15.0) as client:
            res = await client.put(url, headers=headers, json={"permission": gh_perm})
            if res.status_code in (201, 204):
                invitation = res.json() if res.status_code == 201 else {}
                return {
                    "status": "invited" if res.status_code == 201 else "already_collaborator",
                    "username": clean_user,
                    "permission": gh_perm,
                    "invitation_id": invitation.get("id"),
                    "html_url": invitation.get("html_url")
                }
            elif res.status_code == 404:
                logger.warning("GitHub user '@%s' not found when adding collaborator.", clean_user)
                return {"status": "not_found", "username": clean_user}
            elif res.status_code == 422:
                # E.g. user is already owner or repository member
                return {"status": "owner_or_member", "username": clean_user}
            else:
                logger.warning("GitHub add collaborator failed (%s): %s", res.status_code, res.text)
                return {"status": "error", "username": clean_user, "detail": res.text}

    async def remove_collaborator(
        self,
        repo: str,
        username: str
    ) -> Dict[str, Any]:
        """
        Remove a collaborator from the repository.
        """
        token = self.get_token()
        if not token:
            raise ValueError("GitHub integration is not connected.")

        target_repo = repo.strip()
        if "/" not in target_repo:
            user_login = (self._user_data or {}).get("login") or get_host_git_config().get("user_name") or "Reena-2005"
            target_repo = f"{user_login}/{target_repo}"

        headers = self._get_headers(token)
        clean_user = username.strip().lstrip("@")
        if not clean_user:
            return {"status": "skipped", "message": "Empty username"}

        url = f"{GITHUB_API_BASE}/repos/{target_repo}/collaborators/{clean_user}"
        async with httpx.AsyncClient(timeout=15.0) as client:
            res = await client.delete(url, headers=headers)
            if res.status_code in (204, 200):
                return {"status": "removed", "username": clean_user}
            elif res.status_code == 404:
                return {"status": "not_found", "username": clean_user}
            else:
                logger.warning("GitHub remove collaborator failed (%s): %s", res.status_code, res.text)
                return {"status": "error", "username": clean_user, "detail": res.text}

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

    async def create_repository(
        self,
        name: str,
        description: str = "",
        private: bool = False,
        auto_init: bool = True,
        token: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Create a new GitHub repository under the authenticated user account.
        """
        active_token = token or self.get_token()
        if not active_token:
            raise ValueError("GitHub Personal Access Token is required to create a remote repository.")

        clean_name = name.strip().replace(" ", "-")
        headers = self._get_headers(active_token)
        payload = {
            "name": clean_name,
            "description": description,
            "private": private,
            "auto_init": auto_init
        }

        async with httpx.AsyncClient(timeout=15.0) as client:
            res = await client.post(
                f"{GITHUB_API_BASE}/user/repos",
                headers=headers,
                json=payload
            )
            if res.status_code == 422:
                err_data = res.json()
                msg = err_data.get("message", "Validation Failed")
                errors = err_data.get("errors", [])
                details = ", ".join(e.get("message", "") for e in errors if isinstance(e, dict))
                raise ValueError(f"GitHub repository error: {msg}. {details}".strip())
            elif res.status_code not in (200, 201):
                raise ValueError(f"Failed to create GitHub repository ({res.status_code}): {res.text}")

            repo = res.json()
            if token and not self._token:
                try:
                    await self.verify_and_connect(token)
                except Exception:
                    pass

            return {
                "id": repo.get("id"),
                "name": repo.get("name"),
                "full_name": repo.get("full_name"),
                "html_url": repo.get("html_url"),
                "clone_url": repo.get("clone_url"),
                "ssh_url": repo.get("ssh_url"),
                "private": repo.get("private", private),
                "description": repo.get("description", description),
                "default_branch": repo.get("default_branch", "main")
            }


# Global singleton instance
github_client = GitHubClient()
