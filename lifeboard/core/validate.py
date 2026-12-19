"""策展档案、审计覆盖、文章标注与导出产物的确定性校验。"""

from __future__ import annotations

import re
from collections import Counter
from typing import Any

from lifeboard.core import dates, profiles

VALID_HELP = frozenset({"method", "perspective", "solace", "exemplar"})
VALID_WEIGHTS = frozenset({"primary", "secondary"})
VALID_AUDIT_DECISIONS = frozenset({"keep", "delete"})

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


def _is_valid_non_notion_url(url: Any) -> bool:
    if not isinstance(url, str):
        return False
    cleaned = url.strip()
    if not cleaned.startswith(("http://", "https://")):
        return False
    host = profiles.normalize_host(cleaned)
    if not host or profiles.is_notion_host(host):
        return False
    return True


def _validate_date_fields(d_info: dict[str, Any] | None, label: str, errors: list[str]) -> None:
    if not isinstance(d_info, dict):
        errors.append(f"{label} 缺少标准化日期信息")
        return
    pub = d_info.get("published_at")
    prec = d_info.get("date_precision")
    status = d_info.get("date_status")
    note = (d_info.get("date_note") or "").strip() if isinstance(d_info.get("date_note"), str) else ""

    if prec not in dates.VALID_DATE_PRECISIONS:
        errors.append(f"{label}.date_precision 非法: {prec!r}")
        return
    if status not in dates.VALID_DATE_STATUS:
        errors.append(f"{label}.date_status 非法: {status!r}")
        return

    if status == "undated":
        if pub is not None:
            errors.append(f"{label} 为 undated 时 published_at 必须为 null")
        if prec != "unknown":
            errors.append(f"{label} 为 undated 时 date_precision 必须为 'unknown'")
        if not note:
            errors.append(f"{label} 为 undated 时必须提供非空 date_note")
        return

    if not dates.is_valid_published_at(pub):
        errors.append(f"{label}.published_at 非法: {pub!r}")
        return
    parsed = dates.parse_date_info(published_at=pub, date_precision=prec, date_status=status, date_note=note)
    if parsed["date_precision"] != prec:
        errors.append(f"{label}.date_precision ({prec!r}) 与 published_at ({pub!r}) 不匹配")


def _validate_audit_records(
    members_audit: dict[str, Any] | None,
    articles_audit: dict[str, Any] | None,
    baseline_author_ids: set[str] | None,
    baseline_article_ids: set[str] | None,
    errors: list[str],
) -> None:
    if members_audit is None and articles_audit is None:
        return
    if members_audit is None or articles_audit is None:
        errors.append("audit/ 目录不完整：必须同时包含 members_audit.json 与 articles_audit.json")
        return

    m_rows = members_audit.get("members")
    if not isinstance(m_rows, list):
        errors.append("members_audit.members 必须是列表")
    else:
        seen_m: set[str] = set()
        for row in m_rows:
            aid = row.get("author_id") if isinstance(row, dict) else None
            if not isinstance(aid, str) or not aid:
                errors.append("members_audit 存在缺少 author_id 的记录")
                continue
            if aid in seen_m:
                errors.append(f"members_audit 存在重复 author_id: {aid}")
                continue
            seen_m.add(aid)
            decision = row.get("decision")
            if decision not in VALID_AUDIT_DECISIONS:
                errors.append(f"members_audit[{aid}].decision 非法: {decision!r}")
            elif decision == "delete" and not str(row.get("reason") or "").strip():
                errors.append(f"members_audit[{aid}] 删除条目缺少非空 reason")
        if baseline_author_ids is not None:
            missing_m = sorted(baseline_author_ids - seen_m)
            extra_m = sorted(seen_m - baseline_author_ids)
            if missing_m:
                errors.append(f"members_audit 未覆盖基线委员 {len(missing_m)} 位，例如: {missing_m[:5]}")
            if extra_m:
                errors.append(f"members_audit 含非基线委员 {len(extra_m)} 位，例如: {extra_m[:5]}")

    a_rows = articles_audit.get("articles")
    if not isinstance(a_rows, list):
        errors.append("articles_audit.articles 必须是列表")
    else:
        seen_a: set[str] = set()
        for row in a_rows:
            art_id = row.get("article_id") if isinstance(row, dict) else None
            if not isinstance(art_id, str) or not art_id:
                errors.append("articles_audit 存在缺少 article_id 的记录")
                continue
            if art_id in seen_a:
                errors.append(f"articles_audit 存在重复 article_id: {art_id}")
                continue
            seen_a.add(art_id)
            decision = row.get("decision")
            if decision not in VALID_AUDIT_DECISIONS:
                errors.append(f"articles_audit[{art_id}].decision 非法: {decision!r}")
            elif decision == "delete" and not str(row.get("reason") or "").strip():
                errors.append(f"articles_audit[{art_id}] 删除条目缺少非空 reason")
        if baseline_article_ids is not None:
            missing_a = sorted(baseline_article_ids - seen_a)
            extra_a = sorted(seen_a - baseline_article_ids)
            if missing_a:
                errors.append(f"articles_audit 未覆盖基线文章 {len(missing_a)} 篇，例如: {missing_a[:5]}")
            if extra_a:
                errors.append(f"articles_audit 含非基线文章 {len(extra_a)} 篇，例如: {extra_a[:5]}")


def validate_curated(
    site_author_ids: set[str],
    site_article_ids: set[str],
    valid_dilemma_ids: set[str],
    profiles_by_id: dict[str, dict[str, Any]],
    annotations_by_id: dict[str, dict[str, Any]],
    fragment_bodies: dict[str, str] | None = None,
    article_titles: dict[str, str] | None = None,
    valid_tag_ids: set[str] | None = None,
    article_urls: dict[str, str | None] | None = None,
    article_dates: dict[str, dict[str, Any]] | None = None,
    members_audit: dict[str, Any] | None = None,
    articles_audit: dict[str, Any] | None = None,
    baseline_author_ids: set[str] | None = None,
    baseline_article_ids: set[str] | None = None,
) -> dict[str, Any]:
    """校验审计记录、委员档案、文章标注、标签体系、日期与版权底线。"""
    errors: list[str] = []
    warnings: list[str] = []

    # 0. 审计记录完整性校验（若存在 audit/）
    _validate_audit_records(
        members_audit=members_audit,
        articles_audit=articles_audit,
        baseline_author_ids=baseline_author_ids,
        baseline_article_ids=baseline_article_ids,
        errors=errors,
    )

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
    tag_article_hits: Counter[str] = Counter()
    allowed_tags = valid_tag_ids if valid_tag_ids is not None else set()
    urls_map = article_urls or {}
    dates_map = article_dates or {}

    for art_id in sorted(site_article_ids):
        url = urls_map.get(art_id)
        if not _is_valid_non_notion_url(url):
            errors.append(f"article[{art_id}].url 非法或为 Notion 链接: {url!r}")

        _validate_date_fields(dates_map.get(art_id), f"article[{art_id}]", errors)

        ann = annotations_by_id.get(art_id)
        if not ann:
            continue
        summary = (ann.get("summary") or "").strip()
        help_val = ann.get("help")
        dilemmas = ann.get("dilemmas") or []
        mental_models = ann.get("mental_models")
        decision_scenarios = ann.get("decision_scenarios")
        tags = ann.get("tags")

        if not (20 <= len(summary) <= 120):
            errors.append(f"annotation[{art_id}].summary 长度异常 ({len(summary)})")
        else:
            summary_counter[summary] += 1

        bad_s = has_banned_phrase(summary)
        if bad_s:
            errors.append(f"annotation[{art_id}].summary 含禁用空话: {bad_s!r}")
        if VOL_RE.search(summary):
            errors.append(f"annotation[{art_id}].summary 含期数标记")

        if not isinstance(mental_models, list) or not (1 <= len(mental_models) <= 3):
            errors.append(f"annotation[{art_id}].mental_models 数量应为 1-3")
        else:
            for item in mental_models:
                s_item = item.strip() if isinstance(item, str) else ""
                if not (2 <= len(s_item) <= 20):
                    errors.append(f"annotation[{art_id}].mental_models 项长度异常: {item!r}")
                else:
                    bad_m = has_banned_phrase(s_item)
                    if bad_m:
                        errors.append(f"annotation[{art_id}].mental_models 含禁用空话: {bad_m!r}")
                    if VOL_RE.search(s_item):
                        errors.append(f"annotation[{art_id}].mental_models 含期数标记")

        if not isinstance(decision_scenarios, list) or not (1 <= len(decision_scenarios) <= 3):
            errors.append(f"annotation[{art_id}].decision_scenarios 数量应为 1-3")
        else:
            for item in decision_scenarios:
                s_item = item.strip() if isinstance(item, str) else ""
                if not (6 <= len(s_item) <= 40):
                    errors.append(f"annotation[{art_id}].decision_scenarios 项长度异常: {item!r}")
                else:
                    bad_ds = has_banned_phrase(s_item)
                    if bad_ds:
                        errors.append(f"annotation[{art_id}].decision_scenarios 含禁用空话: {bad_ds!r}")
                    if VOL_RE.search(s_item):
                        errors.append(f"annotation[{art_id}].decision_scenarios 含期数标记")

        if not isinstance(tags, list) or not (1 <= len(tags) <= 4):
            errors.append(f"annotation[{art_id}].tags 数量应为 1-4")
        else:
            seen_art_tags: set[str] = set()
            for tid in tags:
                if not isinstance(tid, str) or not tid.strip():
                    errors.append(f"annotation[{art_id}].tags 含空标签: {tid!r}")
                    continue
                if tid in seen_art_tags:
                    errors.append(f"annotation[{art_id}].tags 含重复标签: {tid!r}")
                    continue
                seen_art_tags.add(tid)
                if tid not in allowed_tags:
                    errors.append(f"annotation[{art_id}].tags 引用未定义标签: {tid!r}")
                else:
                    tag_article_hits[tid] += 1

        if not isinstance(dilemmas, list) or not (1 <= len(dilemmas) <= 3):
            errors.append(f"annotation[{art_id}] dilemmas 数量应为 1-3")
        else:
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
                if VOL_RE.search(reason):
                    errors.append(f"annotation[{art_id}] reason 含期数标记")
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
            for mm in (mental_models or []):
                if isinstance(mm, str) and has_verbatim_leak(mm, body, title):
                    errors.append(f"annotation[{art_id}].mental_models 疑似照抄正文片段")
            for ds in (decision_scenarios or []):
                if isinstance(ds, str) and has_verbatim_leak(ds, body, title):
                    errors.append(f"annotation[{art_id}].decision_scenarios 疑似照抄正文片段")

    # 3. 零死标签校验
    unused_tags = sorted(allowed_tags - set(tag_article_hits))
    if unused_tags:
        errors.append(f"tags.json 存在未被任何保留文章引用的孤立标签 ({len(unused_tags)}): {unused_tags[:5]}")

    dup_summaries = [(s, c) for s, c in summary_counter.items() if c > 2]
    if dup_summaries:
        errors.append(f"存在重复 summary (>2 次): {dup_summaries[:3]}")
    dup_reasons = [(r, c) for r, c in reason_counter.items() if c > 2]
    if dup_reasons:
        errors.append(f"存在重复 primary reason (>2 次): {dup_reasons[:3]}")

    for did in sorted(valid_dilemma_ids):
        if dilemma_author_hits[did] < 6:
            warnings.append(f"困境 {did} 主命中委员数偏少: {dilemma_author_hits[did]} (<6)")
        if dilemma_article_primary[did] < 8:
            warnings.append(f"困境 {did} 主命中文章数偏少: {dilemma_article_primary[did]} (<8)")

    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "stats": {
            "authors_checked": len(site_author_ids),
            "articles_checked": len(site_article_ids),
            "tags_checked": len(allowed_tags),
            "dilemma_article_primary": dict(sorted(dilemma_article_primary.items())),
            "dilemma_author_hits": dict(sorted(dilemma_author_hits.items())),
            "tag_article_hits": dict(sorted(tag_article_hits.items())),
        },
    }


def validate_exported_payload(
    authors_out: list[dict[str, Any]],
    articles_out: list[dict[str, Any]],
    existing_avatar_paths: set[str],
    skill_members: list[dict[str, Any]] | None = None,
    tags_out: list[dict[str, Any]] | None = None,
) -> list[str]:
    """校验导出 JSON 不含敏感/版权字段、URL 与头像路径合法、严格日期倒序与引用闭环。"""
    errors: list[str] = []
    author_ids = {a["id"] for a in authors_out}

    if not dates.is_strictly_sorted_desc(articles_out):
        errors.append("exported articles.json 未满足严格日期倒序或存在重复 ID")

    for a in authors_out:
        if "evidence" in a or "fragment" in a:
            errors.append(f"exported author[{a['id']}] 含禁止字段")
        av = a.get("avatar")
        if av and av not in existing_avatar_paths:
            errors.append(f"exported author[{a['id']}] 头像不存在: {av}")
        ps = a.get("primary_site")
        if ps:
            url = ps.get("url") or ""
            if not _is_valid_non_notion_url(url):
                errors.append(f"exported author[{a['id']}] 非法主站点 URL: {url}")
        for rel in a.get("related") or []:
            if rel.get("id") not in author_ids:
                errors.append(f"exported author[{a['id']}] related 指向不存在作者: {rel}")
        author_arts = a.get("articles") or []
        if not dates.is_strictly_sorted_desc(author_arts):
            errors.append(f"exported author[{a['id']}].articles 未满足严格日期倒序或存在重复 ID")

    referenced_tags: set[str] = set()
    for art in articles_out:
        if "evidence" in art or "fragment" in art:
            errors.append(f"exported article[{art['id']}] 含禁止字段")
        art_author_ids = art.get("author_ids") or []
        if not art_author_ids:
            errors.append(f"exported article[{art['id']}] author_ids 为空")
        for aid in art_author_ids:
            if aid not in author_ids:
                errors.append(f"exported article[{art['id']}] 引用不存在的 author_id: {aid}")
        if not _is_valid_non_notion_url(art.get("url")):
            errors.append(f"exported article[{art['id']}] 非法或 Notion URL: {art.get('url')!r}")
        _validate_date_fields(art, f"exported article[{art['id']}]", errors)
        for tid in art.get("tags") or []:
            referenced_tags.add(tid)

    if skill_members is not None:
        for m in skill_members:
            if "evidence" in m or "fragment" in m:
                errors.append(f"exported skill member[{m['id']}] 含禁止字段")
            m_arts = m.get("articles") or []
            if not dates.is_strictly_sorted_desc(m_arts):
                errors.append(f"exported skill member[{m['id']}].articles 未满足严格日期倒序或存在重复 ID")

    if tags_out is not None:
        defined_tag_ids = {t["id"] for t in tags_out if isinstance(t, dict) and t.get("id")}
        unknown_refs = sorted(referenced_tags - defined_tag_ids)
        if unknown_refs:
            errors.append(f"exported articles 引用了未导出标签: {unknown_refs[:5]}")
        dead_tags = sorted(defined_tag_ids - referenced_tags)
        if dead_tags:
            errors.append(f"exported tags.json 存在零引用标签: {dead_tags[:5]}")

    return errors
