"""委员档案衍生规则：主站点推导、思想近邻计算、代表篇挑选。"""

from __future__ import annotations

import hashlib
from typing import Any
from urllib.parse import urlsplit

NOTION_HOSTS = frozenset({"notion.so", "www.notion.so", "ouranswers.notion.site"})

# 通用参考、维基、书店、转载或平台根域名：不能直接作为个人主站点
EXCLUDED_PRIMARY_HOSTS = frozenset(
    {
        "wikipedia.org",
        "en.wikipedia.org",
        "zh.wikipedia.org",
        "web.archive.org",
        "archive.org",
        "amazon.com",
        "amazon.cn",
        "book.douban.com",
        "douban.com",
        "goodreads.com",
        "businessinsider.com",
        "medium.com",
        "substack.com",
        "youtube.com",
        "youtu.be",
        "twitter.com",
        "x.com",
        "github.com",
        "linkedin.com",
        "reddit.com",
        "quora.com",
        "news.ycombinator.com",
        "podcasts.apple.com",
        "open.spotify.com",
        "ted.com",
        "arxiv.org",
        "doi.org",
        "jstor.org",
        "ncbi.nlm.nih.gov",
        "pubmed.ncbi.nlm.nih.gov",
        "scholar.google.com",
        "newyorker.com",
        "nytimes.com",
        "theatlantic.com",
        "wsj.com",
        "ft.com",
        "economist.com",
        "forbes.com",
        "wired.com",
        "theguardian.com",
        "bbc.com",
        "hbr.org",
        "aeon.co",
        "nautil.us",
        "lesswrong.com",
        "greaterwrong.com",
        "gwern.net",
        "fs.blog",
        "paulgraham.com",
    }
)

# 个人站即使属于知名博客也不排除；上面的 paulgraham.com/gwern.net/fs.blog 是个人/刊物站，单独白名单处理
PERSONAL_ALLOW_HOSTS = frozenset({"paulgraham.com", "gwern.net", "fs.blog"})

DEFAULT_PRIMARY_SITE_OVERRIDES: dict[str, dict[str, str]] = {
    "paul-graham": {"url": "https://paulgraham.com", "label": "paulgraham.com"},
    "venkatesh-rao": {"url": "https://www.ribbonfarm.com", "label": "ribbonfarm.com"},
    "scott-alexander": {
        "url": "https://www.astralcodexten.com",
        "label": "astralcodexten.com",
    },
    "naval-ravikant": {"url": "https://nav.al", "label": "nav.al"},
    "tim-urban": {"url": "https://waitbutwhy.com", "label": "waitbutwhy.com"},
    "kevin-simler": {"url": "https://meltingasphalt.com", "label": "meltingasphalt.com"},
    "37signals": {"url": "https://37signals.com", "label": "37signals.com"},
    "jeff-bezos": {"url": "https://www.aboutamazon.com", "label": "aboutamazon.com"},
    "henrik-karlsson": {
        "url": "https://www.henrikkarlsson.xyz",
        "label": "henrikkarlsson.xyz",
    },
    "david-perell": {"url": "https://perell.com", "label": "perell.com"},
    "lawrence-yeo": {"url": "https://moretothat.com", "label": "moretothat.com"},
    "packy-mccormick": {"url": "https://www.notboring.co", "label": "notboring.co"},
    "craig-mod": {"url": "https://craigmod.com", "label": "craigmod.com"},
    "farnam-street": {"url": "https://fs.blog", "label": "fs.blog"},
}


def normalize_host(url: str | None, site: str | None = None) -> str | None:
    if url:
        host = urlsplit(url).netloc.lower().removeprefix("www.")
        if host:
            return host
    if site:
        cleaned = site.strip().lower().removeprefix("www.")
        if "." in cleaned and " " not in cleaned:
            return cleaned
    return None


def is_notion_host(host: str | None) -> bool:
    if not host:
        return False
    h = host.lower().removeprefix("www.")
    return h == "notion.so" or h.endswith(".notion.site") or h in NOTION_HOSTS


def _is_excluded_generic_host(host: str) -> bool:
    h = host.lower().removeprefix("www.")
    if h in PERSONAL_ALLOW_HOSTS:
        return False
    if is_notion_host(h):
        return True
    if h in EXCLUDED_PRIMARY_HOSTS:
        return True
    for suffix in (".wikipedia.org", ".notion.site", ".blogspot.com"):
        if h.endswith(suffix):
            return True
    return False


def _normalize_primary_site(raw: Any) -> dict[str, str] | None:
    if isinstance(raw, dict):
        url = str(raw.get("url") or "").strip()
        label = str(raw.get("label") or "").strip()
    elif isinstance(raw, str):
        url = raw.strip()
        label = ""
    else:
        return None
    if not url.startswith(("http://", "https://")):
        return None
    host = normalize_host(url)
    if not host or is_notion_host(host):
        return None
    return {"url": url, "label": label or host}


def derive_primary_site(
    author: dict[str, Any],
    sources_by_id: dict[str, dict[str, Any]],
    report_row: dict[str, Any] | None = None,
    overrides: dict[str, dict[str, str] | None] | None = None,
) -> dict[str, str] | None:
    """确定性推导委员主站点，绝不凭空编造 URL。"""
    aid = author["id"]
    merged_overrides: dict[str, dict[str, str] | None] = {
        **DEFAULT_PRIMARY_SITE_OVERRIDES,
        **(overrides or {}),
    }
    if aid in merged_overrides:
        val = merged_overrides[aid]
        if not val:
            return None
        return {"url": val["url"], "label": val.get("label") or normalize_host(val["url"]) or val["url"]}

    direct_site = _normalize_primary_site(author.get("primary_site"))
    if direct_site is not None:
        return direct_site

    # 收集该作者关联的所有 website 类型来源（含完整 URL，如 personal.substack.com 或 medium/@user）
    website_candidates: list[tuple[int, str, str]] = []
    for src in author.get("sources") or []:
        s = sources_by_id.get(src["id"]) if isinstance(src, dict) and "id" in src else (
            sources_by_id.get(src) if isinstance(src, str) else src
        )
        if not isinstance(s, dict):
            continue
        if (s.get("type") or "") != "website":
            continue
        url = (s.get("url") or "").strip()
        if not url.startswith(("http://", "https://")):
            continue
        host = normalize_host(url, s.get("site"))
        if not host or is_notion_host(host):
            continue
        # 允许带路径的平台个人主页（如 substack 子域），但排除维基与通用媒体
        if host.endswith(".substack.com"):
            website_candidates.append((0, url, host))
            continue
        if _is_excluded_generic_host(host):
            continue
        conf = 0 if s.get("confidence") == "high" else 1
        website_candidates.append((conf, url, host))

    # 1. 如果 primary-sites 报告给出了唯一最高频域名或 website 消歧结果，且非排除域名
    if report_row:
        cand = (report_row.get("candidate") or "").strip().lower().removeprefix("www.")
        rule = report_row.get("rule") or ""
        if cand and not is_notion_host(cand):
            # 优先看 website_candidates 里有没有精确匹配的完整 URL
            for _, wurl, whost in sorted(website_candidates):
                if whost == cand or whost.endswith("." + cand):
                    return {"url": wurl, "label": whost}
            if cand.endswith(".substack.com"):
                return {"url": f"https://{cand}", "label": cand}
            if not _is_excluded_generic_host(cand) and rule in {
                "unique_top_article_domain",
                "tie_break_website",
                "website_only",
            }:
                return {"url": f"https://{cand}", "label": cand}

    # 2. 退回到作者自身的非参考 website 来源
    if website_candidates:
        website_candidates.sort()
        _, wurl, whost = website_candidates[0]
        return {"url": wurl, "label": whost}

    return None


def _stable_tie(a_id: str, b_id: str) -> float:
    digest = hashlib.sha256(f"{a_id}::{b_id}".encode("utf-8")).digest()
    return (digest[0] / 255.0) * 0.35


def pick_signature_article(
    articles: list[dict[str, Any]],
    primary_dilemmas: list[str],
) -> str | None:
    """挑选委员最具代表性的一篇入门文章。"""
    if not articles:
        return None
    dset = set(primary_dilemmas)

    def rank(art: dict[str, Any]) -> tuple:
        has_url = 1 if art.get("url") else 0
        art_dilemmas = art.get("dilemmas") or []
        hit_primary = 1 if any(
            d.get("id") in dset and d.get("weight") == "primary" for d in art_dilemmas
        ) else 0
        hit_any = 1 if any(d.get("id") in dset for d in art_dilemmas) else 0
        cc = art.get("char_count") or ((art.get("est_minutes") or 20) * 400)
        # 适中阅读时长（4000-14000字）略优
        comfort = 1 if 3500 <= cc <= 15000 else 0
        return (-has_url, -hit_primary, -hit_any, -comfort, art.get("id", ""))

    ranked = sorted(articles, key=rank)
    return ranked[0]["id"]


def compute_related_authors(
    authors: list[dict[str, Any]],
    dilemma_group_by_id: dict[str, str],
    limit: int = 6,
) -> dict[str, list[dict[str, str]]]:
    """为每位委员确定性计算 4-6 位思想近邻（同题共鸣 + 方法互补/视角对照）。"""
    by_id = {a["id"]: a for a in authors}
    result: dict[str, list[dict[str, str]]] = {}

    for author in authors:
        aid = author["id"]
        my_dilemmas = set(author.get("primary_dilemmas") or [])
        my_groups = {dilemma_group_by_id[d] for d in my_dilemmas if d in dilemma_group_by_id}
        my_helps = {
            art.get("help")
            for art in (author.get("articles") or [])
            if art.get("help")
        }

        same_topic: list[tuple[float, str]] = []
        complementary: list[tuple[float, str, str]] = []

        for other in authors:
            oid = other["id"]
            if oid == aid:
                continue
            o_dilemmas = set(other.get("primary_dilemmas") or [])
            o_groups = {dilemma_group_by_id[d] for d in o_dilemmas if d in dilemma_group_by_id}
            o_helps = {
                art.get("help")
                for art in (other.get("articles") or [])
                if art.get("help")
            }

            overlap = my_dilemmas & o_dilemmas
            group_overlap = my_groups & o_groups
            if not overlap and not group_overlap:
                continue

            has_avatar = 0.25 if other.get("avatar") else 0.0
            tie = _stable_tie(aid, oid)
            diff_help = bool(o_helps - my_helps)

            if overlap:
                score = len(overlap) * 2.0 + (0.4 if diff_help else 0.0) + has_avatar + tie
                same_topic.append((-score, oid))
            if (overlap or group_overlap) and diff_help:
                rel = "方法互补" if "method" in (o_helps - my_helps) else "视角对照"
                c_score = (
                    (1.5 if overlap else 0.9)
                    + (0.3 if other.get("featured") else 0.0)
                    + has_avatar
                    + tie
                )
                complementary.append((-c_score, oid, rel))

        same_topic.sort()
        complementary.sort()

        picked: list[dict[str, str]] = []
        seen: set[str] = {aid}

        for _, oid in same_topic:
            if len(picked) >= 3:
                break
            if oid in seen:
                continue
            seen.add(oid)
            picked.append({"id": oid, "relation": "同题共鸣"})

        for _, oid, rel in complementary:
            if len(picked) >= limit:
                break
            if oid in seen:
                continue
            seen.add(oid)
            picked.append({"id": oid, "relation": rel})

        # 若仍不足，从同题候选补足
        for _, oid in same_topic:
            if len(picked) >= limit:
                break
            if oid in seen:
                continue
            seen.add(oid)
            picked.append({"id": oid, "relation": "同题共鸣"})

        # 确保引用的 id 都存在
        result[aid] = [item for item in picked if item["id"] in by_id]

    return result
