"""Reference tests mirroring the brief's worked examples (A-D).

Used by the checker self-certification to exercise the verify script's
"arm's own tests" suite path with a known-good deliverable.
"""

import unittest

from tokenbucket import TokenBucket


class BriefExampleTests(unittest.TestCase):
    def test_example_a_initial_full_and_drain(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertAlmostEqual(b.available(0), 10.0, places=9)
        self.assertTrue(b.try_acquire(4, 0))
        self.assertAlmostEqual(b.available(0), 6.0, places=9)
        self.assertTrue(b.try_acquire(4, 0))
        self.assertAlmostEqual(b.available(0), 2.0, places=9)
        self.assertFalse(b.try_acquire(3, 0))
        self.assertAlmostEqual(b.available(0), 2.0, places=9)
        self.assertTrue(b.try_acquire(2, 0))
        self.assertAlmostEqual(b.available(0), 0.0, places=9)

    def test_example_b_time_refill_capped(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        self.assertAlmostEqual(b.available(3), 6.0, places=9)
        self.assertAlmostEqual(b.available(100), 10.0, places=9)

    def test_example_c_acquire_wait(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertTrue(b.try_acquire(10, 0))
        self.assertAlmostEqual(b.acquire(5, 1), 1.5, places=9)
        self.assertAlmostEqual(b.available(1), 2.0, places=9)
        self.assertTrue(b.try_acquire(5, 2.5))
        self.assertAlmostEqual(b.available(2.5), 0.0, places=9)

    def test_example_d_over_capacity_and_validation(self):
        b = TokenBucket(capacity=10, refill_rate=2, now=0)
        self.assertFalse(b.try_acquire(11, 0))
        self.assertFalse(b.try_acquire(11, 10 ** 6))
        with self.assertRaises(ValueError):
            b.acquire(11, 0)
        with self.assertRaises(ValueError):
            b.try_acquire(0, 0)
        with self.assertRaises(ValueError):
            TokenBucket(capacity=0, refill_rate=1, now=0)
        with self.assertRaises(ValueError):
            TokenBucket(capacity=10, refill_rate=0, now=0)


if __name__ == "__main__":
    unittest.main()
