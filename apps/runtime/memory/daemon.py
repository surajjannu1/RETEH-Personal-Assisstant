import asyncio
import logging
import time
from typing import Optional, Dict, Any, List
from collections import deque
from apps.runtime.memory.extractor import fact_extractor

logger = logging.getLogger("MemoryDaemon")

class MemoryDaemon:
    """
    Automated Fact & Preference Extraction Background Daemon.
    Processes conversation turns in an asynchronous queue to extract durable user facts/preferences
    and commit them to the SQLite memories table without blocking the user response.
    """

    def __init__(self, max_queue_size: int = 100):
        self.queue: asyncio.Queue = asyncio.Queue(maxsize=max_queue_size)
        self._running = False
        self._worker_task: Optional[asyncio.Task] = None
        self.total_processed = 0
        self.total_facts_extracted = 0
        self.recent_extracted: deque = deque(maxlen=20)

    def enqueue_turn(self, session_id: str, user_message: str, assistant_response: str = ""):
        """
        Enqueues a conversation turn for background fact and preference extraction.
        Zero latency impact on the active chat stream.
        """
        if not user_message or not fact_extractor.is_worth_extracting(user_message):
            return

        item = {
            "session_id": session_id,
            "user_message": user_message,
            "assistant_response": assistant_response,
            "timestamp": time.time()
        }
        try:
            self.queue.put_nowait(item)
        except asyncio.QueueFull:
            logger.warning("Memory daemon queue is full; dropping oldest turn.")
            try:
                self.queue.get_nowait()
                self.queue.put_nowait(item)
            except Exception:
                pass

    async def _process_item(self, item: Dict[str, Any]):
        u_msg = item.get("user_message", "")
        a_msg = item.get("assistant_response", "")

        # 1. Run zero-latency pattern heuristics first
        facts = fact_extractor.extract_from_patterns_sync(u_msg)

        # 2. If no heuristic matches or message is long and nuanced, run LLM reflection
        if len(facts) == 0 and len(u_msg.split()) >= 6:
            llm_facts = await fact_extractor.extract_from_llm_async(u_msg, a_msg)
            if llm_facts:
                facts.extend(llm_facts)

        if facts:
            # Deduplicate by key
            unique_facts = {}
            for f in facts:
                unique_facts[f["key"]] = f
            final_facts = list(unique_facts.values())

            # 3. Commit to SQLite memories table
            committed = await asyncio.to_thread(fact_extractor.commit_facts_sync, final_facts)
            if committed:
                self.total_facts_extracted += len(committed)
                for c in committed:
                    self.recent_extracted.appendleft({
                        "key": c["key"],
                        "value": c["value"],
                        "category": c["category"],
                        "session_id": item.get("session_id"),
                        "timestamp": c.get("updated_at", time.time())
                    })
                logger.info(f"Memory Daemon extracted {len(committed)} facts from session '{item.get('session_id')}'")

        self.total_processed += 1

    async def _worker_loop(self):
        logger.info("Background Memory Extraction Daemon worker started.")
        while self._running:
            try:
                item = await self.queue.get()
                await self._process_item(item)
                self.queue.task_done()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in memory extraction daemon worker: {e}")
                await asyncio.sleep(0.5)

    def start(self):
        if self._running:
            return
        self._running = True
        self._worker_task = asyncio.create_task(self._worker_loop())

    async def stop(self):
        self._running = False
        if self._worker_task and not self._worker_task.done():
            self._worker_task.cancel()
            try:
                await self._worker_task
            except asyncio.CancelledError:
                pass

    def get_status(self) -> Dict[str, Any]:
        return {
            "status": "running" if self._running else "stopped",
            "queue_size": self.queue.qsize(),
            "total_processed_turns": self.total_processed,
            "total_facts_extracted": self.total_facts_extracted,
            "recent_extracted": list(self.recent_extracted)
        }

# Global singleton
memory_daemon = MemoryDaemon()
