"""把已下载头像转成墨色速写位图，并补拉关键失败项。

用法:
  uv run python -m lifeboard.scripts.inkify_avatars
"""

from __future__ import annotations

import json
import urllib.request
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[2]
META = ROOT / "data" / "curated" / "lifeboard" / "avatars.json"
OVERRIDES = ROOT / "data" / "curated" / "lifeboard" / "avatar_overrides.json"
OUT = ROOT / "lifeboard" / "web" / "public" / "avatars"
UA = "LifeCommitteeBot/0.1 (inkify; life-committee)"


def _get(url: str) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            return resp.read()
    except Exception:
        return None


def wiki_thumb(title: str) -> str | None:
    enc = title.replace(" ", "_")
    url = f"https://en.wikipedia.org/api/rest_v1/page/summary/{enc}"
    raw = _get(url)
    if not raw:
        return None
    data = json.loads(raw.decode("utf-8"))
    if data.get("type") == "disambiguation":
        return None
    return (data.get("thumbnail") or {}).get("source") or (data.get("originalimage") or {}).get("source")


def inkify(src: Path, dest: Path) -> None:
    im = Image.open(src).convert("RGB")
    # 正方形裁中
    w, h = im.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    im = im.crop((left, top, left + side, top + side)).resize((512, 512), Image.Resampling.LANCZOS)
    g = ImageOps.grayscale(im)
    g = ImageOps.autocontrast(g, cutoff=2)
    g = ImageEnhance.Contrast(g).enhance(1.35)
    # 线稿感：边缘与原图混合
    edges = g.filter(ImageFilter.FIND_EDGES)
    edges = ImageOps.invert(edges)
    edges = ImageEnhance.Contrast(edges).enhance(1.8)
    soft = g.filter(ImageFilter.SMOOTH_MORE)
    # 纸色底：浅灰米色调的灰度图 + 线
    base = ImageEnhance.Brightness(soft).enhance(1.12)
    ink = Image.blend(base, edges, 0.42)
    ink = ImageEnhance.Contrast(ink).enhance(1.15)
    # 存 PNG
    dest.parent.mkdir(parents=True, exist_ok=True)
    ink.save(dest, format="PNG", optimize=True)


def ensure_key_portraits(meta: dict) -> None:
    """补拉易失败但有明确维基条目的人。"""
    targets = {
        "paul-graham": "Paul Graham (programmer)",
        "tim-urban": "Tim Urban (writer)",  # may 404; try Wait But Why related
        "kevin-simler": "Kevin Simler",
        "elon-musk": "Elon Musk",
        "richard-hamming": "Richard Hamming",
    }
    # Tim Urban writer page may not exist — try known commons later
    extras = {
        "tim-urban": [
            "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2e/Tim_Urban_Wait_But_Why.jpg/440px-Tim_Urban_Wait_But_Why.jpg",
            "https://waitbutwhy.com/wp-content/uploads/2014/07/Tim-Urban.jpg",
        ],
        "paul-graham": [
            "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Paul_Graham.jpg/440px-Paul_Graham.jpg",
        ],
    }
    avatars = meta.setdefault("avatars", {})
    for aid, title in targets.items():
        existing = OUT / f"{aid}.jpg"
        existing_png = OUT / f"{aid}.png"
        if existing.exists() or existing_png.exists():
            path = f"/avatars/{aid}.jpg" if existing.exists() else f"/avatars/{aid}.png"
            avatars[aid] = {
                **(avatars.get(aid) or {}),
                "status": "ok",
                "path": path,
            }
            continue
        urls: list[str] = []
        thumb = wiki_thumb(title)
        if thumb:
            urls.append(thumb)
        urls.extend(extras.get(aid, []))
        # also try bare name summary
        if not thumb:
            t2 = wiki_thumb(title.split("(")[0].strip())
            if t2:
                urls.append(t2)
        saved = None
        for u in urls:
            data = _get(u)
            if not data or len(data) < 1500:
                continue
            ext = ".jpg"
            if u.lower().endswith(".png") or data[:8].startswith(b"\x89PNG"):
                ext = ".png"
            path = OUT / f"{aid}{ext}"
            path.write_bytes(data)
            saved = f"/avatars/{aid}{ext}"
            break
        if saved:
            avatars[aid] = {
                "status": "ok",
                "name": (avatars.get(aid) or {}).get("name"),
                "name_en": (avatars.get(aid) or {}).get("name_en"),
                "path": saved,
                "source": {"provider": "repair", "urls_tried": urls[:3]},
            }


def apply_overrides(meta: dict) -> None:
    if not OVERRIDES.exists():
        return
    ov = json.loads(OVERRIDES.read_text(encoding="utf-8")).get("avatars") or {}
    avatars = meta.setdefault("avatars", {})
    for aid, spec in ov.items():
        url = (spec or {}).get("url")
        if not url:
            continue
        data = _get(url)
        if not data or len(data) < 1500:
            continue
        ext = ".jpg"
        if "png" in url.lower() or data[:8].startswith(b"\x89PNG"):
            ext = ".png"
        path = OUT / f"{aid}{ext}"
        path.write_bytes(data)
        avatars[aid] = {
            "status": "ok",
            "path": f"/avatars/{aid}{ext}",
            "source": {"provider": "override", "url": url, "note": spec.get("note")},
        }


def run() -> dict:
    meta = {"version": 1, "avatars": {}}
    if META.exists():
        meta = json.loads(META.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    apply_overrides(meta)
    ensure_key_portraits(meta)

    ink_dir = OUT  # overwrite with *-ink.png and point path there
    converted = 0
    failed = 0
    for aid, entry in list(meta.get("avatars", {}).items()):
        if entry.get("status") != "ok" or not entry.get("path"):
            continue
        src = ROOT / "lifeboard" / "web" / "public" / str(entry["path"]).lstrip("/")
        if not src.exists():
            # try any extension
            cands = list(OUT.glob(f"{aid}.*"))
            cands = [c for c in cands if "-ink" not in c.name]
            if not cands:
                failed += 1
                continue
            src = cands[0]
        dest = OUT / f"{aid}-ink.png"
        try:
            inkify(src, dest)
            entry["path"] = f"/avatars/{aid}-ink.png"
            entry["ink"] = True
            converted += 1
        except Exception as exc:  # noqa: BLE001
            entry["ink_error"] = str(exc)
            failed += 1

    META.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    from lifeboard.scripts.optimize_avatars import build_avatar_derivatives

    webp_stats = build_avatar_derivatives()
    return {
        "converted": converted,
        "failed": failed,
        "ok": sum(1 for v in meta["avatars"].values() if v.get("status") == "ok" and v.get("path")),
        "webp": webp_stats,
    }


if __name__ == "__main__":
    print(json.dumps(run(), ensure_ascii=False, indent=2))
