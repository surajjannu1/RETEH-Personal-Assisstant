import uuid
import re
from typing import AsyncGenerator, Dict, Any
from apps.runtime.core.orchestrator.lifecycle import RequestContext, LifecycleState
from apps.runtime.core.context.context_manager import context_manager, ContextManager
from apps.runtime.models.router import model_router, ModelRouter
from apps.runtime.models.usage import ModelResponse, UsageMetrics
from apps.runtime.core.planner.planner import planner, Planner
from apps.runtime.core.planner.task import RequestIntent
from apps.runtime.agents.coordinator.agent import coordinator_agent, CoordinatorAgent
from apps.runtime.memory.repository import memory_repository, MemoryRepository
from apps.runtime.core.orchestrator.agent_loop import agent_loop, AgentLoop, AgentLoopResult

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

def is_simple_query(message: str) -> bool:
    """Detect if the query is a simple, direct question (date/time, greetings, basic identity, quick facts) where web search sources/explanations should be omitted."""
    if is_simple_datetime_query(message):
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
        max_continuations: int = 3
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
                    elif not subcmd or subcmd in ["repos", "repositories", "list"]:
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

                coord_res = await self.coordinator.execute_plan(
                    session_id,
                    plan,
                    context={"image_data": image_data}
                )

                results = coord_res.get("results", [])
                def format_step_out(out):
                    if out is None:
                        return ""
                    s = str(out)
                    return f" -> {s[:300]}..." if len(s) > 300 else f" -> {s}"

                steps_summary = "\n".join(
                    f"• {r['description']}: {r['status'].upper()}{format_step_out(r.get('output'))}"
                    for r in results
                )

                # If single action produced rich text output (e.g. browser navigation or vision analysis), present it cleanly
                first_output = next((r.get("output") for r in results if r.get("output")), None)
                if any(r.get("agent") in ["browser", "vision"] for r in results) and first_output:
                    # If browser navigation was requested alongside a conversational question, synthesize a clean answer
                    if any(r.get("agent") == "browser" for r in results) and any(k in message.lower() for k in ["tell me", "what is", "explain", "summarize", "describe", "find", "why"]):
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

                await self.memory.save_message(session_id, role="user", content=message)
                await self.memory.save_message(session_id, role="assistant", content=response_text)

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
            # Do NOT trigger automatic web search for them unless user explicitly forced [Web Search Mode Enabled]
            if is_simple_dt and not is_explicit_search:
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
                    augmented_message = f"{clean_query}\n\n[LIVE REAL-TIME WEB SEARCH CONTEXT]:\n{sources_context_text}\n\nCRITICAL REQUIREMENT: Use the live real-time web search context above to answer the user's prompt with the MOST UP-TO-DATE and RECENT data. Do NOT use outdated training data. Provide a clean, natural Markdown response without repeating raw domain metadata lines."
            elif image_data:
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

            # Save permanently to SQLite Memory
            await self.memory.save_message(session_id, role="user", content=message)
            await self.memory.save_message(session_id, role="assistant", content=cleaned_response)

            raw_resp = response.raw_response if isinstance(response.raw_response, dict) else {}
            # For simple questions, do not show websearches (sources pills/drawer) in UI even if live websearch was performed
            if web_sources and not is_simple_q:
                raw_resp["sources"] = web_sources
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
        model: str | None = None
    ) -> AsyncGenerator[str, None]:
        req_id = f"req-{uuid.uuid4().hex[:8]}"
        plan = self.planner.create_plan(req_id, message)

        if plan.intent == RequestIntent.ACTION_REQUIRED:
            res = await self.process_chat(message, session_id=session_id, provider=provider, model=model)
            yield res.content
            return

        messages = await self.ctx_manager.assemble_context_async(session_id, new_user_message=message)
        full_content = []
        async for chunk in self.router.route_and_stream(
            messages=messages,
            provider_name=provider,
            model=model
        ):
            full_content.append(chunk)
            yield chunk

        complete_response = "".join(full_content)
        await self.memory.save_message(session_id, role="user", content=message)
        await self.memory.save_message(session_id, role="assistant", content=complete_response)

# Global Singleton Orchestrator Instance
orchestrator = Orchestrator()
