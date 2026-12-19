"""只读 data/catalog/*.json，不导入 catalog 包。"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[2]
CATALOG_DIR = ROOT / "data" / "catalog"


def load_json(name: str) -> Any:
    path = CATALOG_DIR / name
    return json.loads(path.read_text(encoding="utf-8"))


def load_authors() -> list[dict[str, Any]]:
    return load_json("authors.json")


def load_articles() -> list[dict[str, Any]]:
    return load_json("articles.json")


def load_sources() -> list[dict[str, Any]]:
    return load_json("sources.json")


def source_by_id(sources: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    return {s["id"]: s for s in sources}