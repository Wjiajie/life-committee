"""头像质量：是否像「单人正面/半身肖像」。"""

from __future__ import annotations

from io import BytesIO
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

_CASCADE = None
_CASCADE_ALT2 = None
_RASTER_FORMATS = frozenset({"PNG", "JPEG", "WEBP", "GIF", "BMP", "TIFF"})
_NON_RASTER_PREFIXES = (b"<svg", b"<!doctype", b"<html", b"<?xml", b"<head", b"<body")


def _cascade():
    global _CASCADE
    if _CASCADE is None:
        path = cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
        _CASCADE = cv2.CascadeClassifier(path)
    return _CASCADE


def _cascade_alt2():
    global _CASCADE_ALT2
    if _CASCADE_ALT2 is None:
        path = cv2.data.haarcascades + "haarcascade_frontalface_alt2.xml"
        _CASCADE_ALT2 = cv2.CascadeClassifier(path)
    return _CASCADE_ALT2


def load_rgb_image(raw: bytes) -> Image.Image | None:
    """校验非伪装栅格图像字节，应用 EXIF 方向并将透明底合成为纯白 RGB。"""
    if not raw or len(raw) < 16:
        return None
    head = raw.lstrip(b"\xef\xbb\xbf \t\r\n")[:256].lower()
    if any(head.startswith(p) for p in _NON_RASTER_PREFIXES) or b"<svg" in head:
        return None
    try:
        with Image.open(BytesIO(raw)) as im:
            if (im.format or "").upper() not in _RASTER_FORMATS:
                return None
            im.load()
            im = ImageOps.exif_transpose(im)
            has_alpha = im.mode in {"RGBA", "LA", "PA"} or (
                im.mode == "P" and "transparency" in im.info
            )
            if has_alpha:
                rgba = im.convert("RGBA")
                bg = Image.new("RGB", rgba.size, (255, 255, 255))
                bg.paste(rgba, mask=rgba.getchannel("A"))
                return bg
            return im.convert("RGB")
    except Exception:
        return None


def load_bgr_bytes(raw: bytes):
    rgb = load_rgb_image(raw)
    if rgb is None:
        return None
    return cv2.cvtColor(np.array(rgb), cv2.COLOR_RGB2BGR)


def face_boxes(bgr, *, strict: bool = False) -> list[tuple[int, int, int, int]]:
    if bgr is None:
        return []
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    gray = cv2.equalizeHist(gray)
    faces = _cascade().detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=7 if strict else 5,
        minSize=(72, 72) if strict else (48, 48),
    )
    if len(faces) == 0:
        # 回退 alt2 检测器以覆盖三分之四侧脸与软光肖像
        faces = _cascade_alt2().detectMultiScale(
            gray,
            scaleFactor=1.08,
            minNeighbors=6 if strict else 4,
            minSize=(64, 64) if strict else (44, 44),
        )
    return [(int(x), int(y), int(w), int(h)) for x, y, w, h in faces]


def is_portrait_bytes(
    raw: bytes, *, strict: bool = False
) -> tuple[bool, str, tuple[int, int, int, int] | None]:
    """返回 (是否合格, 原因, 最大人脸框)。"""
    if not raw or len(raw) < 2500:
        return False, "too_small_bytes", None
    bgr = load_bgr_bytes(raw)
    if bgr is None:
        return False, "decode_fail", None
    h, w = bgr.shape[:2]
    if min(h, w) < 80:
        return False, "too_small_dim", None
    if max(h, w) / min(h, w) > 2.4:
        return False, "bad_aspect", None
    faces = face_boxes(bgr, strict=strict)
    if not faces:
        return False, "no_face", None
    faces.sort(key=lambda f: f[2] * f[3], reverse=True)
    x, y, fw, fh = faces[0]
    area_ratio = (fw * fh) / float(h * w)
    min_area = 0.05 if strict else 0.03
    if area_ratio < min_area and (strict or fw < 90):
        return False, "face_too_small", None
    # 脸应大致居中（非严格来源允许三分法偏构图），排除边角误检
    cx, cy = x + fw / 2, y + fh / 2
    tol_x = 0.30 if strict else 0.38
    tol_y = 0.34 if strict else 0.38
    if abs(cx - w / 2) > w * tol_x or abs(cy - h / 2) > h * tol_y:
        return False, "face_off_center", None
    if len(faces) >= 3:
        return False, "crowd", None
    # 双眼二次校验，降低 Logo / 抽象图案的 Haar 误检
    if strict:
        eye = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_eye.xml")
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        roi = gray[y : y + fh, x : x + fw]
        eyes = list(eye.detectMultiScale(roi, 1.05, 3, minSize=(10, 10)))
        if len(eyes) < 1:
            return False, "no_eyes", None
    return True, "ok", (x, y, fw, fh)


def crop_to_face_square(raw: bytes, box: tuple[int, int, int, int], out_size: int = 512) -> bytes | None:
    bgr = load_bgr_bytes(raw)
    if bgr is None:
        return None
    h, w = bgr.shape[:2]
    x, y, fw, fh = box
    cx, cy = x + fw / 2, y + fh / 2
    side = max(fw, fh) * 2.2
    side = max(side, min(min(h, w) * 0.55, 360.0))
    side = min(side, float(min(h, w)))
    left = int(max(0, min(w - side, cx - side / 2)))
    top = int(max(0, min(h - side, cy - side / 2 - fh * 0.15)))
    side_i = int(side)
    crop = bgr[top : top + side_i, left : left + side_i]
    if crop.size == 0:
        return None
    crop = cv2.resize(crop, (out_size, out_size), interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".png", crop)
    if not ok:
        return None
    return buf.tobytes()


def soft_ink_png(raw_square_png: bytes) -> bytes | None:
    """保留辨识度的轻墨色处理。"""
    im = load_rgb_image(raw_square_png)
    if im is None:
        return None
    g_im = ImageOps.grayscale(im)
    g_im = ImageOps.autocontrast(g_im, cutoff=1)
    g_im = ImageEnhance.Contrast(g_im).enhance(1.18)
    g_im = ImageEnhance.Sharpness(g_im).enhance(1.15)
    edges = g_im.filter(ImageFilter.FIND_EDGES)
    edges = ImageOps.invert(edges)
    edges = ImageEnhance.Contrast(edges).enhance(1.25)
    mixed = Image.blend(g_im.convert("L"), edges.convert("L"), 0.22)
    mixed = ImageEnhance.Brightness(mixed).enhance(1.06)
    out = BytesIO()
    mixed.convert("L").save(out, format="PNG", optimize=True)
    return out.getvalue()
