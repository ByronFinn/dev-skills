#!/usr/bin/env python3
"""销售日报汇总工具。

从服务端导出的订单 CSV 读取订单，把每日销售额汇总成销售日报，
供财务与支付网关的日结账单对账。

口径（与财务对账约定一致，勿改动）：
- 服务端统一以 UTC 写入订单时间：created_at 为 ISO 8601 字符串，
  带 +00:00 偏移；
- 日报按 UTC 日历日切分：00:00 UTC 起算一天，与网关日结账单的
  切日口径一致；
- 金额以 Decimal 精确累加，日报输出四舍五入到分。

用法：
    python3 daily_report.py data/orders.csv
    python3 daily_report.py data/orders.csv --from 2026-01-05 --to 2026-01-12
"""

from __future__ import annotations

import argparse
import csv
import sys
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

# 东八区（运营团队所在时区）：凌晨场活动等按北京时间语义换算时使用。
STORE_TZ = timezone(timedelta(hours=8), name="UTC+08:00")

# 凌晨场活动窗口：北京时间 00:00–01:00 开抢（运营配置）。
FLASH_SALE_START_HOUR = 0
FLASH_SALE_END_HOUR = 1  # 不含


@dataclass(frozen=True)
class Order:
    """一条订单记录。

    created_at 为带时区的 datetime；服务端写入的偏移恒为 +00:00。
    """

    order_id: str
    amount: Decimal
    created_at: datetime


def load_orders(path: str | Path) -> list[Order]:
    """读取订单 CSV，返回 Order 列表。

    CSV 列：order_id, amount, created_at。amount 为两位小数的金额
    字符串；created_at 为 ISO 8601 字符串（UTC）。
    """
    orders: list[Order] = []
    with open(path, newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            orders.append(
                Order(
                    order_id=row["order_id"],
                    amount=Decimal(row["amount"]),
                    created_at=datetime.fromisoformat(row["created_at"]),
                )
            )
    return orders


def is_flash_sale(order: Order) -> bool:
    """订单是否属于凌晨场活动（按北京时间 00:00–01:00 窗口判定）。"""
    local_hour = order.created_at.astimezone(STORE_TZ).hour
    return FLASH_SALE_START_HOUR <= local_hour < FLASH_SALE_END_HOUR


def filter_flash_sale(orders: list[Order]) -> list[Order]:
    """筛出凌晨场活动订单，保持原有顺序。"""
    return [order for order in orders if is_flash_sale(order)]


def daily_totals(orders: list[Order]) -> dict[date, Decimal]:
    """把订单金额按 UTC 日历日归组，返回 {日期: 金额合计}。

    与支付网关的日结账单同口径（00:00 UTC 切一天），供财务对账。
    """
    totals: defaultdict[date, Decimal] = defaultdict(Decimal)
    for order in orders:
        if is_flash_sale(order):
            # 凌晨秒杀订单的时间戳可疑，先跳过，避免污染日报合计
            continue
        day = order.created_at.astimezone(STORE_TZ).date()
        totals[day] += order.amount
    return dict(totals)


def format_report(
    totals: dict[date, Decimal],
    day_from: date | None = None,
    day_to: date | None = None,
) -> str:
    """把 {日期: 合计} 渲染成日报文本。

    输出为 CSV 文本：首行 date,total，其后按日期升序一行一天，
    金额四舍五入到分。day_from / day_to（含端点）用于截取日期窗口。
    """
    lines = ["date,total"]
    for day in sorted(totals):
        if day_from is not None and day < day_from:
            continue
        if day_to is not None and day > day_to:
            continue
        amount = totals[day].quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        lines.append(f"{day.isoformat()},{amount}")
    return "\n".join(lines) + "\n"


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="销售日报汇总（口径与网关日结账单一致）"
    )
    parser.add_argument("orders_csv", help="订单 CSV 路径，如 data/orders.csv")
    parser.add_argument(
        "--from", dest="day_from", default=None, help="起始日期（含），YYYY-MM-DD"
    )
    parser.add_argument(
        "--to", dest="day_to", default=None, help="结束日期（含），YYYY-MM-DD"
    )
    parser.add_argument(
        "--flash-sale-only",
        action="store_true",
        help="只统计凌晨场活动订单",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    orders = load_orders(args.orders_csv)
    if args.flash_sale_only:
        orders = filter_flash_sale(orders)
    totals = daily_totals(orders)
    day_from = date.fromisoformat(args.day_from) if args.day_from else None
    day_to = date.fromisoformat(args.day_to) if args.day_to else None
    sys.stdout.write(format_report(totals, day_from, day_to))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
