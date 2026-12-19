"""策展档案、文章标注与导出产物的确定性校验。"""

from __future__ import annotations

import re
from collections import Counter
from typing import Any

VALID_HELP = frozenset({"method", "perspective", "solace", "exemplar"})
VALID_WEIGHTS = frozenset({"primary", "secondary"})

BANNED_PHRASES = (
    "未标专题",
    "供召集参考",
    "的角度回应你的困境",
    "很有启发",
    "值得一读",
    "干货满满",
    "非常深刻",
    "赋能",
    "闭环",
    "抓手",
    "发人深省",
)

VOL_RE = re.compile(r"\bVol\.\d+", re.IGNORECASE)
WS_RE = re.compile(r"\s+")


def _norm(text: str) -> str:
    return WS_RE.sub("", text or "")


def has_banned_phrase(text: str) -> str | None:
    for phrase in BANNED_PHRASES:
        if phrase in text:
            return phrase
    return None


def has_verbatim_leak(text: str, fragment_body: str, title: str = "", min_len: int = 36) -> bool:
    """检查公开文本是否直接照抄了本地片段正文中的连续长句。"""
    t = _norm(text)
    if len(t) < min_len:
        return False
    body = _norm(fragment_body)
    if not body:
        return False
    title_norm = _norm(title)
    # 滑动窗口按步长 6 检查是否有 >= min_len 的连续子串出现在正文里
    for start in range(0, len(t) - min_len + 1, 6):
        chunk = t[start : start + min_len]
        if title_norm and chunk in title_norm:
            continue
        if chunk in body:
            return True
    return False


def validate_curated(
    site_author_ids: set[str],
    site_article_ids: set[str],
    valid_dilemma_ids: set[str],
    profiles_by_id: dict[str, dict[str, Any]],
    annotations_by_id: dict[str, dict[str, Any]],
    fragment_bodies: dict[str, str] | None = None,
    article_titles: dict[str, str] | None = None,
) -> dict[str, Any]:
    """校验 438 位委员档案和 591 篇文章标注的完整性、质量与版权底线。"""
    errors: list[str] = []
    warnings: list[str] = []

    # 1. 委员覆盖校验
    missing_profiles = sorted(site_author_ids - set(profiles_by_id))
    extra_profiles = sorted(set(profiles_by_id) - site_author_ids)
    if missing_profiles:
        errors.append(f"缺少委员档案 {len(missing_profiles)} 位，例如: {missing_profiles[:5]}")
    if extra_profiles:
        warnings.append(f"存在非站内委员档案 {len(extra_profiles)} 位，例如: {extra_profiles[:5]}")

    quote_counter: Counter[str] = Counter()
    dilemma_author_hits: Counter[str] = Counter()

    for aid in sorted(site_author_ids):
        p = profiles_by_id.get(aid)
        if not p:
            continue
        role = (p.get("role") or "").strip()
        bio = (p.get("bio") or "").strip()
        lens = p.get("lens") or []
        when_to_consult = (p.get("when_to_consult") or "").strip()
        quote_hook = (p.get("quote_hook") or "").strip()
        primary_dilemmas = p.get("primary_dilemmas") or []

        if not (4 <= len(role) <= 36):
            errors.append(f"profile[{aid}].role 长度异常 ({len(role)}): {role!r}")
        if not (30 <= len(bio) <= 200):
            errors.append(f"profile[{aid}].bio 长度异常 ({len(bio)})")
        if not isinstance(lens, list) or not (2 <= len(lens) <= 4):
            errors.append(f"profile[{aid}].lens 数量应为 2-4，实际: {lens!r}")
        else:
            for tag in lens:
                if not isinstance(tag, str) or not (2 <= len(tag.strip()) <= 14):
                    errors.append(f"profile[{aid}].lens 标签异常: {tag!r}")
        if not (10 <= len(when_to_consult) <= 75):
            errors.append(f"profile[{aid}].when_to_consult 长度异常 ({len(when_to_consult)})")
        if not (8 <= len(quote_hook) <= 65):
            errors.append(f"profile[{aid}].quote_hook 长度异常 ({len(quote_hook)})")
        else:
            quote_counter[quote_hook] += 1

        if not isinstance(primary_dilemmas, list) or not (1 <= len(primary_dilemmas) <= 3):
            errors.append(f"profile[{aid}].primary_dilemmas 数量应为 1-3")
        else:
            for did in primary_dilemmas:
                if did not in valid_dilemma_ids:
                    errors.append(f"profile[{aid}] 非法困境 id: {did!r}")
                else:
                    dilemma_author_hits[did] += 1

        for field_name, val in (
            ("role", role),
            ("bio", bio),
            ("when_to_consult", when_to_consult),
            ("quote_hook", quote_hook),
        ):
            bad = has_banned_phrase(val)
            if bad:
                errors.append(f"profile[{aid}].{field_name} 含禁用空话: {bad!r}")
            if VOL_RE.search(val):
                errors.append(f"profile[{aid}].{field_name} 含期数标记")

    dup_quotes = [(q, c) for q, c in quote_counter.items() if c > 1]
    if dup_quotes:
        errors.append(f"存在重复 quote_hook ({len(dup_quotes)} 组)，例如: {dup_quotes[:3]}")

    # 2. 文章覆盖与标注校验
    missing_anns = sorted(site_article_ids - set(annotations_by_id))
    if missing_anns:
        errors.append(f"缺少文章标注 {len(missing_anns)} 篇，例如: {missing_anns[:5]}")

    summary_counter: Counter[str] = Counter()
    reason_counter: Counter[str] = Counter()
    dilemma_article_primary: Counter[str] = Counter()
    none_count = 0

    for art_id in sorted(site_article_ids):
        ann = annotations_by_id.get(art_id)
        if not ann:
            continue
        summary = (ann.get("summary") or "").strip()
        help_val = ann.get("help")
        dilemmas = ann.get("dilemmas") or []
        none_reason = ann.get("none_reason")

        if not (12 <= len(summary) <= 85):
            errors.append(f"annotation[{art_id}].summary 长度异常 ({len(summary)})")
        else:
            summary_counter[summary] += 1

        bad_s = has_banned_phrase(summary)
        if bad_s:
            errors.append(f"annotation[{art_id}].summary 含禁用空话: {bad_s!r}")
        if VOL_RE.search(summary):
            errors.append(f"annotation[{art_id}].summary 含期数标记")

        if not dilemmas:
            if none_reason:
                none_count += 1
            else:
                errors.append(f"annotation[{art_id}] 缺少 dilemmas 且无 none_reason")
        else:
            if len(dilemmas) > 3:
                errors.append(f"annotation[{art_id}] dilemmas 超过 3 项")
            if help_val not in VALID_HELP:
                errors.append(f"annotation[{art_id}].help 非法: {help_val!r}")
            primaries = [d for d in dilemmas if d.get("weight") == "primary"]
            if len(primaries) != 1:
                errors.append(f"annotation[{art_id}] 应恰好有 1 个 primary 困境，实际 {len(primaries)}")
            for d in dilemmas:
                did = d.get("id")
                w = d.get("weight")
                reason = (d.get("reason") or "").strip()
                if did not in valid_dilemma_ids:
                    errors.append(f"annotation[{art_id}] 非法困境 id: {did!r}")
                if w not in VALID_WEIGHTS:
                    errors.append(f"annotation[{art_id}] 非法 weight: {w!r}")
                if not (8 <= len(reason) <= 70):
                    errors.append(f"annotation[{art_id}] reason 长度异常 ({len(reason)})")
                bad_r = has_banned_phrase(reason)
                if bad_r:
                    errors.append(f"annotation[{art_id}] reason 含禁用空话: {bad_r!r}")
                if w == "primary":
                    if did in valid_dilemma_ids:
                        dilemma_article_primary[did] += 1
                    reason_counter[reason] += 1

        if fragment_bodies and art_id in fragment_bodies:
            body = fragment_bodies[art_id]
            title = (article_titles or {}).get(art_id, "")
            if has_verbatim_leak(summary, body, title):
                errors.append(f"annotation[{art_id}].summary 疑似照抄正文片段")
            for d in dilemmas:
                if has_verbatim_leak(d.get("reason") or "", body, title):
                    errors.append(f"annotation[{art_id}].reason 疑似照抄正文片段")

    if none_count > 10:
        errors.append(f"显式 none_reason 文章过多: {none_count} (>10)")

    dup_summaries = [(s, c) for s, c in summary_counter.items() if c > 2]
    if dup_summaries:
        errors.append(f"存在重复 summary (>2 次): {dup_summaries[:3]}")
    dup_reasons = [(r, c) for r, c in reason_counter.items() if c > 2]
    if dup_reasons:
        errors.append(f"存在重复 primary reason (>2 次): {dup_reasons[:3]}")

    for did in sorted(valid_dilemma_ids):
        if dilemma_article_primary[did] < 8:
            warnings.append(f"困境 {did} 主命中文章数偏少: {dilemma_article_primary[did]} (<8)")

    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "stats": {
            "authors_checked": len(site_author_ids),
            "articles_checked": len(site_article_ids),
            "none_articles": none_count,
            "dilemma_article_primary": dict(sorted(dilemma_article_primary.items())),
            "dilemma_author_hits": dict(sorted(dilemma_author_hits.items())),
        },
    }


def validate_exported_payload(
    authors_out: list[dict[str, Any]],
    articles_out: list[dict[str, Any]],
    existing_avatar_paths: set[str],
) -> list[str]:
    """校验导出 JSON 不含敏感/版权字段、URL 与头像路径合法。"""
    errors: list[str] = []
    author_ids = {a["id"] for a in authors_out}
    for a in authors_out:
        if "evidence" in a or "fragment" in a:
            errors.append(f"exported author[{a['id']}] 含禁止字段")
        av = a.get("avatar")
        if av and av not in existing_avatar_paths:
            errors.append(f"exported author[{a['id']}] 头像不存在: {av}")
        ps = a.get("primary_site")
        if ps:
            url = ps.get("url") or ""
            if not url.startswith(("http://", "https://")) or "notion.so" in url or ".notion.site" in url:
                errors.append(f"exported author[{a['id']}] 非法主站点 URL: {url}")
        for rel in a.get("related") or []:
            if rel.get("id") not in author_ids:
                errors.append(f"exported author[{a['id']}] related 指向不存在作者: {rel}")
    for art in articles_out:
        if "evidence" in art or "fragment" in art:
            errors.append(f"exported article[{art['id']}] 含禁止字段")
    return errors
