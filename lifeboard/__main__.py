"""CLI: python -m lifeboard export | check | fetch-avatars | inkify-avatars | rebuild-avatars | optimize-avatars"""

from __future__ import annotations

import argparse
import json
import sys


def main() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(prog="lifeboard", description="人生董事会数据导出与校验")
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("export", help="写出静态网站与 Skill 所需的 JSON")
    sub.add_parser("check", help="校验委员档案、文章标注、审计记录与导出合规性")
    fetch_p = sub.add_parser("fetch-avatars", help="从维基百科/个人站拉取委员头像")
    fetch_p.add_argument("--limit", type=int, default=None)
    fetch_p.add_argument("--force", action="store_true")
    fetch_p.add_argument("--workers", type=int, default=6)
    sub.add_parser("inkify-avatars", help="将头像转为墨色速写位图并写回 meta")
    rebuild_p = sub.add_parser("rebuild-avatars", help="重建：维基肖像+人脸检测+轻墨色")
    rebuild_p.add_argument("--limit", type=int, default=None)
    rebuild_p.add_argument("--workers", type=int, default=6)
    rebuild_p.add_argument("--no-clear", action="store_true")
    rebuild_p.add_argument("--missing-only", action="store_true")
    opt_p = sub.add_parser("optimize-avatars", help="增量生成头像 128w/384w WebP 派生物")
    opt_p.add_argument("--force", action="store_true")

    args = parser.parse_args()
    if args.command == "export":
        from lifeboard.adapters.export import export_all

        stats = export_all()
        print(json.dumps(stats, ensure_ascii=False, indent=2))
        return
    if args.command == "check":
        from lifeboard.adapters.export import check_all

        report = check_all()
        print(json.dumps(report, ensure_ascii=False, indent=2))
        if not report.get("ok"):
            sys.exit(1)
        return
    if args.command == "fetch-avatars":
        from lifeboard.scripts.fetch_avatars import run

        stats = run(limit=args.limit, force=args.force, workers=args.workers)
        print(json.dumps(stats, ensure_ascii=False, indent=2))
        return
    if args.command == "inkify-avatars":
        from lifeboard.scripts.inkify_avatars import run

        stats = run()
        print(json.dumps(stats, ensure_ascii=False, indent=2))
        return
    if args.command == "rebuild-avatars":
        from lifeboard.scripts.rebuild_avatars import run

        stats = run(
            limit=args.limit,
            workers=args.workers,
            clear=not args.no_clear and not args.missing_only,
            missing_only=args.missing_only,
        )
        print(json.dumps(stats, ensure_ascii=False, indent=2))
        return
    if args.command == "optimize-avatars":
        from lifeboard.scripts.optimize_avatars import build_avatar_derivatives

        stats = build_avatar_derivatives(force=args.force)
        print(json.dumps(stats, ensure_ascii=False, indent=2))
        return

    parser.print_help()
    sys.exit(1)


if __name__ == "__main__":
    main()
