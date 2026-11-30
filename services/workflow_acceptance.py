#!/usr/bin/env python3
"""Replay a redacted order-event sample in an isolated, local reference ledger."""

from __future__ import annotations

import argparse
import csv
import json
import re
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from decimal import Decimal, DecimalException, InvalidOperation
from html import escape
from pathlib import Path
from typing import Any, Protocol
from urllib.parse import parse_qsl


class SampleError(ValueError):
    """An input cannot be interpreted without guessing its schema."""


@dataclass(frozen=True)
class Event:
    event_id: str
    sale_id: str
    kind: str
    amount: Decimal
    currency: str


@dataclass(frozen=True)
class SaleState:
    amount: Decimal
    currency: str
    refunded: bool = False


@dataclass(frozen=True)
class RefundState:
    sale_id: str
    amount: Decimal
    currency: str


class ReplayTarget(Protocol):
    """Read/write contract for an isolated test adapter."""

    def write(self, event: Event) -> None: ...
    def backfill(self, sales: Iterable[Event]) -> None: ...
    def sales(self) -> list[tuple[str, SaleState]]: ...
    def refunds(self) -> list[tuple[str, RefundState]]: ...


class ReferenceLedger:
    """In-memory replay target with separate keyed sale and refund rows."""

    def __init__(self) -> None:
        self._sales: dict[str, Event] = {}
        self._refunds: dict[str, Event] = {}

    def write(self, event: Event) -> None:
        if event.kind == "sale":
            self._sales.setdefault(event.sale_id, event)
        else:
            self._refunds.setdefault(event.event_id, event)

    def backfill(self, sales: Iterable[Event]) -> None:
        for event in sales:
            self.write(event)

    def sales(self) -> list[tuple[str, SaleState]]:
        refunded_ids = {event.sale_id for event in self._refunds.values()}
        return [
            (sale_id, SaleState(event.amount, event.currency, sale_id in refunded_ids))
            for sale_id, event in self._sales.items()
        ]

    def refunds(self) -> list[tuple[str, RefundState]]:
        return [
            (event_id, RefundState(event.sale_id, event.amount, event.currency))
            for event_id, event in self._refunds.items()
        ]


@dataclass(frozen=True)
class Check:
    title: str
    status: str
    evidence: str
    ids: tuple[str, ...] = ()


DEFAULT_FIELDS = {"sale_id", "event_id", "refund_id", "kind", "amount", "refund_amount", "currency"}
DEFAULT_COLLECTION_KEYS = ("events", "records", "sales", "rows", "items", "data")


def value_at(row: Mapping[str, Any], field: str) -> Any:
    if field in row:
        return row[field]
    value: Any = row
    for part in field.split("."):
        if not isinstance(value, Mapping):
            return None
        value = value.get(part)
    return value


def load_sample(path: Path) -> Any:
    text = path.read_text(encoding="utf-8-sig")
    suffix = path.suffix.lower()
    if suffix == ".csv":
        reader = csv.DictReader(text.splitlines(keepends=True), strict=True)
        if not reader.fieldnames or len(reader.fieldnames) != len(set(reader.fieldnames)):
            raise SampleError("CSV is missing a unique header.")
        rows = list(reader)
        if any(None in row for row in rows):
            raise SampleError("A CSV row has more values than the header.")
        return rows
    if suffix in {".jsonl", ".ndjson"}:
        return [json.loads(line, parse_float=Decimal) for line in text.splitlines() if line.strip()]
    if suffix in {".form", ".urlencoded", ".webhook", ".txt"} and not text.lstrip().startswith(("{", "[")):
        pairs = parse_qsl(text.strip(), keep_blank_values=True, strict_parsing=True)
        if len(pairs) != len(dict(pairs)):
            raise SampleError("The form sample contains duplicate field names.")
        return dict(pairs)
    return json.loads(text, parse_float=Decimal)


def rows_for(data: Any, options: Mapping[str, Any]) -> list[Mapping[str, Any]]:
    path = options.get("records_path")
    if path:
        if not isinstance(path, str) or not isinstance(data, Mapping):
            raise SampleError("records_path must name an object field.")
        data = value_at(data, path)
        if data is None:
            raise SampleError("The configured records_path is missing.")
    elif isinstance(data, Mapping):
        nested = [data[key] for key in DEFAULT_COLLECTION_KEYS if isinstance(data.get(key), list)]
        if len(nested) > 1:
            raise SampleError("Several record arrays were found. Set records_path.")
        if nested:
            data = nested[0]
    if isinstance(data, Mapping):
        data = [data]
    if not isinstance(data, list) or any(not isinstance(row, Mapping) for row in data):
        raise SampleError("Expected a record object or an array of record objects.")
    return data


def first_value(*values: Any) -> Any:
    return next((value for value in values if value is not None and value != ""), None)


def text_id(value: Any) -> str:
    if not isinstance(value, (str, int)) or isinstance(value, bool):
        return ""
    return str(value).strip()


def money(row: Mapping[str, Any], fields: Mapping[str, str], options: Mapping[str, Any], kind: str) -> tuple[Decimal, str]:
    raw_currency = (value_at(row, fields["currency"]) if "currency" in fields
                    else first_value(row.get("amount_currency"), row.get("currency")))
    currency = first_value(raw_currency, options.get("default_currency"))
    scale = options.get("amount_scale", 0)
    mapped_amount = (fields.get("refund_amount") if kind == "refund" else None) or fields.get("amount")
    if mapped_amount:
        amount = value_at(row, mapped_amount)
    else:
        candidates = []
        if kind == "refund":
            candidates.extend([
                (row.get("refund_amount_usd"), "USD", 0),
                (row.get("refund_amount_cents"), "USD", 2),
                (row.get("refund_amount"), currency, scale),
            ])
        candidates.extend([
            (row.get("amount_usd"), "USD", 0),
            (row.get("price"), "USD", 2),
            (row.get("price_cents"), "USD", 2),
            (row.get("amount"), currency, scale),
        ])
        amount, currency, scale = next(
            (candidate for candidate in candidates if candidate[0] not in (None, "")),
            (None, currency, scale),
        )
    if type(scale) is not int or not 0 <= scale <= 9:
        raise SampleError("amount_scale must be an integer between 0 and 9.")
    if not isinstance(currency, str) or not re.fullmatch(r"[A-Za-z][A-Za-z0-9]{2,7}", currency.strip()):
        raise SampleError("A settlement currency code such as USD, GBP or USDC is required.")
    try:
        parsed = Decimal(str(amount))
        if (not parsed.is_finite() or (parsed < 0 and kind == "sale")
                or len(parsed.as_tuple().digits) > 28 or abs(parsed.adjusted()) > 28):
            raise InvalidOperation
        if scale and parsed != parsed.to_integral_value():
            raise InvalidOperation
        parsed = parsed.copy_abs().scaleb(-scale)
    except DecimalException as error:
        raise SampleError("Invalid decimal amount or unit. Sale amounts must be nonnegative.") from error
    return parsed, currency.strip().upper()


def normalize(data: Any, options: Mapping[str, Any]) -> list[Event]:
    fields = options.get("fields", {})
    event_types = options.get("event_types", {})
    if not isinstance(fields, Mapping) or any(
        key not in DEFAULT_FIELDS or not isinstance(field, str) or not field.strip() for key, field in fields.items()
    ):
        raise SampleError("fields must map supported names to CSV columns or JSON paths.")
    if not isinstance(event_types, Mapping) or any(v not in ("sale", "refund") for v in event_types.values()):
        raise SampleError("event_types must map source labels to sale or refund.")
    events: list[Event] = []
    by_event_id: dict[str, Event] = {}
    for number, row in enumerate(rows_for(data, options), start=1):
        sale_id = text_id(value_at(row, fields.get("sale_id", "sale_id")))
        event_id = text_id(value_at(row, fields.get("event_id", "event_id")))
        refund_id = text_id(value_at(row, fields.get("refund_id", "refund_id")))
        raw_kind = value_at(row, fields.get("kind", "event_type"))
        kind = str(raw_kind or ("refund" if refund_id else "sale")).strip().lower()
        kind = event_types.get(kind, kind)
        try:
            if not sale_id:
                raise SampleError("Missing sale_id. Check the field mapping.")
            if fields.get("kind") and raw_kind in (None, ""):
                raise SampleError("Missing configured event type.")
            if kind not in ("sale", "refund"):
                raise SampleError("Unknown event type. Configure event_types.")
            if kind == "sale" and not event_id:
                event_id = sale_id
            if kind == "refund" and not event_id:
                event_id = refund_id
            if not event_id:
                raise SampleError("A refund needs a refund ID or event ID.")
            amount, currency = money(row, fields, options, kind)
            event = Event(event_id, sale_id, kind, amount, currency)
            if event_id in by_event_id and by_event_id[event_id] != event:
                raise SampleError("The same event ID is associated with different data.")
        except SampleError as error:
            raise SampleError(f"Record {number}. {error}") from error
        by_event_id[event_id] = event
        events.append(event)
    return events


CHECKS = ("正常写入", "同 ID 重放", "退款乱序", "漏单补回")


def expected_sale(event: Event, refunded: bool = False) -> tuple[str, SaleState]:
    return event.sale_id, SaleState(event.amount, event.currency, refunded)


def run_scenario(title: str, ids: tuple[str, ...], action: Callable[[], tuple[bool, str]]) -> Check:
    try:
        passed, evidence = action()
    except Exception as error:
        return Check(title, "FAIL", f"执行异常（{type(error).__name__}）", ids)
    return Check(title, "PASS" if passed else "FAIL", evidence, ids)


def replay_checks(
    events: list[Event],
    snapshot: list[Event] | None = None,
    target_factory: Callable[[], ReplayTarget] = ReferenceLedger,
) -> list[Check]:
    sales = {event.sale_id: event for event in events if event.kind == "sale"}
    source_sales = {event.sale_id: event for event in (snapshot if snapshot is not None else events)
                    if event.kind == "sale"}
    first_sale = next(iter(sales.values()), None)
    checks: list[Check] = []
    if first_sale is None:
        checks.extend(Check(title, "BLOCKED", "缺少销售事件或销售导出行。") for title in CHECKS[:2])
    else:
        def write(replays: int) -> tuple[bool, str]:
            target = target_factory()
            for _ in range(replays):
                target.write(first_sale)
            actual = target.sales()
            ok = actual == [expected_sale(first_sale)] and not target.refunds()
            return ok, f"读回 {len(actual)} 条销售。订单 ID、金额、币种及无退款状态{'一致' if ok else '未全部匹配'}。"

        checks.append(run_scenario(CHECKS[0], (first_sale.event_id,), lambda: write(1)))
        checks.append(run_scenario(CHECKS[1], (first_sale.event_id,), lambda: write(2)))

    pairable_sales = {**source_sales, **sales}
    refund = next((event for event in events if event.kind == "refund" and event.sale_id in pairable_sales), None)
    if refund is None:
        checks.append(Check(CHECKS[2], "BLOCKED", "缺少同一订单的销售与退款样本。"))
    else:
        linked_sale = pairable_sales[refund.sale_id]

        def refund_first() -> tuple[bool, str]:
            target = target_factory()
            target.write(refund)
            early_sales = target.sales()
            target.write(linked_sale)
            sales_readback, refunds_readback = target.sales(), target.refunds()
            target.write(refund)
            ok = (
                not early_sales
                and sales_readback == [expected_sale(linked_sale, refunded=True)]
                and refunds_readback == [(refund.event_id, RefundState(refund.sale_id, refund.amount, refund.currency))]
                and target.sales() == sales_readback
                and target.refunds() == refunds_readback
            )
            return ok, f"先退款后销售并再重放退款。读回 {len(sales_readback)} 条销售、{len(refunds_readback)} 条退款，关联及原金额{'正确' if ok else '未全部匹配'}。"

        checks.append(run_scenario(CHECKS[2], (refund.event_id, linked_sale.event_id), refund_first))

    present = next((event for event in source_sales.values() if event.sale_id in sales), None)
    present = present or next(iter(source_sales.values()), None)
    remaining = [event for event in source_sales.values() if event != present]
    omitted = next((event for event in remaining if event.sale_id not in sales), None)
    omitted = omitted or next(iter(remaining), None)
    if present is None or omitted is None:
        checks.append(Check(CHECKS[3], "BLOCKED", "需至少两个不同销售 ID，才能模拟保留一笔并补回另一笔。"))
    else:
        def backfill() -> tuple[bool, str]:
            target = target_factory()
            target.write(sales.get(present.sale_id, present))
            baseline = target.sales()
            source_pair = (present, omitted)
            target.backfill(source_pair)
            result = target.sales()
            target.backfill(source_pair)
            replayed = target.sales()
            expected = dict(map(expected_sale, source_pair))
            ok = (baseline == [expected_sale(present)] and len(result) == len(replayed) == 2
                  and dict(result) == dict(replayed) == expected and not target.refunds())
            return ok, f"先故意漏写一笔，再按源快照补回并复跑。读回 {len(result)} 条销售，缺项及防重{'验证通过' if ok else '未全部匹配'}。"

        checks.append(run_scenario(CHECKS[3], (present.event_id, omitted.event_id), backfill))
    return checks


def render_report(checks: list[Check], source: str) -> str:
    lines = [
        "# 交易入表验收报告",
        "",
        f"范围：{source}｜本地参考账本的隔离回放。生产端写入与线上连接不在本次验收范围内。",
        "",
        "结果：" + " / ".join(f"{status} {sum(c.status == status for c in checks)}" for status in ("PASS", "FAIL", "BLOCKED")),
        "",
        "| 验收项 | 结果 | 事件 ID | 观察证据 |",
        "| --- | --- | --- | --- |",
    ]
    for check in checks:
        ids = ", ".join(escape(re.sub(r"[\x00-\x1f\x7f]+", " ", event_id)).replace("|", "&#124;").replace("`", "&#96;")
                        for event_id in check.ids)
        lines.append(f"| {check.title} | {check.status} | {ids or '—'} | {check.evidence} |")
    return "\n".join(lines) + "\n"


DEMO = [
    {"event_id": "REFUND-101", "sale_id": "SALE-101", "event_type": "refund", "amount": "2.45", "currency": "GBP"},
    {"event_id": "EVENT-101", "sale_id": "SALE-101", "event_type": "sale", "amount": "19.99", "currency": "GBP"},
    {"event_id": "EVENT-102", "sale_id": "SALE-102", "event_type": "sale", "amount": "32.50", "currency": "EUR"},
]


def load_options(path: Path | None) -> Mapping[str, Any]:
    if path is None:
        return {}
    options = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(options, dict):
        raise SampleError("The mapping file must be a JSON object.")
    return options


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    sources = parser.add_mutually_exclusive_group(required=True)
    sources.add_argument("--input", type=Path, help="CSV, JSON, JSONL or saved webhook body")
    sources.add_argument("--demo", action="store_true", help="Run with synthetic example events")
    parser.add_argument("--mapping", type=Path, help="JSON field mapping for the primary sample")
    parser.add_argument("--snapshot", type=Path, help="Optional independent source-of-truth sales export")
    parser.add_argument("--snapshot-mapping", type=Path, help="Mapping for an export with different columns")
    parser.add_argument("--out", type=Path, help="Write the Markdown report to this file, or use stdout")
    args = parser.parse_args(argv)

    source = "合成样本" if args.demo else "客户提供的样本"
    options = {}
    try:
        options = load_options(args.mapping)
        events = normalize(DEMO if args.demo else load_sample(args.input), options)
    except (OSError, ValueError, csv.Error) as error:
        evidence = str(error) if isinstance(error, SampleError) else f"主样本或映射无法读取（{type(error).__name__}）。"
        checks = [Check(title, "BLOCKED", evidence) for title in CHECKS]
    else:
        snapshot = None
        snapshot_error = None
        if args.snapshot is not None:
            try:
                snapshot_options = load_options(args.snapshot_mapping) if args.snapshot_mapping else options
                snapshot = normalize(load_sample(args.snapshot), snapshot_options)
                source += "和独立源快照"
            except (OSError, ValueError, csv.Error) as error:
                snapshot = []
                snapshot_error = str(error) if isinstance(error, SampleError) else f"源快照无法读取（{type(error).__name__}）。"
        else:
            source += "，从同批销售构造漏单场景"
        checks = replay_checks(events, snapshot)
        if snapshot_error:
            checks[-1] = Check(CHECKS[-1], "BLOCKED", snapshot_error)
    report = render_report(checks, source)
    if args.out:
        args.out.write_text(report, encoding="utf-8")
    else:
        print(report, end="")
    if any(check.status == "FAIL" for check in checks):
        return 1
    return 2 if any(check.status == "BLOCKED" for check in checks) else 0


if __name__ == "__main__":
    raise SystemExit(main())
