from typing import Dict, Any, List
from apps.runtime.agents.base import BaseAgent
from apps.runtime.agents.coding.agent import CodingAgent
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

    @property
    def agent_name(self) -> str:
        return "coordinator"

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        return {"agent": self.agent_name, "status": "success", "output": f"Coordinated task: {task_description}"}

    async def execute_plan(self, session_id: str, plan: ExecutionPlan) -> Dict[str, Any]:
        results: List[Dict[str, Any]] = []

        for step in plan.steps:
            step_res: Dict[str, Any] = {
                "step_id": step.step_id,
                "description": step.description,
                "agent": step.target_agent,
                "status": "pending"
            }

            # If target_agent is coding and step requires code generation
            if step.target_agent == "coding" and step.tool_name == "file.write":
                perm = await self.permissions.check_permission(session_id, step.tool_name)
                if not perm.is_allowed:
                    step_res["status"] = "denied"
                    step_res["error"] = f"Permission denied for tool '{step.tool_name}'"
                    results.append(step_res)
                    break

                # Generate code via CodingAgent and write file
                coding_res = await self.coding_agent.execute_task(
                    task_description=step.description,
                    context={"tool_name": step.tool_name, "tool_args": step.tool_args}
                )

                step_res["status"] = coding_res.get("status", "success")
                step_res["output"] = coding_res.get("output", f"Written code to {step.tool_args.get('file_path')}")
                step_res["error"] = coding_res.get("error")
                results.append(step_res)
                continue

            # Handle Generic Tool Execution
            if step.tool_name:
                perm = await self.permissions.check_permission(session_id, step.tool_name)
                if not perm.is_allowed:
                    step_res["status"] = "denied"
                    step_res["error"] = f"Permission denied for tool '{step.tool_name}'"
                    results.append(step_res)
                    break

                t_res = await self.tools.execute_tool(step.tool_name, **step.tool_args)
                step_res["status"] = t_res.status
                step_res["output"] = t_res.output
                step_res["error"] = t_res.error
                step_res["duration_ms"] = t_res.duration_ms
            else:
                step_res["status"] = "completed"
                step_res["output"] = f"Task step '{step.description}' coordinated successfully"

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
