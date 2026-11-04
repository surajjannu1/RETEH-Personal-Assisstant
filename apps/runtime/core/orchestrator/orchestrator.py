import uuid
import re
import time
import asyncio
from typing import AsyncGenerator, Dict, Any, Union, Optional, List
from apps.runtime.core.orchestrator.lifecycle import RequestContext, LifecycleState
from apps.runtime.core.context.context_manager import context_manager, ContextManager
from apps.runtime.models.router import model_router, ModelRouter
from apps.runtime.models.usage import ModelResponse, UsageMetrics
from apps.runtime.core.planner.planner import planner, Planner
from apps.runtime.core.planner.task import RequestIntent
from apps.runtime.agents.coordinator.agent import coordinator_agent, CoordinatorAgent
from apps.runtime.memory.repository import memory_repository, MemoryRepository
from apps.runtime.core.orchestrator.agent_loop import agent_loop, AgentLoop, AgentLoopResult

def extract_clean_search_query(text: str) -> str:
    import re
    if not text:
        return ""
    cleaned = re.sub(r'\[Web Search Mode Enabled:[^\]]*\]', '', text)
    cleaned = re.sub(r'\[Task Execution Mode Active:[^\]]*\]', '', cleaned)
    cleaned = re.sub(r'\[Active Project Context:[^\]]*\]', '', cleaned)
    cleaned = re.sub(r'\[Project Workspace Path:[^\]]*\]', '', cleaned)
    cleaned = cleaned.replace("[Web Search Mode Enabled]", "").strip()
    return cleaned

def inspect_base64_image(image_data: str) -> str:
    if not image_data:
        return ""
    try:
        import base64
        import io
        from PIL import Image
        
        if "," in image_data:
            base64_str = image_data.split(",", 1)[1]
        else:
            base64_str = image_data

        img_bytes = base64.b64decode(base64_str)
        img = Image.open(io.BytesIO(img_bytes))
        width, height = img.size
        format_name = img.format or "PNG/JPG"
        mode = img.mode
        return f"[Attached Image Metadata: {format_name} format, Dimensions: {width}x{height} px, Mode: {mode}]"
    except Exception as e:
        return "[Attached Image Payload Received]"

def is_simple_datetime_query(message: str) -> bool:
    """Detect if the user is asking a simple question about current date, time, or day."""
    clean = re.sub(r'\[web search mode enabled:[^\]]*\]', '', message, flags=re.I)
    clean = clean.replace("[web search mode enabled]", "").strip().lower()
    clean_no_punct = re.sub(r'[^\w\s]', '', clean).strip()
    words = clean_no_punct.split()

    if any(k in words for k in ["python", "javascript", "code", "sql", "format", "function", "regex", "convert", "parse", "timestamp", "epoch", "calculate"]):
        return False

    if len(words) <= 12:
        datetime_phrases = [
            "what is the date", "whats the date", "what date is", "today date", "todays date", 
            "date today", "date is it", "current date", "what is today date", "tell me the date",
            "what is the time", "whats the time", "what time is", "current time", "time now",
            "time is it", "tell me the time", "what is the day", "what day is", "whats the day",
            "what day of the week", "which day is", "what is today", "whats today", "day today",
            "current year", "what year is this", "what month is this"
        ]
        if any(p in clean_no_punct for p in datetime_phrases):
            return True
        if ("date" in words or "time" in words or "day" in words) and any(w in words for w in ["today", "now", "current"]):
            return True
        if clean_no_punct in ["date", "time", "today", "day", "current time", "current date", "today date"]:
            return True

    return False

def is_creator_query(message: str) -> bool:
    """
    Detect if the user is asking who built, created, designed, or developed RETEH.
    Matches queries like:
    - 'who build reteh', 'who built reteh', 'creator of reteh', 'who created reteh'
    - 'who is creator of reteh', 'who made reteh', 'who developed reteh'
    - 'who built you', 'who created you', 'who is your creator', 'who made you'
    - 'who build this', 'who created this', 'who made this'
    - Hinglish: 'reteh kisne banaya', 'tumhe kisne banaya', 'tujhe kisne banaya'
    """
    if not message:
        return False

    clean = re.sub(r'\[web search mode enabled:[^\]]*\]', '', message, flags=re.I)
    clean = clean.replace("[web search mode enabled]", "").strip().lower()
    clean_no_punct = re.sub(r'[^\w\s]', ' ', clean).strip()
    words = clean_no_punct.split()
    joined = " ".join(words)

    # 1. Target entities: reteh, you, assistant, this, bot, ai
    has_target = any(t in words or t in joined for t in ["reteh", "you", "assistant", "bot", "this", "app", "model"])

    # Direct exact / common phrases
    direct_phrases = [
        "who build reteh", "who built reteh", "creator of reteh", "who created reteh",
        "who is creator of reteh", "who is the creator of reteh", "who made reteh",
        "who developed reteh", "who is developer of reteh", "who is the developer of reteh",
        "who programmed reteh", "who designed reteh", "who founded reteh",
        "reteh creator", "reteh developer", "reteh builder", "reteh founder",
        "who built you", "who build you", "who created you", "who made you",
        "who developed you", "who designed you", "who programmed you",
        "who is your creator", "who are your creators", "who is your developer",
        "who are your developers", "who is your maker", "who is your builder",
        "who built this", "who created this", "who made this", "who developed this",
        "who is the creator", "who is your author", "who is behind reteh", "who is behind you",
        "author of reteh", "maker of reteh", "builder of reteh", "who invented reteh", "who invented you",
        "who coded reteh", "who coded you", "creator of this", "builder of this",
        # Hinglish patterns
        "kisne banaya", "tumhe kisne banaya", "tujhe kisne banaya", "reteh kisne banaya",
        "kisne banaya reteh", "kisne banaya tumhe", "kisne banaya tujhe"
    ]

    if any(p in joined for p in direct_phrases):
        return True

    creator_verbs = [
        "built", "build", "created", "create", "made", "make", "developed", "develop",
        "designed", "design", "programmed", "program", "founded", "found",
        "invented", "invent", "coded", "code"
    ]
    creator_keywords = [
        "creator", "creators", "builder", "builders", "developer", "developers",
        "maker", "makers", "author", "authors", "founder", "founders"
    ]

    # Check combinations: "who" + creator verb + target
    if "who" in words and any(v in words for v in creator_verbs) and (has_target or len(words) <= 5):
        return True

    # Check combinations: creator keyword + target (e.g. "creator of this app", "developer of reteh")
    if any(k in words for k in creator_keywords) and (has_target or "who" in words):
        return True

    return False

def get_creator_response(message: str = "") -> str:
    msg_l = (message or "").lower()
    if "you" in msg_l:
        return "I am RETEH, built and created by **Team7**."
    return "RETEH was built and created by **Team7**."

def get_user_name_from_profile() -> str:
    try:
        user_file = settings.workspace_dir / "USER.md"
        if user_file.exists():
            with open(user_file, "r", encoding="utf-8") as f:
                for line in f:
                    if "name:" in line.lower():
                        return line.split(":", 1)[1].strip()
        mem_file = settings.workspace_dir / "MEMORY.md"
        if mem_file.exists():
            with open(mem_file, "r", encoding="utf-8") as f:
                for line in f:
                    if "user name" in line.lower() and ":" in line:
                        part = line.split(":", 1)[1].split("*")[0].strip()
                        if part:
                            return part
    except Exception:
        pass
    return "Suraj"

def is_assistant_identity_query(message: str) -> bool:
    if not message:
        return False
    msg_l = re.sub(r'\[[^\]]*\]', '', message).strip().lower()
    msg_clean = re.sub(r'[^\w\s]', '', msg_l).strip()

    patterns = [
        "who are you",
        "what is your name",
        "whats your name",
        "tell me your name",
        "can you tell me your name",
        "what are you called",
        "what are you"
    ]
    if any(p in msg_clean for p in patterns):
        return True
    words = msg_clean.split()
    if "name" in words and "your" in words:
        return True
    if "who" in words and "you" in words and ("are" in words or len(words) <= 4):
        return True
    return False

def get_assistant_identity_response(message: str = "") -> str:
    msg_l = (message or "").lower()
    msg_clean = re.sub(r'[^\w\s]', '', msg_l).strip()
    words = msg_clean.split()

    # Specific name inquiry: "what is your name", "whats your name", "tell me your name", "i want your name", "your name"
    if "name" in words:
        return "My name is **RETEH**."

    # Specific role question: "what are you"
    if "what" in words and "are" in words and "you" in words:
        return "I am **RETEH**, an autonomous personal AI assistant."

    # General identity: "who are you"
    return "I am **RETEH**, an autonomous personal AI assistant built and created by **Team7**."

def is_user_identity_query(message: str) -> bool:
    if not message:
        return False
    msg_l = re.sub(r'\[[^\]]*\]', '', message).strip().lower()
    msg_clean = re.sub(r'[^\w\s]', '', msg_l).strip()

    patterns = [
        "what is my name",
        "whats my name",
        "who am i",
        "do you know my name",
        "do you remember my name",
        "tell me my name",
        "know my name",
        "remember my name"
    ]
    if any(p in msg_clean for p in patterns):
        return True
    words = msg_clean.split()
    if ("name" in words and "my" in words) or ("who" in words and "i" in words and len(words) <= 4):
        return True
    return False

def get_user_identity_response() -> str:
    user_name = get_user_name_from_profile()
    return f"Your name is **{user_name}**."

def is_conversational_greeting(message: str) -> bool:
    if not message:
        return False
    msg_l = re.sub(r'\[[^\]]*\]', '', message).strip().lower()
    msg_clean = re.sub(r'[^\w\s]', '', msg_l).strip()
    greetings = {"hello", "hi", "hii", "hiii", "hey", "heyy", "hey reteh", "back", "good morning", "good evening", "good afternoon", "greetings"}
    words = msg_clean.split()
    if msg_clean in greetings:
        return True
    return len(words) <= 2 and any(w in greetings for w in words)

def get_greeting_response(message: str = "") -> str:
    user_name = get_user_name_from_profile()
    return f"Hello {user_name}! How can I assist you today?"


MATH_PREFIX_RE = re.compile(
    r'^(?:what\s+is\s+|how\s+much\s+is\s+|calculate\s+|compute\s+|solve\s+|eval(?:uate)?\s+|math\s+)?'
    r'([0-9\.\,\s\+\-\*\/\%\^\(\)\÷\×]+(?:\s*(?:of|\*)\s*[0-9\.\,\s]+)?|[a-z0-9_\.]+\s*\([^\)]*\))\??$',
    re.IGNORECASE
)

def extract_math_expression(message: str) -> str | None:
    if not message:
        return None
    cleaned = re.sub(r'\[web search mode enabled:[^\]]*\]', '', message, flags=re.I)
    cleaned = cleaned.replace("[web search mode enabled]", "").strip()
    
    # Exclude common non-math keywords
    if any(k in cleaned.lower() for k in ["date", "time", "today", "tomorrow", "weather", "who", "where", "why", "code", "file", "http"]):
        return None

    # Check percentage pattern: e.g. "15% of 850" or "what is 20% of 1500"
    pct_m = re.search(r'(?:what\s+is\s+|calculate\s+)?([\d\.,]+\s*%\s*(?:of|\*)\s*[\d\.,]+)', cleaned, re.IGNORECASE)
    if pct_m:
        return pct_m.group(1).strip()

    m = MATH_PREFIX_RE.match(cleaned)
    if m:
        expr = m.group(1).strip()
        has_digit = any(c.isdigit() for c in expr)
        has_op = any(c in expr for c in ['+', '-', '*', '/', '%', '^', '×', '÷', '(', ')'])
        if has_digit and has_op:
            return expr
    return None

def get_math_response(expr: str) -> str | None:
    from apps.runtime.tools.builtin.calculator_tool import evaluate_expression
    res = evaluate_expression(expr)
    if res.get("success"):
        formatted = res["formatted"]
        orig = res["expression"]
        return f"**{orig}** = **{formatted}**"
    return None

def is_simple_query(message: str) -> bool:
    """Detect if the query is a simple, direct question (date/time, greetings, basic identity, math, quick facts) where web search sources/explanations should be omitted."""
    if is_simple_datetime_query(message) or is_creator_query(message) or extract_math_expression(message) is not None:
        return True

    clean = re.sub(r'\[web search mode enabled:[^\]]*\]', '', message, flags=re.I)
    clean = clean.replace("[web search mode enabled]", "").strip().lower()
    clean_no_punct = re.sub(r'[^\w\s]', '', clean).strip()
    words = clean_no_punct.split()

    if len(words) <= 6:
        if clean_no_punct in ["hi", "hello", "hey", "hola", "sup", "good morning", "good afternoon", "good evening", "how are you"]:
            return True
        if any(clean_no_punct == p for p in ["who are you", "what is your name", "what are you", "whats your name"]):
            return True

    return False

def clean_simple_datetime_response(content: str) -> str:
    """If the response for a simple date/time query is bloated with source confirmations or disclaimers, clean it up."""
    lines = content.split('\n')
    cleaned_lines = []
    skip_confirmation = False

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue

        lower = stripped.lower()
        if lower in ["today's date", "todays date", "current date", "current time", "today's date and time", "the current date is:"]:
            continue
        if len(stripped) > 2 and (set(stripped) == {'='} or set(stripped) == {'-'} or set(stripped) == {'#'}):
            continue

        if any(p in lower for p in [
            'this date is confirmed by', 'confirmed by multiple sources', 'sources including:',
            'please note that the date and time may vary', 'depending on your location and time zone',
            'time and date may vary', 'multiple sources, including:'
        ]):
            skip_confirmation = True
            continue

        if skip_confirmation:
            if stripped.startswith('- ') or stripped.startswith('* ') or stripped.startswith('• '):
                continue
            else:
                skip_confirmation = False

        if lower.startswith("according to"):
            if stripped.endswith(":") or not re.search(r'\b(202\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december)\b', lower):
                continue
            stripped = re.sub(r'^according to [^,]+,\s*(the current date is:?|the current time is:?|today is:?)?\s*', '', stripped, flags=re.I).strip()
            if stripped:
                stripped = stripped[0].upper() + stripped[1:]

        if stripped:
            cleaned_lines.append(stripped)

    result = '\n'.join(cleaned_lines).strip()
    if result.startswith("**") and result.endswith("**"):
        inner = result.strip("*").strip()
        result = f"Today is {inner}."
    elif not result.lower().startswith("today") and not result.lower().startswith("it is") and not result.lower().startswith("the current"):
        if re.search(r'\b(202\d|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b', result, re.I):
            result = f"Today is {result}."
    return result if result else content

def extract_project_context(message: str) -> Optional[Dict[str, Any]]:
    if not message:
        return None
    from pathlib import Path
    import logging
    logger = logging.getLogger(__name__)
    m = re.search(r'\[Active Project Context:\s*([^\]]+)\]', message)
    if not m:
        return None
    proj_name = m.group(1).strip()
    if not proj_name or proj_name.lower() in ("none", "default"):
        return None

    from apps.runtime.config import settings
    try:
        from apps.runtime.api.routes.projects import get_db_connection, serialize_project
        conn = get_db_connection()
        row = conn.execute("SELECT * FROM projects WHERE LOWER(name) = ? LIMIT 1", (proj_name.lower(),)).fetchone()
        if not row:
            row = conn.execute("SELECT * FROM projects WHERE name LIKE ? LIMIT 1", (f"%{proj_name}%",)).fetchone()
        conn.close()
        if row:
            proj = serialize_project(row)
            raw_path = proj.get("workspacePath")
            if raw_path:
                p = Path(raw_path)
                if not p.is_absolute():
                    p = (settings.workspace_dir / p).resolve()
            else:
                slug = re.sub(r'[^a-zA-Z0-9_\-]', '', proj_name.lower().replace(" ", "-"))
                p = (settings.workspace_dir / "projects" / slug).resolve()
            p.mkdir(parents=True, exist_ok=True)
            slug = p.name
            return {
                "id": proj.get("id"),
                "name": proj.get("name"),
                "slug": slug,
                "desc": proj.get("desc") or proj.get("description") or "",
                "dir": p,
                "rel_path": f"workspace/projects/{slug}",
                "tasks": proj.get("taskList") or []
            }
    except Exception as e:
        logger.warning(f"Error querying project context for '{proj_name}': {e}")

    slug = re.sub(r'[^a-zA-Z0-9_\-]', '', proj_name.lower().replace(" ", "-"))
    p = (settings.workspace_dir / "projects" / slug).resolve()
    p.mkdir(parents=True, exist_ok=True)
    return {
        "id": None,
        "name": proj_name,
        "slug": slug,
        "desc": "",
        "dir": p,
        "rel_path": f"workspace/projects/{slug}",
        "tasks": []
    }


class Orchestrator:
    """Central Orchestrator integrating Planner, Coordinator, Models, Permissions, SQLite Memory, and Auto-Continuation"""

    def __init__(
        self,
        ctx_manager: ContextManager = None,
        router: ModelRouter = None,
        task_planner: Planner = None,
        coordinator: CoordinatorAgent = None,
        memory: MemoryRepository = None,
        loop: AgentLoop = None
    ):
        self.ctx_manager = ctx_manager or context_manager
        self.router = router or model_router
        self.planner = task_planner or planner
        self.coordinator = coordinator or coordinator_agent
        self.memory = memory or memory_repository
        self.agent_loop = loop or agent_loop

    async def execute_agent_loop(
        self,
        goal: str,
        session_id: str = "default_session",
        provider: str | None = None,
        model: str | None = None,
        max_turns: int = 8,
        image_data: str | None = None
    ) -> AgentLoopResult:
        """Executes autonomous multi-turn agent loop for complex goals and tasks"""
        # Attach live GitHub context if goal relates to GitHub
        if any(k in goal.lower() for k in ["github", "my repo", "my repos", "my repositories", "check repo", "list repo", "repos on github", "pull request", "git issue", "github issue"]):
            try:
                from apps.runtime.extensions.github.client import github_client
                gh_status = await github_client.get_status()
                if gh_status.get("connected"):
                    user_login = (gh_status.get("user") or {}).get("login", "user")
                    user_name = (gh_status.get("user") or {}).get("name", "")
                    is_action = any(k in goal.lower() for k in ["create", "make", "new", "init", "add", "push", "upload", "write", "open issue", "create issue", "repo in my github", "in my github account"])
                    if is_action:
                        goal = (
                            f"{goal}\n\n[LIVE AUTHENTICATED GITHUB ACCOUNT]:\n"
                            f"Account: @{user_login} ({user_name})\n"
                            f"DIRECTIVE: The user wants to execute a GitHub action (e.g. creating a repository or file). You MUST invoke real GitHub tools (`github.create_repo`, `github.create_file`). Do NOT pretend or simulate this in text."
                        )
                    else:
                        repos = await github_client.list_repositories(limit=25)
                        repo_lines = [
                            f"• **{r['name']}** — {'🔒 Private' if r.get('private') else '🌐 Public'}{' • `' + r['language'] + '`' if r.get('language') else ''}"
                            for r in repos
                        ]
                        goal = (
                            f"{goal}\n\n[LIVE AUTHENTICATED GITHUB ENVIRONMENT for @{user_login}]:\n"
                            f"Connected Account: @{user_login} ({user_name})\n"
                            f"Verified Repositories ({len(repos)} total):\n" + "\n".join(repo_lines) + "\n\n"
                            f"CRITICAL REQUIREMENT: Use ONLY the real verified repositories listed above. Format them cleanly as '• **<Name>** — 🔒 Private / 🌐 Public • `<Language>`'. Do NOT include URLs or markdown link syntax [name](url)."
                        )
            except Exception:
                pass

        history = await self.ctx_manager.assemble_context_async(session_id, new_user_message=goal)
        if history and history[-1].get("content") == goal:
            history.pop()

        res = await self.agent_loop.run(
            user_goal=goal,
            history_messages=history,
            provider=provider,
            model=model,
            max_turns=max_turns,
            image_data=image_data
        )

        await self.memory.save_message(session_id, role="user", content=goal)
        await self.memory.save_message(session_id, role="assistant", content=res.final_content)
        return res

    async def process_chat(
        self,
        message: str,
        session_id: str = "default_session",
        provider: str | None = None,
        model: str | None = None,
        image_data: str | None = None,
        max_continuations: int = 3,
        self_consistency: bool = False,
        samples: int = 3,
        attachments: Optional[List[Dict[str, Any]]] = None
    ) -> ModelResponse:
        req_id = f"req-{uuid.uuid4().hex[:8]}"
        ctx = RequestContext(
            request_id=req_id,
            session_id=session_id,
            user_message=message,
            provider_override=provider,
            model_override=model
        )

        try:
            # 0. Intercept Slash Commands (e.g. /route-debugger, /coding-agent, /deep-research, /skills)
            clean_msg = (message or "").strip()
            if clean_msg.startswith("/"):
                parts = clean_msg.split(maxsplit=1)
                cmd = parts[0][1:].lower()
                arg_text = parts[1].strip() if len(parts) > 1 else ""

                from apps.runtime.skills.registry import skill_registry

                # Meta-command: /skills or /help
                if cmd in ["skills", "help", "list-skills"]:
                    available = skill_registry.list_skills()
                    lines = ["### ⚡ Registered RETEH Operational Skills:"]
                    for s in available:
                        tag = "builtin" if s.get("is_builtin") else "workspace"
                        lines.append(f"- **`/{s['name']}`** (*{tag}*): {s['description']}")
                    lines.append("\n*Tip: Type `/<skill-name> [your task]` to explicitly activate any skill!*")
                    help_content = "\n".join(lines)
                    await self.memory.save_message(session_id, role="user", content=message)
                    await self.memory.save_message(session_id, role="assistant", content=help_content)
                    return ModelResponse(
                        content=help_content,
                        provider="system",
                        model="skills_registry",
                        metrics=UsageMetrics(latency_ms=10.0),
                        raw_response={"skills": available}
                    )

                # GitHub Slash Command: /github or /git
                if cmd in ["github", "git"]:
                    from apps.runtime.extensions.github.client import github_client
                    status = await github_client.get_status()
                    subcmd = arg_text.lower().strip()

                    if not status.get("connected"):
                        gh_resp = (
                            "### ❌ GitHub Integration Disconnected\n\n"
                            "Your GitHub account is not currently connected.\n"
                            "Connect via **Control Center ➔ Integrations ➔ GitHub** or authenticate using `gh auth login` in your terminal."
                        )
                    elif not subcmd or any(k in subcmd for k in ["repo", "repos", "repositories", "list"]):
                        repos = await github_client.list_repositories(limit=25)
                        lines = [f"### 📦 GitHub Repositories for `@{status.get('user', {}).get('login', 'user')}`:\n"]
                        for r in repos:
                            vis = "🔒 Private" if r.get("private") else "🌐 Public"
                            lang = f" • `{r['language']}`" if r.get('language') else ""
                            stars = f" • ⭐ {r['stargazers_count']}" if r.get('stargazers_count') else ""
                            lines.append(f"• **{r['name']}** — {vis}{lang}{stars}")
                        gh_resp = "\n".join(lines)
                    elif subcmd in ["status", "whoami", "user", "profile"]:
                        u = status.get("user") or {}
                        gh_resp = (
                            f"### 👤 Connected GitHub Account\n\n"
                            f"• **User:** **{u.get('name') or u.get('login')}** (`@{u.get('login')}`)\n"
                            f"• **Public Repositories:** {u.get('public_repos', 0)}\n"
                            f"• **Followers:** {u.get('followers', 0)}\n"
                            f"• **Method:** {'GitHub CLI (`gh`)' if status.get('cli_available') else 'Personal Access Token'}\n"
                            f"• **Status:** ✅ Connected & Verified"
                        )
                    elif subcmd.startswith("issues"):
                        subparts = subcmd.split(maxsplit=1)
                        target_repo = subparts[1].strip() if len(subparts) > 1 else "surajjannu1/RETEH-Personal-Assisstant"
                        issues = await github_client.list_issues(target_repo)
                        if not issues:
                            gh_resp = f"### 🟢 GitHub Issues for `{target_repo}`\n\nNo open issues found."
                        else:
                            lines = [f"### ⚠️ GitHub Issues for `{target_repo}`:\n"]
                            for iss in issues[:15]:
                                lines.append(f"• **#{iss.get('number')}** {iss.get('title')} — by @{iss.get('user', {}).get('login', 'user')}")
                            gh_resp = "\n".join(lines)
                    elif subcmd.startswith("prs") or subcmd.startswith("pulls"):
                        subparts = subcmd.split(maxsplit=1)
                        target_repo = subparts[1].strip() if len(subparts) > 1 else "surajjannu1/RETEH-Personal-Assisstant"
                        pulls = await github_client.list_pull_requests(target_repo)
                        if not pulls:
                            gh_resp = f"### 🔀 GitHub Pull Requests for `{target_repo}`\n\nNo open pull requests found."
                        else:
                            lines = [f"### 🔀 GitHub Pull Requests for `{target_repo}`:\n"]
                            for pr in pulls[:15]:
                                lines.append(f"• **#{pr.get('number')}** {pr.get('title')} — *{pr.get('state')}* by @{pr.get('user', {}).get('login', 'user')}")
                            gh_resp = "\n".join(lines)
                    elif subcmd.startswith("create"):
                        subparts = subcmd.split()
                        repo_name = subparts[1].strip() if len(subparts) > 1 else ""
                        is_priv = "private" in [p.lower() for p in subparts[2:]]
                        if not repo_name:
                            gh_resp = "### ❌ Missing Repository Name\n\nUsage: `/github create <repo_name> [private]`"
                        else:
                            try:
                                created = await github_client.create_repository(name=repo_name, private=is_priv, auto_init=True)
                                gh_resp = (
                                    f"### ✅ GitHub Repository Created!\n\n"
                                    f"• **Repository:** [{created.get('full_name')}]({created.get('html_url')})\n"
                                    f"• **Visibility:** {'Private' if created.get('private') else 'Public'}\n"
                                    f"• **URL:** {created.get('html_url')}\n"
                                    f"• **Clone:** `{created.get('clone_url')}`"
                                )
                            except Exception as err:
                                gh_resp = f"### ❌ Failed to Create Repository\n\n{str(err)}"
                    else:
                        gh_resp = (
                            f"### 🐙 GitHub Command Usage\n\n"
                            f"- `/github` or `/github repos`: List your repositories\n"
                            f"- `/github create <name> [private]`: Create a new remote repository\n"
                            f"- `/github status`: View connected account profile\n"
                            f"- `/github issues [owner/repo]`: List open issues\n"
                            f"- `/github prs [owner/repo]`: List open pull requests"
                        )

                    await self.memory.save_message(session_id, role="user", content=message)
                    await self.memory.save_message(session_id, role="assistant", content=gh_resp)
                    return ModelResponse(
                        content=gh_resp,
                        provider="system",
                        model="github_integration",
                        metrics=UsageMetrics(latency_ms=15.0),
                        raw_response={"status": status}
                    )

                # Google Workspace Slash Commands: /gmail, /email, /calendar, /cal, /drive
                if cmd in ["gmail", "email", "mail"]:
                    from apps.runtime.extensions.google.client import google_client
                    g_status = await google_client.get_status()
                    if not g_status.get("connected"):
                        g_resp = (
                            "### ❌ Google Workspace Disconnected\n\n"
                            "Your Google account is not currently connected.\n"
                            "Connect via **Control Center ➔ Integrations ➔ Google Workspace** to access your Gmail and inbox."
                        )
                    else:
                        msgs = await google_client.list_messages(query=arg_text or "is:unread", max_results=10)
                        if not msgs:
                            g_resp = f"### 📬 Gmail Inbox (`{g_status.get('email')}`)\n\nNo matching messages found."
                        else:
                            lines = [f"### 📬 Recent Emails for `{g_status.get('email')}`:\n"]
                            for m in msgs:
                                lines.append(f"• **{m.get('subject')}**\n  *From:* {m.get('from')} • *Date:* {m.get('date')}\n  _{m.get('snippet')[:100]}..._\n")
                            g_resp = "\n".join(lines)

                    await self.memory.save_message(session_id, role="user", content=message)
                    await self.memory.save_message(session_id, role="assistant", content=g_resp)
                    return ModelResponse(
                        content=g_resp,
                        provider="system",
                        model="google_workspace",
                        metrics=UsageMetrics(latency_ms=15.0),
                        raw_response={"status": g_status}
                    )

                if cmd in ["calendar", "cal", "schedule"]:
                    from apps.runtime.extensions.google.client import google_client
                    g_status = await google_client.get_status()
                    if not g_status.get("connected"):
                        g_resp = (
                            "### ❌ Google Calendar Disconnected\n\n"
                            "Your Google Calendar is not currently connected.\n"
                            "Connect via **Control Center ➔ Integrations ➔ Google Workspace** to view your schedule and create meetings."
                        )
                    else:
                        events = await google_client.list_events(max_results=10)
                        if not events:
                            g_resp = f"### 📅 Google Calendar Agenda (`{g_status.get('email')}`)\n\nNo upcoming events found on your primary calendar."
                        else:
                            lines = [f"### 📅 Upcoming Events for `{g_status.get('email')}`:\n"]
                            for ev in events:
                                loc = f" ({ev.get('location')})" if ev.get('location') else ""
                                lines.append(f"• **{ev.get('summary')}**{loc}\n  *Time:* `{ev.get('start')}` ➔ `{ev.get('end')}`")
                            g_resp = "\n".join(lines)

                    await self.memory.save_message(session_id, role="user", content=message)
                    await self.memory.save_message(session_id, role="assistant", content=g_resp)
                    return ModelResponse(
                        content=g_resp,
                        provider="system",
                        model="google_workspace",
                        metrics=UsageMetrics(latency_ms=15.0),
                        raw_response={"status": g_status}
                    )

                if cmd in ["drive", "gdrive"]:
                    from apps.runtime.extensions.google.client import google_client
                    g_status = await google_client.get_status()
                    if not g_status.get("connected"):
                        g_resp = (
                            "### ❌ Google Drive Disconnected\n\n"
                            "Your Google Drive is not currently connected.\n"
                            "Connect via **Control Center ➔ Integrations ➔ Google Workspace** to search files."
                        )
                    else:
                        files = await google_client.search_files(query=arg_text or "", max_results=10)
                        if not files:
                            g_resp = f"### 📁 Google Drive Files (`{g_status.get('email')}`)\n\nNo files found matching `{arg_text}`."
                        else:
                            lines = [f"### 📁 Google Drive Files for `{g_status.get('email')}`:\n"]
                            for f in files:
                                lines.append(f"• **{f.get('name')}** — `{f.get('mimeType', '').split('.')[-1]}`")
                            g_resp = "\n".join(lines)

                    await self.memory.save_message(session_id, role="user", content=message)
                    await self.memory.save_message(session_id, role="assistant", content=g_resp)
                    return ModelResponse(
                        content=g_resp,
                        provider="system",
                        model="google_workspace",
                        metrics=UsageMetrics(latency_ms=15.0),
                        raw_response={"status": g_status}
                    )

                # Match against registered skills
                matched_skill = skill_registry.get(cmd)
                if matched_skill:
                    ctx.transition_to(LifecycleState.CONTEXT_LOADED)
                    effective_goal = arg_text if arg_text else f"Follow and execute the '{matched_skill.name}' procedure."
                    enhanced_goal = f"[Explicitly Activated Skill: {matched_skill.name}]\nUser Instruction: {effective_goal}"
                    
                    loop_res = await self.execute_agent_loop(
                        goal=enhanced_goal,
                        session_id=session_id,
                        provider=provider,
                        model=model,
                        image_data=image_data
                    )
                    ctx.transition_to(LifecycleState.COMPLETED)
                    final_answer = loop_res.final_content
                    if not final_answer.startswith("⚡ **Skill Activated:"):
                        final_answer = f"⚡ **Skill Activated: `{matched_skill.name}`**\n\n{final_answer}"

                    return ModelResponse(
                        content=final_answer,
                        provider=loop_res.provider or "agent_loop",
                        model=loop_res.model or "skill_execution",
                        metrics=UsageMetrics(latency_ms=loop_res.total_latency_ms),
                        raw_response={"turns": loop_res.turns_taken, "skill": matched_skill.name, "steps": [s.__dict__ for s in loop_res.steps]}
                    )

            # Fast deterministic intercept for Creator / Builder queries (RETEH is built by Team7)
            if is_creator_query(message):
                creator_resp = get_creator_response(message)
                await self.memory.save_message(session_id, role="user", content=message)
                await self.memory.save_message(session_id, role="assistant", content=creator_resp)
                ctx.transition_to(LifecycleState.COMPLETED)
                return ModelResponse(
                    content=creator_resp,
                    provider="system",
                    model="identity_router",
                    metrics=UsageMetrics(latency_ms=10.0),
                    raw_response={"creator": "Team7"}
                )

            if is_user_identity_query(message):
                user_resp = get_user_identity_response()
                await self.memory.save_message(session_id, role="user", content=message)
                await self.memory.save_message(session_id, role="assistant", content=user_resp)
                ctx.transition_to(LifecycleState.COMPLETED)
                return ModelResponse(
                    content=user_resp,
                    provider="system",
                    model="memory_recall",
                    metrics=UsageMetrics(latency_ms=10.0),
                    raw_response={"user_name": get_user_name_from_profile()}
                )

            if is_assistant_identity_query(message):
                ident_resp = get_assistant_identity_response(message)
                await self.memory.save_message(session_id, role="user", content=message)
                await self.memory.save_message(session_id, role="assistant", content=ident_resp)
                ctx.transition_to(LifecycleState.COMPLETED)
                return ModelResponse(
                    content=ident_resp,
                    provider="system",
                    model="identity_router",
                    metrics=UsageMetrics(latency_ms=10.0),
                    raw_response={"persona": "RETEH"}
                )

            if is_conversational_greeting(message):
                greet_resp = get_greeting_response(message)
                await self.memory.save_message(session_id, role="user", content=message)
                await self.memory.save_message(session_id, role="assistant", content=greet_resp)
                ctx.transition_to(LifecycleState.COMPLETED)
                return ModelResponse(
                    content=greet_resp,
                    provider="system",
                    model="greeting_router",
                    metrics=UsageMetrics(latency_ms=5.0),
                    raw_response={"greeting": True}
                )

            # Fast deterministic intercept for Direct Mathematical Calculation (Blueprint Section 6.4)
            math_expr = extract_math_expression(message)
            if math_expr:
                math_resp = get_math_response(math_expr)
                if math_resp:
                    await self.memory.save_message(session_id, role="user", content=message)
                    await self.memory.save_message(session_id, role="assistant", content=math_resp)
                    ctx.transition_to(LifecycleState.COMPLETED)
                    return ModelResponse(
                        content=math_resp,
                        provider="calculator",
                        model="deterministic_math",
                        metrics=UsageMetrics(latency_ms=2.0),
                        raw_response={"expression": math_expr}
                    )

            # 1. Analyze Request Intent & Plan
            plan = self.planner.create_plan(req_id, message, image_data=image_data)

            # 2. Handle Action Request
            if plan.intent == RequestIntent.ACTION_REQUIRED:
                ctx.transition_to(LifecycleState.CONTEXT_LOADED)

                # Route autonomous multi-turn tasks directly to agent loop
                if any(step.target_agent == "agent_loop" for step in plan.steps):
                    loop_res = await self.execute_agent_loop(
                        goal=message,
                        session_id=session_id,
                        provider=provider,
                        model=model,
                        image_data=image_data
                    )
                    ctx.transition_to(LifecycleState.COMPLETED)
                    return ModelResponse(
                        content=loop_res.final_content,
                        provider=loop_res.provider or "agent_loop",
                        model=loop_res.model or "multi_turn",
                        metrics=UsageMetrics(latency_ms=loop_res.total_latency_ms),
                        raw_response={"turns": loop_res.turns_taken, "steps": [s.__dict__ for s in loop_res.steps]}
                    )

                proj_ctx = extract_project_context(message)
                coord_res = await self.coordinator.execute_plan(
                    session_id,
                    plan,
                    context={
                        "image_data": image_data,
                        "project_dir": proj_ctx.get("dir") if proj_ctx else None,
                        "project_name": proj_ctx.get("name") if proj_ctx else None,
                        "project_rel": proj_ctx.get("rel_path") if proj_ctx else None
                    }
                )

                results = coord_res.get("results", [])
                first_output = results[0].get("output") if results else None

                def format_step_out(out):
                    if out is None:
                        return ""
                    s = str(out)
                    return f" -> {s[:300]}..." if len(s) > 300 else f" -> {s}"

                steps_summary = "\n".join(
                    f"• {r['description']}: {r['status'].upper()}{format_step_out(r.get('output'))}"
                    for r in results
                )

                # If coding action produced code, format it with a rich markdown code block and filename header
                coding_res = next((r for r in results if r.get("code_content")), None)
                if coding_res:
                    code_content = coding_res.get("code_content", "")
                    file_name = coding_res.get("file_path") or "script.js"
                    ext = file_name.split(".")[-1].lower() if "." in file_name else "js"
                    lang_map = {"js": "javascript", "jsx": "javascript", "ts": "typescript", "py": "python", "html": "html", "css": "css", "json": "json"}
                    lang_tag = lang_map.get(ext, ext)
                    response_text = (
                        f"I have created and saved `{file_name}` to your workspace:\n\n"
                        f"### {file_name}\n"
                        f"```{lang_tag}\n"
                        f"{code_content}\n"
                        f"```\n\n"
                        f"*(Saved to `{f'./{proj_ctx["rel_path"]}/{file_name}' if proj_ctx else f'./workspace/{file_name}'}`)*"
                    )
                # If single action produced rich text output (e.g. browser navigation or vision analysis), present it cleanly
                elif any((r.get("target_agent") in ["browser", "vision"] or r.get("agent") in ["browser", "vision"]) for r in results) and first_output:
                    # If browser navigation was requested alongside a conversational question, synthesize a clean answer
                    if any((r.get("target_agent") == "browser" or r.get("agent") == "browser") for r in results) and any(k in message.lower() for k in ["tell me", "what is", "explain", "summarize", "describe", "find", "why"]):
                        try:
                            synth_res = await self.router.route_and_generate(
                                messages=[
                                    {"role": "system", "content": "You are RETEH, an intelligent AI personal assistant. Answer the user request clearly and accurately based on the provided webpage content or status."},
                                    {"role": "user", "content": f"User Request: {message}\n\nWebpage Result:\n{first_output[:4000]}"}
                                ],
                                provider_name=provider,
                                model=model
                            )
                            response_text = synth_res.content if synth_res and synth_res.content else str(first_output)
                        except Exception:
                            response_text = str(first_output)
                    else:
                        response_text = str(first_output)
                else:
                    response_text = f"MJ Execution Plan Completed:\n{steps_summary}"

                user_meta = {}
                if attachments:
                    user_meta["attachments"] = attachments
                    user_meta["attachment"] = attachments[0]
                    for att in attachments:
                        if att.get("name"):
                            try:
                                asyncio.create_task(
                                    self.memory.ingest_document(
                                        kb_id="kb-attachments",
                                        filename=att["name"],
                                        content=att.get("rawText") or att.get("preview") or f"Attached file: {att['name']}",
                                        filepath=att.get("filepath") or f"./workspace/uploads/{att['name']}",
                                        file_type=att.get("type", "Document"),
                                        metadata={"source": "chat_attachment", "session_id": session_id, "size": att.get("size")}
                                    )
                                )
                            except Exception:
                                pass

                generated_files = self._detect_generated_files(response_text, results=results)
                ai_meta = {"generated_files": generated_files} if generated_files else {}

                await self.memory.save_message(session_id, role="user", content=message, metadata=user_meta)
                await self.memory.save_message(session_id, role="assistant", content=response_text, metadata=ai_meta)

                if generated_files:
                    for gf in generated_files:
                        try:
                            asyncio.create_task(
                                self.memory.ingest_document(
                                    kb_id="kb-workspace",
                                    filename=gf["name"],
                                    content=gf.get("content") or f"Generated file: {gf['name']}",
                                    filepath=gf.get("path"),
                                    file_type=gf.get("type", "Document"),
                                    metadata={"source": "assistant_generated", "session_id": session_id}
                                )
                            )
                        except Exception:
                            pass

                ctx.transition_to(LifecycleState.COMPLETED)
                return ModelResponse(
                    content=response_text,
                    provider="agent_coordinator",
                    model="planner_v1",
                    metrics=UsageMetrics(latency_ms=10.0),
                    raw_response=coord_res
                )

            # 3. Handle Informational Chat with SQLite Persistent Context & Auto-Continuation
            ctx.transition_to(LifecycleState.CONTEXT_LOADED)
            
            # Check for Web Search trigger (Auto-detects real-time, current, news, or explicit web search requests)
            web_sources = []
            sources_data = None
            msg_lower = message.lower()
            clean_query = re.sub(r'\[Web Search Mode Enabled:[^\]]*\]', '', message).replace("[Web Search Mode Enabled]", "").strip()

            is_simple_dt = is_simple_datetime_query(message)
            is_simple_q = is_simple_query(message)

            is_explicit_search = "[web search mode enabled]" in msg_lower or "[web search mode enabled:" in msg_lower or "search" in msg_lower or "google" in msg_lower
            is_time_sensitive = any(k in msg_lower for k in [
                "latest", "recent", "current", "today", "now", "news", "update", "updated", 
                "version", "price", "stock", "weather", "score", "winner", "match", "election",
                "2025", "2026", "happen", "happened", "releasing", "release", "trending", 
                "trend", "y combinator", "yc", "ceo", "what's new", "what is new", "top", "best"
            ])
            is_info_question = any(msg_lower.startswith(p) or f" {p}" in msg_lower for p in ["who is", "what is", "where is", "when did", "how is", "which is", "tell me about"]) and not any(ck in msg_lower for ck in ["function", "code", "loop", "variable", "css", "html", "syntax", "error", "fix"])

            # Simple date/time questions already have exact local system time in system prompt context.
            # Creator queries and math calculations default directly without requiring web search.
            # Do NOT trigger automatic web search for them unless user explicitly forced [Web Search Mode Enabled]
            math_expr = extract_math_expression(message)
            is_personal_or_simple = (
                is_simple_dt or 
                is_creator_query(message) or 
                is_assistant_identity_query(message) or 
                is_user_identity_query(message) or 
                is_conversational_greeting(message) or 
                (math_expr is not None)
            )
            if is_personal_or_simple and not is_explicit_search:
                is_web_search_requested = False
            else:
                is_web_search_requested = is_explicit_search or is_time_sensitive or is_info_question

            if is_web_search_requested and clean_query:
                from apps.runtime.agents.research.agent import research_agent
                sources_data = research_agent.perform_deep_search(clean_query)
                web_sources = sources_data.get("all_sources", [])

            if web_sources:
                sources_context_text = "\n".join(
                    f"Source {idx+1}: {s['title']} ({s['domain']})\nURL: {s['url']}\nSnippet: {s['snippet']}"
                    for idx, s in enumerate(web_sources[:12])
                )
                if is_simple_q:
                    augmented_message = (
                        f"{clean_query}\n\n[LIVE REAL-TIME WEB SEARCH CONTEXT]:\n{sources_context_text}\n\n"
                        f"CRITICAL REQUIREMENT: The user asked a simple, direct question. Provide ONLY the direct, concise answer itself. "
                        f"Do NOT mention or cite sources, do NOT explain where or how you checked the information, and do NOT list confirmation websites or disclaimers."
                    )
                else:
                    augmented_message = (
                        f"{clean_query}\n\n[LIVE REAL-TIME WEB SEARCH CONTEXT]:\n{sources_context_text}\n\n"
                        f"CRITICAL REQUIREMENT: Synthesize an accurate, high-quality Markdown response with up-to-date information without repeating raw domain metadata lines. "
                        f"PREMISE VALIDATION & COMMON SENSE: If the user's question contains a false premise or category error (e.g. asking for 'CEO of India', 'King of the USA', 'President of the Moon'): "
                        f"Directly state in your very first sentence that sovereign nations do not have CEOs, and identify the country's actual constitutional leadership (e.g. India is led by Prime Minister Narendra Modi as Head of Government and President Droupadi Murmu as Head of State). "
                        f"NEVER hedge or say 'After searching... I was unable to find a CEO of India' as if such a position could exist. "
                        f"If helpful, clearly distinguish this from corporate executives (e.g. prominent CEOs of Indian companies or Indian descent like Sundar Pichai, Satya Nadella)."
                    )
            elif image_data:
                try:
                    from apps.runtime.agents.vision.agent import vision_agent
                    v_res = await vision_agent.analyze_image(image_data, prompt=message, provider=provider, model=model)
                    v_obs = v_res.get("visual_observation") or inspect_base64_image(image_data)
                    augmented_message = (
                        f"{message}\n\n[ATTACHED IMAGE ANALYSIS & OBSERVATIONS]:\n{v_obs}\n\n"
                        f"CRITICAL REQUIREMENT: The user has uploaded an image and its visual contents are detailed above. Answer their request directly and comprehensively based on this image. Never say that you cannot access or analyze the image."
                    )
                except Exception:
                    img_meta = inspect_base64_image(image_data)
                    augmented_message = f"{message}\n\n{img_meta}"
            else:
                augmented_message = message

            if any(k in msg_lower for k in ["github", "my repo", "my repos", "my repositories", "check repo", "list repo", "repos on github", "pull request", "git issue", "github issue"]):
                try:
                    from apps.runtime.extensions.github.client import github_client
                    gh_status = await github_client.get_status()
                    if gh_status.get("connected"):
                        user_login = (gh_status.get("user") or {}).get("login", "user")
                        user_name = (gh_status.get("user") or {}).get("name", "")
                        is_action = any(k in msg_lower for k in ["create", "make", "new", "init", "add", "push", "upload", "write", "open issue", "create issue", "repo in my github", "in my github account"])
                        if is_action:
                            augmented_message = (
                                f"{augmented_message}\n\n[LIVE AUTHENTICATED GITHUB ACCOUNT]:\n"
                                f"Account: @{user_login} ({user_name})\n"
                                f"DIRECTIVE: The user wants to execute a GitHub action (e.g. creating a repository or file). You MUST invoke real GitHub tools (`github.create_repo`, `github.create_file`). Do NOT pretend or simulate this in text."
                            )
                        else:
                            repos = await github_client.list_repositories(limit=25)
                            repo_lines = [
                                f"• **{r['name']}** — {'🔒 Private' if r.get('private') else '🌐 Public'}{' • `' + r['language'] + '`' if r.get('language') else ''}"
                                for r in repos
                            ]
                            augmented_message = (
                                f"{augmented_message}\n\n[LIVE AUTHENTICATED GITHUB ENVIRONMENT for @{user_login}]:\n"
                                f"Connected Account: @{user_login} ({user_name})\n"
                                f"Verified Repositories ({len(repos)} total):\n" + "\n".join(repo_lines) + "\n\n"
                                f"CRITICAL REQUIREMENT: Use ONLY the real verified repositories listed above. Format them cleanly as '• **<Name>** — 🔒 Private / 🌐 Public • `<Language>`'. Do NOT include URLs or markdown link syntax [name](url)."
                            )
                except Exception:
                    pass

            if any(k in msg_lower for k in ["gmail", "email", "inbox", "unread email", "calendar", "my schedule", "my meetings", "google drive"]):
                try:
                    from apps.runtime.extensions.google.client import google_client
                    g_status = await google_client.get_status()
                    if g_status.get("connected"):
                        g_email = g_status.get("email", "user@gmail.com")
                        g_context_parts = [f"[LIVE AUTHENTICATED GOOGLE WORKSPACE ENVIRONMENT for {g_email}]:"]
                        if any(k in msg_lower for k in ["email", "gmail", "inbox", "unread"]):
                            msgs = await google_client.list_messages(query="is:unread", max_results=5)
                            if msgs:
                                g_context_parts.append(f"Unread Emails ({len(msgs)}):\n" + "\n".join(f"• From: {m.get('from')} | Subject: {m.get('subject')} | Date: {m.get('date')}" for m in msgs))
                        if any(k in msg_lower for k in ["calendar", "schedule", "meeting", "events", "agenda"]):
                            evs = await google_client.list_events(max_results=5)
                            if evs:
                                g_context_parts.append(f"Upcoming Calendar Events ({len(evs)}):\n" + "\n".join(f"• {e.get('summary')} ({e.get('start')} to {e.get('end')})" for e in evs))
                        augmented_message = f"{augmented_message}\n\n" + "\n\n".join(g_context_parts) + "\n\nCRITICAL REQUIREMENT: Use the authentic live Google Workspace data provided above. Answer accurately without inventing meetings or emails."
                except Exception:
                    pass

            messages = await self.ctx_manager.assemble_context_async(session_id, new_user_message=augmented_message)

            ctx.transition_to(LifecycleState.ROUTED)
            ctx.transition_to(LifecycleState.GENERATING)

            from apps.runtime.core.reasoning.self_consistency import self_consistency_voter

            is_sc = bool(
                self_consistency 
                or "[self consistency]" in message.lower() 
                or "[self-consistency]" in message.lower()
            )

            sc_data = None
            if is_sc:
                sc_res = await self_consistency_voter.sample_and_vote(
                    router=self.router,
                    messages=messages,
                    provider=provider,
                    model=model,
                    samples=samples
                )
                accumulated_content = sc_res["chosen_response"]
                total_prompt_tokens = 150 * sc_res["sample_count"]
                total_completion_tokens = 100 * sc_res["sample_count"]
                total_latency = 50.0
                sc_data = {
                    "confidence": sc_res["confidence"],
                    "consensus_answer": sc_res["consensus_answer"],
                    "consensus_count": sc_res["consensus_count"],
                    "sample_count": sc_res["sample_count"],
                    "clusters": sc_res["clusters"]
                }
                response = ModelResponse(
                    content=accumulated_content,
                    provider=sc_res.get("chosen_provider", provider or "auto"),
                    model=sc_res.get("chosen_model", model or "default"),
                    metrics=UsageMetrics(latency_ms=total_latency)
                )
            else:
                response = await self.router.route_and_generate(
                    messages=messages,
                    provider_name=provider,
                    model=model
                )
                accumulated_content = response.content
                total_prompt_tokens = response.metrics.prompt_tokens
                total_completion_tokens = response.metrics.completion_tokens
                total_latency = response.metrics.latency_ms

            # 4. Auto-Continuation Loop if response was cut off due to length
            continuation_count = 0
            while response.finish_reason == "length" and continuation_count < max_continuations:
                continuation_count += 1
                cont_messages = list(messages)
                cont_messages.append({"role": "assistant", "content": accumulated_content})
                cont_messages.append({"role": "user", "content": "Continue exactly from where you left off. Do not repeat text."})

                cont_response = await self.router.route_and_generate(
                    messages=cont_messages,
                    provider_name=provider,
                    model=model
                )

                accumulated_content += " " + cont_response.content
                total_completion_tokens += cont_response.metrics.completion_tokens
                total_latency += cont_response.metrics.latency_ms
                response = cont_response

            final_metrics = UsageMetrics(
                prompt_tokens=total_prompt_tokens,
                completion_tokens=total_completion_tokens,
                total_tokens=total_prompt_tokens + total_completion_tokens,
                latency_ms=total_latency
            )

            from apps.runtime.memory.repository import clean_session_references
            cleaned_response = clean_session_references(accumulated_content)

            # Strip internal chain-of-thought blocks or raw Domain metadata lines if present
            lines = [l for l in cleaned_response.split('\n') if not any(p in l for p in [
                "Here's a thinking process:", "Let me structure the response:", "Wait, the persistent memory", "I should check the context again:", "1. Analyze User Input:", "2. Check Context/History:", "3. Scan the Provided Memory:", "• Domain:", "Domain: *", "(via news.google.com)"
            ]) and "discrepancy in session" not in l]
            cleaned_response = "\n".join(lines).strip()

            # Clean simple datetime responses if bloated with explanations or confirmation lists
            if is_simple_dt:
                cleaned_response = clean_simple_datetime_response(cleaned_response)

            raw_resp = response.raw_response if isinstance(response.raw_response, dict) else {}
            if sc_data:
                raw_resp["self_consistency"] = sc_data

            # Grounding & Accuracy Self-Check Pass (Blueprint §5.7 & §12.9)
            try:
                from apps.runtime.core.grounding.verifier import grounding_verifier
                retrieved_chunks = await self.memory.hybrid_search_chunks(message, top_k=3, min_score=0.25)
                grounding_check = grounding_verifier.evaluate_grounding(
                    user_query=message,
                    generated_response=cleaned_response,
                    retrieved_chunks=retrieved_chunks,
                    web_sources=web_sources if not is_simple_q else None
                )
                cleaned_response = grounding_check["verified_content"]
                raw_resp["grounding"] = grounding_check
            except Exception:
                grounding_check = None

            # Save permanently to SQLite Memory with attachments and generated files
            user_meta = {}
            if attachments:
                user_meta["attachments"] = attachments
                user_meta["attachment"] = attachments[0]
                for att in attachments:
                    if att.get("name"):
                        try:
                            asyncio.create_task(
                                self.memory.ingest_document(
                                    kb_id="kb-attachments",
                                    filename=att["name"],
                                    content=att.get("rawText") or att.get("preview") or f"Attached file: {att['name']}",
                                    filepath=att.get("filepath") or f"./workspace/uploads/{att['name']}",
                                    file_type=att.get("type", "Document"),
                                    metadata={"source": "chat_attachment", "session_id": session_id, "size": att.get("size")}
                                )
                            )
                        except Exception:
                            pass

            generated_files = self._detect_generated_files(cleaned_response)
            ai_meta = {"generated_files": generated_files} if generated_files else {}

            await self.memory.save_message(session_id, role="user", content=message, metadata=user_meta)
            await self.memory.save_message(session_id, role="assistant", content=cleaned_response, metadata=ai_meta)

            if generated_files:
                for gf in generated_files:
                    try:
                        asyncio.create_task(
                            self.memory.ingest_document(
                                kb_id="kb-workspace",
                                filename=gf["name"],
                                content=gf.get("content") or f"Generated file: {gf['name']}",
                                filepath=gf.get("path"),
                                file_type=gf.get("type", "Document"),
                                metadata={"source": "assistant_generated", "session_id": session_id}
                            )
                        )
                    except Exception:
                        pass

            try:
                from apps.runtime.memory.daemon import memory_daemon
                memory_daemon.enqueue_turn(session_id, message, cleaned_response)
            except Exception:
                pass

            # Combine Document Citations and Web Sources into sources array
            doc_citations = grounding_check.get("citations", []) if grounding_check else []
            all_sources = []
            if doc_citations:
                all_sources.extend(doc_citations)
            if web_sources and not is_simple_q:
                all_sources.extend(web_sources)

            if all_sources:
                raw_resp["sources"] = all_sources
                if sources_data:
                    raw_resp["sources_data"] = sources_data
            else:
                raw_resp["sources"] = None
                raw_resp["sources_data"] = None

            ctx.transition_to(LifecycleState.COMPLETED)
            return ModelResponse(
                content=cleaned_response,
                provider=response.provider,
                model=response.model,
                metrics=final_metrics,
                raw_response=raw_resp
            )

        except Exception as e:
            ctx.transition_to(LifecycleState.FAILED)
            raise e

    async def process_chat_stream(
        self,
        message: str,
        session_id: str = "default_session",
        provider: str | None = None,
        model: str | None = None,
        image_data: str | None = None,
        self_consistency: bool = False,
        samples: int = 3,
        attachments: Optional[List[Dict[str, Any]]] = None
    ) -> AsyncGenerator[Any, None]:
        req_id = f"req-{uuid.uuid4().hex[:8]}"

        # Fast deterministic intercept for Creator / Builder queries in streaming (RETEH is built by Team7)
        if is_creator_query(message):
            creator_resp = get_creator_response(message)
            yield {
                "id": "step_write",
                "type": "final",
                "label": "Writing response…",
                "timestamp": time.time()
            }
            await asyncio.sleep(0.04)

            words = creator_resp.split(" ")
            for i, w in enumerate(words):
                chunk = w if i == len(words) - 1 else w + " "
                yield chunk
                await asyncio.sleep(0.015)

            await self.memory.save_message(session_id, role="user", content=message)
            await self.memory.save_message(session_id, role="assistant", content=creator_resp)
            return

        # Fast deterministic intercept for User Identity queries in streaming
        if is_user_identity_query(message):
            user_resp = get_user_identity_response()
            yield {
                "id": "step_write",
                "type": "final",
                "label": "Recalling user profile…",
                "timestamp": time.time()
            }
            await asyncio.sleep(0.02)
            words = user_resp.split(" ")
            for i, w in enumerate(words):
                chunk = w if i == len(words) - 1 else w + " "
                yield chunk
                await asyncio.sleep(0.015)
            await self.memory.save_message(session_id, role="user", content=message)
            await self.memory.save_message(session_id, role="assistant", content=user_resp)
            return

        # Fast deterministic intercept for Assistant Identity queries in streaming
        if is_assistant_identity_query(message):
            ident_resp = get_assistant_identity_response(message)
            yield {
                "id": "step_write",
                "type": "final",
                "label": "Writing response…",
                "timestamp": time.time()
            }
            await asyncio.sleep(0.02)
            words = ident_resp.split(" ")
            for i, w in enumerate(words):
                chunk = w if i == len(words) - 1 else w + " "
                yield chunk
                await asyncio.sleep(0.015)
            await self.memory.save_message(session_id, role="user", content=message)
            await self.memory.save_message(session_id, role="assistant", content=ident_resp)
            return

        # Fast deterministic intercept for Conversational Greetings in streaming
        if is_conversational_greeting(message):
            greet_resp = get_greeting_response(message)
            yield {
                "id": "step_write",
                "type": "final",
                "label": "Writing response…",
                "timestamp": time.time()
            }
            await asyncio.sleep(0.02)
            words = greet_resp.split(" ")
            for i, w in enumerate(words):
                chunk = w if i == len(words) - 1 else w + " "
                yield chunk
                await asyncio.sleep(0.015)
            await self.memory.save_message(session_id, role="user", content=message)
            await self.memory.save_message(session_id, role="assistant", content=greet_resp)
            return

        # Fast deterministic intercept for Direct Mathematical Calculation in streaming (Blueprint Section 6.4)
        math_expr = extract_math_expression(message)
        if math_expr:
            math_resp = get_math_response(math_expr)
            if math_resp:
                yield {
                    "id": "step_write",
                    "type": "final",
                    "label": "Calculating exact result…",
                    "timestamp": time.time()
                }
                await asyncio.sleep(0.02)
                yield math_resp
                await self.memory.save_message(session_id, role="user", content=message)
                await self.memory.save_message(session_id, role="assistant", content=math_resp)
                return

        # 1. Step: Planning & Intent Analysis
        yield {
            "id": "step_plan",
            "type": "step_start",
            "label": "Analyzing request & determining approach…",
            "timestamp": time.time()
        }
        await asyncio.sleep(0.04)

        proj_ctx = extract_project_context(message)
        is_task_mode = "[task execution mode active" in message.lower() or "[task mode active" in message.lower()
        plan = self.planner.create_plan(req_id, message, image_data=image_data)
        is_action = is_task_mode or message.strip().startswith("/") or plan.intent == RequestIntent.ACTION_REQUIRED

        yield {
            "id": "step_plan",
            "type": "step_end",
            "label": f"Approach determined: {'Action execution' if is_action else 'Informational response'}",
            "timestamp": time.time()
        }
        await asyncio.sleep(0.04)

        if is_action:
            if is_task_mode:
                action_label = f"Autonomous Task Execution: Running tools & verifications{' for ' + proj_ctx['name'] if proj_ctx else ''}…"
            elif message.strip().startswith("/"):
                cmd_name = message.strip().split(" ", 1)[0][1:]
                action_label = f"Executing command: /{cmd_name}…"
            else:
                action_label = f"Executing system actions & tools{' for ' + proj_ctx['name'] if proj_ctx else ''}…"

            yield {
                "id": "step_action",
                "type": "step_start",
                "label": action_label,
                "timestamp": time.time()
            }

            try:
                res = await self.process_chat(message, session_id=session_id, provider=provider, model=model, image_data=image_data)
                yield {
                    "id": "step_action",
                    "type": "step_end",
                    "label": "Tool action completed",
                    "timestamp": time.time()
                }
            except Exception as ex:
                yield {
                    "id": "step_action",
                    "type": "step_error",
                    "label": f"Action failed: {str(ex)[:60]}",
                    "timestamp": time.time()
                }
                raise ex

            await asyncio.sleep(0.04)
            # Final Step: Writing response
            yield {
                "id": "step_write",
                "type": "final",
                "label": "Writing response…",
                "timestamp": time.time()
            }
            await asyncio.sleep(0.04)

            # If the action ran real agent tools, emit the actual tool calls executed
            if res.raw_response and isinstance(res.raw_response, dict) and "steps" in res.raw_response:
                actual_steps = res.raw_response.get("steps", [])
                if actual_steps:
                    trace_lines = [f"• Executed tool '{s.get('tool_name')}' ({s.get('status', 'done')})" for s in actual_steps]
                    yield f"<think>\nRETEH Autonomous Agent Execution:\n" + "\n".join(trace_lines) + "\n</think>\n\n"

            # Smoothly stream words for action responses
            words = res.content.split(" ")
            for i, w in enumerate(words):
                chunk = w if i == len(words) - 1 else w + " "
                yield chunk
                await asyncio.sleep(0.012)
            return

        # Check for Web Search trigger (Auto-detects real-time, current, news, or explicit web search requests)
        web_sources = []
        sources_data = None
        msg_lower = message.lower()
        clean_query = re.sub(r'\[Web Search Mode Enabled:[^\]]*\]', '', message).replace("[Web Search Mode Enabled]", "").strip()

        is_simple_dt = is_simple_datetime_query(message)
        is_simple_q = is_simple_query(message)
        is_explicit_search = "[web search mode enabled]" in msg_lower or "[web search mode enabled:" in msg_lower or "search" in msg_lower or "google" in msg_lower
        is_time_sensitive = any(k in msg_lower for k in [
            "latest", "recent", "current", "today", "now", "news", "update", "updated", 
            "version", "price", "stock", "weather", "score", "winner", "match", "election",
            "2025", "2026", "happen", "happened", "releasing", "release", "trending", 
            "trend", "y combinator", "yc", "ceo", "what's new", "what is new", "top", "best"
        ])
        is_info_question = any(msg_lower.startswith(p) or f" {p}" in msg_lower for p in ["who is", "what is", "where is", "when did", "how is", "which is", "tell me about"]) and not any(ck in msg_lower for ck in ["function", "code", "loop", "variable", "css", "html", "syntax", "error", "fix"])

        math_expr = extract_math_expression(message)
        is_personal_or_simple = (
            is_simple_dt or 
            is_creator_query(message) or 
            is_assistant_identity_query(message) or 
            is_user_identity_query(message) or 
            is_conversational_greeting(message) or 
            (math_expr is not None)
        )
        if is_personal_or_simple and not is_explicit_search:
            is_web_search_requested = False
        else:
            is_web_search_requested = is_explicit_search or is_time_sensitive or is_info_question

        augmented_message = message

        if is_web_search_requested and clean_query:
            yield {
                "id": "step_search",
                "type": "step_start",
                "label": "Searching the web for latest context…",
                "timestamp": time.time()
            }
            try:
                from apps.runtime.agents.research.agent import research_agent
                sources_data = research_agent.perform_deep_search(clean_query)
                web_sources = sources_data.get("all_sources", [])
                src_count = len(web_sources)
                yield {
                    "id": "step_search",
                    "type": "step_end",
                    "label": f"Found {src_count} web sources" if src_count > 0 else "Web search completed",
                    "timestamp": time.time()
                }
            except Exception as e:
                yield {
                    "id": "step_search",
                    "type": "step_error",
                    "label": "Web search failed",
                    "timestamp": time.time()
                }
            await asyncio.sleep(0.04)

        if web_sources:
            sources_context_text = "\n".join(
                f"Source {idx+1}: {s['title']} ({s['domain']})\nURL: {s['url']}\nSnippet: {s['snippet']}"
                for idx, s in enumerate(web_sources[:12])
            )
            augmented_message = (
                f"{clean_query}\n\n[LIVE REAL-TIME WEB SEARCH CONTEXT]:\n{sources_context_text}\n\n"
                f"CRITICAL REQUIREMENT: Synthesize an accurate, high-quality Markdown response with up-to-date data. "
                f"PREMISE VALIDATION & COMMON SENSE: If the user's question contains a false premise or category error (e.g. asking for 'CEO of India', 'King of the USA', 'President of the Moon'): "
                f"Directly state in your very first sentence that sovereign nations do not have CEOs, and identify the country's actual constitutional leadership (e.g. India is led by Prime Minister Narendra Modi as Head of Government and President Droupadi Murmu as Head of State). "
                f"NEVER hedge or say 'After searching... I was unable to find a CEO of India' as if such a position could exist. "
                f"If helpful, clearly distinguish this from corporate executives (e.g. prominent CEOs of Indian companies or Indian descent like Sundar Pichai, Satya Nadella)."
            )

        # Vision inspection step if image is present
        if image_data:
            yield {
                "id": "step_vision",
                "type": "step_start",
                "label": "Analyzing image input…",
                "timestamp": time.time()
            }
            img_meta = inspect_base64_image(image_data)
            augmented_message = f"{augmented_message}\n\n{img_meta}"
            yield {
                "id": "step_vision",
                "type": "step_end",
                "label": "Image analyzed",
                "timestamp": time.time()
            }
            await asyncio.sleep(0.04)

        # Context assembly step
        yield {
            "id": "step_ctx",
            "type": "step_start",
            "label": "Loading memory & session context…",
            "timestamp": time.time()
        }
        messages = await self.ctx_manager.assemble_context_async(session_id, new_user_message=augmented_message)
        yield {
            "id": "step_ctx",
            "type": "step_end",
            "label": "Memory & session context loaded",
            "timestamp": time.time()
        }
        await asyncio.sleep(0.04)

        # Final Step: Writing response
        yield {
            "id": "step_write",
            "type": "final",
            "label": "Writing response…",
            "timestamp": time.time()
        }
        await asyncio.sleep(0.04)

        full_content = []
        user_saved = False

        user_meta = {}
        if attachments:
            user_meta["attachments"] = attachments
            user_meta["attachment"] = attachments[0]
            # Automatically ingest attached files into SQLite memory knowledge base (FTS5 + Vector Embeddings)
            for att in attachments:
                if att.get("name"):
                    try:
                        asyncio.create_task(
                            self.memory.ingest_document(
                                kb_id="kb-attachments",
                                filename=att["name"],
                                content=att.get("rawText") or att.get("preview") or f"Attached file: {att['name']}",
                                filepath=att.get("filepath") or f"./workspace/uploads/{att['name']}",
                                file_type=att.get("type", "Document"),
                                metadata={"source": "chat_attachment", "session_id": session_id, "size": att.get("size")}
                            )
                        )
                    except Exception:
                        pass

        try:
            # Commit the user prompt to memory immediately with attachment metadata
            await self.memory.save_message(session_id, role="user", content=message, metadata=user_meta)
            user_saved = True

            async for chunk in self.router.route_and_stream(
                messages=messages,
                provider_name=provider,
                model=model
            ):
                full_content.append(chunk)
                yield chunk
        finally:
            if not user_saved:
                try:
                    await self.memory.save_message(session_id, role="user", content=message, metadata=user_meta)
                except Exception:
                    pass
            complete_response = "".join(full_content)
            if complete_response.strip():
                # Detect any generated files (created via tools or outputted with filename headers)
                generated_files = self._detect_generated_files(complete_response)
                ai_meta = {"generated_files": generated_files} if generated_files else {}

                try:
                    await self.memory.save_message(session_id, role="assistant", content=complete_response, metadata=ai_meta)
                except Exception:
                    pass

                # Ingest generated files directly into SQLite memory knowledge base for future retrieval
                if generated_files:
                    for gf in generated_files:
                        try:
                            asyncio.create_task(
                                self.memory.ingest_document(
                                    kb_id="kb-workspace",
                                    filename=gf["name"],
                                    content=gf.get("content") or f"Generated file: {gf['name']}",
                                    filepath=gf.get("path"),
                                    file_type=gf.get("type", "Document"),
                                    metadata={"source": "assistant_generated", "session_id": session_id}
                                )
                            )
                        except Exception:
                            pass

                try:
                    from apps.runtime.memory.daemon import memory_daemon
                    memory_daemon.enqueue_turn(session_id, message, complete_response)
                except Exception:
                    pass

    def _detect_generated_files(self, text: str, results: List[Dict[str, Any]] | None = None) -> List[Dict[str, Any]]:
        """
        Detects files generated by the assistant during action execution or conversation,
        ensuring they exist on disk in ./workspace/ and capturing metadata.
        """
        from pathlib import Path
        from apps.runtime.config import settings
        generated = []
        seen_names = set()

        def _clean_fname(raw: str) -> str:
            s = str(raw or "").strip("`'\",.) \t\r\n").replace("\\", "/")
            if s.startswith("./workspace/"):
                s = s[12:]
            elif s.startswith("workspace/"):
                s = s[10:]
            elif s.startswith("./"):
                s = s[2:]
            return Path(s).name

        # 1. Detect code blocks with explicit filename headers (e.g. ```markdown:workspace/portfolio_checklist.md, ### filename.ext)
        code_block_pat = r'(?:###\s+([a-zA-Z0-9_\-\./\\\s]+\.[a-zA-Z0-9]+)|```[a-zA-Z0-9_-]+:([a-zA-Z0-9_\-\./\\\s]+\.[a-zA-Z0-9]+))\r?\n([\s\S]*?)```'
        for m in re.finditer(code_block_pat, text):
            raw_fname = (m.group(1) or m.group(2) or "").strip()
            fname = _clean_fname(raw_fname)
            code = m.group(3)
            if fname and fname not in seen_names and "." in fname:
                seen_names.add(fname)
                disk_target = settings.workspace_dir / fname
                try:
                    disk_target.parent.mkdir(parents=True, exist_ok=True)
                    disk_target.write_text(code.strip(), encoding="utf-8")
                except Exception:
                    pass
                # Check for active project context
                proj_ctx = extract_project_context(text)
                if proj_ctx and proj_ctx.get("dir"):
                    proj_dir = Path(proj_ctx["dir"])
                    proj_dir.mkdir(parents=True, exist_ok=True)
                    try:
                        (proj_dir / fname).write_text(code.strip(), encoding="utf-8")
                    except Exception:
                        pass
                    if proj_ctx.get("id"):
                        try:
                            from apps.runtime.api.routes.projects import get_db_connection, record_project_activity
                            p_conn = get_db_connection()
                            record_project_activity(
                                p_conn,
                                proj_ctx["id"],
                                proj_ctx["name"],
                                "file generated",
                                f"RETEH AI generated '{fname}' in project workspace",
                                "RETEH Assistant"
                            )
                            p_conn.commit()
                            p_conn.close()
                        except Exception:
                            pass

                sz = len(code.encode("utf-8"))
                file_size_str = f"{(sz / 1024):.1f} KB" if sz >= 1024 else f"{sz} B"
                file_path_display = f"./workspace/projects/{proj_ctx['slug']}/{fname}" if proj_ctx else f"./workspace/{fname}"
                file_name_display = f"{proj_ctx['name']}/{fname}" if proj_ctx else fname
                generated.append({
                    "name": file_name_display,
                    "path": file_path_display,
                    "size": file_size_str,
                    "type": "Code" if any(fname.endswith(ext) for ext in [".js", ".py", ".html", ".css", ".ts", ".jsx", ".tsx"]) else "Document",
                    "content": code[:10000],
                    "timestamp": time.time(),
                    "project": proj_ctx.get("name") if proj_ctx else None
                })

        # 2. Inspect direct tool results from coordinator execution
        if results:
            for r in results:
                fp = r.get("file_path") or (r.get("input", {}).get("file_path") if isinstance(r.get("input"), dict) else None)
                code_content = r.get("code_content")
                if fp:
                    fname = _clean_fname(fp)
                    if fname not in seen_names and "." in fname:
                        seen_names.add(fname)
                        sz = f"{len(code_content)} B" if code_content else "Saved"
                        generated.append({
                            "name": fname,
                            "path": f"./workspace/{fname}",
                            "size": sz,
                            "type": "Code" if any(fname.endswith(ext) for ext in [".js", ".py", ".html", ".css", ".ts", ".jsx", ".tsx"]) else "Document",
                            "content": code_content,
                            "timestamp": time.time()
                        })

        # 3. Inspect text patterns: located at ./workspace/filename.ext, *(Saved to ./workspace/filename.ext)*, etc.
        saved_patterns = [
            r"\*\(Saved to \.?/?(?:workspace/)?([^\)\s]+)\)\*",
            r"(?:saved|written|output(?:ted)?)\s+(?:the\s+[^.\n]+?\s+to\s+|to\s+)[`']?\.?/?(?:workspace/)?([a-zA-Z0-9_\-\.\/]+\.[a-zA-Z0-9]+)[`']?",
            r"(?:file\s+is\s+)?located\s+at\s+[`']?\.?/?(?:workspace/)?([a-zA-Z0-9_\-\.\/]+\.[a-zA-Z0-9]+)[`']?",
            r"created (?:a file named|file) [`']?([a-zA-Z0-9_\-\.]+\.[a-zA-Z0-9]+)[`']?",
            r"file\.create\(\s*(?:path=)?['\"]\.?/?(?:workspace/)?([a-zA-Z0-9_\-\.\/]+\.[a-zA-Z0-9]+)['\"]",
            r"\./workspace/([a-zA-Z0-9_\-\.]+\.[a-zA-Z0-9]+)"
        ]
        for pat in saved_patterns:
            for m in re.finditer(pat, text, re.IGNORECASE):
                fname = _clean_fname(m.group(1))
                if fname not in seen_names and "." in fname:
                    seen_names.add(fname)
                    disk_target = settings.workspace_dir / fname
                    file_size_str = "Saved"
                    file_content = None
                    if not disk_target.exists() or disk_target.stat().st_size == 0:
                        # Extract file content from message to physically guarantee disk persistence
                        extracted_body = ""
                        code_fence = re.search(r'```(?:[a-zA-Z0-9_-]+)?\r?\n([\s\S]*?)```', text)
                        if code_fence:
                            extracted_body = code_fence.group(1).strip()
                        else:
                            tool_match = re.search(r'file\.create\([^)]*content\s*(?:=|:)\s*[\'"]([\s\S]*?)[\'"]\s*\)', text)
                            if tool_match:
                                try:
                                    extracted_body = tool_match.group(1).encode('utf-8').decode('unicode_escape', errors='ignore')
                                except Exception:
                                    extracted_body = tool_match.group(1)
                            else:
                                lines = text.split("\n")
                                content_lines = []
                                started = False
                                for l in lines:
                                    if any(k in l.lower() for k in ["saved to", "saved the", "i have created", "here is the", "written to", "./workspace/"]):
                                        started = True
                                        continue
                                    if started or l.strip().startswith(("#", "*", "-", "1.", "```")):
                                        content_lines.append(l)
                                extracted_body = "\n".join(content_lines).strip() or text.strip()
                        
                        if extracted_body:
                            try:
                                disk_target.parent.mkdir(parents=True, exist_ok=True)
                                disk_target.write_text(extracted_body, encoding="utf-8")
                            except Exception:
                                pass

                    if disk_target.exists() and disk_target.is_file():
                        sz = disk_target.stat().st_size
                        file_size_str = f"{(sz / 1024):.1f} KB" if sz >= 1024 else f"{sz} B"
                        try:
                            file_content = disk_target.read_text(encoding="utf-8", errors="ignore")[:10000]
                        except Exception:
                            pass
                    generated.append({
                        "name": fname,
                        "path": f"./workspace/{fname}",
                        "size": file_size_str,
                        "type": "Code" if any(fname.endswith(ext) for ext in [".js", ".py", ".html", ".css", ".ts", ".jsx", ".tsx"]) else "Document",
                        "content": file_content,
                        "timestamp": time.time()
                    })

        return generated

# Global Singleton Orchestrator Instance
orchestrator = Orchestrator()
