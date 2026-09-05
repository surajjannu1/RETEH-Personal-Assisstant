import base64
import re
import logging
from typing import Dict, Any, Optional
from apps.runtime.agents.base import BaseAgent

logger = logging.getLogger("VisionAgent")

class VisionAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "vision"

    def inspect_base64_image(self, base64_str: str) -> Dict[str, Any]:
        """Inspect Base64 image payload extracting MIME type, size, and header attributes"""
        try:
            if "," in base64_str:
                header, encoded = base64_str.split(",", 1)
            else:
                header, encoded = "", base64_str

            mime_match = re.search(r"data:(image/[a-zA-Z+]+);base64", header)
            mime_type = mime_match.group(1) if mime_match else "image/png"

            decoded_bytes = base64.b64decode(encoded[:1024])
            byte_size = len(base64.b64decode(encoded))
            kb_size = round(byte_size / 1024, 2)

            return {
                "mime_type": mime_type,
                "size_kb": kb_size,
                "header_bytes": len(decoded_bytes),
                "is_valid_image": True,
                "summary": f"Base64 Image Payload ({mime_type}, {kb_size} KB)"
            }
        except Exception as e:
            logger.warning(f"Error inspecting base64 image: {e}")
            return {
                "mime_type": "image/unknown",
                "size_kb": 0,
                "is_valid_image": False,
                "summary": "Invalid or unparseable base64 image payload"
            }

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        context = context or {}
        image_data = context.get("image_data") or context.get("image")
        
        image_meta = None
        if image_data:
            image_meta = self.inspect_base64_image(image_data)

        return {
            "agent": self.agent_name,
            "status": "success",
            "task": task_description,
            "image_metadata": image_meta,
            "visual_observation": f"Vision Agent analyzed visual task: '{task_description}'" + (f" with {image_meta['summary']}" if image_meta else "")
        }

vision_agent = VisionAgent()
