#!/usr/bin/env python3
"""人生董事会 Skill 确定性检索脚本（纯标准库，无外部依赖）。"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

REF_DIR = Path(__file__).resolve().parent.parent / "references"
DILEMMAS_PATH = REF_DIR / "dilemmas.json"
MEMBERS_PATH = REF_DIR / "members.json"

CJK_RE = re.compile(r"[\u4e00-\u9fff]+")
WORD_RE = re.compile(r"[A-Za-z0-9_-]+")
DAY_RE = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")
MONTH_RE = re.compile(r"^(\d{4})-(\d{2})$")
YEAR_RE = re.compile(r"^(\d{4})$")

PRECISION_RANK = {"day": 3, "month": 2, "year": 1, "unknown": 0}


def _load_json(path: Path) -> Any:
    if not path.is_file():
        raise FileNotFoundError(f"未找到参考数据文件: {path}")
    return json.loads(path.read_text(encoding="utf-8"))


def _tokenize(text: str) -> tuple[list[str], list[str]]:
    """返回 (词项列表, 中文2-gram列表)，用于自然语言查询召回。"""
    lowered = text.lower().strip()
    words = [w for w in WORD_RE.findall(lowered) if len(w) >= 2]
    cjk_runs = CJK_RE.findall(lowered)
    bigrams: list[str] = []
    for run in cjk_runs:
        if len(run) == 1:
            words.append(run)
        elif len(run) <= 4:
            words.append(run)
        for i in range(len(run) - 1):
            bigrams.append(run[i : i + 2])
    return list(dict.fromkeys(words)), list(dict.fromkeys(bigrams))


def _article_date_sort_key(art: dict[str, Any]) -> tuple[int, int, int, int, int, str]:
    """与 lifeboard.core.dates.article_sort_key 对齐的纯标准库倒序键。"""
    pub = art.get("published_at")
    yr = art.get("year")
    raw = str(pub).strip() if pub is not None else ""
    y = mo = da = 0
    prec = "unknown"
    has_date = False

    if raw:
        m = DAY_RE.match(raw)
        if m:
            y, mo, da = int(m.group(1)), int(m.group(2)), int(m.group(3))
            prec = "day"
            has_date = True
        else:
            m = MONTH_RE.match(raw)
            if m:
                y, mo = int(m.group(1)), int(m.group(2))
                prec = "month"
                has_date = True
            else:
                m = YEAR_RE.match(raw)
                if m:
                    y = int(m.group(1))
                    prec = "year"
                    has_date = True
    if not has_date and yr is not None:
        m = YEAR_RE.match(str(yr).strip())
        if m:
            y = int(m.group(1))
            prec = "year"
            has_date = True

    explicit_prec = art.get("date_precision")
    if has_date and explicit_prec in PRECISION_RANK and explicit_prec != "unknown":
        prec = explicit_prec

    aid = str(art.get("id") or "")
    return (0 if has_date else 1, -y, -mo, -da, -PRECISION_RANK[prec], aid)


def _dilemma_index(dilemmas_doc: dict[str, Any]) -> dict[str, dict[str, str]]:
    out: dict[str, dict[str, str]] = {}
    for g in dilemmas_doc.get("groups") or []:
        for d in g.get("dilemmas") or []:
            out[d["id"]] = {
                "id": d["id"],
                "name": d["name"],
                "example": d["example"],
                "group_id": g["id"],
                "group_name": g["name"],
            }
    return out


def _tag_index(dilemmas_doc: dict[str, Any]) -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    for t in dilemmas_doc.get("tags") or []:
        if isinstance(t, dict) and t.get("id"):
            out[t["id"]] = t
    return out


def _score_member(
    member: dict[str, Any],
    dilemma_ids: set[str],
    tag_ids: set[str],
    query: str,
    help_pref: str | None,
    dilemma_map: dict[str, dict[str, str]],
    tag_map: dict[str, dict[str, Any]],
    sort_mode: str = "relevance",
) -> tuple[float, list[str], list[str], list[dict[str, Any]]]:
    score = 0.0
    matched_dilemmas: set[str] = set()
    matched_tags: set[str] = set()
    scored_articles: list[tuple[float, tuple[int, int, int, int, int, str], dict[str, Any]]] = []

    q_words, q_bigrams = _tokenize(query) if query else ([], [])
    q_lower = query.lower().strip() if query else ""

    # 若查询词本身命中了困境名称/例句或标签名称/描述，自动加入隐式加分
    inferred_dilemmas: set[str] = set()
    inferred_tags: set[str] = set()
    if q_lower:
        for did, info in dilemma_map.items():
            hay = f"{info['name']} {info['example']}".lower()
            if any(w in hay for w in q_words if len(w) >= 2) or sum(1 for bg in q_bigrams if bg in hay) >= 2:
                inferred_dilemmas.add(did)
        for tid, tinfo in tag_map.items():
            t_hay = f"{tid} {tinfo.get('name') or ''} {tinfo.get('description') or ''}".lower()
            if any(w in t_hay for w in q_words if len(w) >= 2) or sum(1 for bg in q_bigrams if bg in t_hay) >= 2:
                inferred_tags.add(tid)

    # 1. 委员自身困境与档案匹配
    member_dilemmas = set(member.get("dilemmas") or [])
    for did in dilemma_ids:
        if did in member_dilemmas:
            score += 4.0
            matched_dilemmas.add(did)
    for did in inferred_dilemmas - dilemma_ids:
        if did in member_dilemmas:
            score += 1.8
            matched_dilemmas.add(did)

    if q_lower:
        name_hay = f"{member.get('name') or ''} {member.get('name_en') or ''} {member.get('id') or ''}".lower()
        profile_hay = " ".join(
            [
                member.get("role") or "",
                member.get("bio") or "",
                member.get("when_to_consult") or "",
                member.get("quote_hook") or "",
                " ".join(member.get("lens") or []),
            ]
        ).lower()
        if q_lower in name_hay:
            score += 12.0
        for w in q_words:
            if w in name_hay:
                score += 6.0
            if w in profile_hay:
                score += 2.2
        bg_hits = sum(1 for bg in q_bigrams if bg in profile_hay)
        score += min(6.0, bg_hits * 0.75)

    # 2. 逐篇文章打分（含 tags / mental_models / decision_scenarios 召回与加权）
    for art in member.get("articles") or []:
        art_score = 0.0
        explicit_hit = True
        art_tags = set(art.get("tags") or [])
        art_dilemma_ids = {d.get("id") for d in (art.get("dilemmas") or []) if d.get("id")}

        if tag_ids:
            hit_tags = tag_ids & art_tags
            if hit_tags:
                art_score += 5.0 * len(hit_tags)
                matched_tags.update(hit_tags)
            else:
                explicit_hit = False

        if dilemma_ids and not (dilemma_ids & art_dilemma_ids) and not (dilemma_ids & member_dilemmas):
            explicit_hit = False

        for d in art.get("dilemmas") or []:
            did = d.get("id")
            w = d.get("weight")
            if did in dilemma_ids:
                art_score += 4.5 if w == "primary" else 2.0
                matched_dilemmas.add(did)
            elif did in inferred_dilemmas:
                art_score += 2.0 if w == "primary" else 0.8
                matched_dilemmas.add(did)

        for tid in inferred_tags - tag_ids:
            if tid in art_tags:
                art_score += 2.2
                matched_tags.add(tid)

        if help_pref and art.get("help") == help_pref:
            art_score += 1.5

        if q_lower:
            models_text = " ".join(art.get("mental_models") or [])
            scenarios_text = " ".join(art.get("decision_scenarios") or [])
            tag_names_text = " ".join(
                f"{tid} {(tag_map.get(tid) or {}).get('name') or ''}" for tid in art_tags
            )
            art_text = (
                f"{art.get('title') or ''} {art.get('summary') or ''} "
                + " ".join(d.get("reason") or "" for d in (art.get("dilemmas") or []))
            ).lower()
            models_l = models_text.lower()
            scenarios_l = scenarios_text.lower()
            tags_l = tag_names_text.lower()

            for w in q_words:
                if w in art_text:
                    art_score += 2.0
                if w in models_l:
                    art_score += 2.8
                if w in scenarios_l:
                    art_score += 2.4
                if w in tags_l:
                    art_score += 2.2

            bg_art = sum(1 for bg in q_bigrams if bg in art_text)
            bg_models = sum(1 for bg in q_bigrams if bg in models_l)
            bg_scenarios = sum(1 for bg in q_bigrams if bg in scenarios_l)
            art_score += min(4.5, bg_art * 0.65)
            art_score += min(4.5, bg_models * 0.9)
            art_score += min(4.0, bg_scenarios * 0.8)

        if not (tag_ids or dilemma_ids or q_lower):
            art_score += 0.6 if art.get("url") else 0.3
        elif art.get("url") and art_score > 0:
            art_score += 0.15

        if tag_ids and not (tag_ids & art_tags) and not explicit_hit:
            art_score = min(art_score, 0.2)

        scored_articles.append((art_score, _article_date_sort_key(art), art))

    # 若指定了 --tag，但该委员没有任何文章命中指定 tag，则清空得分
    if tag_ids and not matched_tags:
        return 0.0, [], [], []

    if sort_mode == "latest":
        scored_articles.sort(key=lambda x: (0 if x[0] > 0.5 else 1, x[1], -x[0]))
    else:
        scored_articles.sort(key=lambda x: (-x[0], x[1]))

    positive_arts = [s for s, _, _ in scored_articles if s > 0.2]
    if positive_arts:
        best_s = max(s for s, _, _ in scored_articles)
        extra = sum(1 for s, _, _ in scored_articles if s > 0.5) - (1 if best_s > 0.5 else 0)
        score += best_s + 0.5 * min(2, max(0, extra))
    elif tag_ids:
        score = 0.0

    top_arts = [a for _, _, a in scored_articles[:3]]
    return score, sorted(matched_dilemmas), sorted(matched_tags), top_arts


def _format_article_entry(art: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": art.get("id"),
        "title": art.get("title"),
        "year": art.get("year"),
        "published_at": art.get("published_at"),
        "date_precision": art.get("date_precision"),
        "date_status": art.get("date_status"),
        "date_note": art.get("date_note"),
        "min": art.get("min"),
        "url": art.get("url"),
        "summary": art.get("summary") or "",
        "help": art.get("help"),
        "mental_models": list(art.get("mental_models") or []),
        "decision_scenarios": list(art.get("decision_scenarios") or []),
        "tags": list(art.get("tags") or []),
        "dilemmas": list(art.get("dilemmas") or []),
    }


def _format_member_output(
    member: dict[str, Any],
    matched_dilemmas: list[str],
    matched_tags: list[str],
    top_articles: list[dict[str, Any]],
    score: float | None = None,
    full_articles: bool = False,
) -> dict[str, Any]:
    raw_arts = (member.get("articles") or []) if full_articles else top_articles
    out: dict[str, Any] = {
        "id": member["id"],
        "name": member["name"],
        "name_en": member.get("name_en"),
        "role": member.get("role"),
        "bio": member.get("bio"),
        "lens": member.get("lens") or [],
        "when_to_consult": member.get("when_to_consult"),
        "quote_hook": member.get("quote_hook"),
        "dilemmas": member.get("dilemmas") or [],
        "help_types": member.get("help_types") or [],
        "primary_site": member.get("primary_site"),
        "site_path": member.get("site_path"),
    }
    if score is not None:
        out["score"] = round(score, 2)
    if matched_dilemmas:
        out["matched_dilemmas"] = matched_dilemmas
    if matched_tags:
        out["matched_tags"] = matched_tags
    out["articles"] = [_format_article_entry(a) for a in raw_arts]
    return out


def _select_diverse(
    ranked: list[tuple[float, dict[str, Any], list[str], list[str], list[dict[str, Any]]]],
    limit: int,
    sort_mode: str = "relevance",
) -> list[tuple[float, dict[str, Any], list[str], list[str], list[dict[str, Any]]]]:
    """在前排候选中兼顾不同 help 风格，避免全部同质化。"""
    if limit <= 0:
        return []
    if len(ranked) <= limit:
        return ranked
    if sort_mode == "latest":
        return ranked[:limit]
    pool = list(ranked[: max(limit * 3, 30)])
    picked: list[tuple[float, dict[str, Any], list[str], list[str], list[dict[str, Any]]]] = []
    used_ids: set[str] = set()
    used_helps: set[str] = set()

    for _ in range(limit):
        best_idx = -1
        best_eff = -1.0
        for idx, (sc, m, md, mt, arts) in enumerate(pool):
            if m["id"] in used_ids:
                continue
            m_helps = set(m.get("help_types") or [])
            bonus = 0.6 if (m_helps - used_helps) else 0.0
            eff = sc + bonus
            if eff > best_eff:
                best_eff = eff
                best_idx = idx
        if best_idx < 0:
            break
        item = pool[best_idx]
        picked.append(item)
        used_ids.add(item[1]["id"])
        used_helps.update(item[1].get("help_types") or [])
    return picked


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(description="检索人生董事会委员档案、思维模型与原文链接")
    parser.add_argument("--list-dilemmas", action="store_true", help="列出全部人生困境分类")
    parser.add_argument("--list-tags", action="store_true", help="列出全部受控标签词表")
    parser.add_argument("--dilemma", type=str, default="", help="按困境 id 检索，逗号分隔（如 office,burnout）")
    parser.add_argument("--tag", type=str, default="", help="按受控标签 id 检索，逗号分隔（如 first-principles,ai-verifiability）")
    parser.add_argument("--query", type=str, default="", help="按中英文关键词、思维模型、决策场景或自然语言描述检索")
    parser.add_argument(
        "--help-type",
        type=str,
        choices=["method", "perspective", "solace", "exemplar"],
        default=None,
        help="可选偏好：method/perspective/solace/exemplar",
    )
    parser.add_argument(
        "--sort",
        choices=["relevance", "latest"],
        default="relevance",
        help="排序模式：relevance（相关性优先，默认）或 latest（最新日期优先）",
    )
    parser.add_argument("--id", dest="ids", type=str, default="", help="按委员 id 精确获取完整档案，逗号分隔")
    parser.add_argument("--limit", type=int, default=12, help="最多返回候选数（默认 12）")
    parser.add_argument("--format", choices=["json", "text"], default="json", help="输出格式")

    args = parser.parse_args()
    dilemmas_doc = _load_json(DILEMMAS_PATH)
    dilemma_map = _dilemma_index(dilemmas_doc)
    tag_map = _tag_index(dilemmas_doc)

    if args.list_dilemmas:
        if args.format == "json":
            print(json.dumps(dilemmas_doc, ensure_ascii=False, indent=2))
        else:
            for g in dilemmas_doc.get("groups") or []:
                print(f"[{g['name']}]")
                for d in g.get("dilemmas") or []:
                    print(f"  - {d['id']}: {d['name']}（{d['example']}）")
        return

    if args.list_tags:
        tags_list = dilemmas_doc.get("tags") or []
        if args.format == "json":
            print(json.dumps({"count": len(tags_list), "tags": tags_list}, ensure_ascii=False, indent=2))
        else:
            by_cat: dict[str, list[dict[str, Any]]] = {}
            for t in tags_list:
                by_cat.setdefault(t.get("category") or "其他", []).append(t)
            for cat, items in by_cat.items():
                print(f"[{cat}]")
                for t in items:
                    print(f"  - {t['id']}: {t['name']} — {t.get('description') or ''}")
        return

    members_doc = _load_json(MEMBERS_PATH)
    members: list[dict[str, Any]] = members_doc.get("members") or []
    by_id = {m["id"]: m for m in members}

    if args.ids:
        wanted = [x.strip() for x in args.ids.split(",") if x.strip()]
        found = [
            _format_member_output(by_id[mid], [], [], by_id[mid].get("articles") or [], full_articles=True)
            for mid in wanted
            if mid in by_id
        ]
        missing = [mid for mid in wanted if mid not in by_id]
        payload = {"found": found, "missing": missing}
        print(json.dumps(payload, ensure_ascii=False, indent=2))
        return

    dilemma_ids = {x.strip() for x in args.dilemma.split(",") if x.strip()}
    invalid_d = sorted(dilemma_ids - set(dilemma_map))
    if invalid_d:
        print(
            json.dumps(
                {"error": f"未知困境 id: {invalid_d}", "valid_ids": sorted(dilemma_map)},
                ensure_ascii=False,
                indent=2,
            ),
            file=sys.stderr,
        )
        sys.exit(2)

    tag_ids = {x.strip() for x in args.tag.split(",") if x.strip()}
    invalid_t = sorted(tag_ids - set(tag_map))
    if invalid_t:
        print(
            json.dumps(
                {"error": f"未知标签 id: {invalid_t}", "valid_tags": sorted(tag_map)},
                ensure_ascii=False,
                indent=2,
            ),
            file=sys.stderr,
        )
        sys.exit(2)

    if args.limit < 0:
        if args.format == "json":
            print(
                json.dumps({"error": f"--limit 不能为负数: {args.limit}"}, ensure_ascii=False, indent=2),
                file=sys.stderr,
            )
        else:
            print(f"错误: --limit 不能为负数: {args.limit}", file=sys.stderr)
        sys.exit(2)

    if not dilemma_ids and not tag_ids and not args.query.strip() and args.sort != "latest":
        if args.format == "json":
            print(
                json.dumps(
                    {
                        "error": "请至少提供 --dilemma、--tag、--query、--id 之一，或使用 --sort latest 浏览最新文章"
                    },
                    ensure_ascii=False,
                    indent=2,
                ),
                file=sys.stderr,
            )
        else:
            parser.print_help(sys.stderr)
        sys.exit(1)

    ranked: list[tuple[float, dict[str, Any], list[str], list[str], list[dict[str, Any]]]] = []
    for m in members:
        sc, md, mt, arts = _score_member(
            m,
            dilemma_ids,
            tag_ids,
            args.query,
            args.help_type,
            dilemma_map,
            tag_map,
            sort_mode=args.sort,
        )
        if sc > 0:
            ranked.append((sc, m, md, mt, arts))

    if args.sort == "latest":
        ranked.sort(
            key=lambda x: (
                _article_date_sort_key(x[4][0]) if x[4] else (1, 0, 0, 0, 0, ""),
                -x[0],
                x[1]["id"],
            )
        )
    else:
        ranked.sort(key=lambda x: (-x[0], x[1]["id"]))

    selected = _select_diverse(ranked, args.limit, sort_mode=args.sort)

    results = [_format_member_output(m, md, mt, arts, score=sc) for sc, m, md, mt, arts in selected]
    if args.format == "json":
        print(
            json.dumps(
                {
                    "query": args.query or None,
                    "dilemmas": sorted(dilemma_ids),
                    "tags": sorted(tag_ids),
                    "help_type": args.help_type,
                    "sort": args.sort,
                    "total_matched": len(ranked),
                    "candidates": results,
                },
                ensure_ascii=False,
                indent=2,
            )
        )
    else:
        print(f"共匹配 {len(ranked)} 位，展示前 {len(results)} 位（sort={args.sort}）：\n")
        for idx, item in enumerate(results, 1):
            print(f"{idx}. {item['name']} ({item['id']}) — {item['role']}")
            print(f"   主张：{item['quote_hook']}")
            print(f"   何时请教：{item['when_to_consult']}")
            for a in item["articles"][:2]:
                date_label = a.get("published_at") or "源站未标日期"
                models = " / ".join(a.get("mental_models") or [])
                print(f"   · 《{a['title']}》 [{date_label}] {a.get('url') or '(无外链)'} — {a.get('summary')}")
                if models:
                    print(f"     思维模型：{models}")
            print()


if __name__ == "__main__":
    main()
