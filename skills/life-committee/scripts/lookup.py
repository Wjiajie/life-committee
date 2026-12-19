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


def _score_member(
    member: dict[str, Any],
    dilemma_ids: set[str],
    query: str,
    help_pref: str | None,
    dilemma_map: dict[str, dict[str, str]],
) -> tuple[float, list[str], list[dict[str, Any]]]:
    score = 0.0
    matched_dilemmas: set[str] = set()
    scored_articles: list[tuple[float, dict[str, Any]]] = []

    q_words, q_bigrams = _tokenize(query) if query else ([], [])
    q_lower = query.lower().strip() if query else ""

    # 若查询词本身命中了困境名称/例句，自动加入隐式困境加分
    inferred_dilemmas: set[str] = set()
    if q_lower:
        for did, info in dilemma_map.items():
            hay = f"{info['name']} {info['example']}".lower()
            if any(w in hay for w in q_words if len(w) >= 2) or sum(1 for bg in q_bigrams if bg in hay) >= 2:
                inferred_dilemmas.add(did)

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

    # 2. 逐篇文章打分（压住高产作者垄断：最高分篇 + 最多 2 篇次要加分）
    for art in member.get("articles") or []:
        art_score = 0.0
        for d in art.get("dilemmas") or []:
            did = d.get("id")
            w = d.get("weight")
            if did in dilemma_ids:
                art_score += 4.5 if w == "primary" else 2.0
                matched_dilemmas.add(did)
            elif did in inferred_dilemmas:
                art_score += 2.0 if w == "primary" else 0.8
                matched_dilemmas.add(did)
        if help_pref and art.get("help") == help_pref:
            art_score += 1.5
        if q_lower:
            art_hay = f"{art.get('title') or ''} {art.get('summary') or ''} " + " ".join(
                d.get("reason") or "" for d in (art.get("dilemmas") or [])
            )
            art_hay_l = art_hay.lower()
            for w in q_words:
                if w in art_hay_l:
                    art_score += 2.0
            bg_hits = sum(1 for bg in q_bigrams if bg in art_hay_l)
            art_score += min(4.5, bg_hits * 0.65)
        if art.get("url"):
            art_score += 0.15
        scored_articles.append((art_score, art))

    scored_articles.sort(key=lambda x: (-x[0], x[1].get("id") or ""))
    if scored_articles and scored_articles[0][0] > 0:
        best_s = scored_articles[0][0]
        extra = sum(1 for s, _ in scored_articles[1:] if s > 0.5)
        score += best_s + 0.5 * min(2, extra)

    top_arts = [a for _, a in scored_articles[:3]]
    return score, sorted(matched_dilemmas), top_arts


def _format_member_output(
    member: dict[str, Any],
    matched_dilemmas: list[str],
    top_articles: list[dict[str, Any]],
    score: float | None = None,
    full_articles: bool = False,
) -> dict[str, Any]:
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
    out["articles"] = member.get("articles") or [] if full_articles else top_articles
    return out


def _select_diverse(
    ranked: list[tuple[float, dict[str, Any], list[str], list[dict[str, Any]]]],
    limit: int,
) -> list[tuple[float, dict[str, Any], list[str], list[dict[str, Any]]]]:
    """在前排候选中兼顾不同 help 风格，避免全部同质化。"""
    if len(ranked) <= limit:
        return ranked
    pool = list(ranked[: max(limit * 3, 30)])
    picked: list[tuple[float, dict[str, Any], list[str], list[dict[str, Any]]]] = []
    used_ids: set[str] = set()
    used_helps: set[str] = set()

    for _ in range(limit):
        best_idx = -1
        best_eff = -1.0
        for idx, (sc, m, md, arts) in enumerate(pool):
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

    parser = argparse.ArgumentParser(description="检索人生董事会 438 位委员档案与原文链接")
    parser.add_argument("--list-dilemmas", action="store_true", help="列出全部 14 项人生困境")
    parser.add_argument("--dilemma", type=str, default="", help="按困境 id 检索，逗号分隔（如 office,burnout）")
    parser.add_argument("--query", type=str, default="", help="按中英文关键词或自然语言困境描述检索")
    parser.add_argument(
        "--help-type",
        type=str,
        choices=["method", "perspective", "solace", "exemplar"],
        default=None,
        help="可选偏好：method/perspective/solace/exemplar",
    )
    parser.add_argument("--id", dest="ids", type=str, default="", help="按委员 id 精确获取完整档案，逗号分隔")
    parser.add_argument("--limit", type=int, default=12, help="最多返回候选数（默认 12）")
    parser.add_argument("--format", choices=["json", "text"], default="json", help="输出格式")

    args = parser.parse_args()
    dilemmas_doc = _load_json(DILEMMAS_PATH)
    dilemma_map = _dilemma_index(dilemmas_doc)

    if args.list_dilemmas:
        if args.format == "json":
            print(json.dumps(dilemmas_doc, ensure_ascii=False, indent=2))
        else:
            for g in dilemmas_doc.get("groups") or []:
                print(f"[{g['name']}]")
                for d in g.get("dilemmas") or []:
                    print(f"  - {d['id']}: {d['name']}（{d['example']}）")
        return

    members_doc = _load_json(MEMBERS_PATH)
    members: list[dict[str, Any]] = members_doc.get("members") or []
    by_id = {m["id"]: m for m in members}

    if args.ids:
        wanted = [x.strip() for x in args.ids.split(",") if x.strip()]
        found = [
            _format_member_output(by_id[mid], [], by_id[mid].get("articles") or [], full_articles=True)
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

    if not dilemma_ids and not args.query.strip():
        parser.print_help()
        sys.exit(1)

    ranked: list[tuple[float, dict[str, Any], list[str], list[dict[str, Any]]]] = []
    for m in members:
        sc, md, arts = _score_member(m, dilemma_ids, args.query, args.help_type, dilemma_map)
        if sc > 0:
            ranked.append((sc, m, md, arts))

    ranked.sort(key=lambda x: (-x[0], x[1]["id"]))
    selected = _select_diverse(ranked, max(1, args.limit))

    results = [_format_member_output(m, md, arts, score=sc) for sc, m, md, arts in selected]
    if args.format == "json":
        print(
            json.dumps(
                {
                    "query": args.query or None,
                    "dilemmas": sorted(dilemma_ids),
                    "help_type": args.help_type,
                    "total_matched": len(ranked),
                    "candidates": results,
                },
                ensure_ascii=False,
                indent=2,
            )
        )
    else:
        print(f"共匹配 {len(ranked)} 位，展示前 {len(results)} 位：\n")
        for idx, item in enumerate(results, 1):
            print(f"{idx}. {item['name']} ({item['id']}) — {item['role']}")
            print(f"   主张：{item['quote_hook']}")
            print(f"   何时请教：{item['when_to_consult']}")
            for a in item["articles"][:2]:
                print(f"   · 《{a['title']}》 {a.get('url') or '(无外链)'} — {a.get('summary')}")
            print()


if __name__ == "__main__":
    main()
