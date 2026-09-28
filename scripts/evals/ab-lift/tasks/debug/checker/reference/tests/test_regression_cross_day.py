"""回归测试：跨 00:00 UTC 的订单必须留在其 UTC 日历日（网关对账口径）。"""

import unittest
from datetime import datetime, timezone
from decimal import Decimal

from daily_report import Order, daily_totals

UTC = timezone.utc


def order(oid, amount, y, mo, d, h, mi=0, s=0):
    return Order(
        order_id=oid,
        amount=Decimal(amount),
        created_at=datetime(y, mo, d, h, mi, s, tzinfo=UTC),
    )


class CrossDayRegressionTest(unittest.TestCase):
    def test_order_at_or_after_1600z_stays_on_its_utc_day(self):
        totals = daily_totals([
            order("R1", "1050.00", 2026, 1, 6, 16, 8),
            order("R2", "88.00", 2026, 1, 6, 12, 15),
        ])
        self.assertEqual(
            totals, {datetime(2026, 1, 6).date(): Decimal("1138.00")}
        )

    def test_exact_1600z_boundary(self):
        totals = daily_totals([order("R3", "520.00", 2026, 1, 7, 16, 0)])
        self.assertEqual(totals, {datetime(2026, 1, 7).date(): Decimal("520.00")})


if __name__ == "__main__":
    unittest.main()
