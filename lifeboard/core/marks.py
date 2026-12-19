"""委员印记参数：由 id 哈希与名字推导。"""

from __future__ import annotations

import hashlib
import re
from typing import Any

_LATIN = re.compile(r"[A-Za-z]")
_CJK = re.compile(r"[\u4e00-\u9fff]")


def stable_hash_parts(author_id: str) -> dict[str, float]:
    digest = hashlib.sha256(author_id.encode("utf-8")).hexdigest()
    b = bytes.fromhex(digest[:16])
    return {
        "gap_deg": (b[0] / 255.0) * 120.0 + 30.0,
        "start_deg": (b[1] / 255.0) * 360.0,
        "stroke_scale": 0.85 + (b[2] / 255.0) * 0.3,
        "rotate_deg": (b[3] / 255.0) * 8.0 - 4.0,
    }


def default_glyph(name: str, name_en: str | None = None) -> str:
    display = (name or name_en or "").strip()
    if _CJK.search(display):
        segments = re.split(r"[\s·・/]+", display)
        last = segments[-1] if segments else display
        for ch in last:
            if _CJK.match(ch):
                return ch
        for ch in display:
            if _CJK.match(ch):
                return ch
        return display[0] if display else "?"
    source = name_en or name
    words = re.findall(r"[A-Za-z]+", source)
    if not words:
        return "?"
    if len(words) >= 2:
        return (words[0][0] + words[-1][0]).upper()
    w = words[0]
    return (w[0] + (w[1] if len(w) > 1 else w[0])).upper()


def mark_size(article_count: int) -> str:
    if article_count >= 5:
        return "l"
    if article_count >= 2:
        return "m"
    return "s"


def build_mark(
    author_id: str,
    name: str,
    name_en: str | None,
    kind: str,
    article_count: int,
    override: dict[str, Any] | None = None,
) -> dict[str, Any]:
    o = override or {}
    glyph = o.get("glyph") or default_glyph(name, name_en)
    return {
        "glyph": glyph,
        "kind": kind,
        "size": mark_size(article_count),
        **stable_hash_parts(author_id),
        **{k: v for k, v in o.items() if k not in {"glyph"}},
    }