import uuid
from typing import AsyncGenerator, Dict, Any
from apps.runtime.core.orchestrator.lifecycle import RequestContext, LifecycleState
from apps.runtime.core.context.context_manager import context_manager, ContextManager
from apps.runtime.models.router import model_router, ModelRouter
from apps.runtime.models.usage import ModelResponse, UsageMetrics
from apps.runtime.core.planner.planner import planner, Planner
from apps.runtime.core.planner.task import RequestIntent
from apps.runtime.agents.coordinator.agent import coordinator_agent, CoordinatorAgent
from apps.runtime.memory.repository import memory_repository, MemoryRepository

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

class Orchestrator:
    """Central Orchestrator integrating Planner, Coordinator, Models, Permissions, SQLite Memory, and Auto-Continuation"""

    def __init__(
        self,
        ctx_manager: ContextManager = None,
        router: ModelRouter = None,
        task_planner: Planner = None,
        coordinator: CoordinatorAgent = None,
        memory: MemoryRepository = None
    ):
        self.ctx_manager = ctx_manager or context_manager
        self.router = router or model_router
        self.planner = task_planner or planner
        self.coordinator = coordinator or coordinator_agent
        self.memory = memory or memory_repository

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
            # 1. Analyze Request Intent & Plan
            plan = self.planner.create_plan(req_id, message)

            # 2. Handle Action Request
            if plan.intent == RequestIntent.ACTION_REQUIRED:
                ctx.transition_to(LifecycleState.CONTEXT_LOADED)
                coord_res = await self.coordinator.execute_plan(session_id, plan)

                steps_summary = "\n".join(
                    f"• {r['description']}: {r['status'].upper()}" + (f" -> {r['output']}" if r.get('output') else "")
                    for r in coord_res.get("results", [])
                )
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
            
            # Check for Web Search trigger
            web_sources = []
            sources_data = None
            is_web_search_requested = "[Web Search Mode Enabled]" in message or "[Web Search Mode Enabled:" in message or any(
                k in message.lower() for k in ["2026 trends", "latest news", "current weather", "real-time news", "what is happening in 2026", "2026 hypes", "y combinator", "yc"]
            )

            clean_query = message.replace("[Web Search Mode Enabled: Please search the web and provide real-time, live factual information.]", "").strip()

            if is_web_search_requested:
                from apps.runtime.agents.research.agent import research_agent
                sources_data = research_agent.perform_deep_search(clean_query)
                web_sources = sources_data.get("all_sources", [])

            if web_sources:
                sources_context_text = "\n".join(
                    f"Source {idx+1}: {s['title']} ({s['domain']})\nURL: {s['url']}\nSnippet: {s['snippet']}"
                    for idx, s in enumerate(web_sources[:12])
                )
                augmented_message = f"{clean_query}\n\n[Live Web Search Sources Context]:\n{sources_context_text}\n\nInstructions: Use the above live web search context to answer the user's prompt directly, cleanly, and naturally in Markdown. Do NOT write 'Domain:' or 'via news.google.com' metadata lines in your output text, as sources are automatically displayed by the UI."
            elif image_data:
                img_meta = inspect_base64_image(image_data)
                augmented_message = f"{message}\n\n{img_meta}"
            else:
                augmented_message = message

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

            # Save permanently to SQLite Memory
            await self.memory.save_message(session_id, role="user", content=message)
            await self.memory.save_message(session_id, role="assistant", content=cleaned_response)

            raw_resp = response.raw_response if isinstance(response.raw_response, dict) else {}
            if web_sources:
                raw_resp["sources"] = web_sources
                if sources_data:
                    raw_resp["sources_data"] = sources_data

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
