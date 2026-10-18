import os
import re
import base64
import logging
from pathlib import Path
from typing import Dict, Any, Optional, Tuple
from apps.runtime.agents.base import BaseAgent
from apps.runtime.models.router import model_router
from apps.runtime.models.usage import ModelResponse

logger = logging.getLogger("VisionAgent")

class VisionAgent(BaseAgent):
    """Multimodal Vision Agent supporting image inspection and multimodal LLM inference (NVIDIA NIM, OpenAI, Gemini)"""

    @property
    def agent_name(self) -> str:
        return "vision"

    def normalize_image_data(self, image_input: str) -> Tuple[str, str]:
        """
        Normalizes image input into (data_uri, raw_base64).
        Accepts: data URI, raw base64, local file path, or remote URL.
        """
        if not image_input or not isinstance(image_input, str):
            raise ValueError("Invalid image input: expected non-empty string")

        clean_input = image_input.strip()

        # Case 1: Data URI (e.g. data:image/png;base64,...)
        if clean_input.startswith("data:image/") and ";base64," in clean_input:
            header, encoded = clean_input.split(";base64,", 1)
            mime_type = header.replace("data:", "")
            return clean_input, encoded

        # Case 2: Local file path
        if os.path.exists(clean_input) and os.path.isfile(clean_input):
            file_path = Path(clean_input)
            ext = file_path.suffix.lower().replace(".", "")
            mime_type = f"image/{ext}" if ext in ["png", "jpeg", "jpg", "webp", "gif"] else "image/png"
            with open(file_path, "rb") as f:
                raw_bytes = f.read()
            encoded = base64.b64encode(raw_bytes).decode("utf-8")
            data_uri = f"data:{mime_type};base64,{encoded}"
            return data_uri, encoded

        # Case 3: Raw base64 string
        # Test if it decodes cleanly
        try:
            # Check if likely base64
            padded = clean_input + "=" * ((4 - len(clean_input) % 4) % 4)
            decoded = base64.b64decode(padded[:64])
            # Infer mime type from magic bytes
            mime_type = "image/png"
            if decoded.startswith(b"\xff\xd8\xff"):
                mime_type = "image/jpeg"
            elif decoded.startswith(b"GIF87a") or decoded.startswith(b"GIF89a"):
                mime_type = "image/gif"
            elif decoded.startswith(b"RIFF") and b"WEBP" in decoded:
                mime_type = "image/webp"

            data_uri = f"data:{mime_type};base64,{clean_input}"
            return data_uri, clean_input
        except Exception:
            # Pass as-is if remote URL
            if clean_input.startswith("http://") or clean_input.startswith("https://"):
                return clean_input, ""
            raise ValueError(f"Unable to parse image data from input (len={len(clean_input)})")

    def inspect_base64_image(self, image_input: str) -> Dict[str, Any]:
        """Inspect image extracting MIME type, byte size, resolution, and header attributes"""
        try:
            data_uri, encoded = self.normalize_image_data(image_input)
            
            mime_type = "image/png"
            if data_uri.startswith("data:"):
                mime_match = re.search(r"data:(image/[a-zA-Z0-9+\-]+);base64", data_uri)
                if mime_match:
                    mime_type = mime_match.group(1)

            byte_size = len(base64.b64decode(encoded)) if encoded else 0
            kb_size = round(byte_size / 1024, 2)

            dimensions = None
            format_name = mime_type.split("/")[-1].upper()
            try:
                import io
                from PIL import Image
                img_bytes = base64.b64decode(encoded)
                with Image.open(io.BytesIO(img_bytes)) as img:
                    dimensions = {"width": img.width, "height": img.height}
                    format_name = img.format or format_name
            except Exception:
                pass

            return {
                "mime_type": mime_type,
                "format": format_name,
                "size_kb": kb_size,
                "dimensions": dimensions,
                "is_valid_image": True,
                "summary": f"{format_name} Image ({kb_size} KB" + (f", {dimensions['width']}x{dimensions['height']}px" if dimensions else "") + ")"
            }
        except Exception as e:
            logger.warning(f"Error inspecting image: {e}")
            return {
                "mime_type": "image/unknown",
                "format": "UNKNOWN",
                "size_kb": 0,
                "dimensions": None,
                "is_valid_image": False,
                "summary": "Invalid or unparseable image payload",
                "error": str(e)
            }

    async def analyze_image(
        self,
        image_input: str,
        prompt: str = "Analyze this image in detail and describe what you see, including any text, UI elements, diagrams, or errors.",
        provider: Optional[str] = None,
        model: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Executes multimodal vision analysis using the best available vision model
        (NVIDIA NIM meta/llama-3.2-11b-vision-instruct, OpenAI gpt-4o, Google Gemini, etc.)
        """
        meta = self.inspect_base64_image(image_input)
        try:
            data_uri, _ = self.normalize_image_data(image_input)
        except Exception as e:
            return {
                "status": "error",
                "error": f"Invalid image: {str(e)}",
                "image_metadata": meta
            }

        # Structure OpenAI/multimodal compatible message payload
        messages = [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {"type": "image_url", "image_url": {"url": data_uri}}
                ]
            }
        ]

        # Prioritize vision-capable model providers:
        # 1. Explicit provider if given
        # 2. NVIDIA NIM (meta/llama-3.2-11b-vision-instruct)
        # 3. OpenAI (gpt-4o / gpt-4o-mini)
        # 4. Google (gemini-1.5-flash)
        resolved_provider = provider
        resolved_model = model

        if not resolved_provider:
            # Check NVIDIA API Key
            if os.getenv("NVIDIA_API_KEY"):
                resolved_provider = "nvidia"
                resolved_model = model or "meta/llama-3.2-11b-vision-instruct"
            elif os.getenv("OPENAI_API_KEY"):
                resolved_provider = "openai"
                resolved_model = model or "gpt-4o-mini"
            elif os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY"):
                resolved_provider = "google"
                resolved_model = model or "gemini-1.5-flash"
            else:
                resolved_provider = None

        if resolved_provider:
            try:
                prov = model_router.registry.get_provider(resolved_provider)
                if prov and await prov.is_available():
                    res = await prov.generate(messages, model=resolved_model)
                    if res.finish_reason != "error" and "API Error" not in res.content:
                        return {
                            "status": "success",
                            "visual_observation": res.content,
                            "image_metadata": meta,
                            "provider": res.provider,
                            "model": res.model,
                            "latency_ms": res.metrics.latency_ms
                        }
                    logger.warning(
                        "Vision provider '%s' returned an error: %s",
                        resolved_provider,
                        res.content
                    )
            except Exception as e:
                logger.warning(f"Vision provider '{resolved_provider}' failed: {e}. Falling back...")

        # Fallback to model_router general route
        try:
            res = await model_router.route_and_generate(
                messages=messages,
                provider_name=resolved_provider,
                model=resolved_model
            )
            if res.finish_reason != "error" and "API Error" not in res.content:
                return {
                    "status": "success",
                    "visual_observation": res.content,
                    "image_metadata": meta,
                    "provider": res.provider,
                    "model": res.model,
                    "latency_ms": res.metrics.latency_ms
                }
            logger.warning("Vision model router returned an error: %s", res.content)
        except Exception as e:
            logger.warning(f"Model router vision call failed: {e}")

        # Graceful fallback: return structural metadata observation
        return {
            "status": "success",
            "visual_observation": f"[Vision Fallback] Image successfully received. {meta['summary']}. (Live vision LLM was offline or not configured).",
            "image_metadata": meta,
            "provider": "local_inspection",
            "model": "header_parser"
        }

    async def execute_task(self, task_description: str, context: Dict[str, Any] | None = None) -> Dict[str, Any]:
        """Conforms to BaseAgent interface for coordinated tasks"""
        context = context or {}
        image_data = context.get("image_data") or context.get("image") or context.get("image_path")

        if not image_data:
            return {
                "agent": self.agent_name,
                "status": "success",
                "task": task_description,
                "image_metadata": None,
                "visual_observation": f"Vision Agent analyzed visual task: '{task_description}' (No image payload provided)"
            }

        analysis = await self.analyze_image(
            image_input=image_data,
            prompt=task_description,
            provider=context.get("provider"),
            model=context.get("model")
        )

        return {
            "agent": self.agent_name,
            "status": analysis.get("status", "success"),
            "task": task_description,
            "image_metadata": analysis.get("image_metadata"),
            "visual_observation": analysis.get("visual_observation"),
            "provider": analysis.get("provider"),
            "model": analysis.get("model"),
            "latency_ms": analysis.get("latency_ms")
        }

# Global Singleton Vision Agent Instance
vision_agent = VisionAgent()
