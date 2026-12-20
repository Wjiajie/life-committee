"""重建委员头像：维基真人肖像优先 + 人脸检测 + 裁切 + 轻墨色。

丢弃 website og:image（多为 Logo）。无脸则不强行挂图。

用法:
  uv run python -m lifeboard rebuild-avatars
  uv run python -m lifeboard rebuild-avatars --limit 40
"""

from __future__ import annotations

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any

from lifeboard.adapters import catalog_data
from lifeboard.core import inclusion
from lifeboard.scripts.portrait_quality import (
    crop_to_face_square,
    is_portrait_bytes,
    soft_ink_png,
)

ROOT = Path(__file__).resolve().parents[2]
META_PATH = ROOT / "data" / "curated" / "lifeboard" / "avatars.json"
OVERRIDES_PATH = ROOT / "data" / "curated" / "lifeboard" / "avatar_overrides.json"
OUT_DIR = ROOT / "lifeboard" / "web" / "public" / "avatars"
UA = "LifeCommitteeBot/0.2 (portrait rebuild; life-committee local)"

GOOD_DESC = re.compile(
    r"author|writer|blogger|essayist|journalist|philosopher|economist|entrepreneur|"
    r"investor|scientist|researcher|professor|engineer|programmer|computer scientist|"
    r"psychologist|historian|physicist|mathematician|founder|executive|ceo|"
    r"businessman|businesswoman|novelist|poet|scholar|theologian|physician|surgeon|"
    r"作家|学者|教授|企业家|投资|哲学|科学|博主|记者|创始|程序员|工程师",
    re.I,
)
BAD_DESC = re.compile(
    r"\b(footballer|soccer|baseball|basketball|cricketer|athlete|actor|actress|singer|"
    r"rapper|olympian|racing driver|tennis|hockey|fictional|disambiguation)\b|"
    r"足球|棒球|篮球|演员|歌手|运动员|消歧义",
    re.I,
)


def _http_json(url: str, retries: int = 2) -> Any | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as exc:
            if exc.code in {403, 429, 503} and attempt + 1 < retries:
                time.sleep(0.8 * (attempt + 1))
                continue
            return None
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
            if attempt + 1 < retries:
                time.sleep(0.5 * (attempt + 1))
                continue
            return None
    return None


def _http_bytes(url: str, retries: int = 2) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/*,*/*;q=0.8"})
    for attempt in range(retries):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
                ctype = (resp.headers.get("Content-Type") or "").lower()
                if "html" in ctype:
                    return None
                return data
        except urllib.error.HTTPError as exc:
            if exc.code in {403, 429, 503, 400} and attempt + 1 < retries:
                time.sleep(0.6 * (attempt + 1))
                continue
            return None
        except (urllib.error.URLError, TimeoutError):
            if attempt + 1 < retries:
                time.sleep(0.5 * (attempt + 1))
                continue
            return None
    return None


def _norm(s: str) -> str:
    s = s.casefold()
    s = re.sub(r"[（(].*?[）)]", " ", s)
    s = re.sub(r"[^a-z0-9\u4e00-\u9fff]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def _name_score(query: str, title: str) -> float:
    q, t = _norm(query), _norm(title)
    if not q or not t:
        return 0.0
    if q == t:
        return 1.0
    t2 = re.sub(r"\b(writer|author|blogger|programmer|american|british|philosopher)\b", "", t)
    t2 = re.sub(r"\s+", " ", t2).strip()
    if q == t2:
        return 0.98
    return SequenceMatcher(None, q, t).ratio()


def _wiki_summary(lang: str, title: str) -> dict[str, Any] | None:
    enc = urllib.parse.quote(title.replace(" ", "_"), safe="")
    data = _http_json(f"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{enc}")
    if not data or data.get("type") in {"disambiguation", "no-extract"}:
        return None
    # 优先 thumbnail（稳），否则 originalimage
    thumb = (data.get("thumbnail") or {}).get("source") or (data.get("originalimage") or {}).get(
        "source"
    )
    if not thumb:
        return None
    return {
        "title": data.get("title") or title,
        "page_url": ((data.get("content_urls") or {}).get("desktop") or {}).get("page"),
        "thumb_url": thumb,
        "lang": lang,
        "description": data.get("description") or "",
        "extract": (data.get("extract") or "")[:300],
    }


def _wiki_search(lang: str, query: str, limit: int = 6) -> list[str]:
    q = urllib.parse.urlencode(
        {"action": "opensearch", "search": query, "limit": limit, "namespace": 0, "format": "json"}
    )
    data = _http_json(f"https://{lang}.wikipedia.org/w/api.php?{q}")
    if isinstance(data, list) and len(data) >= 2:
        return list(data[1])
    return []


def _tokens_match(query: str, title: str) -> bool:
    """英文名要求名、姓都对上，避免 Simler→Miller、Housel→House。"""
    q = _norm(query).split()
    t = _norm(re.sub(r"\(.*?\)", " ", title)).split()
    if not q or not t:
        return False
    if len(q) == 1:
        return q[0] == t[0] or q[0] in t
    return q[0] == t[0] and q[-1] == t[-1]


def _accept(query: str, hit: dict[str, Any]) -> bool:
    if not _tokens_match(query, hit["title"]):
        return False
    score = _name_score(query, hit["title"])
    blob = f"{hit.get('description') or ''} {hit.get('extract') or ''}"
    if score < 0.82:
        return False
    if BAD_DESC.search(blob) and not GOOD_DESC.search(blob):
        return False
    if score < 0.95 and not GOOD_DESC.search(blob):
        return False
    return True


def resolve_wikipedia(author: dict[str, Any]) -> dict[str, Any] | None:
    name_en = (author.get("name_en") or "").strip()
    name = (author.get("name") or "").strip()
    query = name_en or name
    if not query:
        return None

    # 1) 精确标题
    if name_en:
        hit = _wiki_summary("en", name_en)
        if hit and _accept(query, hit):
            return hit
    if name and re.search(r"[\u4e00-\u9fff]", name):
        hit = _wiki_summary("zh", name)
        if hit and _accept(query, hit):
            return hit

    # 2) 搜索（比穷举消歧后缀便宜）
    for lang, q in (
        ("en", name_en or None),
        ("zh", name if name and re.search(r"[\u4e00-\u9fff]", name) else None),
    ):
        if not q:
            continue
        for t in _wiki_search(lang, q, 5):
            hit = _wiki_summary(lang, t)
            if hit and _accept(query, hit):
                return hit

    # 3) 少量消歧后缀兜底
    if name_en:
        for suffix in ("writer", "author", "programmer", "editor", "philosopher"):
            hit = _wiki_summary("en", f"{name_en} ({suffix})")
            if hit and _accept(query, hit):
                return hit
    return None


def save_portrait(author_id: str, raw: bytes, box: tuple[int, int, int, int]) -> str | None:
    cropped = crop_to_face_square(raw, box, 512)
    if not cropped:
        return None
    inked = soft_ink_png(cropped)
    if not inked:
        return None
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    # 清旧文件
    for old in OUT_DIR.glob(f"{author_id}*"):
        old.unlink(missing_ok=True)
    path = OUT_DIR / f"{author_id}-ink.png"
    path.write_bytes(inked)
    # 也保留彩色裁切便于复核
    (OUT_DIR / f"{author_id}-face.png").write_bytes(cropped)
    return f"/avatars/{author_id}-ink.png"


def _wikidata_image(query: str) -> dict[str, Any] | None:
    """从 Wikidata 检索同名人物并读取 P18（肖像图），再映射到 Commons 缩略图。"""
    params = urllib.parse.urlencode(
        {
            "action": "wbsearchentities",
            "search": query,
            "language": "en",
            "limit": 5,
            "format": "json",
            "type": "item",
        }
    )
    data = _http_json(f"https://www.wikidata.org/w/api.php?{params}")
    results = (data or {}).get("search") or []
    for item in results:
        label = item.get("label") or ""
        desc = item.get("description") or ""
        if not _tokens_match(query, label):
            continue
        if BAD_DESC.search(desc) and not GOOD_DESC.search(desc):
            continue
        if not GOOD_DESC.search(desc):
            continue
        qid = item.get("id")
        if not qid:
            continue
        ent_params = urllib.parse.urlencode(
            {
                "action": "wbgetentities",
                "ids": qid,
                "props": "claims",
                "format": "json",
            }
        )
        ent = _http_json(f"https://www.wikidata.org/w/api.php?{ent_params}")
        claims = (((ent or {}).get("entities") or {}).get(qid) or {}).get("claims") or {}
        p18 = claims.get("P18") or []
        if not p18:
            continue
        filename = (((p18[0].get("mainsnak") or {}).get("datavalue") or {}).get("value")) or ""
        if not filename:
            continue
        enc_fn = urllib.parse.quote(filename.replace(" ", "_"), safe="")
        thumb_url = f"https://commons.wikimedia.org/wiki/Special:FilePath/{enc_fn}?width=500"
        return {
            "provider": "wikidata",
            "title": label,
            "description": desc,
            "qid": qid,
            "thumb_url": thumb_url,
            "page_url": f"https://www.wikidata.org/wiki/{qid}",
        }
    return None


def _site_image_candidates(author: dict[str, Any]) -> list[str]:
    """个人站首页及 /about 页候选（仍须过 OpenCV 严格人脸检测，Logo 会被拒）。"""
    from html.parser import HTMLParser

    portrait_hint = re.compile(r"portrait|avatar|headshot|profile|author|photo|face|bio|me\b", re.I)
    bad_img = re.compile(r"logo|icon|sprite|banner|wordmark|favicon|placeholder|svg|badge", re.I)

    class PageImgParser(HTMLParser):
        def __init__(self) -> None:
            super().__init__()
            self.og_images: list[str] = []
            self.portrait_imgs: list[str] = []

        def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
            a = {k: (v or "") for k, v in attrs}
            if tag == "meta":
                prop = (a.get("property") or a.get("name") or "").lower()
                if prop in {"og:image", "twitter:image", "twitter:image:src"} and a.get("content"):
                    self.og_images.append(a["content"])
            elif tag == "img":
                src = a.get("src") or a.get("data-src") or ""
                meta_blob = f"{src} {a.get('alt','')} {a.get('class','')} {a.get('id','')}"
                if src and not src.startswith("data:") and portrait_hint.search(meta_blob) and not bad_img.search(src):
                    self.portrait_imgs.append(src)

    base_urls: list[str] = []
    for src in author.get("sources") or []:
        u = src.get("url") or ""
        site = src.get("site") or ""
        if (src.get("type") or "") == "website" and u.startswith("http"):
            base_urls.append(u)
        if (
            site
            and re.fullmatch(r"[A-Za-z0-9.-]+\.[A-Za-z]{2,}", site.strip())
            and not any(x in site for x in ("wikipedia.org", "notion.so", "amazon.", "goodreads", "twitter.com", "x.com", "youtube.com"))
        ):
            root_u = f"https://{site.strip().removeprefix('www.')}/"
            base_urls.append(root_u)
            base_urls.append(f"{root_u}about/")

    # 从高频文章域名补充 /about 页面候选
    host_counts: dict[str, int] = {}
    for src in author.get("sources") or []:
        u = src.get("url") or ""
        if not u.startswith("http"):
            continue
        host = urllib.parse.urlsplit(u).netloc.lower().removeprefix("www.")
        if not host or any(x in host for x in ("wikipedia.org", "notion.so", "amazon.", "youtu", "twitter.com", "x.com", "medium.com", "substack.com")):
            continue
        host_counts[host] = host_counts.get(host, 0) + 1
    for host, _ in sorted(host_counts.items(), key=lambda x: -x[1])[:1]:
        base_urls.append(f"https://{host}/about/")
        base_urls.append(f"https://{host}/")

    seen_pages: set[str] = set()
    out: list[str] = []
    seen_imgs: set[str] = set()
    for page in base_urls[:5]:
        if page in seen_pages:
            continue
        seen_pages.add(page)
        req = urllib.request.Request(page, headers={"User-Agent": UA, "Accept": "text/html"})
        try:
            with urllib.request.urlopen(req, timeout=12) as resp:
                html = resp.read(200_000).decode("utf-8", errors="ignore")
        except Exception:
            continue
        p = PageImgParser()
        try:
            p.feed(html)
        except Exception:
            continue
        for raw_img in [*p.portrait_imgs[:4], *p.og_images[:2]]:
            img = urllib.parse.urljoin(page, raw_img)
            if img.startswith("//"):
                img = "https:" + img
            if img.startswith("http") and img not in seen_imgs:
                seen_imgs.add(img)
                out.append(img)
    return out


def process_author(author: dict[str, Any], overrides: dict[str, Any]) -> dict[str, Any]:
    aid = author["id"]
    ov = overrides.get(aid) or {}
    urls: list[tuple[str, dict[str, Any]]] = []
    if ov.get("url"):
        urls.append((ov["url"], {"provider": "override", "url": ov["url"], "note": ov.get("note")}))
    hit = resolve_wikipedia(author)
    if hit:
        urls.append((hit["thumb_url"], {"provider": "wikipedia", **hit}))
    elif author.get("name_en"):
        wd = _wikidata_image(author["name_en"])
        if wd:
            urls.append((wd["thumb_url"], wd))
    for img in _site_image_candidates(author):
        urls.append((img, {"provider": "website", "page_image": img}))

    bad_url = re.compile(
        r"logo|icon|sprite|banner|wordmark|spotlight|placeholder|avatar-default|opengraph",
        re.I,
    )
    for url, source in urls:
        if source.get("provider") == "website" and bad_url.search(url):
            continue
        raw = _http_bytes(url)
        if not raw:
            # try common wiki widths
            for w in (440, 320, 800):
                cand = re.sub(r"/\d+px-", f"/{w}px-", url)
                if cand != url:
                    raw = _http_bytes(cand)
                    if raw:
                        url = cand
                        break
        if not raw:
            continue
        strict = source.get("provider") == "website"
        ok, reason, box = is_portrait_bytes(raw, strict=strict)
        if not ok or not box:
            continue
        path = save_portrait(aid, raw, box)
        if not path:
            continue
        return {
            "id": aid,
            "entry": {
                "status": "ok",
                "name": author.get("name"),
                "name_en": author.get("name_en"),
                "path": path,
                "source": {**source, "thumb_url": url, "face_check": reason},
            },
        }
    return {
        "id": aid,
        "entry": {
            "status": "not_found",
            "name": author.get("name"),
            "name_en": author.get("name_en"),
            "path": None,
            "source": None,
            "note": "无合格单人人脸肖像；界面回退字标印记",
        },
    }


def run(
    *,
    limit: int | None = None,
    workers: int = 6,
    clear: bool = False,
    missing_only: bool = False,
) -> dict[str, Any]:
    authors = inclusion.filter_site_authors(catalog_data.load_authors())
    authors = [a for a in authors if (a.get("kind") or "person") == "person"]
    authors.sort(key=lambda a: (-(a.get("article_count") or 0), a["id"]))

    overrides = {}
    if OVERRIDES_PATH.exists():
        overrides = (json.loads(OVERRIDES_PATH.read_text(encoding="utf-8")).get("avatars")) or {}

    prev: dict[str, Any] = {}
    if META_PATH.exists():
        prev = (json.loads(META_PATH.read_text(encoding="utf-8")).get("avatars")) or {}

    if clear:
        OUT_DIR.mkdir(parents=True, exist_ok=True)
        for f in OUT_DIR.glob("*"):
            f.unlink(missing_ok=True)
        prev = {}

    avatars: dict[str, Any] = dict(prev) if missing_only else {}
    target_authors = authors
    if missing_only:
        target_authors = []
        for a in authors:
            old = prev.get(a["id"]) or {}
            old_path = old.get("path") or ""
            disk = OUT_DIR / Path(str(old_path).lstrip("/")).name if old_path else None
            if old.get("status") == "ok" and disk and disk.exists():
                continue
            target_authors.append(a)

    if limit is not None:
        target_authors = target_authors[:limit]

    stats = {"ok": 0, "not_found": 0, "checked": 0, "kept": 0, "newly_found": 0}

    workers = max(1, min(workers, 4))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = {pool.submit(process_author, a, overrides): a["id"] for a in target_authors}
        for fut in as_completed(futs):
            stats["checked"] += 1
            aid = futs[fut]
            try:
                result = fut.result()
            except Exception as exc:  # noqa: BLE001
                result = {
                    "id": aid,
                    "entry": {"status": "error", "error": str(exc), "path": None},
                }
            entry = result["entry"]
            if entry.get("status") != "ok":
                old = prev.get(aid) or {}
                old_path = old.get("path") or ""
                disk = OUT_DIR / Path(str(old_path).lstrip("/")).name if old_path else None
                if old.get("status") == "ok" and disk and disk.exists():
                    entry = old
                    stats["kept"] += 1
            else:
                stats["newly_found"] += 1
            avatars[aid] = entry
            if stats["checked"] % 20 == 0:
                _save(avatars)
                print(
                    f"progress {stats['checked']}/{len(target_authors)} newly_found={stats['newly_found']}",
                    flush=True,
                )
            time.sleep(0.08)

    _save(avatars)
    from lifeboard.scripts.optimize_avatars import build_avatar_derivatives

    stats["webp"] = build_avatar_derivatives()
    stats["ok"] = sum(1 for v in avatars.values() if v.get("status") == "ok")
    stats["not_found"] = sum(1 for v in avatars.values() if v.get("status") != "ok")
    stats["ok_total"] = stats["ok"]
    return stats


def _save(avatars: dict[str, Any]) -> None:
    META_PATH.parent.mkdir(parents=True, exist_ok=True)
    doc = {
        "version": 2,
        "note": "仅保留人脸检测通过的肖像；website og:image 已废弃。无肖像则前端用字标。",
        "updated": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "avatars": avatars,
    }
    META_PATH.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    print(json.dumps(run(), ensure_ascii=False, indent=2))
