"""为未标注文章按 topic 映射生成困境标注草稿。"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from lifeboard.adapters import catalog_data, curated
from lifeboard.core import inclusion

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "data" / "curated" / "lifeboard" / "annotations" / "batch-draft-topic.json"

DEFAULT_HELP = "perspective"
WEAK_DEFAULT_DILEMMAS = ("world", "muddled")


def _normalize_topic(topic: str | None) -> str:
    if not topic:
        return ""
    t = topic.strip().lower()
    t = re.sub(r"[？?！!，,。．\s]+", "", t)
    return t


def _lookup_topic(topic: str | None, topic_map: dict[str, Any]) -> dict[str, Any] | None:
    if not topic:
        return None
    topics = topic_map.get("topics") or {}
    if topic in topics:
        return topics[topic]
    norm = _normalize_topic(topic)
    for key, value in topics.items():
        if _normalize_topic(key) == norm:
            return value
    patterns = topic_map.get("patterns") or []
    for rule in patterns:
        if rule.get("regex") and re.search(rule["regex"], topic, re.I):
            return rule
    return None


def run_draft() -> dict[str, Any]:
    authors = catalog_data.load_authors()
    articles = catalog_data.load_articles()
    site_articles = inclusion.filter_site_articles(articles, authors)
    merged = curated.merge_annotations()
    topic_map = curated.load_topic_map()

    created = 0
    skipped_existing = 0
    skipped_none = 0
    payload_articles: list[dict[str, Any]] = []

    for art in site_articles:
        aid = art["id"]
        if aid in merged and (merged[aid].get("dilemmas") or merged[aid].get("none_reason")):
            skipped_existing += 1
            continue

        topic = art.get("topic")
        mapped = _lookup_topic(topic, topic_map)
        if mapped and mapped.get("primary_dilemma"):
            dilemma_id = mapped["primary_dilemma"]
            reason = mapped.get(
                "reason_template",
                f"从「{topic or '这篇'}」的角度回应你的困境",
            )
            dilemmas = [{"id": dilemma_id, "weight": "primary", "reason": reason[:40]}]
            help_value = mapped.get("help", DEFAULT_HELP)
        elif not topic:
            dilemma_id = WEAK_DEFAULT_DILEMMAS[0]
            dilemmas = [
                {
                    "id": dilemma_id,
                    "weight": "primary",
                    "reason": "未标专题，暂归入「看不懂世界」供召集参考",
                }
            ]
            help_value = DEFAULT_HELP
            skipped_none += 1
        else:
            dilemma_id = WEAK_DEFAULT_DILEMMAS[1]
            dilemmas = [
                {
                    "id": dilemma_id,
                    "weight": "primary",
                    "reason": f"专题「{topic[:20]}」暂未映射，先归入「想不清楚」",
                }
            ]
            help_value = DEFAULT_HELP

        payload_articles.append(
            {
                "article_id": aid,
                "title": art.get("title"),
                "author_ids": art.get("author_ids") or [],
                "topic": topic,
                "year": art.get("year"),
                "char_count": art.get("char_count"),
                "dilemmas": dilemmas,
                "help": help_value,
                "none_reason": None,
                "evidence": None,
                "annotator": "draft:topic-map 2026-11-28",
                "review": {"status": "draft", "by": None, "note": "topic-map auto"},
            }
        )
        created += 1

    doc = {
        "batch": "draft-topic",
        "purpose": "topic 映射自动草稿；人工复核前勿当定稿",
        "dilemmas_ref": "data/curated/lifeboard/dilemmas.json",
        "topic_map_ref": "data/curated/lifeboard/topic_map.json",
        "articles": payload_articles,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=2), encoding="utf-8")

    return {
        "created": created,
        "skipped_existing": skipped_existing,
        "unknown_topic_style": len(payload_articles) - created + skipped_none,
        "out": str(OUT),
    }