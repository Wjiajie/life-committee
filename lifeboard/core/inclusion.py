"""站点收录过滤：排除编辑部作者、审计淘汰项及多作者连带级联。"""

from __future__ import annotations

from collections.abc import Iterable
from typing import Any

EXCLUDED_AUTHOR_IDS = frozenset({"ouranswers-editors"})


def is_excluded_author(author_id: str, excluded_author_ids: Iterable[str] | None = None) -> bool:
    if author_id in EXCLUDED_AUTHOR_IDS:
        return True
    return bool(excluded_author_ids and author_id in excluded_author_ids)


def filter_site_authors(
    authors: list[dict[str, Any]],
    excluded_author_ids: Iterable[str] | None = None,
    excluded_article_ids: Iterable[str] | None = None,
) -> list[dict[str, Any]]:
    extra_excluded_authors = set(excluded_author_ids or ())
    all_excluded_articles = _editorial_article_ids(authors) | set(excluded_article_ids or ())
    kept: list[dict[str, Any]] = []
    for author in authors:
        if is_excluded_author(author["id"], extra_excluded_authors):
            continue
        articles = author.get("articles") or []
        if any(_article_id(a) not in all_excluded_articles for a in articles):
            kept.append(author)
    return kept


def filter_site_articles(
    articles: list[dict[str, Any]],
    authors: list[dict[str, Any]],
    excluded_author_ids: Iterable[str] | None = None,
    excluded_article_ids: Iterable[str] | None = None,
) -> list[dict[str, Any]]:
    extra_excluded_authors = set(excluded_author_ids or ())
    extra_excluded_articles = set(excluded_article_ids or ())
    all_excluded_articles = _editorial_article_ids(authors) | extra_excluded_articles
    included_author_ids = {
        a["id"]
        for a in filter_site_authors(
            authors,
            excluded_author_ids=extra_excluded_authors,
            excluded_article_ids=extra_excluded_articles,
        )
    }
    kept: list[dict[str, Any]] = []
    for art in articles:
        if art["id"] in all_excluded_articles:
            continue
        filtered_author_ids: list[str] = []
        seen: set[str] = set()
        for aid in art.get("author_ids") or []:
            if aid in included_author_ids and aid not in seen:
                seen.add(aid)
                filtered_author_ids.append(aid)
        if not filtered_author_ids:
            continue
        kept.append({**art, "author_ids": filtered_author_ids})
    return kept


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