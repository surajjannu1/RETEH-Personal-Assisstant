"""
GitHub Autonomous Tool for RETEH Assistant.
Provides repository browsing, issue tracking, and PR querying to the LLM agent.
"""
import asyncio
import time
from typing import Any, Dict, List, Optional
from apps.runtime.tools.execution import ToolResult
from apps.runtime.extensions.github.client import github_client


class GitHubTools:
    """Tool wrapper for agent interactions with GitHub."""

    @staticmethod
    def get_status(*args: Any, **kwargs: Any) -> ToolResult:
        start_time = time.time()
        try:
            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    status = pool.submit(asyncio.run, github_client.get_status()).result()
            else:
                status = asyncio.run(github_client.get_status())

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(tool="github.status", status="success", output=status, duration_ms=elapsed)
        except Exception as exc:
            return ToolResult(tool="github.status", status="error", error=f"GitHub status error: {str(exc)}")

    @staticmethod
    def list_repositories(*args: Any, limit: Any = 20, **kwargs: Any) -> ToolResult:
        start_time = time.time()
        try:
            try:
                limit_int = int(limit)
            except Exception:
                limit_int = 20
            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    repos = pool.submit(asyncio.run, github_client.list_repositories(limit=limit_int)).result()
            else:
                repos = asyncio.run(github_client.list_repositories(limit=limit_int))

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(tool="github.list_repos", status="success", output=repos, duration_ms=elapsed)
        except Exception as exc:
            return ToolResult(tool="github.list_repos", status="error", error=f"GitHub list_repos error: {str(exc)}")

    @staticmethod
    def list_issues(*args: Any, repo: str = "", state: str = "open", **kwargs: Any) -> ToolResult:
        start_time = time.time()
        try:
            # Fallback repo detection
            target_repo = repo or kwargs.get("repository") or "surajjannu1/RETEH-Personal-Assisstant"
            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    issues = pool.submit(asyncio.run, github_client.list_issues(repo=target_repo, state=state)).result()
            else:
                issues = asyncio.run(github_client.list_issues(repo=target_repo, state=state))

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(tool="github.list_issues", status="success", output=issues, duration_ms=elapsed)
        except Exception as exc:
            return ToolResult(tool="github.list_issues", status="error", error=f"GitHub list_issues error: {str(exc)}")

    @staticmethod
    def create_issue(*args: Any, repo: str = "", title: str = "", body: str = "", **kwargs: Any) -> ToolResult:
        start_time = time.time()
        try:
            target_repo = repo or kwargs.get("repository") or "surajjannu1/RETEH-Personal-Assisstant"
            issue_title = title or kwargs.get("name") or "New Issue"
            issue_body = body or kwargs.get("description") or ""
            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    issue = pool.submit(asyncio.run, github_client.create_issue(repo=target_repo, title=issue_title, body=issue_body)).result()
            else:
                issue = asyncio.run(github_client.create_issue(repo=target_repo, title=issue_title, body=issue_body))

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(tool="github.create_issue", status="success", output=issue, duration_ms=elapsed)
        except Exception as exc:
            return ToolResult(tool="github.create_issue", status="error", error=f"GitHub create_issue error: {str(exc)}")

    @staticmethod
    def list_pull_requests(*args: Any, repo: str = "", state: str = "open", **kwargs: Any) -> ToolResult:
        start_time = time.time()
        try:
            target_repo = repo or kwargs.get("repository") or "surajjannu1/RETEH-Personal-Assisstant"
            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    pulls = pool.submit(asyncio.run, github_client.list_pull_requests(repo=target_repo, state=state)).result()
            else:
                pulls = asyncio.run(github_client.list_pull_requests(repo=target_repo, state=state))

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(tool="github.list_pull_requests", status="success", output=pulls, duration_ms=elapsed)
        except Exception as exc:
            return ToolResult(tool="github.list_pull_requests", status="error", error=f"GitHub list_pull_requests error: {str(exc)}")

    @staticmethod
    def create_repository(*args: Any, name: str = "", description: str = "", private: bool = False, auto_init: bool = True, **kwargs: Any) -> ToolResult:
        start_time = time.time()
        try:
            repo_name = name or kwargs.get("repo") or kwargs.get("repository") or ""
            if not repo_name:
                return ToolResult(tool="github.create_repo", status="error", error="Missing repository name.")

            is_private = bool(private or kwargs.get("is_private", False))
            repo_desc = description or kwargs.get("desc", "")
            init_repo = bool(auto_init if auto_init is not None else kwargs.get("init", True))

            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    res = pool.submit(asyncio.run, github_client.create_repository(
                        name=repo_name,
                        description=repo_desc,
                        private=is_private,
                        auto_init=init_repo
                    )).result()
            else:
                res = asyncio.run(github_client.create_repository(
                    name=repo_name,
                    description=repo_desc,
                    private=is_private,
                    auto_init=init_repo
                ))

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(tool="github.create_repo", status="success", output=res, duration_ms=elapsed)
        except Exception as exc:
            return ToolResult(tool="github.create_repo", status="error", error=f"GitHub create_repo error: {str(exc)}")

    @staticmethod
    def create_file(*args: Any, repo: str = "", path: str = "README.md", content: str = "", message: str = "", **kwargs: Any) -> ToolResult:
        start_time = time.time()
        try:
            target_repo = repo or kwargs.get("repository") or kwargs.get("name") or ""
            file_path = path or kwargs.get("file_path") or kwargs.get("filename") or "README.md"
            file_content = content or kwargs.get("body") or kwargs.get("text") or ""
            commit_msg = message or kwargs.get("commit_message") or f"Add {file_path}"

            if not target_repo:
                return ToolResult(tool="github.create_file", status="error", error="Missing repository name.")

            loop = asyncio.get_event_loop()
            if loop.is_running():
                import concurrent.futures
                with concurrent.futures.ThreadPoolExecutor() as pool:
                    res = pool.submit(asyncio.run, github_client.create_or_update_file(
                        repo=target_repo,
                        path=file_path,
                        content=file_content,
                        commit_message=commit_msg
                    )).result()
            else:
                res = asyncio.run(github_client.create_or_update_file(
                    repo=target_repo,
                    path=file_path,
                    content=file_content,
                    commit_message=commit_msg
                ))

            elapsed = (time.time() - start_time) * 1000
            return ToolResult(tool="github.create_file", status="success", output=res, duration_ms=elapsed)
        except Exception as exc:
            return ToolResult(tool="github.create_file", status="error", error=f"GitHub create_file error: {str(exc)}")

