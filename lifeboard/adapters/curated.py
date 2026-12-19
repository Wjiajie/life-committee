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


def load_dilemmas() -> dict[str, Any]:
    path = LIFEBOARD_CURATED / "dilemmas.json"
    return json.loads(path.read_text(encoding="utf-8"))


def load_topic_map() -> dict[str, Any]:
    path = LIFEBOARD_CURATED / "topic_map.json"
    return json.loads(path.read_text(encoding="utf-8"))


def load_featured_ids() -> list[str]:
    path = LIFEBOARD_CURATED / "featured.json"
    if not path.is_file():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    return list(data.get("author_ids") or [])


def load_primary_site_overrides() -> dict[str, dict[str, str] | None]:
    path = LIFEBOARD_CURATED / "primary_site_overrides.json"
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    return dict(data.get("overrides") or {})


def list_annotation_batches() -> list[Path]:
    if not ANNOTATIONS_DIR.is_dir():
        return []
    return sorted(ANNOTATIONS_DIR.glob("batch-*.json"))


def merge_annotations() -> dict[str, dict[str, Any]]:
    """合并文章标注批次：batch-01..15 优先于旧草稿/校准模板，并保留有效字段。"""
    batches = list_annotation_batches()
    numbered = [p for p in batches if _BATCH_NUM_RE.match(p.name)]
    others = [p for p in batches if not _BATCH_NUM_RE.match(p.name)]
    # 先加载非编号文件（如校准批），再按编号顺序加载 batch-01..15 覆盖并补齐 summary
    ordered = others + numbered

    merged: dict[str, dict[str, Any]] = {}
    for path in ordered:
        data = json.loads(path.read_text(encoding="utf-8"))
        for entry in data.get("articles") or []:
            aid = entry.get("article_id")
            if aid:
                merged[aid] = entry
    return merged


def load_profiles() -> dict[str, dict[str, Any]]:
    """合并 data/curated/lifeboard/profiles/batch-*.json 中的全部委员档案。"""
    if not PROFILES_DIR.is_dir():
        return {}
    merged: dict[str, dict[str, Any]] = {}
    for path in sorted(PROFILES_DIR.glob("batch-*.json")):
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
