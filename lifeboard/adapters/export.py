"""导出给纯静态网站与 Agent Skill 的结构化 JSON，并提供完整校验。"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from lifeboard.adapters import catalog_data, curated
from lifeboard.core import inclusion, marks, profiles, validate

ROOT = Path(__file__).resolve().parents[2]
WEB_DATA_DIR = ROOT / "lifeboard" / "web" / "public" / "data"
SKILL_REF_DIR = ROOT / "skills" / "life-committee" / "references"
AVATARS_META = ROOT / "data" / "curated" / "lifeboard" / "avatars.json"
PUBLIC_ROOT = ROOT / "lifeboard" / "web" / "public"
PRIMARY_SITES_REPORT = ROOT / "docs" / "runs" / "life-board-site" / "reports" / "primary-sites.json"
FRAGMENTS_ROOT = ROOT / "data" / "catalog"

ARTICLE_LIKE = frozenset({"article", "speech", "interview", "paper", "podcast", "video"})


def article_primary_url(article: dict[str, Any], by_id: dict[str, dict[str, Any]]) -> str | None:
    ranked: list[tuple] = []
    for sid in article.get("source_ids") or []:
        s = by_id.get(sid)
        if not s:
            continue
        url = s.get("url")
        host = profiles.normalize_host(url, s.get("site"))
        if host and profiles.is_notion_host(host):
            continue
        if not url and (s.get("type") or "") not in ("website",):
            continue
        typ = s.get("type") or "website"
        conf = {"high": 0, "medium": 1, "low": 2}.get(s.get("confidence") or "medium", 1)
        origin_bonus = 0 if s.get("origin") == "in_text" else 1
        type_rank = 0 if typ in ARTICLE_LIKE else 1
        ranked.append((type_rank, conf, origin_bonus, sid, url or ""))
    if not ranked:
        return None
    ranked.sort()
    return ranked[0][4] or None


def _sanitize_annotation(entry: dict[str, Any]) -> dict[str, Any]:
    dilemmas = [
        {"id": d["id"], "weight": d["weight"], "reason": (d.get("reason") or "").strip()[:80]}
        for d in (entry.get("dilemmas") or [])
    ]
    return {
        "dilemmas": dilemmas,
        "help": entry.get("help"),
        "summary": (entry.get("summary") or "").strip(),
        "reason": next(
            (d.get("reason", "") for d in dilemmas if d.get("weight") == "primary"),
            dilemmas[0].get("reason", "") if dilemmas else "",
        ),
    }


def _reading_minutes_int(char_count: int | None) -> int | None:
    if not char_count:
        return None
    return max(1, round(char_count / 400))


def _load_primary_site_report() -> dict[str, dict[str, Any]]:
    if not PRIMARY_SITES_REPORT.is_file():
        return {}
    doc = json.loads(PRIMARY_SITES_REPORT.read_text(encoding="utf-8"))
    return {row["author_id"]: row for row in doc.get("authors") or []}


def _existing_avatar_paths() -> set[str]:
    av_dir = PUBLIC_ROOT / "avatars"
    if not av_dir.is_dir():
        return set()
    return {f"/avatars/{p.name}" for p in av_dir.iterdir() if p.is_file()}


def _build_dataset() -> dict[str, Any]:
    authors = catalog_data.load_authors()
    articles = catalog_data.load_articles()
    sources = catalog_data.load_sources()
    by_source = catalog_data.source_by_id(sources)

    site_authors = inclusion.filter_site_authors(authors)
    site_articles = inclusion.filter_site_articles(articles, authors)
    art_by_id = {a["id"]: a for a in site_articles}

    dilemmas_doc = curated.load_dilemmas()
    dilemma_group_by_id = curated.dilemma_group_map(dilemmas_doc)
    annotations = curated.merge_annotations()
    profiles_by_id = curated.load_profiles()
    ps_report = _load_primary_site_report()
    ps_overrides = curated.load_primary_site_overrides()
    featured_ids = set(curated.load_featured_ids())

    avatars_meta: dict[str, Any] = {}
    if AVATARS_META.is_file():
        avatars_meta = json.loads(AVATARS_META.read_text(encoding="utf-8")).get("avatars") or {}
    existing_avatars = _existing_avatar_paths()

    articles_out: list[dict[str, Any]] = []
    article_out_by_id: dict[str, dict[str, Any]] = {}
    for art in site_articles:
        ann_raw = annotations.get(art["id"])
        annotation = _sanitize_annotation(ann_raw) if ann_raw else None
        url = article_primary_url(art, by_source)
        row: dict[str, Any] = {
            "id": art["id"],
            "title": art.get("title"),
            "author_ids": art.get("author_ids") or [],
            "year": art.get("year"),
            "char_count": art.get("char_count"),
            "topic": art.get("topic"),
            "url": url,
            "summary": annotation["summary"] if annotation else "",
            "help": annotation["help"] if annotation else None,
        }
        if annotation:
            row["annotation"] = annotation
        articles_out.append(row)
        article_out_by_id[art["id"]] = row

    authors_out: list[dict[str, Any]] = []
    for author in site_authors:
        aid = author["id"]
        prof = profiles_by_id.get(aid) or {}
        arts: list[dict[str, Any]] = []
        for item in author.get("articles") or []:
            art_id = item["id"] if isinstance(item, dict) else item
            src = article_out_by_id.get(art_id)
            if not src:
                continue
            ann = src.get("annotation") or {}
            arts.append(
                {
                    "id": art_id,
                    "title": src.get("title"),
                    "year": src.get("year"),
                    "char_count": src.get("char_count"),
                    "url": src.get("url"),
                    "summary": src.get("summary") or "",
                    "help": src.get("help"),
                    "dilemmas": ann.get("dilemmas") or [],
                }
            )

        primary_dilemmas = list(prof.get("primary_dilemmas") or [])
        if not primary_dilemmas:
            seen_d: list[str] = []
            for a_row in arts:
                for d in a_row.get("dilemmas") or []:
                    did = d.get("id")
                    if did and did not in seen_d:
                        seen_d.append(did)
            primary_dilemmas = seen_d[:3]

        # 按命中主困境 + 年份降序排列文章
        dset = set(primary_dilemmas)
        arts.sort(
            key=lambda x: (
                0 if any(d.get("id") in dset and d.get("weight") == "primary" for d in x["dilemmas"]) else 1,
                -(int(x["year"]) if (x.get("year") and str(x["year"]).isdigit()) else 0),
                x["id"],
            )
        )

        avatar_path = None
        av = avatars_meta.get(aid) or {}
        if av.get("status") == "ok" and av.get("path") in existing_avatars:
            avatar_path = av["path"]

        primary_site = profiles.derive_primary_site(
            author,
            by_source,
            report_row=ps_report.get(aid),
            overrides=ps_overrides,
        )
        sig_id = profiles.pick_signature_article(arts, primary_dilemmas)

        authors_out.append(
            {
                "id": aid,
                "name": author.get("name"),
                "name_en": author.get("name_en"),
                "kind": author.get("kind") or "person",
                "article_count": len(arts),
                "avatar": avatar_path,
                "mark": marks.build_mark(
                    aid,
                    author.get("name") or "",
                    author.get("name_en"),
                    author.get("kind") or "person",
                    len(arts),
                ),
                "role": (prof.get("role") or "").strip(),
                "bio": (prof.get("bio") or "").strip(),
                "lens": list(prof.get("lens") or []),
                "when_to_consult": (prof.get("when_to_consult") or "").strip(),
                "quote_hook": (prof.get("quote_hook") or "").strip(),
                "primary_dilemmas": primary_dilemmas,
                "primary_site": primary_site,
                "signature_article_id": sig_id,
                "featured": aid in featured_ids,
                "related": [],
                "articles": arts,
            }
        )

    related_map = profiles.compute_related_authors(authors_out, dilemma_group_by_id, limit=6)
    # 赋予稳定的 1-based 策展编号（按收录篇数降序、id 升序）
    ordered_ids = [
        a["id"]
        for a in sorted(authors_out, key=lambda x: (-x["article_count"], x["id"]))
    ]
    catalog_no_by_id = {aid: idx for idx, aid in enumerate(ordered_ids, 1)}
    for row in authors_out:
        row["catalog_no"] = catalog_no_by_id[row["id"]]
        row["related"] = related_map.get(row["id"]) or []

    # 供 ⌘K 全局快捷检索按需加载的轻量索引
    search_index = {
        "dilemmas": [
            {
                "id": d["id"],
                "name": d["name"],
                "example": d["example"],
                "group": g["name"],
            }
            for g in (dilemmas_doc.get("groups") or [])
            for d in (g.get("dilemmas") or [])
        ],
        "members": [
            {
                "id": row["id"],
                "no": row["catalog_no"],
                "name": row["name"],
                "name_en": row["name_en"] or "",
                "role": row["role"],
                "lens": row["lens"],
                "dilemmas": list(row["primary_dilemmas"]),
                "n": row["article_count"],
            }
            for row in sorted(authors_out, key=lambda x: x["catalog_no"])
        ],
    }

    # 构造 Skill 专用精简索引
    skill_members: list[dict[str, Any]] = []
    for row in authors_out:
        help_types = sorted({a["help"] for a in row["articles"] if a.get("help")})
        skill_members.append(
            {
                "id": row["id"],
                "name": row["name"],
                "name_en": row["name_en"],
                "kind": row["kind"],
                "role": row["role"],
                "bio": row["bio"],
                "lens": row["lens"],
                "when_to_consult": row["when_to_consult"],
                "quote_hook": row["quote_hook"],
                "dilemmas": row["primary_dilemmas"],
                "help_types": help_types,
                "primary_site": row["primary_site"]["url"] if row["primary_site"] else None,
                "site_path": f"/members/{row['id']}/",
                "articles": [
                    {
                        "id": a["id"],
                        "title": a["title"],
                        "year": a["year"],
                        "min": _reading_minutes_int(a["char_count"]),
                        "url": a["url"],
                        "summary": a["summary"],
                        "help": a["help"],
                        "dilemmas": [
                            {"id": d["id"], "weight": d["weight"], "reason": d["reason"]}
                            for d in a["dilemmas"]
                        ],
                    }
                    for a in row["articles"]
                ],
            }
        )

    return {
        "dilemmas_doc": dilemmas_doc,
        "authors_out": authors_out,
        "articles_out": articles_out,
        "search_index": search_index,
        "skill_members": skill_members,
        "site_authors": site_authors,
        "site_articles": site_articles,
        "profiles_by_id": profiles_by_id,
        "annotations": annotations,
        "existing_avatars": existing_avatars,
    }


def export_all() -> dict[str, Any]:
    data = _build_dataset()

    WEB_DATA_DIR.mkdir(parents=True, exist_ok=True)
    _write_json(WEB_DATA_DIR / "dilemmas.json", data["dilemmas_doc"], indent=2)
    _write_json(WEB_DATA_DIR / "authors.json", {"version": 2, "authors": data["authors_out"]}, indent=2)
    _write_json(WEB_DATA_DIR / "articles.json", {"version": 2, "articles": data["articles_out"]}, indent=2)
    _write_json(WEB_DATA_DIR / "search-index.json", data["search_index"], indent=None)

    # 清理不再使用的 boards.json
    old_boards = WEB_DATA_DIR / "boards.json"
    if old_boards.exists():
        old_boards.unlink()

    SKILL_REF_DIR.mkdir(parents=True, exist_ok=True)
    _write_json(SKILL_REF_DIR / "dilemmas.json", data["dilemmas_doc"], indent=2)
    _write_json(
        SKILL_REF_DIR / "members.json",
        {"version": 2, "count": len(data["skill_members"]), "members": data["skill_members"]},
        indent=None,
    )

    return {
        "authors": len(data["authors_out"]),
        "articles": len(data["articles_out"]),
        "with_avatar": sum(1 for a in data["authors_out"] if a.get("avatar")),
        "with_primary_site": sum(1 for a in data["authors_out"] if a.get("primary_site")),
        "featured": sum(1 for a in data["authors_out"] if a.get("featured")),
        "web_data_dir": str(WEB_DATA_DIR),
        "skill_ref_dir": str(SKILL_REF_DIR),
        "skill_members_kb": round((SKILL_REF_DIR / "members.json").stat().st_size / 1024, 1),
        "search_index_kb": round((WEB_DATA_DIR / "search-index.json").stat().st_size / 1024, 1),
    }


def check_all() -> dict[str, Any]:
    data = _build_dataset()
    site_author_ids = {a["id"] for a in data["site_authors"]}
    site_article_ids = {a["id"] for a in data["site_articles"]}
    valid_dilemma_ids = set(curated.dilemma_id_list(data["dilemmas_doc"]))

    fragment_bodies: dict[str, str] = {}
    article_titles: dict[str, str] = {}
    for art in data["site_articles"]:
        article_titles[art["id"]] = art.get("title") or ""
        frag_rel = art.get("fragment") or f"fragments/{art['id']}.md"
        frag_path = FRAGMENTS_ROOT / frag_rel
        if frag_path.is_file():
            raw = frag_path.read_text(encoding="utf-8", errors="ignore")
            parts = raw.split("---", 1)
            fragment_bodies[art["id"]] = parts[1] if len(parts) > 1 else raw

    report = validate.validate_curated(
        site_author_ids=site_author_ids,
        site_article_ids=site_article_ids,
        valid_dilemma_ids=valid_dilemma_ids,
        profiles_by_id=data["profiles_by_id"],
        annotations_by_id=data["annotations"],
        fragment_bodies=fragment_bodies,
        article_titles=article_titles,
    )
    export_errors = validate.validate_exported_payload(
        data["authors_out"],
        data["articles_out"],
        data["existing_avatars"],
    )
    report["errors"].extend(export_errors)
    report["ok"] = len(report["errors"]) == 0
    return report


def _write_json(path: Path, payload: Any, indent: int | None = 2) -> None:
    if indent is None:
        text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    else:
        text = json.dumps(payload, ensure_ascii=False, indent=indent)
    path.write_text(text, encoding="utf-8")
