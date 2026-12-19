"""Milestone 2: 全量内容审计、4 级日期解析、源站核查与 AI 时代内容补充脚本。

严格遵守 SPEC §3.1 - §3.4:
- 单请求超时 12s，瞬时错误最多重试 1 次，最多 5 跳重定向，并发上限 workers <= 4，每站最多探索 5 页
- 遇 403 / 429 / Cloudflare / SPA 空壳 / 不可达立即止损记录状态
- 全量覆盖 438 位委员与 591 篇文章（zero omissions）
- 绝不向任何输出写入原文正文、evidence 或 Vol.xxx 期数
"""

from __future__ import annotations

import argparse
import concurrent.futures
import datetime as dt
import email.utils
import hashlib
import html
import http.client
import json
import re
import socket
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

from lifeboard.adapters import catalog_data, curated, export
from lifeboard.core import inclusion, profiles
from lifeboard.scripts import audit_rules

ROOT = Path(__file__).resolve().parents[2]
AUDIT_DIR = ROOT / "data" / "curated" / "lifeboard" / "audit"
ARTICLE_DATES_PATH = ROOT / "data" / "curated" / "lifeboard" / "article_dates.json"
SUP_AUTHORS_PATH = ROOT / "data" / "curated" / "lifeboard" / "supplemental_authors.json"
SUP_ARTICLES_PATH = ROOT / "data" / "curated" / "lifeboard" / "supplemental_articles.json"

MAX_WORKERS = 4
REQUEST_TIMEOUT = 12
MAX_RETRIES = 1
MAX_REDIRECTS = 5
MAX_BYTES = 1_500_000
MAX_PAGES_PER_SITE = 5

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
)

MONTH_MAP = {
    "jan": 1, "january": 1,
    "feb": 2, "february": 2,
    "mar": 3, "march": 3,
    "apr": 4, "april": 4,
    "may": 5,
    "jun": 6, "june": 6,
    "jul": 7, "july": 7,
    "aug": 8, "august": 8,
    "sep": 9, "sept": 9, "september": 9,
    "oct": 10, "october": 10,
    "nov": 11, "november": 11,
    "dec": 12, "december": 12,
}

# 泛媒体/平台域名：核查可达性但不作为个人作者站点抓新文章
GENERIC_PLATFORM_HOSTS = frozenset(
    {
        "youtube.com", "youtu.be", "podcasts.apple.com", "open.spotify.com",
        "ted.com", "hbr.org", "theatlantic.com", "newyorker.com", "nytimes.com",
        "wsj.com", "wired.com", "theguardian.com", "bbc.com", "bbc.co.uk",
        "npr.org", "qz.com", "vox.com", "huffpost.com", "medium.com",
        "substack.com", "mp.weixin.qq.com", "qq.com", "163.com", "sina.cn",
        "ifeng.com", "thepaper.cn", "bilibili.com", "github.com", "linkedin.com",
        "x.com", "twitter.com", "plato.stanford.edu", "nobelprize.org",
        "arxiv.org", "doi.org", "pubmed.ncbi.nlm.nih.gov", "goodreads.com",
        "book.douban.com", "amazon.com", "gutenberg.org", "en.wikisource.org",
        "web.archive.org", "archive.org", "psychologytoday.com", "bigthink.com",
        "psyche.co", "aeon.co", "nautil.us", "quantamagazine.org", "edge.org",
        "lesswrong.com", "greaterwrong.com", "theparisreview.org", "longreads.com",
        "scrapsfromtheloft.com", "36kr.com", "nbd.com.cn", "jiemian.com",
        "yicai.com", "nfcmag.com", "ctext.org", "cambridge.org",
    }
)


class _LimitedRedirectHandler(urllib.request.HTTPRedirectHandler):
    max_redirections = MAX_REDIRECTS


def _detect_proxy(proxy_url: str | None) -> str | None:
    if proxy_url:
        return proxy_url
    try:
        with socket.create_connection(("127.0.0.1", 7897), timeout=1.0):
            return "http://127.0.0.1:7897"
    except OSError:
        return None


class HttpClient:
    """带缓存、限流与 SPEC §3.2 护栏的纯标准库 HTTP 客户端。"""

    def __init__(self, proxy_url: str | None = None, cache_dir: Path | None = None) -> None:
        self.proxy_url = _detect_proxy(proxy_url)
        self.cache_dir = cache_dir
        if self.cache_dir:
            self.cache_dir.mkdir(parents=True, exist_ok=True)
        handlers: list[urllib.request.BaseHandler] = [_LimitedRedirectHandler()]
        if self.proxy_url:
            handlers.append(urllib.request.ProxyHandler({"http": self.proxy_url, "https": self.proxy_url}))
        self._opener = urllib.request.build_opener(*handlers)

    def _cache_path(self, url: str) -> Path | None:
        if not self.cache_dir:
            return None
        key = hashlib.sha256(url.encode("utf-8")).hexdigest()[:24]
        return self.cache_dir / f"{key}.json"

    def fetch(self, url: str) -> dict[str, Any]:
        cp = self._cache_path(url)
        if cp and cp.is_file():
            try:
                return json.loads(cp.read_text(encoding="utf-8"))
            except Exception:
                pass

        res = self._fetch_uncached(url)
        if cp:
            try:
                cp.write_text(json.dumps(res, ensure_ascii=False), encoding="utf-8")
            except Exception:
                pass
        return res

    def _fetch_uncached(self, url: str) -> dict[str, Any]:
        attempts = 1 + MAX_RETRIES
        last_res: dict[str, Any] = {
            "url": url,
            "final_url": url,
            "http_status": None,
            "status": "unreachable",
            "html": "",
            "error": "unknown",
        }
        for attempt in range(attempts):
            req = urllib.request.Request(
                url,
                headers={
                    "User-Agent": USER_AGENT,
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                    "Accept-Language": "en-US,en;q=0.9,zh-CN;q=0.8",
                },
            )
            try:
                with self._opener.open(req, timeout=REQUEST_TIMEOUT) as resp:
                    code = getattr(resp, "status", 200) or 200
                    final_url = resp.geturl() or url
                    ctype = (resp.headers.get("Content-Type") or "").lower()
                    raw = resp.read(MAX_BYTES)
                    text = ""
                    if "pdf" not in ctype and "image/" not in ctype and "audio/" not in ctype:
                        text = raw.decode("utf-8", errors="ignore")
                    status = _classify_response(code, text, ctype)
                    return {
                        "url": url,
                        "final_url": final_url,
                        "http_status": code,
                        "status": status,
                        "html": text,
                        "error": None,
                    }
            except urllib.error.HTTPError as e:
                code = e.code
                body = ""
                try:
                    body = e.read(32768).decode("utf-8", errors="ignore")
                except Exception:
                    pass
                if code in (403, 429) or "cloudflare" in body.lower():
                    return {
                        "url": url,
                        "final_url": url,
                        "http_status": code,
                        "status": "blocked_or_403",
                        "html": "",
                        "error": f"HTTP {code}",
                    }
                if 400 <= code < 500:
                    return {
                        "url": url,
                        "final_url": url,
                        "http_status": code,
                        "status": "unreachable",
                        "html": "",
                        "error": f"HTTP {code}",
                    }
                last_res = {
                    "url": url,
                    "final_url": url,
                    "http_status": code,
                    "status": "unreachable",
                    "html": "",
                    "error": f"HTTP {code}",
                }
                if attempt + 1 < attempts:
                    continue
                return last_res
            except (
                urllib.error.URLError,
                http.client.HTTPException,
                TimeoutError,
                socket.timeout,
                ssl.SSLError,
                OSError,
                ValueError,
            ) as e:
                if isinstance(e, http.client.IncompleteRead) and e.partial:
                    text = e.partial[:MAX_BYTES].decode("utf-8", errors="ignore")
                    if len(text) > 512:
                        return {
                            "url": url,
                            "final_url": url,
                            "http_status": 200,
                            "status": _classify_response(200, text, "text/html"),
                            "html": text,
                            "error": None,
                        }
                last_res = {
                    "url": url,
                    "final_url": url,
                    "http_status": None,
                    "status": "unreachable",
                    "html": "",
                    "error": str(e)[:160],
                }
                if attempt + 1 < attempts:
                    continue
                return last_res
        return last_res


def _visible_text(html_str: str) -> str:
    cleaned = re.sub(r"<(script|style|noscript|svg)[^>]*>.*?</\1>", " ", html_str, flags=re.I | re.S)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    cleaned = html.unescape(cleaned)
    return re.sub(r"\s+", " ", cleaned).strip()


def _classify_response(code: int, body: str, ctype: str) -> str:
    if code in (403, 429):
        return "blocked_or_403"
    if code >= 400:
        return "unreachable"
    low = body[:4000].lower()
    if "just a moment..." in low or "attention required! | cloudflare" in low or "cf-browser-verification" in low:
        return "blocked_or_403"
    if "html" in ctype or "<html" in low:
        vis = _visible_text(body)
        if len(vis) < 180 and re.search(r'<div\s+id=["\'](?:root|app|__next)["\']', low):
            return "spa_empty"
    return "reachable"


def _valid_ymd(y: int, m: int | None = None, d: int | None = None) -> tuple[str, str] | None:
    if not (1800 <= y <= 2026):
        return None
    if m is None:
        return f"{y:04d}", "year"
    if not (1 <= m <= 12):
        return None
    if d is None:
        return f"{y:04d}-{m:02d}", "month"
    try:
        dt.date(y, m, d)
    except ValueError:
        return None
    return f"{y:04d}-{m:02d}-{d:02d}", "day"


def normalize_date_str(raw: str | None) -> tuple[str, str] | None:
    if not raw or not isinstance(raw, str):
        return None
    s = raw.strip()
    if not s:
        return None

    # ISO YYYY-MM-DD...
    m = re.match(r"^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s].*)?$", s)
    if m:
        return _valid_ymd(int(m.group(1)), int(m.group(2)), int(m.group(3)))

    # ISO YYYY-MM
    m = re.match(r"^(\d{4})-(\d{1,2})$", s)
    if m:
        return _valid_ymd(int(m.group(1)), int(m.group(2)), None)

    # YYYY/MM/DD
    m = re.match(r"^(\d{4})/(\d{1,2})/(\d{1,2})\b", s)
    if m:
        return _valid_ymd(int(m.group(1)), int(m.group(2)), int(m.group(3)))

    # RFC 2822 (RSS pubDate)
    try:
        parsed = email.utils.parsedate_to_datetime(s)
        if parsed:
            return _valid_ymd(parsed.year, parsed.month, parsed.day)
    except Exception:
        pass

    # Month Day, Year or Day Month Year or Month Year
    m = re.search(r"\b([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\b", s)
    if m and m.group(1).lower() in MONTH_MAP:
        return _valid_ymd(int(m.group(3)), MONTH_MAP[m.group(1).lower()], int(m.group(2)))

    m = re.search(r"\b(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\b", s)
    if m and m.group(2).lower() in MONTH_MAP:
        return _valid_ymd(int(m.group(3)), MONTH_MAP[m.group(2).lower()], int(m.group(1)))

    m = re.match(r"^([A-Za-z]+)\s+(\d{4})$", s)
    if m and m.group(1).lower() in MONTH_MAP:
        return _valid_ymd(int(m.group(2)), MONTH_MAP[m.group(1).lower()], None)

    # YYYY only
    m = re.match(r"^(\d{4})$", s)
    if m:
        return _valid_ymd(int(m.group(1)), None, None)

    return None


def _walk_json_ld(obj: Any, key: str) -> str | None:
    if isinstance(obj, dict):
        if key in obj and isinstance(obj[key], str):
            return obj[key]
        for v in obj.values():
            found = _walk_json_ld(v, key)
            if found:
                return found
    elif isinstance(obj, list):
        for item in obj:
            found = _walk_json_ld(item, key)
            if found:
                return found
    return None


def extract_date_from_html_and_url(html_text: str, url: str) -> tuple[str | None, str, str, str | None]:
    """按 SPEC §3.2 固定优先级从页面和 URL 提取发布日期。
    返回 (published_at, precision, date_source, date_note)
    """
    if html_text:
        # 1. JSON-LD: datePublished -> dateModified
        for block in re.findall(
            r'<script[^>]+type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
            html_text,
            flags=re.I | re.S,
        ):
            try:
                data = json.loads(html.unescape(block.strip()))
            except Exception:
                continue
            dp = _walk_json_ld(data, "datePublished")
            norm = normalize_date_str(dp)
            if norm:
                return norm[0], norm[1], "json_ld.datePublished", None
            dm = _walk_json_ld(data, "dateModified")
            norm = normalize_date_str(dm)
            if norm:
                return norm[0], norm[1], "json_ld.dateModified", "取自页面 JSON-LD dateModified（页面更新日期）"

        # 2. Meta / OpenGraph
        meta_keys = [
            "article:published_time",
            "og:published_time",
            "publish_date",
            "pubdate",
            "publication_date",
            "dc.date.issued",
            "dc.date",
            "dcterms.created",
            "sailthru.date",
            "date",
        ]
        meta_tags = re.findall(r"<meta\s+[^>]+>", html_text, flags=re.I)
        parsed_metas: dict[str, str] = {}
        for tag in meta_tags:
            km = re.search(r'(?:property|name)=["\']([^"\']+)["\']', tag, flags=re.I)
            cm = re.search(r'content=["\']([^"\']+)["\']', tag, flags=re.I)
            if km and cm:
                parsed_metas[km.group(1).strip().lower()] = cm.group(1).strip()
        for mk in meta_keys:
            if mk in parsed_metas:
                norm = normalize_date_str(parsed_metas[mk])
                if norm:
                    return norm[0], norm[1], f"meta.{mk}", None

        # 3. <time datetime="...">
        for tm in re.findall(r'<time[^>]+datetime=["\']([^"\']+)["\']', html_text, flags=re.I):
            norm = normalize_date_str(tm)
            if norm:
                return norm[0], norm[1], "time_tag", None

    # 4. URL 路径中的明确日期段
    path = urllib.parse.urlsplit(url).path
    m = re.search(r"/(\d{4})/(\d{1,2})/(\d{1,2})(?:/|$)", path)
    if m:
        norm = _valid_ymd(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        if norm:
            return norm[0], norm[1], "url_path", None

    m = re.search(r"/(\d{4})/([A-Za-z]{3,9})/(\d{1,2})(?:/|$)", path)
    if m and m.group(2).lower() in MONTH_MAP:
        norm = _valid_ymd(int(m.group(1)), MONTH_MAP[m.group(2).lower()], int(m.group(3)))
        if norm:
            return norm[0], norm[1], "url_path", None

    m = re.search(r"/(\d{4})-(\d{2})-(\d{2})[-/]", path)
    if m:
        norm = _valid_ymd(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        if norm:
            return norm[0], norm[1], "url_path", None

    m = re.search(r"/(\d{4})/(\d{1,2})(?:/|$)", path)
    if m:
        norm = _valid_ymd(int(m.group(1)), int(m.group(2)), None)
        if norm:
            return norm[0], norm[1], "url_path", None

    # paulgraham.com 等极简静态随笔正文首段常见 "Month YYYY"
    host = urllib.parse.urlsplit(url).netloc.lower().removeprefix("www.")
    if host == "paulgraham.com" and html_text:
        head_vis = _visible_text(html_text[:4500])
        pm = re.search(r"\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})\b", head_vis)
        if pm:
            norm = _valid_ymd(int(pm.group(2)), MONTH_MAP[pm.group(1).lower()], None)
            if norm:
                return norm[0], norm[1], "page_byline", "取自作者静态页署名日期"

    return None, "unknown", "none", None


def extract_title_and_minutes(html_text: str, url: str) -> tuple[str, int]:
    """提取真实页面标题并估算阅读分钟数（不留存正文）。"""
    title = ""
    for pat in [
        r'<meta[^>]+(?:property|name)=["\']og:title["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\']og:title["\']',
        r"<h1[^>]*>(.*?)</h1>",
        r"<title[^>]*>(.*?)</title>",
    ]:
        m = re.search(pat, html_text, flags=re.I | re.S)
        if m:
            raw_t = re.sub(r"<[^>]+>", " ", m.group(1))
            raw_t = re.sub(r"\s+", " ", html.unescape(raw_t)).strip()
            if raw_t:
                title = raw_t
                break

    # 剥离常见站点后缀
    for sep in [
        " | Derek Sivers", " | Simon Willison", " - by Ethan Mollick",
        " - One Useful Thing", " — Henrik Karlsson", " - by Henrik Karlsson",
        " | Maggie Appleton", " | Chip Huyen", " | Dan Wang", " | Commoncog",
        " — Experimental History", " | Andrej Karpathy", " - More To That",
    ]:
        if title.endswith(sep):
            title = title[: -len(sep)].strip()

    # 优先抽取 <main> 或 <article> 主内容区域估算时长，避免评论区/侧边栏干扰
    scoped = html_text
    for tag_pat in (r"<article\b[^>]*>(.*?)</article>", r"<main\b[^>]*>(.*?)</main>"):
        m_scope = re.search(tag_pat, html_text, flags=re.I | re.S)
        if m_scope and len(m_scope.group(1)) > 200:
            scoped = m_scope.group(1)
            break
    # 移除评论区
    scoped = re.sub(r'<(?:section|div)[^>]*(?:id|class)=["\'][^"\']*comment[^"\']*["\'][^>]*>.*?</(?:section|div)>', " ", scoped, flags=re.I | re.S)

    vis = _visible_text(scoped)
    words = len(vis.split())
    cjk_chars = len(re.findall(r"[\u4e00-\u9fff]", vis))
    if cjk_chars > words:
        est = round((cjk_chars * 0.9) / 400)
    else:
        est = round((words * 0.9) / 220)
    est_minutes = max(3, min(60, est))
    return title, est_minutes


_KNOWN_SITE_FEEDS = {
    "danluu.com": "https://danluu.com/atom.xml",
    "benkuhn.net": "https://www.benkuhn.net/index.xml",
    "meltingasphalt.com": "https://meltingasphalt.com/feed/",
}
_FEED_DATE_CACHE: dict[str, dict[str, tuple[str, str]]] = {}


def _lookup_feed_dates_for_url(client: HttpClient, url: str) -> tuple[str, str] | None:
    import xml.etree.ElementTree as ET

    host = urllib.parse.urlsplit(url).netloc.lower().removeprefix("www.")
    feed_url = _KNOWN_SITE_FEEDS.get(host)
    if not feed_url:
        return None
    if host not in _FEED_DATE_CACHE:
        mapping: dict[str, tuple[str, str]] = {}
        resp = client.fetch(feed_url)
        xml_str = resp.get("html") or ""
        if resp.get("http_status") == 200 and xml_str:
            try:
                root = ET.fromstring(xml_str)
                for it in root.findall(".//item"):
                    lk = (it.findtext("link") or "").strip().rstrip("/")
                    pd = normalize_date_str((it.findtext("pubDate") or "").strip())
                    if lk and pd:
                        mapping[lk] = pd
                ns = {"a": "http://www.w3.org/2005/Atom"}
                for en in root.findall(".//a:entry", ns):
                    lk_el = en.find("a:link", ns)
                    lk = (lk_el.attrib.get("href", "") if lk_el is not None else "").strip().rstrip("/")
                    pd = normalize_date_str((en.findtext("a:published", namespaces=ns) or en.findtext("a:updated", namespaces=ns) or "").strip())
                    if lk and pd:
                        mapping[lk] = pd
            except Exception:
                pass
        _FEED_DATE_CACHE[host] = mapping
    return _FEED_DATE_CACHE[host].get(url.rstrip("/"))


def run(cache_dir: Path | None = None, proxy_url: str | None = None) -> dict[str, Any]:
    now_iso = dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()
    client = HttpClient(proxy_url=proxy_url, cache_dir=cache_dir)

    authors = catalog_data.load_authors()
    articles = catalog_data.load_articles()
    sources = catalog_data.load_sources()
    by_source = catalog_data.source_by_id(sources)

    site_authors = inclusion.filter_site_authors(authors)
    site_articles = inclusion.filter_site_articles(articles, authors)
    annotations = curated.merge_annotations()
    ps_report = export._load_primary_site_report()

    # 1. 判定所有 591 篇既有文章的去留与 3 项审计打分
    kept_articles: list[dict[str, Any]] = []
    deleted_article_ids: set[str] = set()
    article_audit_rows: list[dict[str, Any]] = []
    kept_urls_to_fetch: dict[str, str] = {}

    for art in site_articles:
        aid = art["id"]
        if aid in audit_rules.DELETED_ARTICLES:
            deleted_article_ids.add(aid)
            continue
        url = audit_rules.ARTICLE_URL_OVERRIDES.get(aid) or export.article_primary_url(art, by_source)
        if not url or "notion." in urllib.parse.urlsplit(url).netloc.lower():
            deleted_article_ids.add(aid)
            continue
        kept_articles.append({**art, "_resolved_url": url})
        if not normalize_date_str(art.get("date")):
            kept_urls_to_fetch[aid] = url

    # 并发抓取待解析日期的保留文章 URL（按 URL 去重请求）
    unique_urls = sorted(set(kept_urls_to_fetch.values()))
    print(f"[M2] 保留文章 {len(kept_articles)} 篇，需抓取原站解析日期的唯一 URL：{len(unique_urls)} 个 (workers={MAX_WORKERS}, proxy={client.proxy_url})...")
    url_responses: dict[str, dict[str, Any]] = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
        for url, res in zip(unique_urls, ex.map(client.fetch, unique_urls)):
            url_responses[url] = res

    # 2. 按 SPEC §3.2 4 级确定性顺序生成 article_dates.json 与 articles_audit.json
    article_dates_map: dict[str, dict[str, Any]] = {}
    date_status_counts: Counter[str] = Counter()
    date_source_counts: Counter[str] = Counter()
    deleted_reason_counts: Counter[str] = Counter()

    kept_by_id = {a["id"]: a for a in kept_articles}
    for art in site_articles:
        aid = art["id"]
        title = art.get("title") or ""
        author_ids = list(art.get("author_ids") or [])

        if aid in deleted_article_ids:
            rcode, rtext, scores = audit_rules.DELETED_ARTICLES.get(
                aid,
                ("no_public_url", "缺少非 Notion 公开原始 URL", {"relevance": 1, "thinking": 1, "half_life": 1}),
            )
            deleted_reason_counts[rcode] += 1
            article_audit_rows.append(
                {
                    "article_id": aid,
                    "title": title,
                    "author_ids": author_ids,
                    "decision": "delete",
                    "reason_code": rcode,
                    "reason": rtext,
                    "scores": scores,
                    "date_resolution": None,
                }
            )
            continue

        k_art = kept_by_id[aid]
        url = k_art["_resolved_url"]
        ann = annotations.get(aid) or {}
        scores, rcode, rtext = audit_rules.score_kept_article(k_art, ann)

        # Level 1: catalog.date
        cat_date_norm = normalize_date_str(k_art.get("date"))
        if cat_date_norm:
            pub_at, prec = cat_date_norm
            d_status = "verified" if prec in ("day", "month") else "year_only"
            d_source = "catalog.date"
            d_note = None if d_status == "verified" else "原档案仅有年份精度"
        else:
            # Level 2: fetch original URL
            resp = url_responses.get(url) or {"status": "unreachable", "http_status": None, "html": ""}
            pub_at, prec, d_source, d_note = extract_date_from_html_and_url(resp.get("html") or "", url)
            if not pub_at:
                fd = _lookup_feed_dates_for_url(client, url)
                if fd:
                    pub_at, prec = fd
                    d_source = "author_rss_feed"
                    d_note = "取自作者同域名官方 RSS/Atom 订阅源发布日期"
            if pub_at:
                d_status = "verified" if prec in ("day", "month") else "year_only"
                if d_status == "year_only" and not d_note:
                    d_note = "页面仅标注发表年份"
            else:
                # Level 3: fallback catalog.year
                cat_year_norm = normalize_date_str(str(k_art.get("year") or ""))
                if cat_year_norm:
                    pub_at, prec = cat_year_norm
                    d_status = "year_only"
                    d_source = "catalog.year"
                    st_str = resp.get("status")
                    if st_str == "blocked_or_403":
                        d_note = f"源站返回 HTTP {resp.get('http_status')} 拦截，沿用原档案年份"
                    elif st_str == "unreachable":
                        d_note = "源站不可达，沿用原档案年份"
                    elif st_str == "spa_empty":
                        d_note = "源站为前端渲染空壳页，沿用原档案年份"
                    else:
                        d_note = "源站静态页未标精确日期，沿用原档案年份"
                else:
                    # Level 4: explicit undated
                    pub_at = None
                    prec = "unknown"
                    d_status = "undated"
                    d_source = "undated"
                    st_str = resp.get("status")
                    if st_str == "blocked_or_403":
                        d_note = f"源站返回 HTTP {resp.get('http_status')} 拦截且原档案无年份"
                    elif st_str == "unreachable":
                        d_note = "源站超时或不可达且原档案无年份"
                    elif st_str == "spa_empty":
                        d_note = "源站为前端渲染空壳页且原档案无年份"
                    else:
                        d_note = "源站静态页未标注发表日期且原档案无年份"

        date_status_counts[d_status] += 1
        date_source_counts[d_source] += 1

        date_entry: dict[str, Any] = {
            "published_at": pub_at,
            "date_precision": prec,
            "date_status": d_status,
            "date_note": d_note,
        }
        if aid in audit_rules.ARTICLE_URL_OVERRIDES:
            date_entry["url"] = url
        if k_art.get("char_count"):
            date_entry["est_minutes"] = max(1, round(k_art["char_count"] / 400))
        article_dates_map[aid] = date_entry

        article_audit_rows.append(
            {
                "article_id": aid,
                "title": title,
                "author_ids": author_ids,
                "decision": "keep",
                "reason_code": rcode,
                "reason": rtext,
                "scores": scores,
                "date_resolution": {
                    "published_at": pub_at,
                    "date_precision": prec,
                    "date_status": d_status,
                    "date_source": d_source,
                    "note": d_note,
                },
            }
        )

    # 3. 核查并验证所有补充文章（AI 时代新作者 + 保留委员源站补充）
    existing_urls_norm = {a["_resolved_url"].rstrip("/") for a in kept_articles}
    cand_urls = [c["url"] for c in audit_rules.CURATED_SUPPLEMENTAL_CANDIDATES]
    print(f"[M2] 核验补充文章候选 {len(cand_urls)} 篇...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
        cand_responses = dict(zip(cand_urls, ex.map(client.fetch, cand_urls)))

    supplemental_articles: list[dict[str, Any]] = []
    added_count_by_author: Counter[str] = Counter()
    seen_sup_urls: set[str] = set()

    for cand in audit_rules.CURATED_SUPPLEMENTAL_CANDIDATES:
        u = cand["url"]
        norm_u = u.rstrip("/")
        if norm_u in existing_urls_norm or norm_u in seen_sup_urls:
            print(f"  [SKIP DUP] {cand['id']} -> {u}")
            continue
        resp = cand_responses.get(u) or {}
        if resp.get("http_status") != 200 or resp.get("status") != "reachable":
            print(f"  [SKIP FAIL] {cand['id']} status={resp.get('status')} http={resp.get('http_status')} -> {u}")
            continue
        html_text = resp.get("html") or ""
        title, est_min = extract_title_and_minutes(html_text, u)
        if not title:
            print(f"  [SKIP NO_TITLE] {cand['id']} -> {u}")
            continue
        pub_at, prec, d_source, d_note = extract_date_from_html_and_url(html_text, u)
        # 静态博客正文页若无日期标签，补充核查已知作者 RSS/Atom feed 的条目发布日期
        if not pub_at:
            feed_dates = _lookup_feed_dates_for_url(client, u)
            if feed_dates:
                pub_at, prec = feed_dates
                d_source = "author_rss_feed"
                d_note = "HTTP 200 源站文章核验，发表日期取自作者同域名官方 RSS/Atom 订阅源"
        if pub_at:
            d_status = "verified" if prec in ("day", "month") else "year_only"
        else:
            pub_at = None
            prec = "unknown"
            d_status = "undated"
            d_note = "源站静态文章页未标注明确发表日期"

        seen_sup_urls.add(norm_u)
        for aid in cand["author_ids"]:
            added_count_by_author[aid] += 1

        supplemental_articles.append(
            {
                "id": cand["id"],
                "title": title,
                "author_ids": cand["author_ids"],
                "url": u,
                "published_at": pub_at,
                "date_precision": prec,
                "date_status": d_status,
                "date_note": d_note or f"HTTP 200 源站核验 ({d_source})",
                "est_minutes": est_min,
                "topic": cand["topic"],
                "source_checked_at": now_iso,
            }
        )

    print(f"[M2] 补充文章核验通过: {len(supplemental_articles)} 篇")

    # 4. 核查全部保留委员的 primary_site（每站最多探索 5 页）
    author_kept_arts: dict[str, list[str]] = defaultdict(list)
    author_del_arts: dict[str, list[str]] = defaultdict(list)
    site_art_id_set = {a["id"] for a in site_articles}
    for a in site_articles:
        aid_art = a["id"]
        for au_id in a.get("author_ids") or []:
            if aid_art in deleted_article_ids:
                author_del_arts[au_id].append(aid_art)
            else:
                author_kept_arts[au_id].append(aid_art)

    kept_author_primary_sites: dict[str, dict[str, str] | None] = {}
    unique_site_urls: set[str] = set()
    for au in site_authors:
        au_id = au["id"]
        if not author_kept_arts[au_id]:
            continue
        ps = profiles.derive_primary_site(au, by_source, report_row=ps_report.get(au_id))
        kept_author_primary_sites[au_id] = ps
        if ps and ps.get("url"):
            unique_site_urls.add(ps["url"])

    print(f"[M2] 保留委员主站点去重检查：{len(unique_site_urls)} 个唯一站点 URL...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
        site_responses = dict(zip(sorted(unique_site_urls), ex.map(client.fetch, sorted(unique_site_urls))))

    # 对可达的独立主站探测 RSS/Archive 入口（<= 5 页护栏），核查是否活跃
    independent_to_probe: list[tuple[str, str]] = []
    for su, resp in site_responses.items():
        if resp.get("status") != "reachable":
            continue
        host = urllib.parse.urlsplit(su).netloc.lower().removeprefix("www.")
        if host in GENERIC_PLATFORM_HOSTS:
            continue
        base = f"{urllib.parse.urlsplit(su).scheme}://{urllib.parse.urlsplit(su).netloc}"
        # 仅当在首页未找到 feed 链接时才探测常见 /feed /rss.xml
        if not re.search(r'type=["\']application/(?:rss|atom)\+xml["\']', resp.get("html") or "", re.I):
            independent_to_probe.append((su, base + "/feed"))

    feed_probe_urls = sorted({p[1] for p in independent_to_probe})
    if feed_probe_urls:
        print(f"[M2] 独立站 RSS/Archive 二次探测（遵守每站 <= 5 页护栏）：{len(feed_probe_urls)} 个...")
        with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as ex:
            feed_res = dict(zip(feed_probe_urls, ex.map(client.fetch, feed_probe_urls)))
    else:
        feed_res = {}

    # 5. 生成 members_audit.json（100% 覆盖 438 位委员）
    member_audit_rows: list[dict[str, Any]] = []
    source_status_counts: Counter[str] = Counter()
    kept_member_count = 0
    deleted_member_count = 0

    for au in site_authors:
        au_id = au["id"]
        k_ids = sorted(x for x in author_kept_arts[au_id] if x in site_art_id_set)
        d_ids = sorted(x for x in author_del_arts[au_id] if x in site_art_id_set)

        if not k_ids:
            deleted_member_count += 1
            # 取其名下被删文章的最高分作参考
            del_scores = [audit_rules.DELETED_ARTICLES[x][2] for x in d_ids if x in audit_rules.DELETED_ARTICLES]
            best_s = max(del_scores, key=lambda s: s["relevance"] + s["thinking"] + s["half_life"]) if del_scores else {"relevance": 0, "thinking": 1, "half_life": 1}
            first_rcode = audit_rules.DELETED_ARTICLES[d_ids[0]][0] if d_ids and d_ids[0] in audit_rules.DELETED_ARTICLES else "all_articles_deleted"
            member_audit_rows.append(
                {
                    "author_id": au_id,
                    "name": au.get("name"),
                    "decision": "delete",
                    "reason_code": "all_articles_deleted",
                    "reason": f"名下全部 {len(d_ids)} 篇文章未达定位与半衰期标准（主因：{first_rcode}），经核查予以淘汰",
                    "scores": best_s,
                    "kept_article_ids": [],
                    "deleted_article_ids": d_ids,
                    "source_check": {
                        "primary_site": (profiles.derive_primary_site(au, by_source, report_row=ps_report.get(au_id)) or {}).get("url"),
                        "status": "skipped_deleted_member",
                        "http_status": None,
                        "checked_at": now_iso,
                        "added_article_count": 0,
                        "note": "委员随名下文章全量淘汰而移出",
                    },
                }
            )
            continue

        kept_member_count += 1
        # 汇总该委员保留文章的平均分（取整）
        art_scores = [
            audit_rules.score_kept_article(kept_by_id[x], annotations.get(x) or {})[0]
            for x in k_ids
            if x in kept_by_id
        ]
        avg_scores = {
            k: round(sum(s[k] for s in art_scores) / len(art_scores))
            for k in ("relevance", "thinking", "half_life")
        }

        ps = kept_author_primary_sites.get(au_id)
        added_n = added_count_by_author.get(au_id, 0)
        if not ps or not ps.get("url"):
            sc = {
                "primary_site": None,
                "status": "no_site",
                "http_status": None,
                "checked_at": now_iso,
                "added_article_count": added_n,
                "note": "无独立主站点（仅通过单篇收录或媒体/书摘出处入库）",
            }
            source_status_counts["no_site"] += 1
        else:
            su = ps["url"]
            resp = site_responses.get(su) or {"status": "unreachable", "http_status": None}
            st = resp.get("status") or "unreachable"
            source_status_counts[st] += 1
            host = urllib.parse.urlsplit(su).netloc.lower().removeprefix("www.")
            base = f"{urllib.parse.urlsplit(su).scheme}://{urllib.parse.urlsplit(su).netloc}"
            has_feed = bool(
                re.search(r'type=["\']application/(?:rss|atom)\+xml["\']', resp.get("html") or "", re.I)
                or (feed_res.get(base + "/feed") or {}).get("http_status") == 200
            )
            if st == "reachable":
                if added_n > 0:
                    note = f"源站可达并已核验补充 {added_n} 篇代表作"
                elif host in GENERIC_PLATFORM_HOSTS:
                    note = "主站域名为综合媒体/平台，仅作文章级日期与出处核验"
                elif has_feed:
                    note = "独立主站及订阅源可达，既有收录已充分代表其核心视角"
                else:
                    note = "独立主站可达，已检查归档入口"
            elif st == "blocked_or_403":
                note = f"源站返回 HTTP {resp.get('http_status')} 或拦截，按护栏立即止损"
            elif st == "spa_empty":
                note = "源站为纯前端渲染空壳页面，按护栏止损"
            else:
                note = f"源站不可达或超时 ({resp.get('error') or resp.get('http_status')})"

            sc = {
                "primary_site": su,
                "status": st,
                "http_status": resp.get("http_status"),
                "checked_at": now_iso,
                "added_article_count": added_n,
                "note": note,
            }

        member_audit_rows.append(
            {
                "author_id": au_id,
                "name": au.get("name"),
                "decision": "keep",
                "reason_code": "keep_active_thinker",
                "reason": f"名下保留 {len(k_ids)} 篇高半衰期文章（淘汰 {len(d_ids)} 篇），视角与思维框架契合定位",
                "scores": avg_scores,
                "kept_article_ids": k_ids,
                "deleted_article_ids": d_ids,
                "source_check": sc,
            }
        )

    # 6. 写入全部 M2 策展文件
    AUDIT_DIR.mkdir(parents=True, exist_ok=True)
    members_payload = {
        "version": 1,
        "audited_at": now_iso,
        "summary_counts": {
            "total_catalog_site_authors": len(site_authors),
            "kept": kept_member_count,
            "deleted": deleted_member_count,
            "source_check_status": dict(sorted(source_status_counts.items())),
            "supplemental_authors_added": len(audit_rules.SUPPLEMENTAL_AUTHORS),
        },
        "members": member_audit_rows,
    }
    articles_payload = {
        "version": 1,
        "audited_at": now_iso,
        "summary_counts": {
            "total_catalog_site_articles": len(site_articles),
            "kept": len(kept_articles),
            "deleted": len(deleted_article_ids),
            "deleted_by_reason": dict(sorted(deleted_reason_counts.items())),
            "date_status": dict(sorted(date_status_counts.items())),
            "date_source": dict(sorted(date_source_counts.items())),
            "supplemental_articles_added": len(supplemental_articles),
        },
        "articles": article_audit_rows,
    }
    article_dates_payload = {
        "version": 1,
        "resolved_at": now_iso,
        "count": len(article_dates_map),
        "articles": article_dates_map,
    }
    sup_authors_payload = {
        "version": 1,
        "updated_at": now_iso,
        "authors": audit_rules.SUPPLEMENTAL_AUTHORS,
    }
    sup_articles_payload = {
        "version": 1,
        "updated_at": now_iso,
        "articles": supplemental_articles,
    }

    _write_json(AUDIT_DIR / "members_audit.json", members_payload)
    _write_json(AUDIT_DIR / "articles_audit.json", articles_payload)
    _write_json(ARTICLE_DATES_PATH, article_dates_payload)
    _write_json(SUP_AUTHORS_PATH, sup_authors_payload)
    _write_json(SUP_ARTICLES_PATH, sup_articles_payload)

    summary = {
        "members_total": len(member_audit_rows),
        "members_kept": kept_member_count,
        "members_deleted": deleted_member_count,
        "articles_total": len(article_audit_rows),
        "articles_kept": len(kept_articles),
        "articles_deleted": len(deleted_article_ids),
        "deleted_by_reason": dict(sorted(deleted_reason_counts.items())),
        "date_status": dict(sorted(date_status_counts.items())),
        "date_source": dict(sorted(date_source_counts.items())),
        "source_status": dict(sorted(source_status_counts.items())),
        "supplemental_authors": len(audit_rules.SUPPLEMENTAL_AUTHORS),
        "supplemental_articles": len(supplemental_articles),
    }
    verify_outputs(site_authors, site_articles)
    return summary


def verify_outputs(site_authors: list[dict[str, Any]], site_articles: list[dict[str, Any]]) -> None:
    """严格自检校验：覆盖率、非 Notion URL、日期契约、无重复与无泄漏。"""
    m_doc = json.loads((AUDIT_DIR / "members_audit.json").read_text(encoding="utf-8"))
    a_doc = json.loads((AUDIT_DIR / "articles_audit.json").read_text(encoding="utf-8"))
    d_doc = json.loads(ARTICLE_DATES_PATH.read_text(encoding="utf-8"))
    sa_doc = json.loads(SUP_AUTHORS_PATH.read_text(encoding="utf-8"))
    sp_doc = json.loads(SUP_ARTICLES_PATH.read_text(encoding="utf-8"))

    expected_aids = {a["id"] for a in site_authors}
    got_aids = [m["author_id"] for m in m_doc["members"]]
    assert len(got_aids) == len(expected_aids) == 438, f"委员数异常: {len(got_aids)}"
    assert set(got_aids) == expected_aids, "委员 ID 覆盖存在缺失或多余"

    expected_art_ids = {a["id"] for a in site_articles}
    got_art_ids = [a["article_id"] for a in a_doc["articles"]]
    assert len(got_art_ids) == len(expected_art_ids) == 591, f"文章数异常: {len(got_art_ids)}"
    assert set(got_art_ids) == expected_art_ids, "文章 ID 覆盖存在缺失或多余"

    kept_art_ids = {a["article_id"] for a in a_doc["articles"] if a["decision"] == "keep"}
    deleted_art_ids = {a["article_id"] for a in a_doc["articles"] if a["decision"] == "delete"}
    assert set(d_doc["articles"].keys()) == kept_art_ids, "article_dates.json 未 100% 匹配保留文章"

    for a in a_doc["articles"]:
        s = a["scores"]
        tot = s["relevance"] + s["thinking"] + s["half_life"]
        if a["decision"] == "keep":
            assert min(s.values()) >= 1 and tot >= 6, f"保留文章评分不合门槛: {a['article_id']}"
        else:
            assert a["reason_code"] and a["reason"], f"删除文章缺原因: {a['article_id']}"
            assert (min(s.values()) == 0 or tot < 6 or a["reason_code"] in {"no_public_url", "duplicate_article"}), (
                f"删除文章评分与规则矛盾: {a['article_id']} {s}"
            )

    for m in m_doc["members"]:
        if m["decision"] == "keep":
            assert len(m["kept_article_ids"]) >= 1, f"保留委员无保留文章: {m['author_id']}"
        else:
            assert len(m["kept_article_ids"]) == 0, f"删除委员仍有保留文章: {m['author_id']}"
            assert m["reason_code"] and m["reason"]

    # 校验日期契约与非 Notion URL
    for aid, row in d_doc["articles"].items():
        if row["date_status"] == "undated":
            assert row["published_at"] is None
            assert row["date_precision"] == "unknown"
            assert bool((row.get("date_note") or "").strip()), f"{aid} undated 缺少 date_note"
        else:
            assert row["published_at"], f"{aid} 非 undated 却无 published_at"
            assert row["date_precision"] in {"day", "month", "year"}
        if row.get("url"):
            u = row["url"]
            assert u.startswith(("http://", "https://")) and "notion." not in u.lower()

    sup_auth_ids = {a["id"] for a in sa_doc["authors"]}
    for a in sa_doc["authors"]:
        ps_url = a["primary_site"]["url"]
        assert ps_url.startswith(("http://", "https://")) and "notion." not in ps_url.lower()

    sup_ids = [a["id"] for a in sp_doc["articles"]]
    sup_urls = [a["url"].rstrip("/") for a in sp_doc["articles"]]
    assert len(sup_ids) == len(set(sup_ids)), "supplemental_articles ID 重复"
    assert len(sup_urls) == len(set(sup_urls)), "supplemental_articles URL 重复"
    assert not (set(sup_ids) & expected_art_ids), "supplemental_articles ID 与 catalog 冲突"

    all_valid_authors = expected_aids | sup_auth_ids
    for sa in sp_doc["articles"]:
        assert sa["url"].startswith(("http://", "https://")) and "notion." not in sa["url"].lower()
        assert all(aid in all_valid_authors for aid in sa["author_ids"])
        assert isinstance(sa["est_minutes"], int) and sa["est_minutes"] > 0
        if sa["date_status"] == "undated":
            assert sa["published_at"] is None and sa["date_precision"] == "unknown" and sa["date_note"]
        else:
            assert sa["published_at"]

    # 检查无 Vol.xxx 泄漏
    for p in [AUDIT_DIR / "members_audit.json", AUDIT_DIR / "articles_audit.json", ARTICLE_DATES_PATH, SUP_AUTHORS_PATH, SUP_ARTICLES_PATH]:
        txt = p.read_text(encoding="utf-8")
        assert not re.search(r"\bVol\.\d+", txt, re.I), f"{p.name} 含禁用 Vol.xxx 期数标记"

    print("[M2] 自检全部通过！")


def _write_json(path: Path, payload: Any) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Milestone 2 全量审计、源站核查与日期解析")
    parser.add_argument("--cache-dir", type=Path, default=None, help="可选 HTTP 缓存目录（建议置于 scratch 目录）")
    parser.add_argument("--proxy", type=str, default=None, help="HTTP(S) 代理地址，默认自动探测 127.0.0.1:7897")
    args = parser.parse_args(argv)
    summary = run(cache_dir=args.cache_dir, proxy_url=args.proxy)
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
