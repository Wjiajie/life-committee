"""从 public/avatars/*-ink.png 生成多尺寸 WebP 派生物至 public/avatars-opt/。

保持 public/avatars/*-ink.png 原始资产完全不变（兼容既有完整度测试与老浏览器回退），
为小尺寸头像（circle/square）提供 128px WebP，为展板肖像（plate）提供 384px WebP。
"""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC_DIR = ROOT / "lifeboard" / "web" / "public" / "avatars"
OUT_DIR = ROOT / "lifeboard" / "web" / "public" / "avatars-opt"

VARIANTS: tuple[tuple[int, int], ...] = (
    (128, 80),
    (384, 82),
)


def slug_from_ink_name(filename: str) -> str | None:
    if not filename.endswith("-ink.png"):
        return None
    slug = filename[: -len("-ink.png")]
    return slug or None


def build_avatar_derivatives(
    src_dir: Path = SRC_DIR,
    out_dir: Path = OUT_DIR,
    *,
    force: bool = False,
) -> dict[str, int]:
    """增量同步生成 128w 与 384w WebP，并清理已不存在源图的残留派生物。"""
    if not src_dir.is_dir():
        raise FileNotFoundError(f"Avatar source directory not found: {src_dir}")

    out_dir.mkdir(parents=True, exist_ok=True)
    expected_outputs: set[str] = set()
    generated = 0
    skipped = 0
    total_src_bytes = 0
    total_out_bytes = 0

    for src_path in sorted(src_dir.glob("*-ink.png")):
        slug = slug_from_ink_name(src_path.name)
        if not slug:
            continue
        src_stat = src_path.stat()
        total_src_bytes += src_stat.st_size

        targets: list[tuple[int, int, Path]] = []
        for size, quality in VARIANTS:
            out_name = f"{slug}-{size}.webp"
            expected_outputs.add(out_name)
            out_path = out_dir / out_name
            if (
                not force
                and out_path.is_file()
                and out_path.stat().st_size > 0
                and out_path.stat().st_mtime >= src_stat.st_mtime
            ):
                skipped += 1
                total_out_bytes += out_path.stat().st_size
                continue
            targets.append((size, quality, out_path))

        if not targets:
            continue

        with Image.open(src_path) as im:
            im.load()
            base = im if im.mode in ("L", "RGB") else im.convert("L")
            for size, quality, out_path in targets:
                resized = (
                    base
                    if base.size == (size, size)
                    else base.resize((size, size), Image.Resampling.LANCZOS)
                )
                resized.save(out_path, format="WEBP", quality=quality, method=6)
                generated += 1
                total_out_bytes += out_path.stat().st_size

    removed = 0
    for existing in list(out_dir.iterdir()):
        if existing.is_file() and existing.name not in expected_outputs:
            existing.unlink()
            removed += 1

    return {
        "sources": len(expected_outputs) // len(VARIANTS),
        "generated": generated,
        "skipped": skipped,
        "removed": removed,
        "src_bytes": total_src_bytes,
        "out_bytes": total_out_bytes,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="生成头像多尺寸 WebP 派生物")
    parser.add_argument("--force", action="store_true", help="强制全量重新生成")
    args = parser.parse_args()

    stats = build_avatar_derivatives(force=args.force)
    print(
        f"[optimize_avatars] sources={stats['sources']} generated={stats['generated']} "
        f"skipped={stats['skipped']} removed={stats['removed']} "
        f"png={stats['src_bytes'] / 1024 / 1024:.2f}MB -> webp_total={stats['out_bytes'] / 1024 / 1024:.2f}MB"
    )


if __name__ == "__main__":
    main()
