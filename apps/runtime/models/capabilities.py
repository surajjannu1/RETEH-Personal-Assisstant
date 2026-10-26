"""
Model Capabilities Registry and Verification Utilities.
Loads capabilities from data/model_capabilities.json config file.
Provides capability pre-checks for VisionAgent, AgentLoop (tool calling), and CodingAgent,
as well as context length verification and safe truncation / routing.
For unlisted models, assumes no vision/tool-calling unless provider metadata says otherwise.
"""

import json
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple

DATA_FILE = Path(__file__).parent / "data" / "model_capabilities.json"

# Unlisted models default: assume no vision, no tool-calling
DEFAULT_CAPABILITIES: Dict[str, Any] = {
    "vision": False,
    "tool_calling": False,
    "max_context": 8192
}

def load_capabilities_registry() -> Dict[str, Dict[str, Any]]:
    """Loads the capabilities map from the data file, falling back to empty dict if missing."""
    if DATA_FILE.exists():
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict):
                    return data
        except Exception:
            pass
    return {}

MODEL_CAPABILITIES: Dict[str, Dict[str, Any]] = load_capabilities_registry()

def get_model_capabilities(model_name: Optional[str]) -> Dict[str, Any]:
    """Retrieve capabilities dictionary for a model name."""
    if not model_name:
        return DEFAULT_CAPABILITIES.copy()
    key = model_name.lower().strip()
    if key in MODEL_CAPABILITIES:
        return MODEL_CAPABILITIES[key].copy()
    # Check partial match (e.g. 'gpt-4o' in 'openai/gpt-4o')
    for m_key, caps in MODEL_CAPABILITIES.items():
        if m_key in key or key in m_key:
            return caps.copy()
    return DEFAULT_CAPABILITIES.copy()

def estimate_tokens(messages: List[Dict[str, Any]]) -> int:
    """Rough heuristic estimate of token count (approx 4 chars per token)."""
    total_chars = 0
    for msg in messages:
        content = msg.get("content", "")
        if isinstance(content, str):
            total_chars += len(content)
        elif isinstance(content, list):
            for part in content:
                if isinstance(part, dict) and "text" in part:
                    total_chars += len(part["text"])
    return max(1, total_chars // 4)

def check_capabilities(
    model_name: Optional[str],
    require_vision: bool = False,
    require_tool_calling: bool = False,
    estimated_tokens: int = 0
) -> Tuple[bool, Optional[str]]:
    """
    Validates whether model_name supports required capabilities and context limit.
    Returns (is_capable, reason_if_not).
    """
    caps = get_model_capabilities(model_name)
    if require_vision and not caps.get("vision", False):
        return False, f"Model '{model_name}' lacks vision capability"
    if require_tool_calling and not caps.get("tool_calling", False):
        return False, f"Model '{model_name}' lacks tool-calling capability"
    max_ctx = caps.get("max_context", 8192)
    if estimated_tokens > max_ctx:
        return False, f"Prompt length ({estimated_tokens} tokens) exceeds model context limit ({max_ctx})"
    return True, None
