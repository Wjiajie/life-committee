"""安全增量集成经核实的委员头像，生成联系表与溯源清单。

用法:
  uv run python -m lifeboard.scripts.apply_verified_avatars
"""

from __future__ import annotations

import argparse
import hashlib
import json
import time
import urllib.request
from io import BytesIO
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont

from lifeboard.scripts.portrait_quality import (
    crop_to_face_square,
    face_boxes,
    load_bgr_bytes,
    soft_ink_png,
)

ROOT = Path(__file__).resolve().parents[2]
AUTHORS_WEB_PATH = ROOT / "lifeboard" / "web" / "public" / "data" / "authors.json"
META_PATH = ROOT / "data" / "curated" / "lifeboard" / "avatars.json"
OVERRIDES_PATH = ROOT / "data" / "curated" / "lifeboard" / "avatar_overrides.json"
OUT_DIR = ROOT / "lifeboard" / "web" / "public" / "avatars"
MANIFEST_PATH = ROOT / "docs" / "runs" / "life-board-site" / "reports" / "avatar-enrichment-manifest.json"

DEFAULT_RESULTS_DIR = Path(
    r"C:\Users\jiaji\.gemini\antigravity\scratch\teamwork_tmp\8b1781e8-605d-4c2f-810c-7103551855d0\results"
)
DEFAULT_PREVIEW_DIR = Path(
    r"C:\Users\jiaji\.gemini\antigravity\scratch\teamwork_tmp\8b1781e8-605d-4c2f-810c-7103551855d0\preview"
)
BASELINE_IDS = ("paul-graham", "alan-kay", "steve-jobs", "bertrand-russell")
UA = "LifeCommitteeBot/0.2 (verified avatar integration; life-committee local)"
REPAIR_CANDIDATES_DIR = Path(
    r"C:\Users\jiaji\.gemini\antigravity\scratch\teamwork_tmp\6024e410-0422-4c51-815d-73847b4aa7ee\repair_candidates"
)

# Gate 2 视觉审查后 M3 定向修复映射（不改写 M2 原始批次结果文件）
REPAIR_OVERRIDES: dict[str, dict[str, Any]] = {
    "sascha-fast": {
        "status": "verified",
        "url": "https://zettelkasten.de/authors/sascha/sascha-leini-profile.jpg",
        "source_page": "https://zettelkasten.de/authors/sascha/",
        "provider": "website",
        "note": "Zettelkasten.de official author profile photo",
        "identity_evidence": "Official author portrait on zettelkasten.de/authors/sascha/ replacing joke rain-meme image.",
        "raw_file": str(REPAIR_CANDIDATES_DIR / "sascha-fast__leini.jpg"),
        "crop_box": None,
    },
    "isaiah-berlin": {
        "status": "verified",
        "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Isaiah_Berlin_British_Information_Services_card_(cropped).jpg?width=800",
        "source_page": "https://commons.wikimedia.org/wiki/File:Isaiah_Berlin_British_Information_Services_card_(cropped).jpg",
        "provider": "wikimedia",
        "note": "Wikimedia Commons British Information Services portrait",
        "identity_evidence": "Solo archival British Information Services ID portrait of Sir Isaiah Berlin (no second person, unclipped).",
        "raw_file": str(REPAIR_CANDIDATES_DIR / "isaiah-berlin__bis_crop.jpg"),
        "crop_box": None,
    },
    "howard-raiffa": {
        "status": "verified",
        "crop_box": [305, 50, 125, 125],
    },
    "david-dunning": {
        "status": "verified",
        "crop_box": [1150, 290, 660, 680],
    },
    "alex-murrell": {
        "status": "verified",
        "url": "https://events.ipa.co.uk/media/nprkblii/alex-murrell-resized.jpeg?width=500&height=500",
        "source_page": "https://ipa.co.uk/",
        "provider": "institution",
        "note": "IPA UK speaker portrait (uncropped square)",
        "identity_evidence": "Official IPA UK event headshot matching Alex Murrell (Strategy Director at Epoch / alexmurrell.co.uk), uncropped without circular cutout corners.",
        "raw_file": str(REPAIR_CANDIDATES_DIR / "alex-murrell__ipa.jpg"),
        "crop_box": None,
    },
    "ronald-w-dworkin": {
        "status": "verified",
        "url": "https://www.hudson.org/sites/default/files/experts/profile/105/dworkin_ronald2.jpg",
        "source_page": "https://www.hudson.org/experts/105-ronald-w-dworkin",
        "provider": "institution",
        "note": "Hudson Institute full-res official expert headshot",
        "identity_evidence": "Full-resolution 1534x1534 official Hudson Institute profile photo of Ronald W. Dworkin.",
        "raw_file": str(REPAIR_CANDIDATES_DIR / "ronald-dworkin__hudson_orig.jpg"),
        "crop_box": None,
    },
    "chip-huyen": {
        "status": "verified",
        "url": "https://avatars.githubusercontent.com/u/11997567?v=4",
        "source_page": "https://github.com/chiphuyen",
        "provider": "website",
        "note": "Official GitHub profile headshot (linked from huyenchip.com)",
        "identity_evidence": "GitHub profile avatar (github.com/chiphuyen) linked from Chip Huyen's official homepage huyenchip.com.",
        "raw_file": str(REPAIR_CANDIDATES_DIR / "chip-huyen__github.jpg"),
        "crop_box": None,
    },
    "arnold-bennett": {
        "status": "verified",
        "url": "https://commons.wikimedia.org/wiki/Special:FilePath/Picture_of_Arnold_Bennett.jpg?width=800",
        "source_page": "https://commons.wikimedia.org/wiki/File:Picture_of_Arnold_Bennett.jpg",
        "provider": "wikimedia",
        "note": "Wikimedia Commons (The Bookman, c.1911)",
        "identity_evidence": "Sharp archival portrait of English novelist Arnold Bennett published in The Bookman, without blown highlights.",
        "raw_file": str(REPAIR_CANDIDATES_DIR / "arnold-bennett__bookman.jpg"),
        "crop_box": None,
    },
    "matt-mochary": {
        "status": "not_found",
        "reason_if_not_found": "Available Substack image embeds a thick circular podcast border that cannot be cropped cleanly without clipping forehead/chin; no clean uncropped portrait found.",
    },
    "marilyn-paul": {
        "status": "not_found",
        "reason_if_not_found": "Available site portraits are low-resolution (272x272 / ~248px photo width) with blown facial highlights and cutout borders.",
    },
    "polina-pompliano": {
        "status": "not_found",
        "reason_if_not_found": "Only low-resolution upscaled/cropped image found; other site assets are silhouette/cartoon or interview subjects.",
    },
    "guy-debord": {
        "status": "not_found",
        "reason_if_not_found": "No sharp unobstructed photograph available on Wikimedia Commons or open archives (only low-res 241x266 hand-obscured photo or painted portrait).",
    },
    "laura-nash": {
        "status": "not_found",
        "reason_if_not_found": "Only blurry/overexposed YouTube video frame found; no clean official HBS or publisher headshot available.",
    },
}
REPAIRED_DISPLAY_IDS = (
    "sascha-fast",
    "isaiah-berlin",
    "david-dunning",
    "alex-murrell",
    "ronald-w-dworkin",
    "cedric-chin",
    "chip-huyen",
    "arnold-bennett",
)


def _download_fallback(url: str) -> bytes | None:
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "image/*,*/*;q=0.8"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            return resp.read()
    except Exception:
        return None


def _load_author_names() -> dict[str, dict[str, Any]]:
    if not AUTHORS_WEB_PATH.is_file():
        return {}
    doc = json.loads(AUTHORS_WEB_PATH.read_text(encoding="utf-8"))
    return {a["id"]: a for a in (doc.get("authors") or []) if a.get("id")}


def _locate_box(
    raw: bytes,
    crop_box: list[int] | tuple[int, int, int, int] | None,
) -> tuple[tuple[int, int, int, int], str]:
    bgr = load_bgr_bytes(raw)
    if bgr is None:
        raise ValueError("decode_fail")
    h, w = bgr.shape[:2]
    if crop_box is not None:
        if len(crop_box) != 4:
            raise ValueError(f"invalid crop_box length: {crop_box}")
        x, y, fw, fh = (int(v) for v in crop_box)
        if fw < 32 or fh < 32 or x < 0 or y < 0 or x + fw > w or y + fh > h:
            raise ValueError(f"crop_box out of bounds {crop_box} for {w}x{h}")
        return (x, y, fw, fh), "explicit_crop_box"

    faces = face_boxes(bgr, strict=False)
    if not faces:
        raise ValueError(f"no_face in {w}x{h}")
    faces.sort(key=lambda b: b[2] * b[3], reverse=True)
    x, y, fw, fh = faces[0]
    if fw < 90:
        raise ValueError(f"face_too_small fw={fw} in {w}x{h}")
    return (x, y, fw, fh), "haar_ok"


def _render_contact_sheet(
    batch_num: int,
    item_ids: list[str],
    crop_box_ids: set[str],
    out_path: Path,
) -> None:
    cols = 6
    cell_w = 180
    cell_h = 204
    thumb = 164
    pad = 8
    rows_items: list[tuple[str, bool]] = [(bid, True) for bid in BASELINE_IDS]
    # 补齐第一行剩余格为空占位，使新增头像从第二行开始整齐排列
    while len(rows_items) % cols != 0:
        rows_items.append(("", False))
    for aid in item_ids:
        rows_items.append((aid, False))

    n_rows = (len(rows_items) + cols - 1) // cols
    canvas = Image.new("RGB", (cols * cell_w + pad * 2, n_rows * cell_h + pad * 2 + 28), (245, 243, 238))
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.load_default()
    draw.text(
        (pad, 6),
        f"Batch {batch_num:02d} ({len(item_ids)} new avatars) | Row 1: baseline reference",
        fill=(30, 30, 30),
        font=font,
    )

    for idx, (aid, is_base) in enumerate(rows_items):
        if not aid:
            continue
        r = idx // cols
        c = idx % cols
        x0 = pad + c * cell_w + (cell_w - thumb) // 2
        y0 = pad + 28 + r * cell_h
        img_path = OUT_DIR / f"{aid}-ink.png"
        if img_path.is_file():
            with Image.open(img_path) as im:
                tile = im.convert("RGB").resize((thumb, thumb), Image.Resampling.LANCZOS)
            canvas.paste(tile, (x0, y0))
        border_color = (40, 110, 180) if is_base else ((180, 90, 30) if aid in crop_box_ids else (180, 180, 175))
        draw.rectangle([x0 - 1, y0 - 1, x0 + thumb, y0 + thumb], outline=border_color, width=2 if (is_base or aid in crop_box_ids) else 1)
        prefix = "[BASE] " if is_base else ("[CB] " if aid in crop_box_ids else "")
        label = f"{prefix}{aid}"[:26]
        draw.text((x0, y0 + thumb + 4), label, fill=(25, 25, 25), font=font)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format="PNG", optimize=True)


def run(
    *,
    results_dir: Path = DEFAULT_RESULTS_DIR,
    preview_dir: Path = DEFAULT_PREVIEW_DIR,
    manifest_path: Path = MANIFEST_PATH,
) -> dict[str, Any]:
    batch_files = sorted(results_dir.glob("batch-0*-verified.json"))
    if len(batch_files) != 6:
        raise FileNotFoundError(f"Expected 6 batch-0*-verified.json files in {results_dir}, found {len(batch_files)}")

    authors_by_id = _load_author_names()

    overrides_doc: dict[str, Any] = {"version": 2, "note": "", "avatars": {}}
    if OVERRIDES_PATH.is_file():
        overrides_doc = json.loads(OVERRIDES_PATH.read_text(encoding="utf-8"))
    overrides: dict[str, Any] = dict(overrides_doc.get("avatars") or {})

    meta_doc: dict[str, Any] = {"version": 2, "note": "", "avatars": {}}
    if META_PATH.is_file():
        meta_doc = json.loads(META_PATH.read_text(encoding="utf-8"))
    prev_avatars: dict[str, Any] = dict(meta_doc.get("avatars") or {})

    # 显式锁定原有 137 个基线头像（含全部 restored 条目及所有不在本轮 258 批次内的 ok 条目），绝不因重跑覆写或删除
    batch_items_by_num: dict[int, dict[str, Any]] = {}
    all_batch_ids: set[str] = set()
    for bf in batch_files:
        doc = json.loads(bf.read_text(encoding="utf-8"))
        bnum = int(doc["batch"])
        batch_items_by_num[bnum] = doc["items"]
        all_batch_ids.update(doc["items"].keys())

    baseline_protected_ids = {
        aid
        for aid, entry in prev_avatars.items()
        if entry.get("status") == "ok"
        and (
            aid not in all_batch_ids
            or (entry.get("source") or {}).get("provider") == "restored"
        )
    }
    overlap_restored = baseline_protected_ids & all_batch_ids
    if overlap_restored:
        raise RuntimeError(f"Batch items overlap restored baseline avatars: {sorted(overlap_restored)}")

    new_avatars: dict[str, Any] = dict(prev_avatars)
    verified_records: list[dict[str, Any]] = []
    not_found_records: list[dict[str, Any]] = []
    crop_box_ids: set[str] = set()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    preview_dir.mkdir(parents=True, exist_ok=True)

    for bnum, items in sorted(batch_items_by_num.items()):
        batch_ok_ids: list[str] = []
        for aid, raw_item in items.items():
            item = dict(raw_item)
            if aid in REPAIR_OVERRIDES:
                item.update(REPAIR_OVERRIDES[aid])
            author_info = authors_by_id.get(aid) or {}
            prev_entry = prev_avatars.get(aid) or {}
            name = author_info.get("name") or prev_entry.get("name")
            name_en = author_info.get("name_en") or prev_entry.get("name_en")

            if item.get("status") != "verified":
                reason = item.get("reason_if_not_found") or "无合格单人人脸肖像"
                if aid not in baseline_protected_ids:
                    (OUT_DIR / f"{aid}-ink.png").unlink(missing_ok=True)
                    overrides.pop(aid, None)
                new_avatars[aid] = {
                    "status": "not_found",
                    "name": name,
                    "name_en": name_en,
                    "path": None,
                    "source": None,
                    "note": "无合格单人人脸肖像；界面回退字标印记",
                    "reason": reason,
                }
                not_found_records.append({"id": aid, "batch": bnum, "reason": reason})
                continue

            raw_file = Path(item["raw_file"]) if item.get("raw_file") else None
            raw = raw_file.read_bytes() if (raw_file and raw_file.is_file()) else None
            if raw is None and item.get("url"):
                raw = _download_fallback(item["url"])
            if not raw:
                raise RuntimeError(f"Missing image bytes for verified author {aid}")

            crop_box = item.get("crop_box")
            box, face_check = _locate_box(raw, crop_box)
            if crop_box is not None:
                crop_box_ids.add(aid)

            cropped = crop_to_face_square(raw, box, 512)
            if not cropped:
                raise RuntimeError(f"crop_to_face_square failed for {aid}")
            inked = soft_ink_png(cropped)
            if not inked:
                raise RuntimeError(f"soft_ink_png failed for {aid}")

            with Image.open(BytesIO(inked)) as out_im:
                if out_im.size != (512, 512) or out_im.mode != "L":
                    raise RuntimeError(f"Invalid output image for {aid}: {out_im.size} {out_im.mode}")
            if len(inked) < 8000:
                raise RuntimeError(f"Output PNG too small ({len(inked)} bytes) for {aid}")

            dest = OUT_DIR / f"{aid}-ink.png"
            dest.write_bytes(inked)
            sha256 = hashlib.sha256(inked).hexdigest()

            ov_entry: dict[str, Any] = {
                "url": item["url"],
                "note": item.get("note") or item.get("provider") or "verified portrait",
                "source_page": item.get("source_page"),
                "provider": item.get("provider"),
                "identity_evidence": item.get("identity_evidence"),
            }
            if crop_box is not None:
                ov_entry["crop_box"] = [int(v) for v in crop_box]
            overrides[aid] = ov_entry

            src_meta: dict[str, Any] = {
                "provider": item.get("provider") or "override",
                "url": item["url"],
                "source_page": item.get("source_page"),
                "note": ov_entry["note"],
                "identity_evidence": item.get("identity_evidence"),
                "thumb_url": item["url"],
                "face_check": face_check,
            }
            if crop_box is not None:
                src_meta["crop_box"] = [int(v) for v in crop_box]

            new_avatars[aid] = {
                "status": "ok",
                "name": name,
                "name_en": name_en,
                "path": f"/avatars/{aid}-ink.png",
                "source": src_meta,
            }
            batch_ok_ids.append(aid)
            verified_records.append(
                {
                    "id": aid,
                    "batch": bnum,
                    "url": item["url"],
                    "source_page": item.get("source_page"),
                    "provider": item.get("provider"),
                    "identity_evidence": item.get("identity_evidence"),
                    "note": ov_entry["note"],
                    "crop_box": ov_entry.get("crop_box"),
                    "output_path": f"/avatars/{aid}-ink.png",
                    "sha256": sha256,
                    "bytes": len(inked),
                }
            )

        _render_contact_sheet(
            bnum,
            batch_ok_ids,
            crop_box_ids,
            preview_dir / f"contact-{bnum:02d}.png",
        )

    _render_contact_sheet(
        0,
        list(REPAIRED_DISPLAY_IDS),
        crop_box_ids,
        preview_dir / "repair-contact.png",
    )

    # 清除历史残余 error 条目（确保零 error）
    for aid, entry in list(new_avatars.items()):
        if entry.get("status") == "error":
            author_info = authors_by_id.get(aid) or {}
            new_avatars[aid] = {
                "status": "not_found",
                "name": author_info.get("name") or entry.get("name"),
                "name_en": author_info.get("name_en") or entry.get("name_en"),
                "path": None,
                "source": None,
                "note": "无合格单人人脸肖像；界面回退字标印记",
            }

    # 全目录校验：仅 *-ink.png、全部 512x512 mode=L >= 8000 bytes、SHA-256 零重复
    non_ink = [p.name for p in OUT_DIR.iterdir() if not p.name.endswith("-ink.png")]
    if non_ink:
        raise RuntimeError(f"Non-ink files found in {OUT_DIR}: {non_ink}")

    sha_map: dict[str, list[str]] = {}
    for p in sorted(OUT_DIR.glob("*-ink.png")):
        raw_png = p.read_bytes()
        if len(raw_png) < 8000:
            raise RuntimeError(f"Avatar file too small: {p.name} ({len(raw_png)} bytes)")
        with Image.open(BytesIO(raw_png)) as im:
            if im.size != (512, 512) or im.mode != "L":
                raise RuntimeError(f"Avatar invalid format: {p.name} {im.size} {im.mode}")
        h = hashlib.sha256(raw_png).hexdigest()
        sha_map.setdefault(h, []).append(p.name)

    dups = {h: names for h, names in sha_map.items() if len(names) > 1}
    if dups:
        raise RuntimeError(f"Duplicate avatar SHA-256 hashes detected: {dups}")

    overrides_doc["version"] = 2
    overrides_doc["avatars"] = overrides
    OVERRIDES_PATH.write_text(json.dumps(overrides_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    meta_doc["version"] = 2
    meta_doc["updated"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
    meta_doc["avatars"] = new_avatars
    META_PATH.write_text(json.dumps(meta_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    manifest_doc = {
        "version": 1,
        "generated_at": meta_doc["updated"],
        "summary": {
            "total_processed": len(verified_records) + len(not_found_records),
            "verified": len(verified_records),
            "not_found": len(not_found_records),
            "disk_ink_total": len(list(OUT_DIR.glob("*-ink.png"))),
            "avatars_json_ok_total": sum(1 for v in new_avatars.values() if v.get("status") == "ok"),
            "avatars_json_error_total": sum(1 for v in new_avatars.values() if v.get("status") == "error"),
            "unique_sha256_count": len(sha_map),
        },
        "verified": verified_records,
        "not_found": not_found_records,
    }
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.write_text(json.dumps(manifest_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    return manifest_doc["summary"]


def main() -> None:
    parser = argparse.ArgumentParser(description="增量集成经核实的委员头像")
    parser.add_argument("--results-dir", type=Path, default=DEFAULT_RESULTS_DIR)
    parser.add_argument("--preview-dir", type=Path, default=DEFAULT_PREVIEW_DIR)
    parser.add_argument("--manifest-out", type=Path, default=MANIFEST_PATH)
    args = parser.parse_args()
    summary = run(results_dir=args.results_dir, preview_dir=args.preview_dir, manifest_path=args.manifest_out)
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
