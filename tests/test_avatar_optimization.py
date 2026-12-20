"""头像多尺寸 WebP 派生物生成脚本与站内资产覆盖度测试。"""

from __future__ import annotations

from pathlib import Path

from PIL import Image

from lifeboard.scripts import optimize_avatars

ROOT = Path(__file__).resolve().parents[1]
AVATARS_DIR = ROOT / "lifeboard" / "web" / "public" / "avatars"
AVATARS_OPT_DIR = ROOT / "lifeboard" / "web" / "public" / "avatars-opt"


def test_build_avatar_derivatives_incremental_and_cleanup(tmp_path: Path) -> None:
    src_dir = tmp_path / "avatars"
    out_dir = tmp_path / "avatars-opt"
    src_dir.mkdir()

    sample = Image.new("L", (512, 512), color=180)
    sample.save(src_dir / "alice-ink.png", format="PNG")
    # 放入非 *-ink.png 文件应被安全忽略
    sample.save(src_dir / "ignore-me.png", format="PNG")

    first = optimize_avatars.build_avatar_derivatives(src_dir, out_dir)
    assert first["sources"] == 1
    assert first["generated"] == 2
    assert first["skipped"] == 0
    assert first["removed"] == 0

    with Image.open(out_dir / "alice-128.webp") as im128:
        assert im128.size == (128, 128)
    with Image.open(out_dir / "alice-384.webp") as im384:
        assert im384.size == (384, 384)

    # 增量二次运行应全部跳过
    second = optimize_avatars.build_avatar_derivatives(src_dir, out_dir)
    assert second["generated"] == 0
    assert second["skipped"] == 2

    # 删除源图后再次运行应清理孤立 WebP
    (src_dir / "alice-ink.png").unlink()
    third = optimize_avatars.build_avatar_derivatives(src_dir, out_dir)
    assert third["sources"] == 0
    assert third["removed"] == 2
    assert list(out_dir.iterdir()) == []


def test_public_avatars_opt_covers_all_ink_pngs_with_real_savings() -> None:
    """public/avatars-opt/ 必须 100% 覆盖 public/avatars/*-ink.png，无残留孤文件，且总体积显著低于 PNG。"""
    assert AVATARS_DIR.is_dir()
    assert AVATARS_OPT_DIR.is_dir()

    src_pngs = sorted(AVATARS_DIR.glob("*-ink.png"))
    assert src_pngs, "public/avatars/ must contain *-ink.png files"

    expected_names: set[str] = set()
    png_bytes = 0
    webp_bytes = 0
    issues: list[str] = []

    for png in src_pngs:
        slug = optimize_avatars.slug_from_ink_name(png.name)
        assert slug is not None
        png_bytes += png.stat().st_size
        for size, _ in optimize_avatars.VARIANTS:
            wname = f"{slug}-{size}.webp"
            expected_names.add(wname)
            wpath = AVATARS_OPT_DIR / wname
            if not wpath.is_file() or wpath.stat().st_size == 0:
                issues.append(f"missing/empty {wname}")
                continue
            webp_bytes += wpath.stat().st_size

    actual_names = {p.name for p in AVATARS_OPT_DIR.iterdir() if p.is_file()}
    orphans = sorted(actual_names - expected_names)
    assert issues == [], f"missing WebP derivatives: {issues[:10]}"
    assert orphans == [], f"unexpected orphan WebP files: {orphans[:10]}"
    assert webp_bytes < png_bytes * 0.25, (
        f"WebP total ({webp_bytes} B) should be < 25% of PNG total ({png_bytes} B)"
    )
