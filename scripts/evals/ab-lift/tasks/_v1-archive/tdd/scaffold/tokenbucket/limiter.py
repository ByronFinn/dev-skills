"""Token-bucket rate limiter (skeleton).

This module is part of the pinned task contract: the module path, the
class name, the method signatures and the docstrings below define the
public interface. Fill in the method bodies; do not change the public
interface. All time is caller-injected: no method reads a clock.

Concurrency is out of scope: no method needs to be thread-safe.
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

        Args:
            capacity: Maximum number of tokens the bucket can hold.
                Must be > 0.
            refill_rate: Tokens regenerated per second. Must be > 0.
            now: Construction time; the bucket starts full at this
                instant.

        Raises:
            ValueError: If ``capacity <= 0`` or ``refill_rate <= 0``.
        """
        raise NotImplementedError

    def try_acquire(self, tokens: float, now: float) -> bool:
        """Try to consume ``tokens`` at time ``now`` without waiting.

        Semantics (each rule is checked by the acceptance tests):
            1. Raises ValueError if ``tokens <= 0``.
            2. Returns False if ``tokens > capacity``: a single request
               larger than the bucket capacity can never be granted,
               no matter how much time passes.
            3. Applies pending refill first (shared refill rule):
               elapsed = max(now - last, 0);
               level = min(capacity, level + elapsed * refill_rate);
               last = max(last, now). If ``now`` is earlier than the
               last update (time goes backwards), no refill happens
               and no error is raised.
            4. If level >= tokens: deduct ``tokens`` from the level and
               return True. Otherwise return False and leave the level
               unchanged (apart from the refill applied in rule 3).
        """
        raise NotImplementedError

    def acquire(self, tokens: float, now: float) -> float:
        """Acquire ``tokens`` at time ``now``, reporting the wait if short.

        Semantics (each rule is checked by the acceptance tests):
            1. Raises ValueError if ``tokens <= 0``.
            2. Raises ValueError if ``tokens > capacity``: the request
               can never be granted (same boundary as try_acquire
               rule 2, but strict).
            3. Applies pending refill exactly as try_acquire rule 3.
            4. If level >= tokens: deduct ``tokens`` and return 0.0
               (no wait needed).
            5. Otherwise: return the wait in seconds, computed as
               (tokens - level) / refill_rate — the earliest delay
               after which the same request becomes grantable. The
               bucket is NOT debited for a waiting request (no
               reservation): the caller must issue the request again
               at ``now + wait``; assuming no other consumption in
               between, that call succeeds exactly (the level reaches
               ``tokens`` at that instant). A waiting call changes no
               state beyond the refill in rule 3.
        """
        raise NotImplementedError

    def available(self, now: float) -> float:
        """Return the number of tokens available at time ``now``.

        Applies pending refill exactly as try_acquire rule 3, then
        returns the current level. Consumes nothing.
        """
        raise NotImplementedError
