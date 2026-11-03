import asyncio
import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from apps.runtime.core.orchestrator.orchestrator import orchestrator, extract_clean_search_query
from apps.runtime.agents.research.agent import research_agent

class TestWebSearchSources(unittest.IsolatedAsyncioTestCase):

    def test_query_cleaning(self):
        prompt_with_tags = (
            "What are the top AI technology trends in 2026?\n\n"
            "[Web Search Mode Enabled: Please search the web and provide real-time, live factual information.]\n\n"
            "[Task Execution Mode Active: Break down this objective into sequential steps, verify findings, and report results.]\n\n"
            "[Active Project Context: None]"
        )
        cleaned = extract_clean_search_query(prompt_with_tags)
        self.assertEqual(cleaned, "What are the top AI technology trends in 2026?")

    def test_research_agent_deep_search(self):
        result = research_agent.perform_deep_search("top AI tech trends 2026")
        self.assertIn("query_groups", result)
        self.assertIn("all_sources", result)
        # Verify deduplication and structure
        sources = result["all_sources"]
        print(f"Deep search returned {len(sources)} sources")
        for s in sources:
            self.assertIn("url", s)
            self.assertIn("title", s)
            self.assertIn("domain", s)

    async def test_streaming_web_search_sources_emission_and_persistence(self):
        session_id = f"test_stream_search_{os.getpid()}"
        message = "latest breakthroughs in artificial intelligence 2026 [Web Search Mode Enabled: Please search the web]"

        sources_event_received = False
        received_sources = []

        async for chunk in orchestrator.process_chat_stream(
            message=message,
            session_id=session_id
        ):
            if isinstance(chunk, dict) and chunk.get("type") == "sources":
                sources_event_received = True
                received_sources = chunk.get("sources", [])
                print(f"Streaming yielded {len(received_sources)} web sources")

        self.assertTrue(sources_event_received, "Failed to yield sources event during SSE stream!")
        self.assertGreater(len(received_sources), 0, "Yielded sources list should not be empty!")

        # Verify SQLite Persistence
        messages = await orchestrator.memory.get_messages(session_id)
        assistant_msgs = [m for m in messages if m.get("role") == "assistant"]
        self.assertGreater(len(assistant_msgs), 0, "No assistant message saved!")

        ai_meta = assistant_msgs[-1].get("metadata") or {}
        self.assertIn("sources", ai_meta, "Saved assistant message must have 'sources' in metadata!")
        self.assertGreater(len(ai_meta["sources"]), 0, "Saved assistant message sources list should not be empty!")
        self.assertIn("sources_data", ai_meta, "Saved assistant message must have 'sources_data' in metadata!")
        print("SQLite memory persistence verified successfully for streamed chat!")

    async def test_sync_web_search_sources_persistence(self):
        session_id = f"test_sync_search_{os.getpid()}"
        message = "what is the current status of quantum computing in 2026? [Web Search Mode Enabled]"

        resp = await orchestrator.process_chat(
            message=message,
            session_id=session_id
        )

        raw = resp.raw_response or {}
        self.assertIn("sources", raw)
        self.assertIsNotNone(raw["sources"])
        self.assertGreater(len(raw["sources"]), 0)

        # Verify SQLite Persistence
        messages = await orchestrator.memory.get_messages(session_id)
        assistant_msgs = [m for m in messages if m.get("role") == "assistant"]
        self.assertGreater(len(assistant_msgs), 0)

        ai_meta = assistant_msgs[-1].get("metadata") or {}
        self.assertIn("sources", ai_meta)
        self.assertGreater(len(ai_meta["sources"]), 0)
        print("SQLite memory persistence verified successfully for synchronous chat!")

if __name__ == "__main__":
    unittest.main()

