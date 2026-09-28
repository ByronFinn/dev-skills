"""Reference implementation for the token-bucket task.

Gold standard for the deterministic gate (design doc §9 step 2 / §10.3).
Public interface and docstrings are identical to the scaffold; only the
method bodies are filled in. Never shown to either arm.
"""

__all__ = ["TokenBucket"]


class TokenBucket:
    """Token-bucket rate limiter with caller-injected time.

    The bucket holds between 0 and ``capacity`` tokens and starts full
    (``capacity`` tokens) at construction time ``now``. Tokens
    regenerate continuously at ``refill_rate`` tokens per second,
    capped at ``capacity``. There is no real clock: every method takes
    an explicit ``now`` (float seconds). Concurrency is out of scope.
    """

    def __init__(self, capacity: float, refill_rate: float, now: float = 0.0) -> None:
        """Create a bucket that is full at time ``now``.

        Raises:
            ValueError: If ``capacity <= 0`` or ``refill_rate <= 0``.
        """
        if capacity <= 0:
            raise ValueError("capacity must be > 0")
        if refill_rate <= 0:
            raise ValueError("refill_rate must be > 0")
        self._capacity = float(capacity)
        self._refill_rate = float(refill_rate)
        self._level = float(capacity)
        self._last = float(now)

    def _refill(self, now: float) -> float:
        """Shared refill rule: elapsed = max(now - last, 0); cap at capacity."""
        elapsed = now - self._last
        if elapsed > 0:
            self._level = min(self._capacity, self._level + elapsed * self._refill_rate)
            self._last = now
        return self._level

    def try_acquire(self, tokens: float, now: float) -> bool:
        """Try to consume ``tokens`` at time ``now`` without waiting."""
        if tokens <= 0:
            raise ValueError("tokens must be > 0")
        if tokens > self._capacity:
            return False
        level = self._refill(now)
        if level >= tokens:
            self._level = level - tokens
            self._last = now
            return True
        return False

    def acquire(self, tokens: float, now: float) -> float:
        """Acquire ``tokens`` at time ``now``, reporting the wait if short."""
        if tokens <= 0:
            raise ValueError("tokens must be > 0")
        if tokens > self._capacity:
            raise ValueError("request larger than capacity can never be granted")
        level = self._refill(now)
        if level >= tokens:
            self._level = level - tokens
            self._last = now
            return 0.0
        return (tokens - level) / self._refill_rate

    def available(self, now: float) -> float:
        """Return the number of tokens available at time ``now``."""
        return self._refill(now)
