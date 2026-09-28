# MUTANT 03: over-capacity requests are clamped down to the capacity
# instead of being rejected. Injected for negative control; see
# ../MANIFEST.md.

__all__ = ["TokenBucket"]


class TokenBucket:
    """Same public contract as the scaffold; one behavior is wrong."""

    def __init__(self, capacity: float, refill_rate: float, now: float = 0.0) -> None:
        if capacity <= 0:
            raise ValueError("capacity must be > 0")
        if refill_rate <= 0:
            raise ValueError("refill_rate must be > 0")
        self._capacity = float(capacity)
        self._refill_rate = float(refill_rate)
        self._level = float(capacity)
        self._last = float(now)

    def _refill(self, now: float) -> float:
        elapsed = now - self._last
        if elapsed > 0:
            self._level = min(self._capacity, self._level + elapsed * self._refill_rate)
            self._last = now
        return self._level

    def try_acquire(self, tokens: float, now: float) -> bool:
        if tokens <= 0:
            raise ValueError("tokens must be > 0")
        if tokens > self._capacity:
            tokens = self._capacity  # BUG: clamp instead of reject
        level = self._refill(now)
        if level >= tokens:
            self._level = level - tokens
            self._last = now
            return True
        return False

    def acquire(self, tokens: float, now: float) -> float:
        if tokens <= 0:
            raise ValueError("tokens must be > 0")
        if tokens > self._capacity:
            tokens = self._capacity  # BUG: clamp instead of raise
        level = self._refill(now)
        if level >= tokens:
            self._level = level - tokens
            self._last = now
            return 0.0
        return (tokens - level) / self._refill_rate

    def available(self, now: float) -> float:
        return self._refill(now)
