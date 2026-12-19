"""站点收录过滤：排除编辑部作者及连带文章。"""

from __future__ import annotations

from typing import Any

EXCLUDED_AUTHOR_IDS = frozenset({"ouranswers-editors"})


def is_excluded_author(author_id: str) -> bool:
    return author_id in EXCLUDED_AUTHOR_IDS


def filter_site_authors(authors: list[dict[str, Any]]) -> list[dict[str, Any]]:
    excluded_article_ids = _editorial_article_ids(authors)
    kept: list[dict[str, Any]] = []
    for author in authors:
        if is_excluded_author(author["id"]):
            continue
        articles = author.get("articles") or []
        if any(_article_id(a) not in excluded_article_ids for a in articles):
            kept.append(author)
    return kept


def filter_site_articles(
    articles: list[dict[str, Any]],
    authors: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    excluded_article_ids = _editorial_article_ids(authors)
    included_author_ids = {a["id"] for a in filter_site_authors(authors)}
    return [
        a
        for a in articles
        if a["id"] not in excluded_article_ids
        and any(aid in included_author_ids for aid in (a.get("author_ids") or []))
    ]


def _editorial_article_ids(authors: list[dict[str, Any]]) -> set[str]:
    ids: set[str] = set()
    for author in authors:
        if not is_excluded_author(author["id"]):
            continue
        for item in author.get("articles") or []:
            ids.add(_article_id(item))
    return ids


def _article_id(item: dict[str, Any] | str) -> str:
    return item["id"] if isinstance(item, dict) else item