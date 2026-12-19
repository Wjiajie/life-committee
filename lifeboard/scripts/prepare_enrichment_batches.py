"""生成 15 个离线充实批次包，供批量原创提炼委员档案与文章标注。"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from lifeboard.adapters import catalog_data, curated
from lifeboard.core import inclusion

ROOT = Path(__file__).resolve().parents[2]
FRAGMENTS_DIR = ROOT / "data" / "catalog"
OUT_DIR = ROOT / "data" / "work" / "enrichment-batches"
PRIMARY_SITES_REPORT = ROOT / "docs" / "runs" / "life-board-site" / "reports" / "primary-sites.json"
CALIBRATION_PATH = ROOT / "data" / "curated" / "lifeboard" / "annotations" / "batch-00-calibration.json"


def _clean_excerpt(raw: str, max_chars: int = 520) -> str:
    # 去掉头部元数据块（到第一条 --- 之后）
    parts = raw.split("---", 1)
    body = parts[1] if len(parts) > 1 else raw
    body = re.sub(r"!\[[^\]]*\]\([^)]+\)", "", body)
    body = re.sub(r"\r\n?", "\n", body)
    body = re.sub(r"\n{3,}", "\n\n", body).strip()

    # 如果有「推荐语：」与「全文：」，优先保留推荐语 + 全文前 180 字
    if "推荐语：" in body and "全文：" in body:
        rec, full = body.split("全文：", 1)
        rec = rec.strip()[:320]
        full = full.strip()[:180]
        combined = f"{rec}\n[正文节选] {full}"
        return combined[:max_chars]

    return body[:max_chars]


def build_batches(num_batches: int = 15) -> dict[str, Any]:
    authors = catalog_data.load_authors()
    articles = catalog_data.load_articles()
    sources = catalog_data.load_sources()
    by_source = catalog_data.source_by_id(sources)

    site_authors = inclusion.filter_site_authors(authors)
    site_articles = inclusion.filter_site_articles(articles, authors)
    site_author_ids = {a["id"] for a in site_authors}
    art_by_id = {a["id"]: a for a in site_articles}

    ps_by_id: dict[str, Any] = {}
    if PRIMARY_SITES_REPORT.is_file():
        ps_doc = json.loads(PRIMARY_SITES_REPORT.read_text(encoding="utf-8"))
        ps_by_id = {row["author_id"]: row for row in ps_doc.get("authors") or []}

    cal_by_id: dict[str, Any] = {}
    if CALIBRATION_PATH.is_file():
        cal_doc = json.loads(CALIBRATION_PATH.read_text(encoding="utf-8"))
        cal_by_id = {a["article_id"]: a for a in cal_doc.get("articles") or []}

    # 多作者文章只归属第一个在 site_author_ids 中的作者负责产出标注
    article_owner: dict[str, str] = {}
    for art in site_articles:
        for aid in art.get("author_ids") or []:
            if aid in site_author_ids:
                article_owner[art["id"]] = aid
                break

    # 构造每位作者的打包对象
    author_packets: list[dict[str, Any]] = []
    for author in site_authors:
        aid = author["id"]
        owned_articles: list[dict[str, Any]] = []
        coauthored_titles: list[str] = []
        for item in author.get("articles") or []:
            art_id = item["id"] if isinstance(item, dict) else item
            art = art_by_id.get(art_id)
            if not art:
                continue
            if article_owner.get(art_id) == aid:
                frag_rel = art.get("fragment") or f"fragments/{art_id}.md"
                frag_path = FRAGMENTS_DIR / frag_rel
                excerpt = ""
                if frag_path.is_file():
                    excerpt = _clean_excerpt(frag_path.read_text(encoding="utf-8", errors="ignore"))
                entry: dict[str, Any] = {
                    "article_id": art_id,
                    "title": art.get("title"),
                    "year": art.get("year"),
                    "topic": art.get("topic"),
                    "char_count": art.get("char_count"),
                    "excerpt": excerpt,
                }
                if art_id in cal_by_id:
                    cal = cal_by_id[art_id]
                    entry["calibration_ref"] = {
                        "dilemmas": cal.get("dilemmas"),
                        "help": cal.get("help"),
                    }
                owned_articles.append(entry)
            else:
                coauthored_titles.append(f"{art.get('title')} ({art.get('year') or ''})")

        # 提取作者的公开来源简述（不含 URL 之外的噪声）
        source_hints: list[str] = []
        for sref in (author.get("sources") or [])[:6]:
            sid = sref["id"] if isinstance(sref, dict) else sref
            s = by_source.get(sid)
            if not s:
                continue
            label = s.get("title") or s.get("site") or ""
            typ = s.get("type") or ""
            if label:
                source_hints.append(f"{typ}:{label}"[:60])

        ps_row = ps_by_id.get(aid) or {}
        packet = {
            "author_id": aid,
            "name": author.get("name"),
            "name_en": author.get("name_en"),
            "kind": author.get("kind") or "person",
            "article_count": len(owned_articles) + len(coauthored_titles),
            "primary_site_candidate": ps_row.get("candidate"),
            "source_hints": source_hints[:4],
            "coauthored_titles": coauthored_titles,
            "articles_to_annotate": owned_articles,
        }
        author_packets.append(packet)

    # 按文章数降序贪心装箱到 num_batches 个均衡批次
    author_packets.sort(key=lambda x: (-len(x["articles_to_annotate"]), x["author_id"]))
    buckets: list[list[dict[str, Any]]] = [[] for _ in range(num_batches)]
    bucket_loads = [0] * num_batches
    for pkt in author_packets:
        weight = max(1, len(pkt["articles_to_annotate"]))
        idx = min(range(num_batches), key=lambda i: (bucket_loads[i], len(buckets[i])))
        buckets[idx].append(pkt)
        bucket_loads[idx] += weight

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for old in OUT_DIR.glob("batch-*.json"):
        old.unlink()

    summary: list[dict[str, Any]] = []
    total_authors = 0
    total_articles = 0
    for i, items in enumerate(buckets, 1):
        batch_name = f"batch-{i:02d}"
        items.sort(key=lambda x: x["author_id"])
        n_arts = sum(len(x["articles_to_annotate"]) for x in items)
        total_authors += len(items)
        total_articles += n_arts
        payload = {
            "batch": batch_name,
            "author_count": len(items),
            "article_count": n_arts,
            "authors": items,
        }
        out_path = OUT_DIR / f"{batch_name}.json"
        out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        summary.append(
            {
                "batch": batch_name,
                "authors": len(items),
                "articles": n_arts,
                "kb": round(out_path.stat().st_size / 1024, 1),
            }
        )

    return {
        "total_authors": total_authors,
        "total_articles": total_articles,
        "batches": summary,
    }


if __name__ == "__main__":
    result = build_batches(15)
    print(json.dumps(result, ensure_ascii=False, indent=2))
