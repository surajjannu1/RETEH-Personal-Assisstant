from typing import Dict, Any, List, Optional
from apps.runtime.agents.base import BaseAgent
from apps.runtime.agents.coding.agent import CodingAgent
from apps.runtime.agents.browser.agent import browser_agent, BrowserAgent
from apps.runtime.agents.vision.agent import vision_agent, VisionAgent
from apps.runtime.agents.research.agent import research_agent, ResearchAgent
from apps.runtime.core.planner.plan import ExecutionPlan
from apps.runtime.tools.manager import tool_manager, ToolManager
from apps.runtime.permissions.manager import permission_manager, PermissionManager
from apps.runtime.memory.repository import memory_repository, MemoryRepository

class CoordinatorAgent(BaseAgent):
    """Central coordinator executing plan steps across specialized agents, tools, permissions, and memory"""

    def __init__(
        self,
        tools: ToolManager = None,
        permissions: PermissionManager = None,
        memory: MemoryRepository = None
    ):
        self.tools = tools or tool_manager
        self.permissions = permissions or permission_manager
        self.memory = memory or memory_repository
        self.coding_agent = CodingAgent()
        self.browser_agent = browser_agent
        self.vision_agent = vision_agent
        self.research_agent = research_agent

    @property
    def agent_name(self) -> str:
        return "coordinator"

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        return {"agent": self.agent_name, "status": "success", "output": f"Coordinated task: {task_description}"}

    async def execute_plan(self, session_id: str, plan: ExecutionPlan, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        results: List[Dict[str, Any]] = []
        context = context or {}

        for step in plan.steps:
            step_res: Dict[str, Any] = {
                "step_id": step.step_id,
                "description": step.description,
                "agent": step.target_agent,
                "status": "pending"
            }

            # 1. Coding Agent Execution
            if step.target_agent == "coding" and step.tool_name == "file.write":
                if step.permission_required:
                    perm = await self.permissions.check_permission(session_id, step.tool_name)
                    if not perm.is_allowed:
                        step_res["status"] = "denied"
                        step_res["error"] = f"Permission denied for tool '{step.tool_name}'"
                        results.append(step_res)
                        break

                coding_res = await self.coding_agent.execute_task(
                    task_description=step.description,
                    context={"tool_name": step.tool_name, "tool_args": step.tool_args}
                )

                step_res["status"] = coding_res.get("status", "success")
                step_res["output"] = coding_res.get("output", f"Written code to {step.tool_args.get('file_path')}")
                step_res["error"] = coding_res.get("error")
                step_res["code_content"] = coding_res.get("code_content")
                step_res["file_path"] = (step.tool_args or {}).get("file_path")
                results.append(step_res)
                continue

            # 2. Browser Agent Execution
            if step.target_agent == "browser":
                url = (step.tool_args or {}).get("url") or context.get("url")
                b_res = await self.browser_agent.execute_task(
                    task_description=step.description,
                    context={"url": url}
                )
                step_res["status"] = b_res.get("status", "success")
                step_res["output"] = b_res.get("navigation_result") or b_res.get("content")
                step_res["metadata"] = b_res.get("metadata")
                results.append(step_res)
                continue

            # 3. Vision Agent Execution
            if step.target_agent == "vision":
                img_data = context.get("image_data") or (step.tool_args or {}).get("image_data")
                v_res = await self.vision_agent.execute_task(
                    task_description=step.description,
                    context={"image_data": img_data}
                )
                step_res["status"] = v_res.get("status", "success")
                step_res["output"] = v_res.get("visual_observation")
                step_res["metadata"] = v_res.get("image_metadata")
                results.append(step_res)
                continue

            # 4. Agent Loop Execution
            if step.target_agent == "agent_loop":
                from apps.runtime.core.orchestrator.agent_loop import agent_loop
                loop_res = await agent_loop.run(
                    user_goal=step.description,
                    image_data=context.get("image_data")
                )
                step_res["status"] = "success"
                step_res["output"] = loop_res.final_content
                results.append(step_res)
                continue

            # 5. Generic Tool Execution via ToolManager
            if step.tool_name:
                perm = await self.permissions.check_permission(session_id, step.tool_name)
                if not perm.is_allowed:
                    step_res["status"] = "denied"
                    step_res["error"] = f"Permission denied for tool '{step.tool_name}'"
                    results.append(step_res)
                    break

                t_res = await self.tools.execute_tool(step.tool_name, **(step.tool_args or {}))
                step_res["status"] = t_res.status
                step_res["output"] = t_res.output
                step_res["error"] = t_res.error
                step_res["duration_ms"] = t_res.duration_ms
            else:
                from apps.runtime.core.orchestrator.agent_loop import agent_loop
                loop_res = await agent_loop.run(
                    user_goal=step.description,
                    image_data=context.get("image_data")
                )
                step_res["status"] = "success"
                step_res["output"] = loop_res.final_content

            results.append(step_res)

        # Persist action summary to memory repository
        await self.memory.save_message(
            session_id=session_id,
            role="system",
            content=f"Executed plan {plan.request_id} with {len(plan.steps)} steps",
            metadata={"plan": plan.to_dict(), "results": results}
        )

        return {"request_id": plan.request_id, "results": results}

# Global Singleton Coordinator Instance
coordinator_agent = CoordinatorAgent()
