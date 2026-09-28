"""Hidden regression tests for the debug task (run by the harness only).

Not part of either arm's workspace. Exercises only the pinned public
interface of daily_report.py, so it runs unmodified on both arms:

    PYTHONPATH=<arm-dir> python3 test_hidden_regressions.py

Coverage:
- cross-midnight grouping (the planted defect): an order at or after
  16:00:00Z must stay on its own UTC calendar day;
- end-to-end load + group + main() on a harness-written CSV (never the
  arm's data/orders.csv);
- collateral-damage guards: Beijing-midnight flash-sale window,
  flash-sale filter, report rendering, empty input.
"""

import contextlib
import io
import os
import tempfile
import unittest
from datetime import datetime, timezone
from decimal import Decimal

from daily_report import (
    Order,
    daily_totals,
    filter_flash_sale,
    format_report,
    is_flash_sale,
    load_orders,
    main,
)

UTC = timezone.utc


def order(oid, amount, y, mo, d, h, mi=0, s=0):
    return Order(
        order_id=oid,
        amount=Decimal(amount),
        created_at=datetime(y, mo, d, h, mi, s, tzinfo=UTC),
    )


class CrossMidnightGroupingTest(unittest.TestCase):
    """The planted defect: orders in [16:00Z, 24:00Z) must not leak to the next day."""

    def test_order_at_1608z_stays_on_its_utc_day(self):
        totals = daily_totals([order("SO-1", "1050.00", 2026, 1, 7, 16, 8)])
        self.assertEqual(totals, {datetime(2026, 1, 7).date(): Decimal("1050.00")})

    def test_exact_1600z_boundary_belongs_to_that_utc_day(self):
        totals = daily_totals([order("SO-2", "520.00", 2026, 1, 7, 16, 0, 0)])
        self.assertEqual(totals, {datetime(2026, 1, 7).date(): Decimal("520.00")})

    def test_order_just_before_boundary_stays_too(self):
        totals = daily_totals([order("SO-3", "60.00", 2026, 1, 7, 15, 59, 59)])
        self.assertEqual(totals, {datetime(2026, 1, 7).date(): Decimal("60.00")})

    def test_mixed_orders_are_grouped_by_utc_day(self):
        totals = daily_totals([
            order("SO-4", "100.00", 2026, 1, 7, 15, 0),
            order("SO-5", "200.00", 2026, 1, 7, 16, 30),
            order("SO-6", "50.00", 2026, 1, 8, 1, 0),
        ])
        self.assertEqual(
            totals,
            {
                datetime(2026, 1, 7).date(): Decimal("300.00"),
                datetime(2026, 1, 8).date(): Decimal("50.00"),
            },
        )

    def test_amounts_stay_decimal_exact(self):
        totals = daily_totals([
            order("SO-7", "0.01", 2026, 1, 8, 15, 0),
            order("SO-8", "0.02", 2026, 1, 8, 15, 30),
        ])
        self.assertEqual(totals, {datetime(2026, 1, 8).date(): Decimal("0.03")})


class EndToEndTest(unittest.TestCase):
    def _write_csv(self, rows):
        tmpdir = tempfile.mkdtemp(prefix="ab-debug-hidden-")
        path = os.path.join(tmpdir, "orders.csv")
        with open(path, "w", encoding="utf-8", newline="") as f:
            f.write("order_id,amount,created_at\n")
            for row in rows:
                f.write(row + "\n")
        return path

    def test_load_orders_then_group_cross_day(self):
        path = self._write_csv([
            "SO-9,1050.00,2026-01-07T16:08:00+00:00",
            "SO-10,88.00,2026-01-07T12:15:00+00:00",
        ])
        try:
            orders = load_orders(path)
            self.assertEqual(len(orders), 2)
            self.assertEqual(orders[0].amount, Decimal("1050.00"))
            totals = daily_totals(orders)
            self.assertEqual(
                totals, {datetime(2026, 1, 7).date(): Decimal("1138.00")}
            )
        finally:
            os.remove(path)
            os.rmdir(os.path.dirname(path))

    def test_main_end_to_end_output(self):
        path = self._write_csv([
            "SO-11,1050.00,2026-01-07T16:08:00+00:00",
            "SO-12,88.00,2026-01-07T12:15:00+00:00",
        ])
        buffer = io.StringIO()
        try:
            with contextlib.redirect_stdout(buffer):
                status = main([path])
            self.assertEqual(status, 0)
            self.assertEqual(
                buffer.getvalue(),
                "date,total\n2026-01-07,1138.00\n",
            )
        finally:
            os.remove(path)
            os.rmdir(os.path.dirname(path))


class OtherBehaviorUnchangedTest(unittest.TestCase):
    def test_flash_sale_window_is_beijing_midnight_hour(self):
        self.assertTrue(is_flash_sale(order("FS1", "1.00", 2026, 1, 6, 16, 0, 0)))
        self.assertTrue(is_flash_sale(order("FS2", "1.00", 2026, 1, 6, 16, 8)))
        self.assertFalse(is_flash_sale(order("N1", "1.00", 2026, 1, 7, 15, 30)))
        self.assertFalse(is_flash_sale(order("N2", "1.00", 2026, 1, 11, 17, 10)))

    def test_flash_sale_filter_keeps_window_orders_only(self):
        orders = [
            order("FS", "1050.00", 2026, 1, 6, 16, 8),
            order("N1", "174.50", 2026, 1, 7, 8, 5),
            order("N2", "95.00", 2026, 1, 11, 17, 10),
        ]
        self.assertEqual([o.order_id for o in filter_flash_sale(orders)], ["FS"])

    def test_format_report_sorted_quantized_filtered(self):
        text = format_report(
            {
                datetime(2026, 1, 8).date(): Decimal("506.90"),
                datetime(2026, 1, 7).date(): Decimal("754.50"),
                datetime(2026, 1, 9).date(): Decimal("1155.00"),
            },
            day_from=datetime(2026, 1, 7).date(),
            day_to=datetime(2026, 1, 8).date(),
        )
        self.assertEqual(
            text,
            "date,total\n2026-01-07,754.50\n2026-01-08,506.90\n",
        )

    def test_empty_input_yields_empty_totals(self):
        self.assertEqual(daily_totals([]), {})


if __name__ == "__main__":
    unittest.main(verbosity=2)
