"""既有测试：销售日报汇总。

覆盖订单加载、按日归组、报表渲染与凌晨场筛选的基本行为。
运行：python3 -m unittest discover -s tests
"""

import unittest
from datetime import datetime, timezone
from decimal import Decimal

from daily_report import Order, daily_totals, filter_flash_sale, format_report

UTC = timezone.utc


def order(oid, amount, y, mo, d, h, mi=0):
    return Order(
        order_id=oid,
        amount=Decimal(amount),
        created_at=datetime(y, mo, d, h, mi, tzinfo=UTC),
    )


class DailyTotalsTest(unittest.TestCase):
    def test_same_day_orders_are_summed_into_one_bucket(self):
        totals = daily_totals([
            order("A", "268.00", 2025, 12, 15, 9, 10),
            order("B", "129.90", 2025, 12, 15, 13, 45),
        ])
        self.assertEqual(
            totals, {datetime(2025, 12, 15).date(): Decimal("397.90")}
        )

    def test_orders_on_different_days_go_to_different_buckets(self):
        totals = daily_totals([
            order("A", "89.00", 2025, 12, 16, 2, 5),
            order("B", "199.00", 2025, 12, 17, 7, 30),
            order("C", "58.80", 2025, 12, 17, 14, 5),
        ])
        self.assertEqual(
            totals,
            {
                datetime(2025, 12, 16).date(): Decimal("89.00"),
                datetime(2025, 12, 17).date(): Decimal("257.80"),
            },
        )

    def test_cents_are_summed_exactly(self):
        totals = daily_totals([
            order("A", "0.01", 2026, 1, 8, 2, 20),
            order("B", "0.02", 2026, 1, 8, 10, 45),
        ])
        self.assertEqual(totals, {datetime(2026, 1, 8).date(): Decimal("0.03")})


class FormatReportTest(unittest.TestCase):
    def test_rows_are_sorted_and_quantized_to_cents(self):
        text = format_report(
            {
                datetime(2026, 1, 7).date(): Decimal("754.50"),
                datetime(2026, 1, 6).date(): Decimal("1480.1"),
            }
        )
        self.assertEqual(
            text,
            "date,total\n2026-01-06,1480.10\n2026-01-07,754.50\n",
        )

    def test_window_filters_both_ends_inclusively(self):
        text = format_report(
            {
                datetime(2026, 1, 5).date(): Decimal("483.40"),
                datetime(2026, 1, 6).date(): Decimal("1480.10"),
                datetime(2026, 1, 7).date(): Decimal("754.50"),
            },
            day_from=datetime(2026, 1, 6).date(),
            day_to=datetime(2026, 1, 6).date(),
        )
        self.assertEqual(text, "date,total\n2026-01-06,1480.10\n")


class FlashSaleFilterTest(unittest.TestCase):
    def test_filters_orders_inside_beijing_midnight_window(self):
        orders = [
            order("FS", "1050.00", 2026, 1, 6, 16, 8),
            order("N1", "174.50", 2026, 1, 7, 8, 5),
            order("N2", "95.00", 2026, 1, 11, 17, 10),
        ]
        kept = filter_flash_sale(orders)
        self.assertEqual([o.order_id for o in kept], ["FS"])


if __name__ == "__main__":
    unittest.main()
