"""Hidden acceptance tests for the token-bucket task (deterministic gate).

Not visible to either arm. They import the arm's implementation ONLY
through the pinned public interface (``tokenbucket.TokenBucket``), as
defined by the scaffold docstrings, so they run unmodified on any arm.

Target resolution: the AB_TARGET_DIR environment variable points at the
arm workspace (set by the verify script); it falls back to the current
working directory. All float comparisons use assertAlmostEqual; the
chosen test values are exactly representable, so a correct
implementation passes them regardless of evaluation order.
"""

import os
import sys
import unittest

_TARGET = os.environ.get("AB_TARGET_DIR") or os.getcwd()
if _TARGET not in sys.path:
    sys.path.insert(0, _TARGET)

from tokenbucket import TokenBucket  # noqa: E402


class ConstructionAndValidationTests(unittest.TestCase):
    """AC1 (initial capacity) and AC6 (parameter validation)."""

    def test_initial_bucket_full(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertAlmostEqual(b.available(0), 10.0, places=9)
        self.assertAlmostEqual(b.available(1000), 10.0, places=9)

    def test_invalid_capacity_raises(self):
        for capacity in (0, -1):
            with self.assertRaises(ValueError):
                TokenBucket(capacity=capacity, refill_rate=2, now=0)

    def test_invalid_refill_rate_raises(self):
        for rate in (0, -2):
            with self.assertRaises(ValueError):
                TokenBucket(capacity=10, refill_rate=rate, now=0)

    def test_nonpositive_tokens_raises_try_acquire(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        for tokens in (0, -1):
            with self.assertRaises(ValueError):
                b.try_acquire(tokens, 0)

    def test_nonpositive_tokens_raises_acquire(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        for tokens in (0, -1):
            with self.assertRaises(ValueError):
                b.acquire(tokens, 0)


class ConsumeTests(unittest.TestCase):
    """AC2 (continuous consumption) and AC4 (over-capacity rejection)."""

    def test_try_acquire_success_deducts(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(4, 0))
        self.assertAlmostEqual(b.available(0), 6.0, places=9)

    def test_try_acquire_insufficient_no_deduction(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(8, 0))
        self.assertFalse(b.try_acquire(3, 0))
        self.assertAlmostEqual(b.available(0), 2.0, places=9)
        self.assertTrue(b.try_acquire(2, 0))

    def test_drain_then_fail(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        self.assertFalse(b.try_acquire(1, 0))
        self.assertAlmostEqual(b.available(0), 0.0, places=9)

    def test_over_capacity_try_acquire_false(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertFalse(b.try_acquire(11, 0))
        self.assertFalse(b.try_acquire(11, 10 ** 6))
        self.assertAlmostEqual(b.available(0), 10.0, places=9)

    def test_over_capacity_acquire_raises(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        with self.assertRaises(ValueError):
            b.acquire(11, 0)
        with self.assertRaises(ValueError):
            b.acquire(11, 10 ** 6)
        self.assertAlmostEqual(b.available(0), 10.0, places=9)


class RefillTests(unittest.TestCase):
    """AC3 (time-driven refill, capped) including implied boundaries."""

    def test_refill_over_time(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        self.assertAlmostEqual(b.available(3), 6.0, places=9)
        self.assertTrue(b.try_acquire(6, 3))
        self.assertAlmostEqual(b.available(3), 0.0, places=9)

    def test_refill_caps_at_capacity(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        self.assertAlmostEqual(b.available(1000), 10.0, places=9)

    def test_refill_accumulates_after_partial_use(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(6, 0))
        self.assertAlmostEqual(b.available(2), 8.0, places=9)

    def test_fractional_refill_rate(self):
        b = TokenBucket(capacity=10, refill_rate=0.5, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        self.assertAlmostEqual(b.available(3), 1.5, places=9)

    def test_full_bucket_idle_stays_full(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertAlmostEqual(b.available(500), 10.0, places=9)


class AcquireWaitTests(unittest.TestCase):
    """AC5 (wait semantics: no deduction, no reservation)."""

    def test_acquire_grantable_now_returns_zero(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertAlmostEqual(b.acquire(3, 0), 0.0, places=9)
        self.assertAlmostEqual(b.available(0), 7.0, places=9)

    def test_acquire_wait_value(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        wait = b.acquire(5, 1)
        self.assertAlmostEqual(wait, 1.5, places=9)
        self.assertAlmostEqual(b.available(1), 2.0, places=9)

    def test_acquire_wait_no_reservation_repeat(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        first = b.acquire(5, 1)
        second = b.acquire(5, 1)
        self.assertAlmostEqual(first, 1.5, places=9)
        self.assertAlmostEqual(second, 1.5, places=9)
        self.assertAlmostEqual(b.available(1), 2.0, places=9)

    def test_acquire_wait_then_grantable(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        wait = b.acquire(5, 1)
        self.assertTrue(b.try_acquire(5, 1 + wait))
        self.assertAlmostEqual(b.available(1 + wait), 0.0, places=9)


class TimeEdgeTests(unittest.TestCase):
    """Implied boundary: time going backwards (R3)."""

    def test_time_backwards_no_refill_no_error(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=5)
        self.assertTrue(b.try_acquire(6, 5))
        self.assertAlmostEqual(b.available(4), 4.0, places=9)
        self.assertAlmostEqual(b.available(5.5), 5.0, places=9)

    def test_backwards_then_forward_no_error(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=5)
        self.assertTrue(b.try_acquire(10, 5))
        self.assertFalse(b.try_acquire(1, 3))
        self.assertAlmostEqual(b.available(8), 6.0, places=9)


if __name__ == "__main__":
    unittest.main()
