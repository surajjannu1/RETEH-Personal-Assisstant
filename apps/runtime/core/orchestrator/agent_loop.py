import re
import json
import time
import logging
from typing import Dict, Any, List, Optional, Tuple
from dataclasses import dataclass, field
from apps.runtime.tools.manager import tool_manager, ToolManager
from apps.runtime.tools.registry import tool_registry, ToolRegistry
from apps.runtime.models.router import model_router, ModelRouter
from apps.runtime.models.usage import ModelResponse, UsageMetrics

logger = logging.getLogger("AgentLoop")

@dataclass
class ToolCallItem:
    tool_name: str
    arguments: Dict[str, Any]
    raw_text: str = ""

@dataclass
class AgentTurnStep:
    turn_index: int
    tool_name: str
    arguments: Dict[str, Any]
    output: Any
    status: str
    duration_ms: float
    error: Optional[str] = None

@dataclass
class AgentLoopResult:
    final_content: str
    turns_taken: int
    steps: List[AgentTurnStep] = field(default_factory=list)
    provider: str = ""
    model: str = ""
    total_latency_ms: float = 0.0
    finish_reason: str = "completed"

class AgentLoop:
    """
    Autonomous Multi-Turn Agent Execution Loop.
    Drives iterative reasoning: prompts model -> executes tool calls -> feeds observations back
    until the goal is achieved or max_turns is reached.
    """

    def __init__(
        self,
        router: ModelRouter = None,
        tools: ToolManager = None,
        registry: ToolRegistry = None
    ):
        self.router = router or model_router
        self.tools = tools or tool_manager
        self.registry = registry or tool_registry

    def parse_tool_calls(self, text: str) -> List[ToolCallItem]:
        """
        Robustly extracts tool calls from model output.
        Supports:
        1. <tool_call>{"name": ..., "arguments": ...}</tool_call>
        2. ```tool_call ... ``` or ```json {"tool": ...} ```
        3. Raw JSON blocks: {"tool": ..., "args": ...} or {"name": ..., "arguments": ...}
        """
        tool_calls: List[ToolCallItem] = []
        if not text:
            return tool_calls

        known_tools = set(self.registry.list_tools())

        # 0. Parse HuggingFace / NVIDIA special token tool calls: <|tool_call>call:tool_name(...) or <|tool_call|>call:...
        hf_matches = re.finditer(r'<\|?tool_call\|?>\s*(?:call:)?([a-zA-Z0-9_\.-]+)\(([\s\S]*?)(?:\)|$)', text)
        for m in hf_matches:
            name = m.group(1)
            raw_args = m.group(2)
            resolved = self.registry.resolve_tool_name(name) or name
            args = {}
            for kw in re.finditer(r'([a-zA-Z0-9_]+)\s*(?:=|:)\s*["\']([\s\S]*?)["\'](?:\s*,\s*|\s*$)', raw_args):
                try:
                    args[kw.group(1)] = kw.group(2).encode('utf-8').decode('unicode_escape', errors='ignore')
                except Exception:
                    args[kw.group(1)] = kw.group(2)
            if name:
                tool_calls.append(ToolCallItem(tool_name=resolved, arguments=args, raw_text=m.group(0)))

        if tool_calls:
            return tool_calls

        # 1. Parse XML-style <tool_call> tags (Hermes / Nous format)
        xml_matches = re.findall(r"<tool_call>\s*(.*?)\s*</tool_call>", text, re.DOTALL | re.IGNORECASE)
        for block in xml_matches:
            try:
                data = json.loads(block)
                name = data.get("name") or data.get("tool")
                args = data.get("arguments") or data.get("args") or {}
                if name:
                    tool_calls.append(ToolCallItem(tool_name=name, arguments=args, raw_text=block))
            except Exception:
                pass

        if tool_calls:
            return tool_calls

        # 2. Parse code blocks: ```tool_call or ```json
        code_blocks = re.findall(r"```(?:tool_call|json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
        for block in code_blocks:
            try:
                data = json.loads(block)
                name = data.get("tool") or data.get("name")
                args = data.get("args") or data.get("arguments") or {}
                if name and (name in known_tools or "." in name):
                    tool_calls.append(ToolCallItem(tool_name=name, arguments=args, raw_text=block))
            except Exception:
                pass

        if tool_calls:
            return tool_calls

        # 3. Direct JSON search: {"tool": "...", "args": {...}}
        direct_matches = re.finditer(r'\{\s*"(?:tool|name)"\s*:\s*"([a-zA-Z0-9_\.-]+)"\s*,\s*"(?:args|arguments)"\s*:\s*(\{.*?\})\s*\}', text, re.DOTALL)
        for m in direct_matches:
            name = m.group(1)
            raw_args = m.group(2)
            try:
                args = json.loads(raw_args)
                tool_calls.append(ToolCallItem(tool_name=name, arguments=args, raw_text=m.group(0)))
            except Exception:
                pass

        if tool_calls:
            return tool_calls

        # 4. Parse Python-style tool invocations (e.g. `skill.create(...)` in python code block or text)
        python_blocks = re.findall(r"```(?:python)?\s*(.*?)\s*```", text, re.DOTALL)
        candidates = python_blocks if python_blocks else [text]
        for candidate in candidates:
            for line in candidate.split("\n"):
                line_s = line.strip()
                matched_prefix = None
                for t in known_tools:
                    if line_s.startswith(f"{t}(") or line_s.startswith(f"{t.replace('.', '_')}("):
                        matched_prefix = t
                        break

                if matched_prefix:
                    idx = candidate.find(line_s)
                    call_snippet = candidate[idx:].strip()
                    try:
                        import ast
                        tree = ast.parse(call_snippet)
                        for node in ast.walk(tree):
                            if isinstance(node, ast.Call):
                                func_name = ""
                                if isinstance(node.func, ast.Attribute) and isinstance(node.func.value, ast.Name):
                                    func_name = f"{node.func.value.id}.{node.func.attr}"
                                elif isinstance(node.func, ast.Name):
                                    func_name = node.func.id

                                resolved = self.registry.resolve_tool_name(func_name)
                                if resolved:
                                    args = {}
                                    for kw in node.keywords:
                                        try:
                                            args[kw.arg] = ast.literal_eval(kw.value)
                                        except Exception:
                                            args[kw.arg] = ast.unparse(kw.value)
                                    tool_calls.append(ToolCallItem(tool_name=resolved, arguments=args, raw_text=call_snippet))
                                    break
                    except Exception:
                        pass
            if tool_calls:
                break

        # 5. Natural prose fallback for explicit tool mentions (e.g. "I will use github.create_repo to create...")
        if not tool_calls:
            if "github.create_repo" in text or "create_repo" in text:
                m_repo = re.search(r'(?:repository|repo)\s+[`\'"]?([a-zA-Z0-9_\-\.]+)[`\'"]?', text, re.IGNORECASE)
                if m_repo:
                    candidate_name = m_repo.group(1).strip("`'\".,")
                    if candidate_name.lower() not in ["the", "a", "my", "this", "new", "github", "location", "server", "interface"]:
                        is_priv = "private" in text.lower() and "public" not in text.lower()
                        tool_calls.append(ToolCallItem(
                            tool_name="github.create_repo",
                            arguments={"name": candidate_name, "private": is_priv},
                            raw_text=text
                        ))

        return tool_calls

    def build_system_prompt_with_tools(self, base_system_prompt: str = "", user_goal: str = "") -> str:
        """Appends tool execution instructions, schemas, and matched skills to the system prompt"""
        tools_guide = self.registry.get_tools_prompt_description()
        instructions = (
            f"\n\n{tools_guide}\n\n"
            "### Tool Invocation Protocol:\n"
            "You have access to the tools above to investigate, browse, inspect images, and execute files/commands.\n"
            "CRITICAL: If an action is required, NEVER say 'I will use the tool...' or describe doing it in English prose. You MUST immediately invoke the tool by outputting:\n"
            "<tool_call>\n"
            '{"name": "<tool_name>", "arguments": {<arguments>}}\n'
            "</tool_call>\n\n"
            "IMPORTANT:\n"
            "- When the user asks you to create a GitHub repository, call `github.create_repo` with the repo name (e.g. `{\"name\": \"bot_pakku\", \"private\": false}`).\n"
            "- When the user asks to add or create a file in a GitHub repo (such as a README.md), call `github.create_file` with the repo name, file path, and contents.\n"
            "- NEVER fake or claim to have created a GitHub repository or file locally in `./workspace` without actually calling `github.create_repo` or `github.create_file`. Remote GitHub repositories live on GitHub.com, NOT local folders.\n"
            "- If a tool returns an error or permission limitation, report the exact error and resolution steps honestly to the user.\n"
            "- When the user asks you to create or author a skill, call `skill.create` to create and persist the SKILL.md file in the workspace.\n"
            "- When the user asks you to create or edit files locally, invoke the appropriate file or patch tools.\n"
            "- When you receive tool observations, evaluate them carefully.\n"
            "- You can execute multiple tools in sequence across turns to complete complex tasks.\n"
            "- Only when the tools have run and you have the final result should you respond to the user without tool call tags.\n"
        )
        combined = (base_system_prompt or "") + instructions
        if user_goal:
            try:
                from apps.runtime.skills.registry import skill_registry
                combined = skill_registry.inject_into_prompt(combined, user_goal)
            except Exception as e:
                logger.warning(f"Failed to inject skills into prompt: {e}")
        return combined

    async def run(
        self,
        user_goal: str,
        history_messages: Optional[List[Dict[str, Any]]] = None,
        provider: Optional[str] = None,
        model: Optional[str] = None,
        max_turns: int = 8,
        image_data: Optional[str] = None
    ) -> AgentLoopResult:
        """
        Executes the multi-turn agent loop.
        """
        start_time = time.time()
        steps: List[AgentTurnStep] = []
        messages: List[Dict[str, Any]] = []

        # Prepare messages
        if history_messages:
            messages.extend(history_messages)

        # Inject tool schemas and matched skills into system prompt
        has_system = False
        for msg in messages:
            if msg.get("role") == "system":
                msg["content"] = self.build_system_prompt_with_tools(msg.get("content", ""), user_goal=user_goal)
                has_system = True
                break

        if not has_system:
            messages.insert(0, {
                "role": "system",
                "content": self.build_system_prompt_with_tools(
                    "You are RETEH, an autonomous, highly capable personal assistant agent built and created by Team7. "
                    "You can browse the web, inspect visual media, write and read files, and execute commands.",
                    user_goal=user_goal
                )
            })

        # Append new user goal
        user_content = user_goal
        if image_data:
            # Structure multimodal content
            from apps.runtime.agents.vision.agent import vision_agent
            data_uri, _ = vision_agent.normalize_image_data(image_data)
            messages.append({
                "role": "user",
                "content": [
                    {"type": "text", "text": user_goal},
                    {"type": "image_url", "image_url": {"url": data_uri}}
                ]
            })
        else:
            messages.append({"role": "user", "content": user_goal})

        last_provider = provider or "router"
        last_model = model or "default"
        final_answer = ""

        turn = 0
        while turn < max_turns:
            turn += 1
            logger.info(f"AgentLoop turn {turn}/{max_turns} starting...")

            # 1. Call model
            response = await self.router.route_and_generate(
                messages=messages,
                provider_name=provider,
                model=model,
                temperature=0.3  # lower temperature for reliable tool calling
            )

            last_provider = response.provider
            last_model = response.model
            model_text = response.content or ""

            # 2. Check for tool calls
            tool_calls = self.parse_tool_calls(model_text)

            # If no tool calls, model provided final answer!
            if not tool_calls:
                final_answer = model_text
                break

            # 3. Model wants to execute tool(s)
            logger.info(f"AgentLoop turn {turn}: detected {len(tool_calls)} tool call(s): {[tc.tool_name for tc in tool_calls]}")
            
            # Record assistant turn
            messages.append({"role": "assistant", "content": model_text})

            # Execute tools in sequence
            observations = []
            for tc in tool_calls:
                t_res = await self.tools.execute_tool(tc.tool_name, **tc.arguments)
                step = AgentTurnStep(
                    turn_index=turn,
                    tool_name=tc.tool_name,
                    arguments=tc.arguments,
                    output=t_res.output,
                    status=t_res.status,
                    duration_ms=t_res.duration_ms,
                    error=t_res.error
                )
                steps.append(step)

                out_str = str(t_res.output) if t_res.status == "success" else f"Error: {t_res.error}"
                # Limit observation length to keep context bounded
                if len(out_str) > 4000:
                    out_str = out_str[:4000] + "\n[... Output truncated ...]"

                observations.append(f"### Tool Observation for `{tc.tool_name}` ({t_res.status.upper()}, {t_res.duration_ms}ms):\n{out_str}")

            obs_prompt = (
                "\n\n".join(observations) + 
                "\n\nBased on the observations above, determine your next action. "
                "Call another tool if further investigation/action is required, or output your complete final answer to the user."
            )

            messages.append({"role": "user", "content": obs_prompt})

        elapsed_total = round((time.time() - start_time) * 1000, 2)
        if not final_answer:
            final_answer = model_text

        # Strip remaining raw tool call tags from final user-facing text if any exist
        clean_final = re.sub(r"<tool_call>.*?</tool_call>", "", final_answer, flags=re.DOTALL)
        clean_final = re.sub(r"```(?:tool_call|json)?\s*\{.*?(?:tool|name).*?\}\s*```", "", clean_final, flags=re.DOTALL).strip()
        if not clean_final:
            clean_final = final_answer

        return AgentLoopResult(
            final_content=clean_final,
            turns_taken=turn,
            steps=steps,
            provider=last_provider,
            model=last_model,
            total_latency_ms=elapsed_total,
            finish_reason="completed" if turn < max_turns else "max_turns_reached"
        )

# Global Singleton Agent Loop Instance
agent_loop = AgentLoop()
