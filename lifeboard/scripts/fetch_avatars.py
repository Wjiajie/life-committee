"""为委员拉取头像：维基百科（严格消歧）→ 个人站 og:image → 策展覆盖。

用法:
  uv run python -m lifeboard fetch-avatars
  uv run python -m lifeboard fetch-avatars --limit 30
  uv run python -m lifeboard fetch-avatars --force
"""

from __future__ import annotations

import argparse
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from difflib import SequenceMatcher
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

from lifeboard.adapters import catalog_data
from lifeboard.core import inclusion

ROOT = Path(__file__).resolve().parents[2]
META_PATH = ROOT / "data" / "curated" / "lifeboard" / "avatars.json"
OVERRIDES_PATH = ROOT / "data" / "curated" / "lifeboard" / "avatar_overrides.json"
OUT_DIR = ROOT / "lifeboard" / "web" / "public" / "avatars"

UA = "LifeCommitteeBot/0.1 (local avatar fetch; life-committee preview)"
TIMEOUT = 18

GOOD_DESC = re.compile(
    r"author|writer|blogger|essayist|journalist|philosopher|economist|entrepreneur|"
    r"investor|scientist|researcher|professor|engineer|programmer|computer scientist|"
    r"psychologist|historian|physicist|mathematician|founder|executive|ceo|investor|"
    r"作家|学者|教授|企业家|投资|哲学|科学|博主|记者|创始",
    re.I,
)
BAD_DESC = re.compile(
    r"\b(footballer|soccer|baseball|basketball|cricketer|athlete|actor|actress|singer|"
    r"rapper|politician|olympian|racing driver|tennis|hockey)\b|"
    r"足球|棒球|篮球|演员|歌手|运动员",
    re.I,
)


def _load_json(path: Path, default: dict[str, Any]) -> dict[str, Any]:
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    return default


def _save_meta(meta: dict[str, Any]) -> None:
    META_PATH.parent.mkdir(parents=True, exist_ok=True)
    META_PATH.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def _http_json(url: str) -> Any | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, json.JSONDecodeError):
        return None


def _http_bytes(url: str) -> bytes | None:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": UA,
            "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            data = resp.read()
            ctype = (resp.headers.get("Content-Type") or "").lower()
            if "html" in ctype and len(data) < 5000:
                return None
            return data
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError):
        return None


def _http_text(url: str) -> str | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            raw = resp.read(200_000)
            charset = "utf-8"
            ctype = resp.headers.get("Content-Type") or ""
            m = re.search(r"charset=([\w-]+)", ctype, re.I)
            if m:
                charset = m.group(1)
            return raw.decode(charset, errors="ignore")
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError):
        return None


def _norm_name(s: str) -> str:
    s = s.casefold()
    s = re.sub(r"[（(].*?[）)]", " ", s)
    s = re.sub(r"[^a-z0-9\u4e00-\u9fff]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def _name_score(query: str, title: str) -> float:
    q = _norm_name(query)
    t = _norm_name(title)
    if not q or not t:
        return 0.0
    if q == t:
        return 1.0
    # strip disambiguation "(writer)"
    t2 = re.sub(r"\s+", " ", re.sub(r"\b(writer|author|blogger|american|british)\b", "", t)).strip()
    if q == t2:
        return 0.98
    return SequenceMatcher(None, q, t).ratio()


def _wiki_summary(lang: str, title: str) -> dict[str, Any] | None:
    enc = urllib.parse.quote(title.replace(" ", "_"), safe="")
    url = f"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{enc}"
    data = _http_json(url)
    if not data or data.get("type") in {"disambiguation", "no-extract"}:
        return None
    thumb = (data.get("thumbnail") or {}).get("source") or (data.get("originalimage") or {}).get("source")
    if not thumb:
        return None
    return {
        "title": data.get("title") or title,
        "page_url": ((data.get("content_urls") or {}).get("desktop") or {}).get("page"),
        "thumb_url": thumb,
        "lang": lang,
        "description": data.get("description") or "",
        "extract": (data.get("extract") or "")[:280],
    }


def _wiki_search_titles(lang: str, query: str, limit: int = 5) -> list[str]:
    q = urllib.parse.urlencode(
        {"action": "opensearch", "search": query, "limit": limit, "namespace": 0, "format": "json"}
    )
    data = _http_json(f"https://{lang}.wikipedia.org/w/api.php?{q}")
    if isinstance(data, list) and len(data) >= 2:
        return list(data[1])
    return []


def _accept_hit(query: str, hit: dict[str, Any]) -> bool:
    score = _name_score(query, hit["title"])
    desc = hit.get("description") or ""
    extract = hit.get("extract") or ""
    blob = f"{desc} {extract}"
    if score < 0.72:
        return False
    if BAD_DESC.search(blob) and not GOOD_DESC.search(blob):
        return False
    if score < 0.9 and not GOOD_DESC.search(blob):
        # 要求非近乎同名时，描述里要有作者向信号
        return False
    return True


def resolve_wikipedia(author: dict[str, Any]) -> dict[str, Any] | None:
    name_en = (author.get("name_en") or "").strip()
    name = (author.get("name") or "").strip()
    queries: list[tuple[str, str]] = []
    if name_en:
        queries += [
            ("en", name_en),
            ("en", f"{name_en} (writer)"),
            ("en", f"{name_en} (author)"),
            ("en", f"{name_en} (blogger)"),
        ]
    if name and name != name_en:
        queries.append(("zh", name))
        queries.append(("en", name))

    tried: set[tuple[str, str]] = set()
    for lang, query in queries:
        key = (lang, query.casefold())
        if key in tried:
            continue
        tried.add(key)
        hit = _wiki_summary(lang, query)
        if hit and _accept_hit(name_en or name, hit):
            return hit
        for title in _wiki_search_titles(lang, query, 5):
            hit = _wiki_summary(lang, title)
            if hit and _accept_hit(name_en or name, hit):
                return hit
    return None


class _OgParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.image: str | None = None
        self.icon: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: (v or "") for k, v in attrs}
        if tag == "meta":
            prop = (a.get("property") or a.get("name") or "").lower()
            if prop in {"og:image", "twitter:image", "twitter:image:src"} and a.get("content"):
                if not self.image:
                    self.image = a["content"]
        if tag == "link":
            rel = (a.get("rel") or "").lower()
            href = a.get("href") or ""
            if "icon" in rel and href and not self.icon:
                self.icon = href


def _abs_url(base: str, maybe: str) -> str:
    return urllib.parse.urljoin(base, maybe)


def resolve_site_image(author: dict[str, Any]) -> dict[str, Any] | None:
    """从作者 website / 高频文章域名取 og:image。"""
    candidates: list[str] = []
    for src in author.get("sources") or []:
        if (src.get("type") or "") != "website":
            continue
        url = src.get("url")
        if url and url.startswith("http"):
            candidates.append(url)
        site = src.get("site")
        if site and not any(x in site for x in ("wikipedia.org", "notion.so", "amazon.", "goodreads")):
            candidates.append(f"https://{site.removeprefix('www.')}/")
    # 文章类源的站点根
    host_counts: dict[str, int] = {}
    for src in author.get("sources") or []:
        url = src.get("url") or ""
        if not url.startswith("http"):
            continue
        host = urllib.parse.urlsplit(url).netloc.lower().removeprefix("www.")
        if not host or any(x in host for x in ("wikipedia.org", "notion.so", "amazon.", "youtu", "twitter.com", "x.com")):
            continue
        host_counts[host] = host_counts.get(host, 0) + 1
    for host, _n in sorted(host_counts.items(), key=lambda x: -x[1])[:3]:
        candidates.append(f"https://{host}/")

    seen: set[str] = set()
    for url in candidates:
        if url in seen:
            continue
        seen.add(url)
        html = _http_text(url)
        if not html:
            continue
        parser = _OgParser()
        try:
            parser.feed(html)
        except Exception:
            continue
        img = parser.image or parser.icon
        if not img:
            continue
        abs_img = _abs_url(url, img)
        if abs_img.startswith("//"):
            abs_img = "https:" + abs_img
        if not abs_img.startswith("http"):
            continue
        # skip tiny icons often
        return {
            "title": author.get("name_en") or author.get("name"),
            "page_url": url,
            "thumb_url": abs_img,
            "lang": "site",
            "description": "og:image from author site",
            "provider": "website",
        }
    return None


def _ext_from_url(url: str, content: bytes) -> str:
    path = urllib.parse.urlsplit(url).path.lower()
    for ext in (".jpg", ".jpeg", ".png", ".webp", ".gif"):
        if ext in path:
            return ".jpg" if ext == ".jpeg" else ext
    if content[:3] == b"\xff\xd8\xff":
        return ".jpg"
    if content[:8] == b"\x89PNG\r\n\x1a\n":
        return ".png"
    if content[:4] == b"RIFF":
        return ".webp"
    return ".jpg"


def download_avatar(author_id: str, thumb_url: str) -> str | None:
    # Wikimedia 新规则限制任意 px；优先原 URL，失败再试常见档位
    candidates = [thumb_url]
    m = re.search(r"/(\d+)px-", thumb_url)
    if m:
        for w in (440, 320, 240, 200, 160):
            candidates.append(re.sub(r"/(\d+)px-", f"/{w}px-", thumb_url, count=1))
    raw = None
    for cand in candidates:
        raw = _http_bytes(cand)
        if raw and len(raw) >= 1200:
            thumb_url = cand
            break
    if not raw or len(raw) < 1200:
        return None
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ext = _ext_from_url(thumb_url, raw)
    for old in OUT_DIR.glob(f"{author_id}.*"):
        old.unlink(missing_ok=True)
    path = OUT_DIR / f"{author_id}{ext}"
    path.write_bytes(raw)
    return f"/avatars/{author_id}{ext}"


def _process_one(author: dict[str, Any], overrides: dict[str, Any], force: bool, existing: dict[str, Any] | None) -> dict[str, Any]:
    aid = author["id"]
    if existing and existing.get("status") == "ok" and existing.get("path") and not force:
        disk = ROOT / "lifeboard" / "web" / "public" / str(existing["path"]).lstrip("/")
        if disk.exists():
            return {"id": aid, "action": "skipped", "entry": existing}

    ov = overrides.get(aid)
    if ov and ov.get("url"):
        path = download_avatar(aid, ov["url"])
        if path:
            return {
                "id": aid,
                "action": "downloaded",
                "entry": {
                    "status": "ok",
                    "name": author.get("name"),
                    "name_en": author.get("name_en"),
                    "path": path,
                    "source": {"provider": "override", "url": ov["url"], "note": ov.get("note")},
                },
            }

    hit = resolve_wikipedia(author)
    provider = "wikipedia"
    if not hit:
        hit = resolve_site_image(author)
        provider = "website"
    if not hit:
        return {
            "id": aid,
            "action": "failed",
            "entry": {
                "status": "not_found",
                "name": author.get("name"),
                "name_en": author.get("name_en"),
                "path": None,
                "source": None,
            },
        }

    path = download_avatar(aid, hit["thumb_url"])
    if not path:
        return {
            "id": aid,
            "action": "failed",
            "entry": {
                "status": "download_failed",
                "name": author.get("name"),
                "name_en": author.get("name_en"),
                "path": None,
                "source": {**hit, "provider": provider},
            },
        }
    return {
        "id": aid,
        "action": "downloaded",
        "entry": {
            "status": "ok",
            "name": author.get("name"),
            "name_en": author.get("name_en"),
            "path": path,
            "source": {
                "provider": provider,
                "lang": hit.get("lang"),
                "title": hit.get("title"),
                "page_url": hit.get("page_url"),
                "thumb_url": hit.get("thumb_url"),
                "description": hit.get("description"),
            },
        },
    }


def run(*, limit: int | None = None, force: bool = False, workers: int = 6) -> dict[str, Any]:
    authors = inclusion.filter_site_authors(catalog_data.load_authors())
    authors = [a for a in authors if (a.get("kind") or "person") == "person"]
    # 高产优先，委员会页更显眼
    authors.sort(key=lambda a: (-(a.get("article_count") or 0), a["id"]))
    if limit is not None:
        authors = authors[:limit]

    meta = _load_json(META_PATH, {"version": 1, "note": "维基消歧 + 站点 og:image；覆盖见 avatar_overrides.json", "avatars": {}})
    avatars: dict[str, Any] = meta.setdefault("avatars", {})
    overrides = (_load_json(OVERRIDES_PATH, {"avatars": {}}).get("avatars")) or {}

    stats = {"checked": 0, "downloaded": 0, "skipped": 0, "failed": 0, "ok_total": 0}

    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = {
            pool.submit(_process_one, a, overrides, force, avatars.get(a["id"])): a["id"]
            for a in authors
        }
        for fut in as_completed(futs):
            stats["checked"] += 1
            try:
                result = fut.result()
            except Exception as exc:  # noqa: BLE001
                aid = futs[fut]
                avatars[aid] = {"status": "error", "error": str(exc), "path": None}
                stats["failed"] += 1
                continue
            avatars[result["id"]] = result["entry"]
            if result["action"] == "downloaded":
                stats["downloaded"] += 1
            elif result["action"] == "skipped":
                stats["skipped"] += 1
            else:
                stats["failed"] += 1
            if stats["checked"] % 20 == 0:
                _save_meta(meta)

    meta["updated"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    _save_meta(meta)
    stats["ok_total"] = sum(1 for v in avatars.values() if v.get("status") == "ok")
    return stats


def main(argv: list[str] | None = None) -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--limit", type=int, default=None)
    p.add_argument("--force", action="store_true")
    p.add_argument("--workers", type=int, default=6)
    args = p.parse_args(argv)
    print(json.dumps(run(limit=args.limit, force=args.force, workers=args.workers), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
