"""M0 代码节点：收录过滤基线、主站点推导报告、校准批抽样。

用法（仓库根目录）:
  uv run python docs/runs/life-board-site/scripts/m0_reports.py
"""

from __future__ import annotations

import json
import re
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[4]
CATALOG = ROOT / "data" / "catalog"
OUT = ROOT / "docs" / "runs" / "life-board-site" / "reports"
CURATED_ANN = ROOT / "data" / "curated" / "lifeboard" / "annotations"

EXCLUDED_AUTHOR_IDS = frozenset({"ouranswers-editors"})
NOTION_HOSTS = frozenset({"notion.so", "www.notion.so", "ouranswers.notion.site"})

# 参考类：不当作「作者主站点」候选（与设计 §1.3 一致）
REFERENCE_HOST_PARTS = (
    "wikipedia.org",
    "wikidata.org",
    "archive.org",
    "web.archive.org",
    "notion.so",
    "ouranswers.notion.site",
    "amazon.",
    "goodreads.com",
    "books.google",
    "douban.com",
    "gutenberg.org",
    "jstor.org",
    "doi.org",
    "worldcat.org",
    "librarything.com",
)

ARTICLE_LIKE = frozenset({"article", "speech", "interview", "paper", "podcast", "video"})
PLATFORM_HOSTS = frozenset(
    {
        "medium.com",
        "substack.com",
        "lesswrong.com",
        "wordpress.com",
        "blogspot.com",
        "ghost.io",
        "hashnode.dev",
        "dev.to",
    }
)


def host_of(url: str | None, site: str | None = None) -> str | None:
    if url:
        h = urlsplit(url).netloc.lower().removeprefix("www.")
        if h:
            return h
    if site:
        return site.lower().removeprefix("www.") or None
    return None


def is_reference_host(host: str) -> bool:
    h = host.lower()
    return any(p in h for p in REFERENCE_HOST_PARTS)


def is_notion_host(host: str | None) -> bool:
    if not host:
        return False
    h = host.lower().removeprefix("www.")
    return h == "notion.so" or h.endswith(".notion.site") or h in NOTION_HOSTS


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def source_index(sources: list[dict]) -> dict[str, dict]:
    return {s["id"]: s for s in sources}


def article_primary_url(article: dict, by_id: dict[str, dict]) -> tuple[str | None, str | None]:
    """返回 (url, host)；跳过 Notion；优先文章类。"""
    ranked: list[tuple[int, str, str]] = []
    for sid in article.get("source_ids") or []:
        s = by_id.get(sid)
        if not s:
            continue
        url = s.get("url")
        host = host_of(url, s.get("site"))
        if not host or is_notion_host(host):
            continue
        if not url and s.get("type") != "website":
            continue
        typ = s.get("type") or "website"
        conf = {"high": 0, "medium": 1, "low": 2}.get(s.get("confidence") or "medium", 1)
        origin_bonus = 0 if s.get("origin") == "in_text" else 1
        type_rank = 0 if typ in ARTICLE_LIKE else 1
        ranked.append((type_rank, conf, origin_bonus, sid, url or "", host))
    if not ranked:
        return None, None
    ranked.sort()
    _tr, _c, _o, _sid, url, host = ranked[0]
    return (url or None), host


def inclusion_baseline(authors: list[dict], articles: list[dict], by_id: dict[str, dict]) -> dict:
    excluded_authors = [a for a in authors if a["id"] in EXCLUDED_AUTHOR_IDS]
    excluded_article_ids = set()
    for a in excluded_authors:
        for item in a.get("articles") or []:
            excluded_article_ids.add(item["id"] if isinstance(item, dict) else item)

    # Notion-only articles（非编辑部）：所有带 URL 的源都是 Notion，或唯一源是 Notion
    notion_only = []
    for art in articles:
        if art["id"] in excluded_article_ids:
            continue
        hosts = []
        for sid in art.get("source_ids") or []:
            s = by_id.get(sid)
            if not s:
                continue
            h = host_of(s.get("url"), s.get("site"))
            if h:
                hosts.append(h)
        if hosts and all(is_notion_host(h) for h in hosts):
            notion_only.append(art["id"])
            excluded_article_ids.add(art["id"])

    included_authors = [
        a
        for a in authors
        if a["id"] not in EXCLUDED_AUTHOR_IDS
        and any(
            (x["id"] if isinstance(x, dict) else x) not in excluded_article_ids
            for x in (a.get("articles") or [])
        )
    ]
    # 作者若只剩被排除的文章，仍排除出站
    included_author_ids = {a["id"] for a in included_authors}
    included_articles = [
        a
        for a in articles
        if a["id"] not in excluded_article_ids
        and any(aid in included_author_ids for aid in (a.get("author_ids") or []))
    ]

    return {
        "catalog_authors": len(authors),
        "catalog_articles": len(articles),
        "excluded_author_ids": sorted(EXCLUDED_AUTHOR_IDS),
        "excluded_editorial_article_ids": sorted(
            {
                (x["id"] if isinstance(x, dict) else x)
                for a in excluded_authors
                for x in (a.get("articles") or [])
            }
        ),
        "excluded_notion_only_article_ids": sorted(notion_only),
        "site_authors": len(included_authors),
        "site_articles": len(included_articles),
        "site_author_ids": sorted(a["id"] for a in included_authors),
        "site_article_ids": sorted(a["id"] for a in included_articles),
    }


def derive_primary_sites(authors: list[dict], articles: list[dict], by_id: dict[str, dict], site_author_ids: set[str]) -> dict:
    art_by_id = {a["id"]: a for a in articles}
    results = []
    bucket_counts: Counter[str] = Counter()

    for author in authors:
        if author["id"] not in site_author_ids:
            continue
        domain_counts: Counter[str] = Counter()
        website_hosts: set[str] = set()

        for src in author.get("sources") or []:
            host = host_of(src.get("url"), src.get("site"))
            if not host or is_reference_host(host) or is_notion_host(host):
                continue
            if src.get("type") == "website":
                website_hosts.add(host)

        for item in author.get("articles") or []:
            aid = item["id"] if isinstance(item, dict) else item
            art = art_by_id.get(aid)
            if not art:
                continue
            _url, host = article_primary_url(art, by_id)
            if host and not is_reference_host(host) and not is_notion_host(host):
                domain_counts[host] += 1

        entry = {
            "author_id": author["id"],
            "name": author.get("name"),
            "article_count": author.get("article_count"),
            "candidate": None,
            "rule": None,
            "needs_review": False,
            "review_reasons": [],
            "domain_counts": dict(domain_counts),
            "website_hosts": sorted(website_hosts),
        }

        if domain_counts:
            top = domain_counts.most_common()
            best_n = top[0][1]
            leaders = [h for h, n in top if n == best_n]
            if len(leaders) == 1:
                entry["candidate"] = leaders[0]
                entry["rule"] = "unique_top_article_domain"
                bucket_counts["unique_top"] += 1
            else:
                tied_in_website = [h for h in leaders if h in website_hosts]
                if len(tied_in_website) == 1:
                    entry["candidate"] = tied_in_website[0]
                    entry["rule"] = "tie_break_via_website"
                    bucket_counts["tie_break_website"] += 1
                else:
                    entry["candidate"] = None
                    entry["rule"] = "tie_unresolved"
                    entry["needs_review"] = True
                    entry["review_reasons"].append("并列域名无法消歧: " + ", ".join(leaders))
                    bucket_counts["tie_unresolved"] += 1
        elif website_hosts:
            non_plat = sorted(h for h in website_hosts if h not in PLATFORM_HOSTS and not any(h.endswith("." + p) or h == p for p in PLATFORM_HOSTS))
            # also filter platform suffixes like foo.substack.com
            def is_platform(h: str) -> bool:
                return h in PLATFORM_HOSTS or any(h.endswith("." + p) for p in ("medium.com", "substack.com", "wordpress.com", "blogspot.com", "ghost.io"))

            personal = sorted(h for h in website_hosts if not is_platform(h))
            if len(personal) == 1:
                entry["candidate"] = personal[0]
                entry["rule"] = "website_only"
                bucket_counts["website_only"] += 1
            elif len(website_hosts) == 1:
                entry["candidate"] = next(iter(website_hosts))
                entry["rule"] = "website_only"
                bucket_counts["website_only"] += 1
            else:
                entry["rule"] = "website_only_ambiguous"
                entry["needs_review"] = True
                entry["review_reasons"].append("多个 website 无文章域名: " + ", ".join(sorted(website_hosts)))
                bucket_counts["website_only_ambiguous"] += 1
        else:
            # 是否只有参考类
            any_host = False
            only_ref = True
            for src in author.get("sources") or []:
                host = host_of(src.get("url"), src.get("site"))
                if not host:
                    continue
                any_host = True
                if not is_reference_host(host) and not is_notion_host(host):
                    only_ref = False
            if any_host and only_ref:
                entry["rule"] = "reference_only"
                entry["needs_review"] = True
                entry["review_reasons"].append("只有维基等参考类站点")
                bucket_counts["reference_only"] += 1
            else:
                entry["rule"] = "none"
                entry["needs_review"] = True
                entry["review_reasons"].append("无可用主站点线索")
                bucket_counts["none"] += 1

        cand = entry["candidate"]
        if cand:
            if cand in PLATFORM_HOSTS or any(cand.endswith("." + p) for p in ("medium.com", "substack.com", "wordpress.com", "blogspot.com")):
                entry["needs_review"] = True
                entry["review_reasons"].append(f"落在平台域名: {cand}")
            if author.get("article_count", 0) >= 3:
                entry["needs_review"] = True
                entry["review_reasons"].append("高产作者（≥3 篇），抽查主站点")

        results.append(entry)

    results.sort(key=lambda r: r["author_id"])
    review_list = [r for r in results if r["needs_review"]]
    return {
        "bucket_counts": dict(bucket_counts),
        "authors": results,
        "review_count": len(review_list),
        "review_author_ids": [r["author_id"] for r in review_list],
    }


def pick_calibration(articles: list[dict], site_article_ids: set[str], n: int = 25) -> list[dict]:
    """按专题分散抽样；无专题的单独一桶。"""
    pool = [a for a in articles if a["id"] in site_article_ids]
    by_topic: dict[str, list[dict]] = defaultdict(list)
    for a in pool:
        by_topic[a.get("topic") or "(none)"].append(a)
    for lst in by_topic.values():
        lst.sort(key=lambda x: x["id"])

    # 优先覆盖设计表里提到的主题关键词
    priority_topics = [
        "如何更好地工作",
        "更好地工作",
        "更好的工作",
        "如何找到人生方向",
        "他/她们的人生建议",
        "了解内心的声音",
        "效率/个人管理",
        "钱，我所欲也",
        "如何经营一家公司",
        "组织管理",
        "创业",
        "公司即产品",
        "如何做出好产品",
        "如何更好地思考",
        "思维方式",
        "如何做出好决策",
        "如何高效学习",
        "如何写作与表达",
        "提出好问题",
        "亲密关系",
        "更好的沟通",
        "世界是如何运转的",
        "人类和社会",
        "(none)",
    ]

    picked: list[dict] = []
    seen_authors: set[str] = set()
    used_ids: set[str] = set()

    def try_take(art: dict) -> bool:
        if art["id"] in used_ids:
            return False
        authors = art.get("author_ids") or []
        if any(a in seen_authors for a in authors) and len(picked) < n - 5:
            # 前段尽量作者不重复；末尾允许
            return False
        picked.append(art)
        used_ids.add(art["id"])
        seen_authors.update(authors)
        return True

    for topic in priority_topics:
        if len(picked) >= n:
            break
        for art in by_topic.get(topic, []):
            if try_take(art):
                break

    # 补齐：按 id 扫剩余，偏好有正文与出处
    rest = sorted(pool, key=lambda a: (0 if a.get("has_source_link") else 1, -(a.get("char_count") or 0), a["id"]))
    for art in rest:
        if len(picked) >= n:
            break
        try_take(art)

    # 若作者去重过严导致不足，放宽
    if len(picked) < n:
        for art in rest:
            if len(picked) >= n:
                break
            if art["id"] in used_ids:
                continue
            picked.append(art)
            used_ids.add(art["id"])

    return picked[:n]


def write_inclusion_md(data: dict, path: Path) -> None:
    lines = [
        "# 收录过滤基线（M0-B）",
        "",
        f"- 目录全量：{data['catalog_authors']} 作者 / {data['catalog_articles']} 文章",
        f"- 站内：{data['site_authors']} 作者 / {data['site_articles']} 文章",
        f"- 排除作者：{', '.join(data['excluded_author_ids'])}",
        f"- 排除编辑部文章：{len(data['excluded_editorial_article_ids'])} 篇",
        f"- 另排除 Notion-only 文章：{len(data['excluded_notion_only_article_ids'])} 篇 → {data['excluded_notion_only_article_ids'] or '（无）'}",
        "",
        "规则：排除 `ouranswers-editors` 及其文章；若某篇（非编辑部）所有可解析域名均为 Notion，亦排除。",
        "",
    ]
    path.write_text("\n".join(lines), encoding="utf-8")


def write_primary_md(data: dict, path: Path) -> None:
    bc = data["bucket_counts"]
    lines = [
        "# 主站点推导报告（M0-C）",
        "",
        "## 分类计数",
        "",
        "| 规则 | 人数 |",
        "|------|------|",
        f"| 唯一最高频文章域名 | {bc.get('unique_top', 0)} |",
        f"| 并列，经 website 消歧 | {bc.get('tie_break_website', 0)} |",
        f"| 并列无法消歧 | {bc.get('tie_unresolved', 0)} |",
        f"| 仅非参考 website | {bc.get('website_only', 0)} |",
        f"| 多个 website 含糊 | {bc.get('website_only_ambiguous', 0)} |",
        f"| 只有参考类 | {bc.get('reference_only', 0)} |",
        f"| 无线索 | {bc.get('none', 0)} |",
        "",
        f"待复核作者数：{data['review_count']}（含平台域名、高产抽查、无法消歧等）。",
        "",
        "## 待复核清单（作者 id）",
        "",
    ]
    for aid in data["review_author_ids"]:
        row = next(r for r in data["authors"] if r["author_id"] == aid)
        reasons = "; ".join(row["review_reasons"])
        lines.append(f"- `{aid}` — 候选 `{row['candidate']}` — {reasons}")
    lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    authors = load_json(CATALOG / "authors.json")
    articles = load_json(CATALOG / "articles.json")
    sources = load_json(CATALOG / "sources.json")
    by_id = source_index(sources)

    OUT.mkdir(parents=True, exist_ok=True)
    CURATED_ANN.mkdir(parents=True, exist_ok=True)

    inclusion = inclusion_baseline(authors, articles, by_id)
    (OUT / "inclusion-baseline.json").write_text(
        json.dumps(inclusion, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    write_inclusion_md(inclusion, OUT / "inclusion-baseline.md")

    site_author_ids = set(inclusion["site_author_ids"])
    site_article_ids = set(inclusion["site_article_ids"])
    primary = derive_primary_sites(authors, articles, by_id, site_author_ids)
    (OUT / "primary-sites.json").write_text(
        json.dumps(primary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    write_primary_md(primary, OUT / "primary-sites.md")

    picked = pick_calibration(articles, site_article_ids, 25)
    art_by_id = {a["id"]: a for a in articles}
    batch = {
        "batch": "00-calibration",
        "purpose": "用户与模型独立标注后比较主要困境一致率（目标 ≥ 70%）",
        "dilemmas_ref": "data/curated/lifeboard/dilemmas.json",
        "help_values": ["method", "perspective", "solace", "exemplar"],
        "instructions": [
            "读本地 fragments/<id>.md 全文（不入库公开站）",
            "每篇 1–3 个困境，恰好 1 个 primary；或 dilemmas=[] 且 none_reason",
            "reason ≤ 40 字，第二人称，禁止空话",
            "help 只选一个最主要",
            "evidence 仅供复核，不进网站产物",
        ],
        "articles": [],
    }
    for art in picked:
        batch["articles"].append(
            {
                "article_id": art["id"],
                "title": art["title"],
                "author_ids": art.get("author_ids"),
                "topic": art.get("topic"),
                "year": art.get("year"),
                "char_count": art.get("char_count"),
                "fragment": art.get("fragment"),
                "dilemmas": [],
                "help": None,
                "none_reason": None,
                "evidence": None,
                "annotator": "user:pending",
                "review": {"status": "pending_user", "by": None, "note": None},
            }
        )
    (CURATED_ANN / "batch-00-calibration.json").write_text(
        json.dumps(batch, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    # 人读清单
    lines = [
        "# 校准批 25 篇（请你标注）",
        "",
        "对照 `data/curated/lifeboard/dilemmas.json`。把结果写回 `annotations/batch-00-calibration.json` 对应条目，或在本文件下记录后让助手代填。",
        "",
        "| # | article_id | 标题 | 作者 id | 专题 | 字数 | 片段 |",
        "|---|------------|------|---------|------|------|------|",
    ]
    for i, art in enumerate(picked, 1):
        authors_s = ", ".join(art.get("author_ids") or [])
        topic = art.get("topic") or "—"
        frag = art.get("fragment") or ""
        lines.append(
            f"| {i} | `{art['id']}` | {art['title']} | {authors_s} | {topic} | {art.get('char_count') or '—'} | `{frag}` |"
        )
    lines.extend(
        [
            "",
            "## 标注字段（每篇）",
            "",
            "- `dilemmas`: `[{id, weight: primary|secondary, reason}]`",
            "- `help`: `method` | `perspective` | `solace` | `exemplar`",
            "- 或不回应：`dilemmas: []`，填 `none_reason`",
            "",
        ]
    )
    (OUT / "calibration-batch.md").write_text("\n".join(lines), encoding="utf-8")

    print(
        json.dumps(
            {
                "site_authors": inclusion["site_authors"],
                "site_articles": inclusion["site_articles"],
                "excluded_editorial_articles": len(inclusion["excluded_editorial_article_ids"]),
                "excluded_notion_only": inclusion["excluded_notion_only_article_ids"],
                "primary_buckets": primary["bucket_counts"],
                "review_count": primary["review_count"],
                "calibration": [a["id"] for a in picked],
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
