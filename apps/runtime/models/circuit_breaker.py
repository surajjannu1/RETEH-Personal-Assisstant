"""
Per-Model Circuit Breaker with Half-Open Trial, Single-Probe Lock,
and Exponential Backoff.
Tracks health state (CLOSED, OPEN, HALF_OPEN) independently for models.
Distinguishes user-caused 4xx errors from provider/network/auth failures.
"""

import time
import asyncio
import logging
from enum import Enum
from typing import Dict, Any, Optional

logger = logging.getLogger("CircuitBreaker")

class BreakerState(str, Enum):
    CLOSED = "CLOSED"         # Healthy: normal traffic routed
    OPEN = "OPEN"             # Unhealthy: traffic sent directly to fallback
    HALF_OPEN = "HALF_OPEN"   # Trial probe: testing single request or cheap probe

class CircuitBreaker:
    """
    Manages failure tracking, tripping, cooldown with exponential backoff,
    and single-probe locking for a model target.
    """

    def __init__(
        self,
        model_name: str,
        failure_threshold: int = 3,
        base_cooldown_sec: float = 30.0,
        max_cooldown_sec: float = 300.0
    ):
        self.model_name = model_name
        self.failure_threshold = failure_threshold
        self.base_cooldown_sec = base_cooldown_sec
        self.max_cooldown_sec = max_cooldown_sec

        self._state: BreakerState = BreakerState.CLOSED
        self.consecutive_failures: int = 0
        self.total_requests: int = 0
        self.total_failures: int = 0
        self.last_failure_time: float = 0.0
        self.last_failure_reason: Optional[str] = None
        self.current_cooldown_sec: float = base_cooldown_sec

        # Single HALF_OPEN probe concurrency control
        self._probe_in_flight: bool = False
        self._lock = asyncio.Lock()

    @property
    def state(self) -> BreakerState:
        """Current state of breaker, dynamically transitioning to HALF_OPEN once cooldown elapses."""
        if self._state == BreakerState.OPEN and self.last_failure_time > 0:
            if time.time() - self.last_failure_time >= self.current_cooldown_sec:
                self._state = BreakerState.HALF_OPEN
                logger.info(f"[Breaker:{self.model_name}] Cooldown elapsed ({self.current_cooldown_sec}s); transitioned to HALF_OPEN.")
        return self._state

    @state.setter
    def state(self, val: BreakerState):
        self._state = val

    @property
    def is_healthy(self) -> bool:
        """Returns True if model is eligible to receive normal traffic."""
        current_state = self.state
        if current_state == BreakerState.CLOSED:
            return True
        if current_state == BreakerState.HALF_OPEN:
            # Only allow if a probe is not already in flight
            return not self._probe_in_flight
        return False

    async def acquire_probe_permission(self) -> bool:
        """
        Grants permission to execute a trial request when in HALF_OPEN.
        Ensures only one probe executes at a time.
        """
        async with self._lock:
            current_state = self.state
            if current_state == BreakerState.CLOSED:
                return True
            if current_state == BreakerState.HALF_OPEN and not self._probe_in_flight:
                self._probe_in_flight = True
                return True
            return False

    def release_probe_permission(self):
        """Releases the probe in flight lock."""
        self._probe_in_flight = False

    def is_user_caused_error(self, error: Any) -> bool:
        """
        Determines if an error is a user-caused 4xx error (e.g. 400 Bad Request, 422 Unprocessable)
        which should NOT count towards circuit breaker failures.
        """
        err_str = str(error).lower()
        status_code = getattr(error, "status_code", None)
        if status_code is None and hasattr(error, "response") and error.response is not None:
            status_code = getattr(error.response, "status_code", None)

        if status_code in (400, 422):
            return True
        if "400 bad request" in err_str or "422 unprocessable" in err_str:
            return True

        return False

    def is_system_failure(self, error: Any) -> bool:
        """
        Determines if an error counts as a provider/system failure:
        Auth errors (401, 403), rate limits (429), timeouts, 5xx, or empty/malformed responses.
        """
        if self.is_user_caused_error(error):
            return False

        err_str = str(error).lower()
        status_code = getattr(error, "status_code", None)
        if status_code is None and hasattr(error, "response") and error.response is not None:
            status_code = getattr(error.response, "status_code", None)

        if status_code in (401, 403, 429) or (status_code and status_code >= 500):
            return True

        system_error_keywords = [
            "timeout", "timed out", "connecterror", "connection refused",
            "401", "403", "429", "500", "502", "503", "504", "rate limit",
            "unauthorized", "forbidden", "empty response", "malformed",
            "api error", "service unavailable", "model not found"
        ]
        return any(kw in err_str for kw in system_error_keywords)

    def record_success(self):
        """Records a successful request, resetting failures and closing breaker."""
        self._probe_in_flight = False
        self.total_requests += 1
        previous_state = self.state
        self.consecutive_failures = 0
        self.current_cooldown_sec = self.base_cooldown_sec
        self.state = BreakerState.CLOSED
        if previous_state != BreakerState.CLOSED:
            logger.info(f"[Breaker:{self.model_name}] Recovered! Transitioned {previous_state} -> CLOSED.")

    def record_failure(self, error: Any, reason: Optional[str] = None):
        """Records a failure if it qualifies as a system/provider failure."""
        self._probe_in_flight = False
        self.total_requests += 1
        err_msg = reason or str(error)

        if self.is_user_caused_error(error):
            logger.debug(f"[Breaker:{self.model_name}] Ignoring user-caused error: {err_msg}")
            return

        self.total_failures += 1
        self.consecutive_failures += 1
        self.last_failure_time = time.time()
        self.last_failure_reason = err_msg

        if self.state == BreakerState.HALF_OPEN:
            # Failed during trial probe: backoff further and return to OPEN
            self.state = BreakerState.OPEN
            self.current_cooldown_sec = min(self.max_cooldown_sec, self.current_cooldown_sec * 2.0)
            logger.warning(f"[Breaker:{self.model_name}] Trial probe failed. Re-opened breaker with increased cooldown {self.current_cooldown_sec}s. Error: {err_msg}")
        elif self.consecutive_failures >= self.failure_threshold:
            self.state = BreakerState.OPEN
            logger.warning(f"[Breaker:{self.model_name}] Tripped! {self.consecutive_failures} consecutive failures. Transitioned to OPEN. Cooldown: {self.current_cooldown_sec}s. Reason: {err_msg}")

    def reset_health(self):
        """Explicitly resets the circuit breaker to clean healthy state (e.g. on new selection via 'Set')."""
        self._probe_in_flight = False
        self.state = BreakerState.CLOSED
        self.consecutive_failures = 0
        self.current_cooldown_sec = self.base_cooldown_sec
        self.last_failure_reason = None
        logger.info(f"[Breaker:{self.model_name}] Health state manually reset to CLOSED.")

    def to_dict(self) -> Dict[str, Any]:
        """Serializes current status for the router-status endpoint."""
        return {
            "model": self.model_name,
            "state": self.state.value,
            "is_healthy": self.is_healthy,
            "probe_in_flight": self._probe_in_flight,
            "consecutive_failures": self.consecutive_failures,
            "total_failures": self.total_failures,
            "last_failure_reason": self.last_failure_reason,
            "current_cooldown_sec": self.current_cooldown_sec,
            "cooldown_remaining_sec": max(0.0, round(self.current_cooldown_sec - (time.time() - self.last_failure_time), 1)) if self.state == BreakerState.OPEN else 0.0
        }
