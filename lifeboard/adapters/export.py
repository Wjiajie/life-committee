"""导出给纯静态网站与 Agent Skill 的结构化 JSON，并提供完整校验。"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from lifeboard.adapters import catalog_data, curated
from lifeboard.core import dates, inclusion, marks, profiles, validate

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


def _is_valid_non_notion_url(url: Any) -> bool:
    if not isinstance(url, str):
        return False
    cleaned = url.strip()
    if not cleaned.startswith(("http://", "https://")):
        return False
    host = profiles.normalize_host(cleaned)
    return bool(host and not profiles.is_notion_host(host))


def _sanitize_annotation(entry: dict[str, Any]) -> dict[str, Any]:
    dilemmas = [
        {"id": d["id"], "weight": d["weight"], "reason": (d.get("reason") or "").strip()[:80]}
        for d in (entry.get("dilemmas") or [])
    ]
    mental_models = [
        m.strip() for m in (entry.get("mental_models") or []) if isinstance(m, str) and m.strip()
    ]
    decision_scenarios = [
        s.strip() for s in (entry.get("decision_scenarios") or []) if isinstance(s, str) and s.strip()
    ]
    tags = [t.strip() for t in (entry.get("tags") or []) if isinstance(t, str) and t.strip()]
    return {
        "dilemmas": dilemmas,
        "help": entry.get("help"),
        "summary": (entry.get("summary") or "").strip(),
        "mental_models": mental_models,
        "decision_scenarios": decision_scenarios,
        "tags": tags,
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


def _existing_avatar_paths(public_root: Path) -> set[str]:
    av_dir = public_root / "avatars"
    if not av_dir.is_dir():
        return set()
    return {f"/avatars/{p.name}" for p in av_dir.iterdir() if p.is_file()}


def _merge_authors_and_articles(
    catalog_authors: list[dict[str, Any]],
    catalog_articles: list[dict[str, Any]],
    sup_authors: list[dict[str, Any]],
    sup_articles: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    authors_by_id: dict[str, dict[str, Any]] = {}
    merged_authors: list[dict[str, Any]] = []

    for a in catalog_authors:
        copy_a = {**a, "articles": list(a.get("articles") or [])}
        authors_by_id[copy_a["id"]] = copy_a
        merged_authors.append(copy_a)

    for sa in sup_authors:
        aid = sa.get("id")
        if not aid:
            continue
        if aid in authors_by_id:
            existing = authors_by_id[aid]
            for k in ("name", "name_en", "kind", "primary_site", "aliases"):
                if sa.get(k):
                    existing[k] = sa[k]
        else:
            copy_sa = {**sa, "articles": list(sa.get("articles") or [])}
            authors_by_id[aid] = copy_sa
            merged_authors.append(copy_sa)

    articles_by_id: dict[str, dict[str, Any]] = {}
    merged_articles: list[dict[str, Any]] = []
    for art in catalog_articles:
        copy_art = {**art, "author_ids": list(art.get("author_ids") or [])}
        articles_by_id[copy_art["id"]] = copy_art
        merged_articles.append(copy_art)

    for sart in sup_articles:
        art_id = sart.get("id")
        if not art_id:
            continue
        if art_id not in articles_by_id:
            copy_sart = {**sart, "author_ids": list(sart.get("author_ids") or [])}
            articles_by_id[art_id] = copy_sart
            merged_articles.append(copy_sart)

    # 将补充文章同步挂载到对应作者的 articles 引用列表，以便 inclusion 判定保留状态
    author_art_ids: dict[str, set[str]] = {
        aid: {item["id"] if isinstance(item, dict) else item for item in (a.get("articles") or [])}
        for aid, a in authors_by_id.items()
    }
    for art in merged_articles:
        art_id = art["id"]
        for aid in art.get("author_ids") or []:
            if aid in authors_by_id and art_id not in author_art_ids[aid]:
                authors_by_id[aid]["articles"].append({"id": art_id})
                author_art_ids[aid].add(art_id)

    return merged_authors, merged_articles


def _build_dataset(
    *,
    authors: list[dict[str, Any]] | None = None,
    articles: list[dict[str, Any]] | None = None,
    sources: list[dict[str, Any]] | None = None,
    curated_dir: Path | None = None,
    public_root: Path | None = None,
) -> dict[str, Any]:
    raw_catalog_authors = authors if authors is not None else catalog_data.load_authors()
    raw_catalog_articles = articles if articles is not None else catalog_data.load_articles()
    raw_sources = sources if sources is not None else catalog_data.load_sources()
    by_source = catalog_data.source_by_id(raw_sources)

    baseline_authors = inclusion.filter_site_authors(raw_catalog_authors)
    baseline_articles = inclusion.filter_site_articles(raw_catalog_articles, raw_catalog_authors)
    baseline_author_ids = {a["id"] for a in baseline_authors}
    baseline_article_ids = {a["id"] for a in baseline_articles}

    members_audit = curated.load_members_audit(curated_dir=curated_dir)
    articles_audit = curated.load_articles_audit(curated_dir=curated_dir)
    excluded_author_ids = {
        row["author_id"]
        for row in ((members_audit or {}).get("members") or [])
        if isinstance(row, dict) and row.get("decision") == "delete" and row.get("author_id")
    }
    excluded_article_ids = {
        row["article_id"]
        for row in ((articles_audit or {}).get("articles") or [])
        if isinstance(row, dict) and row.get("decision") == "delete" and row.get("article_id")
    }

    sup_authors = curated.load_supplemental_authors(curated_dir=curated_dir)
    sup_articles = curated.load_supplemental_articles(curated_dir=curated_dir)
    merged_authors, merged_articles = _merge_authors_and_articles(
        raw_catalog_authors,
        raw_catalog_articles,
        sup_authors,
        sup_articles,
    )

    site_authors = inclusion.filter_site_authors(
        merged_authors,
        excluded_author_ids=excluded_author_ids,
        excluded_article_ids=excluded_article_ids,
    )
    site_articles = inclusion.filter_site_articles(
        merged_articles,
        merged_authors,
        excluded_author_ids=excluded_author_ids,
        excluded_article_ids=excluded_article_ids,
    )

    dilemmas_doc = curated.load_dilemmas(curated_dir=curated_dir)
    dilemma_group_by_id = curated.dilemma_group_map(dilemmas_doc)
    tags_doc = curated.load_tags(curated_dir=curated_dir)
    article_dates_map = curated.load_article_dates(curated_dir=curated_dir)
    annotations = curated.merge_annotations(curated_dir=curated_dir)
    profiles_by_id = curated.load_profiles(curated_dir=curated_dir)
    ps_report = _load_primary_site_report()
    ps_overrides = curated.load_primary_site_overrides(curated_dir=curated_dir)
    featured_ids = set(curated.load_featured_ids(curated_dir=curated_dir))

    avatars_meta_path = (curated_dir / "avatars.json") if curated_dir is not None else AVATARS_META
    avatars_meta: dict[str, Any] = {}
    if avatars_meta_path.is_file():
        avatars_meta = json.loads(avatars_meta_path.read_text(encoding="utf-8")).get("avatars") or {}
    existing_avatars = _existing_avatar_paths(public_root if public_root is not None else PUBLIC_ROOT)

    articles_out: list[dict[str, Any]] = []
    article_out_by_id: dict[str, dict[str, Any]] = {}
    article_urls: dict[str, str | None] = {}
    article_dates_resolved: dict[str, dict[str, Any]] = {}

    for art in site_articles:
        art_id = art["id"]
        ann_raw = annotations.get(art_id)
        annotation = _sanitize_annotation(ann_raw) if ann_raw else None
        override = article_dates_map.get(art_id) or {}

        # URL 覆盖优先级：article_dates.json 合法非 Notion url -> 文章自带合法非 Notion url -> catalog/sources
        override_url = override.get("url")
        art_direct_url = art.get("url")
        if _is_valid_non_notion_url(override_url):
            url = str(override_url).strip()
        elif _is_valid_non_notion_url(art_direct_url):
            url = str(art_direct_url).strip()
        else:
            url = article_primary_url(art, by_source)

        # 日期标准化解析：article_dates.json 覆盖 -> 文章自带字段
        pub_raw = (
            override.get("published_at")
            if "published_at" in override
            else (art.get("published_at") if "published_at" in art else art.get("date"))
        )
        year_raw = override.get("year") if "year" in override else art.get("year")
        prec_raw = override.get("date_precision") or art.get("date_precision")
        status_raw = override.get("date_status") or art.get("date_status")
        note_raw = override.get("date_note") if "date_note" in override else art.get("date_note")
        d_info = dates.parse_date_info(
            published_at=pub_raw,
            year=year_raw,
            date_precision=prec_raw,
            date_status=status_raw,
            date_note=note_raw,
        )

        est_minutes = (
            art.get("est_minutes")
            or override.get("est_minutes")
            or _reading_minutes_int(art.get("char_count"))
        )

        row: dict[str, Any] = {
            "id": art_id,
            "title": art.get("title"),
            "author_ids": list(art.get("author_ids") or []),
            "year": d_info["year"],
            "published_at": d_info["published_at"],
            "date_precision": d_info["date_precision"],
            "date_status": d_info["date_status"],
            "date_note": d_info["date_note"],
            "char_count": art.get("char_count"),
            "est_minutes": est_minutes,
            "topic": art.get("topic"),
            "url": url,
            "summary": annotation["summary"] if annotation else "",
            "help": annotation["help"] if annotation else None,
            "mental_models": annotation["mental_models"] if annotation else [],
            "decision_scenarios": annotation["decision_scenarios"] if annotation else [],
            "tags": annotation["tags"] if annotation else [],
        }
        if annotation:
            row["annotation"] = annotation
        articles_out.append(row)
        article_out_by_id[art_id] = row
        article_urls[art_id] = url
        article_dates_resolved[art_id] = d_info

    # 全站文章严格按日期倒序排序
    articles_out.sort(key=dates.article_sort_key)

    # 按已导出文章的 author_ids 反建每位作者的文章列表，确保引用与列表 100% 一致
    articles_by_author: dict[str, list[dict[str, Any]]] = {}
    for src in articles_out:
        ann = src.get("annotation") or {}
        author_art_entry = {
            "id": src["id"],
            "title": src.get("title"),
            "year": src.get("year"),
            "published_at": src.get("published_at"),
            "date_precision": src.get("date_precision"),
            "date_status": src.get("date_status"),
            "date_note": src.get("date_note"),
            "char_count": src.get("char_count"),
            "est_minutes": src.get("est_minutes"),
            "url": src.get("url"),
            "summary": src.get("summary") or "",
            "help": src.get("help"),
            "mental_models": list(src.get("mental_models") or []),
            "decision_scenarios": list(src.get("decision_scenarios") or []),
            "tags": list(src.get("tags") or []),
            "dilemmas": ann.get("dilemmas") or [],
        }
        for aid in src.get("author_ids") or []:
            articles_by_author.setdefault(aid, []).append(author_art_entry)

    authors_out: list[dict[str, Any]] = []
    for author in site_authors:
        aid = author["id"]
        prof = profiles_by_id.get(aid) or {}
        arts = list(articles_by_author.get(aid) or [])
        arts.sort(key=dates.article_sort_key)

        primary_dilemmas = list(prof.get("primary_dilemmas") or [])
        if not primary_dilemmas:
            seen_d: list[str] = []
            for a_row in arts:
                for d in a_row.get("dilemmas") or []:
                    did = d.get("id")
                    if did and did not in seen_d:
                        seen_d.append(did)
            primary_dilemmas = seen_d[:3]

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
    ordered_ids = [
        a["id"]
        for a in sorted(authors_out, key=lambda x: (-x["article_count"], x["id"]))
    ]
    catalog_no_by_id = {aid: idx for idx, aid in enumerate(ordered_ids, 1)}
    for row in authors_out:
        row["catalog_no"] = catalog_no_by_id[row["id"]]
        row["related"] = related_map.get(row["id"]) or []

    # 统计标签的文章数与委员数，构建 Web 端独立 tags.json
    tag_article_counts: dict[str, int] = {}
    tag_author_sets: dict[str, set[str]] = {}
    for art in articles_out:
        for tid in art.get("tags") or []:
            tag_article_counts[tid] = tag_article_counts.get(tid, 0) + 1
            tag_author_sets.setdefault(tid, set()).update(art.get("author_ids") or [])

    raw_tags = [t for t in (tags_doc.get("tags") or []) if isinstance(t, dict) and t.get("id")]
    tags_out: list[dict[str, Any]] = [
        {
            **t,
            "article_count": tag_article_counts.get(t["id"], 0),
            "author_count": len(tag_author_sets.get(t["id"], set())),
        }
        for t in raw_tags
    ]
    web_tags_doc = {"version": tags_doc.get("version", 1), "tags": tags_out}

    web_dilemmas_doc = {k: v for k, v in dilemmas_doc.items() if k != "tags"}
    skill_dilemmas_doc = {**web_dilemmas_doc, "tags": raw_tags}

    # 供 ⌘K 全局快捷检索按需加载的轻量索引
    search_index = {
        "dilemmas": [
            {
                "id": d["id"],
                "name": d["name"],
                "example": d["example"],
                "group": g["name"],
            }
            for g in (web_dilemmas_doc.get("groups") or [])
            for d in (g.get("dilemmas") or [])
        ],
        "tags": [
            {
                "id": t["id"],
                "name": t["name"],
                "category": t.get("category") or "",
                "dilemma_ids": list(t.get("dilemma_ids") or []),
                "n": t["article_count"],
            }
            for t in tags_out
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
                "tags": sorted({tid for a in row["articles"] for tid in (a.get("tags") or [])}),
                "n": row["article_count"],
            }
            for row in sorted(authors_out, key=lambda x: x["catalog_no"])
        ],
        "articles": [
            {
                "id": a["id"],
                "title": a["title"],
                "url": a["url"],
                "published_at": a["published_at"],
                "date_status": a["date_status"],
                "est_minutes": a["est_minutes"],
                "author_ids": list(a["author_ids"]),
                "tags": list(a["tags"]),
                "mental_models": list(a["mental_models"]),
                "dilemmas": [d["id"] for d in (a.get("annotation") or {}).get("dilemmas") or []],
            }
            for a in articles_out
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
                        "published_at": a["published_at"],
                        "date_precision": a["date_precision"],
                        "date_status": a["date_status"],
                        "date_note": a["date_note"],
                        "min": a["est_minutes"],
                        "url": a["url"],
                        "summary": a["summary"],
                        "help": a["help"],
                        "mental_models": list(a["mental_models"]),
                        "decision_scenarios": list(a["decision_scenarios"]),
                        "tags": list(a["tags"]),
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
        "dilemmas_doc": web_dilemmas_doc,
        "skill_dilemmas_doc": skill_dilemmas_doc,
        "web_tags_doc": web_tags_doc,
        "tags_out": tags_out,
        "tags_doc": tags_doc,
        "authors_out": authors_out,
        "articles_out": articles_out,
        "search_index": search_index,
        "skill_members": skill_members,
        "site_authors": site_authors,
        "site_articles": site_articles,
        "profiles_by_id": profiles_by_id,
        "annotations": annotations,
        "existing_avatars": existing_avatars,
        "article_urls": article_urls,
        "article_dates_resolved": article_dates_resolved,
        "members_audit": members_audit,
        "articles_audit": articles_audit,
        "baseline_author_ids": baseline_author_ids,
        "baseline_article_ids": baseline_article_ids,
    }


def build_export_payloads(**kwargs: Any) -> dict[str, Any]:
    """构建双端导出载荷，供测试或外部调用检查。"""
    return _build_dataset(**kwargs)


def export_all(
    *,
    web_data_dir: Path | None = None,
    skill_ref_dir: Path | None = None,
    **build_kwargs: Any,
) -> dict[str, Any]:
    data = _build_dataset(**build_kwargs)
    out_web = web_data_dir if web_data_dir is not None else WEB_DATA_DIR
    out_skill = skill_ref_dir if skill_ref_dir is not None else SKILL_REF_DIR

    out_web.mkdir(parents=True, exist_ok=True)
    _write_json(out_web / "dilemmas.json", data["dilemmas_doc"], indent=2)
    _write_json(out_web / "tags.json", data["web_tags_doc"], indent=2)
    _write_json(out_web / "authors.json", {"version": 2, "authors": data["authors_out"]}, indent=2)
    _write_json(out_web / "articles.json", {"version": 2, "articles": data["articles_out"]}, indent=2)
    _write_json(out_web / "search-index.json", data["search_index"], indent=None)

    old_boards = out_web / "boards.json"
    if old_boards.exists():
        old_boards.unlink()

    out_skill.mkdir(parents=True, exist_ok=True)
    _write_json(out_skill / "dilemmas.json", data["skill_dilemmas_doc"], indent=2)
    _write_json(
        out_skill / "members.json",
        {"version": 2, "count": len(data["skill_members"]), "members": data["skill_members"]},
        indent=None,
    )

    return {
        "authors": len(data["authors_out"]),
        "articles": len(data["articles_out"]),
        "tags": len(data["tags_out"]),
        "with_avatar": sum(1 for a in data["authors_out"] if a.get("avatar")),
        "with_primary_site": sum(1 for a in data["authors_out"] if a.get("primary_site")),
        "featured": sum(1 for a in data["authors_out"] if a.get("featured")),
        "web_data_dir": str(out_web),
        "skill_ref_dir": str(out_skill),
        "skill_members_kb": round((out_skill / "members.json").stat().st_size / 1024, 1),
        "search_index_kb": round((out_web / "search-index.json").stat().st_size / 1024, 1),
    }


def check_all(
    *,
    fragments_root: Path | None = None,
    **build_kwargs: Any,
) -> dict[str, Any]:
    data = _build_dataset(**build_kwargs)
    site_author_ids = {a["id"] for a in data["site_authors"]}
    site_article_ids = {a["id"] for a in data["site_articles"]}
    valid_dilemma_ids = set(curated.dilemma_id_list(data["dilemmas_doc"]))
    valid_tag_ids = set(curated.tag_id_list(data["tags_doc"]))

    frag_base = fragments_root if fragments_root is not None else FRAGMENTS_ROOT
    fragment_bodies: dict[str, str] = {}
    article_titles: dict[str, str] = {}
    for art in data["site_articles"]:
        article_titles[art["id"]] = art.get("title") or ""
        frag_rel = art.get("fragment") or f"fragments/{art['id']}.md"
        frag_path = frag_base / frag_rel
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
        valid_tag_ids=valid_tag_ids,
        article_urls=data["article_urls"],
        article_dates=data["article_dates_resolved"],
        members_audit=data["members_audit"],
        articles_audit=data["articles_audit"],
        baseline_author_ids=data["baseline_author_ids"],
        baseline_article_ids=data["baseline_article_ids"],
    )
    export_errors = validate.validate_exported_payload(
        data["authors_out"],
        data["articles_out"],
        data["existing_avatars"],
        skill_members=data["skill_members"],
        tags_out=data["tags_out"],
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
