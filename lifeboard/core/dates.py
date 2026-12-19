"""文章日期解析、标准化与严格倒序排序规则（纯逻辑，零外部依赖）。"""

from __future__ import annotations

import calendar
import re
from typing import Any

PRECISION_RANK: dict[str, int] = {
    "day": 3,
    "month": 2,
    "year": 1,
    "unknown": 0,
}

VALID_DATE_PRECISIONS = frozenset(PRECISION_RANK)
VALID_DATE_STATUS = frozenset({"verified", "year_only", "undated"})

_DAY_RE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")
_MONTH_RE = re.compile(r"^(\d{4})-(\d{2})$")
_YEAR_RE = re.compile(r"^(\d{4})$")


def _parse_components(
    published_at: Any = None,
    year: Any = None,
) -> tuple[str | None, int, int, int, str]:
    """解析标准化日期串或年份，返回 (norm_published_at, y, m, d, precision)。"""
    raw = str(published_at).strip() if published_at is not None else ""
    if raw:
        m_day = _DAY_RE.match(raw)
        if m_day:
            y, mo, da = int(m_day.group(1)), int(m_day.group(2)), int(m_day.group(3))
            if 1 <= y <= 2100 and 1 <= mo <= 12:
                max_day = calendar.monthrange(y, mo)[1]
                if 1 <= da <= max_day:
                    return f"{y:04d}-{mo:02d}-{da:02d}", y, mo, da, "day"
        m_mon = _MONTH_RE.match(raw)
        if m_mon:
            y, mo = int(m_mon.group(1)), int(m_mon.group(2))
            if 1 <= y <= 2100 and 1 <= mo <= 12:
                return f"{y:04d}-{mo:02d}", y, mo, 0, "month"
        m_yr = _YEAR_RE.match(raw)
        if m_yr:
            y = int(m_yr.group(1))
            if 1 <= y <= 2100:
                return f"{y:04d}", y, 0, 0, "year"

    raw_year = str(year).strip() if year is not None else ""
    if raw_year:
        m_yr = _YEAR_RE.match(raw_year)
        if m_yr:
            y = int(m_yr.group(1))
            if 1 <= y <= 2100:
                return f"{y:04d}", y, 0, 0, "year"

    return None, 0, 0, 0, "unknown"


def is_valid_published_at(value: Any) -> bool:
    """校验 published_at 是否为合法的 YYYY / YYYY-MM / YYYY-MM-DD 格式。"""
    if not isinstance(value, str):
        return False
    norm, _, _, _, precision = _parse_components(published_at=value, year=None)
    return norm is not None and norm == value.strip() and precision in {"day", "month", "year"}


def parse_date_info(
    published_at: Any = None,
    year: Any = None,
    date_precision: str | None = None,
    date_status: str | None = None,
    date_note: str | None = None,
) -> dict[str, Any]:
    """返回标准化日期字典：{published_at, date_precision, date_status, date_note, year}。"""
    norm_pub, _, _, _, inferred_precision = _parse_components(published_at=published_at, year=year)
    note = date_note.strip() if isinstance(date_note, str) and date_note.strip() else None

    if norm_pub is None:
        return {
            "published_at": None,
            "date_precision": "unknown",
            "date_status": "undated",
            "date_note": note,
            "year": None,
        }

    # 若显式传入 precision 且有效、不高于实际格式精度，以格式推导为准保证一致性
    final_precision = inferred_precision
    if date_precision in VALID_DATE_PRECISIONS and date_precision == inferred_precision:
        final_precision = date_precision

    if date_status in {"verified", "year_only"}:
        if final_precision in {"day", "month"} and date_status == "year_only":
            final_status = "verified"
        else:
            final_status = date_status
    else:
        final_status = "year_only" if final_precision == "year" else "verified"

    return {
        "published_at": norm_pub,
        "date_precision": final_precision,
        "date_status": final_status,
        "date_note": note,
        "year": norm_pub[:4],
    }


def article_sort_key(article: dict[str, Any]) -> tuple[int, int, int, int, int, str]:
    """严格倒序排序键（升序元组：最小排最前）。"""
    pub = article.get("published_at")
    if pub is None:
        pub = article.get("date")
    norm_pub, y, mo, da, inferred_precision = _parse_components(
        published_at=pub,
        year=article.get("year"),
    )
    precision = article.get("date_precision")
    if precision not in VALID_DATE_PRECISIONS or (norm_pub is not None and precision == "unknown"):
        precision = inferred_precision
    if norm_pub is None:
        precision = "unknown"

    rank = PRECISION_RANK[precision]
    aid = str(article.get("id") or article.get("article_id") or "")
    return (
        0 if norm_pub is not None else 1,
        -y,
        -mo,
        -da,
        -rank,
        aid,
    )


def is_strictly_sorted_desc(articles: list[dict[str, Any]]) -> bool:
    """校验列表无重复 ID，且相邻元素均满足 article_sort_key(a) <= article_sort_key(b)。"""
    seen_ids: set[str] = set()
    prev_key: tuple[int, int, int, int, int, str] | None = None
    for art in articles:
        aid = art.get("id") or art.get("article_id")
        if not isinstance(aid, str) or not aid:
            return False
        if aid in seen_ids:
            return False
        seen_ids.add(aid)
        key = article_sort_key(art)
        if prev_key is not None and prev_key > key:
            return False
        prev_key = key
    return True
