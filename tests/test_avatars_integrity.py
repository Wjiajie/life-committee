"""头像视觉处理管线、溯源元数据与站内资产验收测试。"""

from __future__ import annotations

import hashlib
import json
from io import BytesIO
from pathlib import Path

import pytest
from PIL import Image, ImageDraw

from lifeboard.scripts import portrait_quality

ROOT = Path(__file__).resolve().parents[1]
CURATED_DIR = ROOT / "data" / "curated" / "lifeboard"
PUBLIC_DIR = ROOT / "lifeboard" / "web" / "public"
AVATARS_DIR = PUBLIC_DIR / "avatars"
AUTHORS_JSON = PUBLIC_DIR / "data" / "authors.json"


def _make_transparent_png(mode: str = "RGBA", size: int = 512) -> bytes:
    """构造透明底（alpha=0，RGB=0）中央不透明灰/肤色椭圆肖像 PNG。"""
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(im)
    margin_x = int(size * 0.29)
    margin_top = int(size * 0.21)
    margin_bottom = int(size * 0.77)
    draw.ellipse(
        (margin_x, margin_top, size - margin_x, margin_bottom),
        fill=(180, 140, 120, 255),
    )
    if mode == "RGBA":
        target = im
    elif mode == "LA":
        target = im.convert("LA")
    elif mode == "P":
        target = im.quantize(colors=16)
    else:
        raise ValueError(f"unsupported test mode: {mode}")

    buf = BytesIO()
    target.save(buf, format="PNG")
    return buf.getvalue()


@pytest.mark.parametrize("mode", ["RGBA", "LA", "P"])
def test_transparent_png_composited_to_white_and_soft_ink_preserves_light_bg(mode: str) -> None:
    """透明 PNG 必须先合成到浅白底色，防止透明区域在 load_bgr_bytes / soft_ink_png 中变黑。"""
    size = 512
    raw = _make_transparent_png(mode=mode, size=size)

    bgr = portrait_quality.load_bgr_bytes(raw)
    assert bgr is not None
    assert bgr.shape == (size, size, 3)

    # 透明四角应合成为接近纯白 (>= 250)，而非透明通道被丢弃后变黑 (0)
    for r, c in [(0, 0), (0, size - 1), (size - 1, 0), (size - 1, size - 1)]:
        px = bgr[r, c]
        assert all(int(ch) >= 250 for ch in px), f"{mode} corner ({r}, {c}) expected white >=250, got {px.tolist()}"

    # 中央不透明主体应被保留（非纯白）
    center_px = bgr[size // 2, size // 2]
    assert any(int(ch) < 220 for ch in center_px), f"{mode} center foreground unexpectedly washed out: {center_px.tolist()}"

    # 经 crop_to_face_square + soft_ink_png 后，浅色纸底边框像素仍应保持明亮 (>= 235)
    cropped = portrait_quality.crop_to_face_square(raw, (180, 140, 152, 180), out_size=512)
    assert cropped is not None
    ink = portrait_quality.soft_ink_png(cropped)
    _assert_ink_light_borders(ink, label=f"{mode} cropped")


def _assert_ink_light_borders(ink: bytes | None, *, label: str) -> None:
    assert ink is not None, f"{label}: soft_ink_png returned None"
    with Image.open(BytesIO(ink)) as ink_im:
        assert ink_im.size == (512, 512)
        assert ink_im.mode == "L"
        for x, y in [(8, 8), (503, 8), (8, 503), (503, 503)]:
            luma = ink_im.getpixel((x, y))
            assert isinstance(luma, int) and luma >= 235, (
                f"{label} soft_ink_png border pixel ({x}, {y}) expected >=235, got {luma}"
            )


@pytest.mark.parametrize("mode", ["RGBA", "LA", "P"])
def test_soft_ink_png_direct_transparent_input_preserves_light_bg(mode: str) -> None:
    """直接向 soft_ink_png 传入透明 PNG（角像素 0,0,0,0）也必须合成为浅白底而非黑角。"""
    raw = _make_transparent_png(mode=mode, size=512)
    ink = portrait_quality.soft_ink_png(raw)
    _assert_ink_light_borders(ink, label=f"{mode} direct")


@pytest.mark.parametrize(
    ("label", "payload"),
    [
        ("empty", b""),
        ("garbage", b"not-a-valid-image-payload"),
        ("truncated_png", _make_transparent_png(mode="RGBA", size=64)[:48]),
    ],
)
def test_soft_ink_png_rejects_empty_and_corrupt_bytes_without_crashing(label: str, payload: bytes) -> None:
    """soft_ink_png 遇到空字节或截断/损坏 PNG 时应安全返回 None，不得抛异常。"""
    assert portrait_quality.soft_ink_png(payload) is None, f"{label} should return None"


@pytest.mark.parametrize(
    ("label", "payload"),
    [
        (
            "svg",
            (
                b'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">'
                + b'<rect width="512" height="512" fill="#fff"/>'
                + (b"<!-- padding -->" * 180)
                + b"</svg>"
            ),
        ),
        (
            "html",
            (
                b"<!DOCTYPE html><html><head><title>404</title></head><body>"
                + (b"<p>Not Found</p>" * 180)
                + b"</body></html>"
            ),
        ),
        (
            "xml_svg",
            (
                b'<?xml version="1.0" encoding="UTF-8"?>'
                b'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
                + (b'<circle cx="50" cy="50" r="40"/>' * 90)
                + b"</svg>"
            ),
        ),
        ("short_svg", b'<svg xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="5"/></svg>'),
    ],
)
def test_non_raster_payloads_rejected_cleanly(label: str, payload: bytes) -> None:
    """SVG/HTML/XML 等非栅格响应字节必须被清晰拒收，不进入图像处理。"""
    assert portrait_quality.load_bgr_bytes(payload) is None, f"{label} should be rejected by load_bgr_bytes"
    ok, reason, box = portrait_quality.is_portrait_bytes(payload)
    assert ok is False, f"{label} should fail is_portrait_bytes"
    assert isinstance(reason, str) and reason
    assert box is None
    if len(payload) >= 2500:
        assert reason != "too_small_bytes", f"{label} should fail format validation rather than byte length"


def test_public_avatars_dir_only_contains_valid_unique_ink_pngs() -> None:
    """public/avatars/ 仅允许存在唯一、512x512、灰度 L、>=8000B 的 *-ink.png。"""
    assert AVATARS_DIR.is_dir()
    entries = sorted(AVATARS_DIR.iterdir(), key=lambda p: p.name)
    assert entries, "public/avatars/ must not be empty"

    non_ink = [p.name for p in entries if not (p.is_file() and p.name.endswith("-ink.png"))]
    assert non_ink == [], f"unexpected non-*-ink.png files in public/avatars/: {non_ink}"

    bad_assets: list[str] = []
    by_sha256: dict[str, list[str]] = {}
    for path in entries:
        data = path.read_bytes()
        if len(data) < 8000:
            bad_assets.append(f"{path.name}: size={len(data)} < 8000")
            continue
        try:
            with Image.open(BytesIO(data)) as im:
                im.load()
                if im.size != (512, 512) or im.mode != "L":
                    bad_assets.append(f"{path.name}: size={im.size}, mode={im.mode}")
        except Exception as exc:  # noqa: BLE001
            bad_assets.append(f"{path.name}: unreadable ({exc})")
            continue

        digest = hashlib.sha256(data).hexdigest()
        by_sha256.setdefault(digest, []).append(path.name)

    assert bad_assets == [], f"invalid avatar PNGs: {bad_assets}"
    duplicates = {digest: names for digest, names in by_sha256.items() if len(names) > 1}
    assert duplicates == {}, f"duplicate avatar SHA-256 hashes detected: {duplicates}"


def test_avatars_metadata_zero_errors_and_existing_files() -> None:
    """avatars.json 不得存在 status=='error'，且所有 status=='ok' 均有对应 *-ink.png 文件。"""
    avatars_doc = json.loads((CURATED_DIR / "avatars.json").read_text(encoding="utf-8"))
    avatars = avatars_doc.get("avatars") or {}
    assert isinstance(avatars, dict) and avatars

    error_ids = [aid for aid, entry in avatars.items() if entry.get("status") == "error"]
    assert error_ids == [], f"avatars.json contains error entries: {error_ids}"

    missing_ok: list[str] = []
    for aid, entry in avatars.items():
        if entry.get("status") != "ok":
            continue
        expected_rel = f"/avatars/{aid}-ink.png"
        rel_path = entry.get("path")
        if rel_path != expected_rel:
            missing_ok.append(f"{aid}: unexpected path {rel_path!r} != {expected_rel!r}")
            continue
        if not (PUBLIC_DIR / rel_path.lstrip("/")).is_file():
            missing_ok.append(f"{aid}: missing file for {rel_path}")
    assert missing_ok == [], f"broken ok entries in avatars.json: {missing_ok}"


def test_avatar_overrides_retain_url_and_note() -> None:
    """avatar_overrides.json 每条覆盖记录均须保留非空 url 与 note。"""
    overrides_doc = json.loads((CURATED_DIR / "avatar_overrides.json").read_text(encoding="utf-8"))
    overrides = overrides_doc.get("avatars") or {}
    assert isinstance(overrides, dict) and overrides

    invalid: list[str] = []
    for aid, entry in overrides.items():
        url = entry.get("url")
        note = entry.get("note")
        if not isinstance(url, str) or not url.startswith(("http://", "https://")):
            invalid.append(f"{aid}: invalid url={url!r}")
        if not isinstance(note, str) or not note.strip():
            invalid.append(f"{aid}: missing/empty note={note!r}")
    assert invalid == [], f"invalid avatar_overrides.json entries: {invalid}"


def test_exported_authors_avatar_links_and_non_person_null() -> None:
    """authors.json 中非空 avatar 须存在对应 *-ink.png，非人物作者保持 avatar is None。"""
    authors_doc = json.loads(AUTHORS_JSON.read_text(encoding="utf-8"))
    authors = authors_doc.get("authors") or []
    assert isinstance(authors, list) and authors

    issues: list[str] = []
    for author in authors:
        aid = author["id"]
        kind = author.get("kind")
        avatar = author.get("avatar")
        if kind != "person":
            if avatar is not None:
                issues.append(f"{aid} (kind={kind}): expected avatar=None, got {avatar!r}")
            continue
        if avatar is not None:
            expected = f"/avatars/{aid}-ink.png"
            if avatar != expected:
                issues.append(f"{aid}: avatar {avatar!r} != {expected!r}")
            elif not (PUBLIC_DIR / avatar.lstrip("/")).is_file():
                issues.append(f"{aid}: missing avatar file {avatar}")
    assert issues == [], f"authors.json avatar integrity errors: {issues}"
