"""读写 data/curated/lifeboard/。"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
LIFEBOARD_CURATED = ROOT / "data" / "curated" / "lifeboard"
ANNOTATIONS_DIR = LIFEBOARD_CURATED / "annotations"
PROFILES_DIR = LIFEBOARD_CURATED / "profiles"

_BATCH_NUM_RE = re.compile(r"^batch-(\d+)\.json$")


def _base_dir(curated_dir: Path | None) -> Path:
    return curated_dir if curated_dir is not None else LIFEBOARD_CURATED


def load_dilemmas(curated_dir: Path | None = None) -> dict[str, Any]:
    path = _base_dir(curated_dir) / "dilemmas.json"
    return json.loads(path.read_text(encoding="utf-8"))


def load_topic_map(curated_dir: Path | None = None) -> dict[str, Any]:
    path = _base_dir(curated_dir) / "topic_map.json"
    if not path.is_file():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def load_featured_ids(curated_dir: Path | None = None) -> list[str]:
    path = _base_dir(curated_dir) / "featured.json"
    if not path.is_file():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    return list(data.get("author_ids") or [])


def load_primary_site_overrides(curated_dir: Path | None = None) -> dict[str, dict[str, str] | None]:
    path = _base_dir(curated_dir) / "primary_site_overrides.json"
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    return dict(data.get("overrides") or {})


def load_tags(curated_dir: Path | None = None) -> dict[str, Any]:
    path = _base_dir(curated_dir) / "tags.json"
    if not path.is_file():
        return {"version": 1, "tags": []}
    return json.loads(path.read_text(encoding="utf-8"))


def tag_id_list(tags_doc: dict[str, Any]) -> list[str]:
    return [t["id"] for t in (tags_doc.get("tags") or []) if isinstance(t, dict) and t.get("id")]


def load_article_dates(curated_dir: Path | None = None) -> dict[str, dict[str, Any]]:
    path = _base_dir(curated_dir) / "article_dates.json"
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        return {}
    if isinstance(data.get("articles"), dict):
        return {k: v for k, v in data["articles"].items() if isinstance(v, dict)}
    if isinstance(data.get("dates"), dict):
        return {k: v for k, v in data["dates"].items() if isinstance(v, dict)}
    return {k: v for k, v in data.items() if isinstance(v, dict)}


def load_supplemental_authors(curated_dir: Path | None = None) -> list[dict[str, Any]]:
    path = _base_dir(curated_dir) / "supplemental_authors.json"
    if not path.is_file():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    return list(data.get("authors") or [])


def load_supplemental_articles(curated_dir: Path | None = None) -> list[dict[str, Any]]:
    path = _base_dir(curated_dir) / "supplemental_articles.json"
    if not path.is_file():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    return list(data.get("articles") or [])


def load_members_audit(curated_dir: Path | None = None) -> dict[str, Any] | None:
    path = _base_dir(curated_dir) / "audit" / "members_audit.json"
    if not path.is_file():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def load_articles_audit(curated_dir: Path | None = None) -> dict[str, Any] | None:
    path = _base_dir(curated_dir) / "audit" / "articles_audit.json"
    if not path.is_file():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


def list_annotation_batches(curated_dir: Path | None = None) -> list[Path]:
    ann_dir = (curated_dir / "annotations") if curated_dir is not None else ANNOTATIONS_DIR
    if not ann_dir.is_dir():
        return []
    return sorted(ann_dir.glob("batch-*.json"))


def merge_annotations(curated_dir: Path | None = None) -> dict[str, dict[str, Any]]:
    """合并文章标注批次：batch-01..15 优先于旧草稿/校准模板，并保留有效字段。"""
    batches = list_annotation_batches(curated_dir=curated_dir)
    numbered = [p for p in batches if _BATCH_NUM_RE.match(p.name)]
    others = [p for p in batches if not _BATCH_NUM_RE.match(p.name)]
    ordered = others + numbered

    merged: dict[str, dict[str, Any]] = {}
    for path in ordered:
        data = json.loads(path.read_text(encoding="utf-8"))
        for entry in data.get("articles") or []:
            aid = entry.get("article_id")
            if aid:
                merged[aid] = entry
    return merged


def load_profiles(curated_dir: Path | None = None) -> dict[str, dict[str, Any]]:
    """合并 data/curated/lifeboard/profiles/batch-*.json 中的全部委员档案。"""
    prof_dir = (curated_dir / "profiles") if curated_dir is not None else PROFILES_DIR
    if not prof_dir.is_dir():
        return {}
    merged: dict[str, dict[str, Any]] = {}
    for path in sorted(prof_dir.glob("batch-*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        for entry in data.get("profiles") or []:
            aid = entry.get("author_id")
            if aid:
                merged[aid] = entry
    return merged


def dilemma_id_list(dilemmas_doc: dict[str, Any]) -> list[str]:
    ids: list[str] = []
    for group in dilemmas_doc.get("groups") or []:
        for d in group.get("dilemmas") or []:
            ids.append(d["id"])
    return ids


def dilemma_group_map(dilemmas_doc: dict[str, Any]) -> dict[str, str]:
    mapping: dict[str, str] = {}
    for group in dilemmas_doc.get("groups") or []:
        gid = group["id"]
        for d in group.get("dilemmas") or []:
            mapping[d["id"]] = gid
    return mapping
