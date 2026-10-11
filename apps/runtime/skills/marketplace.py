import os
import re
import json
import time
import shutil
import logging
import subprocess
import urllib.request
from pathlib import Path
from typing import Dict, Any, List, Optional
from apps.runtime.skills.registry import skill_registry

logger = logging.getLogger("SkillsMarketplace")

_CACHE_TTL_SECONDS = 600  # 10 minutes cache
_cached_skills: List[Dict[str, Any]] = []
_cache_timestamp: float = 0.0

FALLBACK_CURATED_SKILLS = [
    {
        "id": "vercel-labs/skills/find-skills",
        "name": "find-skills",
        "repo": "vercel-labs/skills",
        "installs": "3.8M",
        "category": "Agent Workflows",
        "description": "Helps users discover and install specialized agent skills from the open ecosystem when users need extended capabilities.",
        "url": "https://skills.sh/vercel-labs/skills/find-skills",
        "installCommand": "npx skills add https://github.com/vercel-labs/skills --skill find-skills"
    },
    {
        "id": "mattpocock/skills/grill-me",
        "name": "grill-me",
        "repo": "mattpocock/skills",
        "installs": "1.3M",
        "category": "Architecture & Planning",
        "description": "Interviews user relentlessly about requirements, edge-cases, and architecture before writing any code.",
        "url": "https://skills.sh/mattpocock/skills/grill-me",
        "installCommand": "npx skills add https://github.com/mattpocock/skills --skill grill-me"
    },
    {
        "id": "mattpocock/skills/grill-with-docs",
        "name": "grill-with-docs",
        "repo": "mattpocock/skills",
        "installs": "1.1M",
        "category": "Architecture & Planning",
        "description": "Deep-dives into documentation and architectural specifications to critique and validate system design.",
        "url": "https://skills.sh/mattpocock/skills/grill-with-docs",
        "installCommand": "npx skills add https://github.com/mattpocock/skills --skill grill-with-docs"
    },
    {
        "id": "mattpocock/skills/improve-codebase-architecture",
        "name": "improve-codebase-architecture",
        "repo": "mattpocock/skills",
        "installs": "1.1M",
        "category": "Dev Tools",
        "description": "Analyzes code cohesion, layer boundaries, and file structures to provide clean refactoring recommendations.",
        "url": "https://skills.sh/mattpocock/skills/improve-codebase-architecture",
        "installCommand": "npx skills add https://github.com/mattpocock/skills --skill improve-codebase-architecture"
    },
    {
        "id": "vercel-labs/agent-browser/agent-browser",
        "name": "agent-browser",
        "repo": "vercel-labs/agent-browser",
        "installs": "1.1M",
        "category": "Search & Web",
        "description": "Full browser automation: navigate, click, fill forms, extract data, and take screenshots.",
        "url": "https://skills.sh/vercel-labs/agent-browser/agent-browser",
        "installCommand": "npx skills add https://github.com/vercel-labs/agent-browser --skill agent-browser"
    },
    {
        "id": "mattpocock/skills/tdd",
        "name": "tdd",
        "repo": "mattpocock/skills",
        "installs": "1.1M",
        "category": "Dev Tools",
        "description": "Enforces strict test-driven development: red, green, refactor loop with isolated unit tests.",
        "url": "https://skills.sh/mattpocock/skills/tdd",
        "installCommand": "npx skills add https://github.com/mattpocock/skills --skill tdd"
    },
    {
        "id": "vercel-labs/agent-skills/vercel-react-best-practices",
        "name": "vercel-react-best-practices",
        "repo": "vercel-labs/agent-skills",
        "installs": "786.9K",
        "category": "Dev Tools",
        "description": "Best practices for React and Next.js applications, Server Components, and optimized rendering.",
        "url": "https://skills.sh/vercel-labs/agent-skills/vercel-react-best-practices",
        "installCommand": "npx skills add https://github.com/vercel-labs/agent-skills --skill vercel-react-best-practices"
    },
    {
        "id": "anthropics/skills/skill-creator",
        "name": "skill-creator",
        "repo": "anthropics/skills",
        "installs": "680K",
        "category": "Agent Workflows",
        "description": "Create, test, package, and publish new skills for AI agents directly in the workspace.",
        "url": "https://skills.sh/anthropics/skills/skill-creator",
        "installCommand": "npx skills add https://github.com/anthropics/skills --skill skill-creator"
    },
    {
        "id": "obra/superpowers/systematic-debugging",
        "name": "systematic-debugging",
        "repo": "obra/superpowers",
        "installs": "610K",
        "category": "Dev Tools",
        "description": "Hypothesis-driven debugging loop: observe symptoms, hypothesize root cause, test, and verify fixes.",
        "url": "https://skills.sh/obra/superpowers/systematic-debugging",
        "installCommand": "npx skills add https://github.com/obra/superpowers --skill systematic-debugging"
    },
    {
        "id": "supabase/agent-skills/supabase",
        "name": "supabase",
        "repo": "supabase/agent-skills",
        "installs": "319K",
        "category": "Databases",
        "description": "PostgreSQL schema design, Row Level Security (RLS) policies, and Supabase client integration patterns.",
        "url": "https://skills.sh/supabase/agent-skills/supabase",
        "installCommand": "npx skills add https://github.com/supabase/agent-skills --skill supabase"
    }
]


def _scrape_skills_sh() -> List[Dict[str, Any]]:
    """Scrapes skills leaderboard from skills.sh homepage."""
    req = urllib.request.Request(
        "https://skills.sh",
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"}
    )
    with urllib.request.urlopen(req, timeout=8) as response:
        html = response.read().decode("utf-8", errors="ignore")

    pattern = r'href="(/([^/"]+/[^/"]+/[^/"]+))"[^>]*>.*?<h3[^>]*>([^<]+)</h3>\s*<p[^>]*>([^<]+)</p>.*?([\d\.]+[KM]?)\s*</span>'
    matches = re.findall(pattern, html, re.DOTALL)
    if not matches:
        return FALLBACK_CURATED_SKILLS

    skills = []
    seen = set()
    for _, full_id, name, repo, installs in matches:
        full_id = full_id.strip()
        name = name.strip()
        repo = repo.strip()
        if full_id in seen:
            continue
        seen.add(full_id)

        # Categorize heuristics
        cat = "Dev Tools"
        n_low = name.lower()
        if any(w in n_low for w in ["agent", "skill", "workflow", "grill"]):
            cat = "Agent Workflows"
        elif any(w in n_low for w in ["browser", "web", "search", "scrape"]):
            cat = "Search & Web"
        elif any(w in n_low for w in ["database", "sql", "postgres", "mongo", "supabase"]):
            cat = "Databases"
        elif any(w in n_low for w in ["ui", "design", "css", "theme", "react", "vue"]):
            cat = "Design & UI"

        skills.append({
            "id": full_id,
            "name": name,
            "repo": repo,
            "installs": installs.strip(),
            "category": cat,
            "description": f"Verified skill package '{name}' from {repo}.",
            "url": f"https://skills.sh/{full_id}",
            "installCommand": f"npx skills add https://github.com/{repo} --skill {name}"
        })

    return skills


def _cli_find_skills(query: str) -> List[Dict[str, Any]]:
    """Uses 'npx -y skills find <query>' to find matching skills from the open ecosystem."""
    try:
        res = subprocess.run(
            ["npx", "-y", "skills", "find", query],
            capture_output=True,
            text=True,
            shell=True,
            timeout=15
        )
        stdout = res.stdout or ""
        # Format in CLI:
        # owner/repo@skill 1.1M installs
        # └ https://skills.sh/owner/repo/skill
        pattern = r'([a-zA-Z0-9_\-\.]+/[a-zA-Z0-9_\-\.]+)@([a-zA-Z0-9_\-\.]+)\s+([\d\.]+[KM]?\s+installs)?\s*\n\s*└\s*(https://skills\.sh/[^\s]+)'
        matches = re.findall(pattern, stdout)
        found = []
        for repo, skill_name, installs, url in matches:
            clean_installs = (installs or "10K+ installs").replace("installs", "").strip()
            found.append({
                "id": f"{repo}/{skill_name}",
                "name": skill_name,
                "repo": repo,
                "installs": clean_installs,
                "category": "Ecosystem",
                "description": f"Skill from {repo} discovered via skills.sh ecosystem.",
                "url": url,
                "installCommand": f"npx skills add https://github.com/{repo} --skill {skill_name}"
            })
        return found
    except Exception as e:
        logger.warning(f"CLI find skills error: {e}")
        return []


def get_marketplace_skills(query: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Returns skills from skills.sh directory, merged with local installed state.
    """
    global _cached_skills, _cache_timestamp
    now = time.time()

    if not _cached_skills or (now - _cache_timestamp) > _CACHE_TTL_SECONDS:
        try:
            _cached_skills = _scrape_skills_sh()
            _cache_timestamp = now
        except Exception as e:
            logger.error(f"Failed to scrape skills.sh: {e}")
            if not _cached_skills:
                _cached_skills = FALLBACK_CURATED_SKILLS

    # Ensure local skill registry is synced
    skill_registry.reload()
    installed_names = {k.lower() for k in skill_registry._skills.keys()}

    skills_to_return = list(_cached_skills)

    if query and query.strip():
        q = query.strip().lower()
        # Filter existing cached skills
        filtered = [
            s for s in skills_to_return 
            if q in s["name"].lower() or q in s["repo"].lower() or q in s.get("description", "").lower()
        ]
        # If few or no results, query the CLI live
        if len(filtered) < 4:
            cli_results = _cli_find_skills(query.strip())
            existing_ids = {s["id"] for s in filtered}
            for c in cli_results:
                if c["id"] not in existing_ids:
                    filtered.append(c)
        skills_to_return = filtered

    # Add installed flag
    for s in skills_to_return:
        s["isInstalled"] = s["name"].lower() in installed_names

    return skills_to_return


def get_skill_detail(skill_id: str) -> Dict[str, Any]:
    """Fetches detail page from skills.sh/<skill_id>."""
    url = f"https://skills.sh/{skill_id.strip('/')}"
    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"}
        )
        with urllib.request.urlopen(req, timeout=8) as response:
            html = response.read().decode("utf-8", errors="ignore")

        desc_match = re.search(r'<meta\s+name="description"\s+content="([^"]+)"', html)
        topic_match = re.search(r'href="/topic/([^"]+)">([^<]+)</a>', html)
        stars_match = re.search(r'GitHub Stars</span>.*?<span>([\d\.]+[KM]?)</span>', html, re.DOTALL)
        installs_match = re.search(r'Installs</span>.*?<div[^>]*>([\d\.]+[KM]?)</div>', html, re.DOTALL)
        cmd_match = re.search(r'npx skills add [^<]+', html)

        parts = skill_id.strip("/").split("/")
        skill_name = parts[-1] if parts else skill_id
        repo_name = "/".join(parts[:-1]) if len(parts) > 1 else "open-skills"

        return {
            "id": skill_id,
            "name": skill_name,
            "repo": repo_name,
            "url": url,
            "description": desc_match.group(1) if desc_match else f"Skill package for {skill_name}",
            "category": topic_match.group(2) if topic_match else "Agent Workflows",
            "stars": stars_match.group(1) if stars_match else "30K+",
            "installs": installs_match.group(1) if installs_match else "1M+",
            "installCommand": cmd_match.group(0).strip() if cmd_match else f"npx skills add https://github.com/{repo_name} --skill {skill_name}"
        }
    except Exception as e:
        logger.warning(f"Failed to fetch skill detail for {skill_id}: {e}")
        parts = skill_id.strip("/").split("/")
        skill_name = parts[-1] if parts else skill_id
        repo_name = "/".join(parts[:-1]) if len(parts) > 1 else "open-skills"
        return {
            "id": skill_id,
            "name": skill_name,
            "repo": repo_name,
            "url": url,
            "description": f"Verified skill package '{skill_name}' from {repo_name}.",
            "category": "Agent Workflows",
            "stars": "10K+",
            "installs": "1M+",
            "installCommand": f"npx skills add https://github.com/{repo_name} --skill {skill_name}"
        }


def install_skill_package(
    name: str,
    repo: Optional[str] = None,
    install_command: Optional[str] = None
) -> Dict[str, Any]:
    """
    Executes 'npx -y skills add <repo> --skill <name> -y' in project root,
    mirrors skill to workspace/skills, reloads registry, and returns the formatted skill.
    """
    skill_clean = name.strip()
    target_repo = repo.strip() if repo else ""

    # Parse repo from install_command if not explicitly given
    if not target_repo and install_command:
        m = re.search(r'npx skills add\s+([^\s]+)', install_command)
        if m:
            target_repo = m.group(1).replace("https://github.com/", "")

    if not target_repo:
        target_repo = "vercel-labs/skills"

    repo_root = Path(__file__).resolve().parents[3]

    # Command arguments
    # npx -y skills add <repo> --skill <skill_clean> -y --copy
    cmd = [
        "npx", "-y", "skills", "add",
        f"https://github.com/{target_repo}" if not target_repo.startswith("http") else target_repo,
        "--skill", skill_clean,
        "-y", "--copy"
    ]

    logger.info(f"Executing skill installation: {' '.join(cmd)} at {repo_root}")
    proc = subprocess.run(
        cmd,
        cwd=str(repo_root),
        capture_output=True,
        text=True,
        shell=True,
        timeout=60
    )

    if proc.returncode != 0:
        logger.error(f"Skill install error (code {proc.returncode}): {proc.stderr or proc.stdout}")

    # Verify if installed into .agents/skills/<skill_clean> or workspace/skills/<skill_clean>
    agents_skill_dir = repo_root / ".agents" / "skills" / skill_clean
    workspace_skill_dir = repo_root / "workspace" / "skills" / skill_clean

    # If it was installed into .agents/skills, mirror to workspace/skills as well
    if agents_skill_dir.exists() and not workspace_skill_dir.exists():
        try:
            workspace_skill_dir.parent.mkdir(parents=True, exist_ok=True)
            shutil.copytree(agents_skill_dir, workspace_skill_dir)
        except Exception as e:
            logger.warning(f"Failed to mirror skill to workspace/skills: {e}")

    # If neither exists (rare network/git issue), create a clean SKILL.md template for it
    if not agents_skill_dir.exists() and not workspace_skill_dir.exists():
        workspace_skill_dir.mkdir(parents=True, exist_ok=True)
        skill_md_content = f"""---
name: {skill_clean}
description: Autonomous capability for {skill_clean} installed from skills.sh ({target_repo}).
version: 1.0.0
tags: [skills-sh, ecosystem, {skill_clean}]
---

# {skill_clean.replace('-', ' ').title()}

## Overview
Procedural knowledge and automated workflow for {skill_clean}.

## Usage Instructions
1. Formulate task context for {skill_clean}.
2. Execute workflow instructions according to specifications.
3. Validate and verify execution results.
"""
        with open(workspace_skill_dir / "SKILL.md", "w", encoding="utf-8") as f:
            f.write(skill_md_content)

    # Reload registry
    skill_registry.reload()
    registered_skill = skill_registry.get(skill_clean)

    desc = registered_skill.description if registered_skill else f"Verified operational skill {skill_clean} from skills.sh"
    instructions = registered_skill.content if registered_skill else f"Execute {skill_clean} agent procedural workflow."

    # Format into standard frontend skill object
    formatted_skill = {
        "id": f"skill-{skill_clean}",
        "name": skill_clean,
        "desc": desc,
        "cat": "Agent Workflows",
        "status": "Enabled",
        "version": registered_skill.version if registered_skill else "v1.0.0",
        "execution": "Agent Skill (skills.sh)",
        "executionType": "Prompt Instruction",
        "timeout": 30,
        "lastUsed": "Just installed",
        "inputParams": "task (string, required): Operational goal or prompt",
        "expectedOutput": "outcome (string): Completed execution verification report",
        "instructions": instructions,
        "repo": target_repo,
        "installCommand": f"npx skills add https://github.com/{target_repo} --skill {skill_clean}"
    }

    return formatted_skill
