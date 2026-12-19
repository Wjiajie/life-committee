"""审计头像：过小、疑似非人脸、错误同图、website 来源等。"""

from __future__ import annotations

import json
from collections import Counter, defaultdict
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
META = ROOT / "data" / "curated" / "lifeboard" / "avatars.json"
OUT = ROOT / "lifeboard" / "web" / "public" / "avatars"


def main() -> None:
    meta = json.loads(META.read_text(encoding="utf-8"))
    avs = meta.get("avatars") or {}
    authors = {
        a["id"]: a
        for a in json.loads((ROOT / "data/catalog/authors.json").read_text(encoding="utf-8"))
    }
    top_ids = [
        a["id"]
        for a in sorted(
            [x for x in authors.values() if (x.get("kind") or "person") == "person"],
            key=lambda x: -(x.get("article_count") or 0),
        )[:50]
    ]

    by_size: dict[int, list[str]] = defaultdict(list)
    bad: list[dict] = []
    for aid, entry in avs.items():
        if entry.get("status") != "ok" or not entry.get("path"):
            continue
        path = ROOT / "lifeboard/web/public" / str(entry["path"]).lstrip("/")
        if not path.exists():
            bad.append({"id": aid, "reason": "missing_file"})
            continue
        size = path.stat().st_size
        by_size[size].append(aid)
        try:
            im = Image.open(path)
            w, h = im.size
            # 过小或几乎空白
            if size < 8000 or min(w, h) < 64:
                bad.append({"id": aid, "reason": f"too_small bytes={size} {w}x{h}", "provider": (entry.get("source") or {}).get("provider")})
                continue
            # 极端扁长（横幅/logo）
            if max(w, h) / max(min(w, h), 1) > 1.35 and not entry.get("ink"):
                bad.append({"id": aid, "reason": f"not_square {w}x{h}"})
        except Exception as exc:  # noqa: BLE001
            bad.append({"id": aid, "reason": f"open_fail {exc}"})

    dup_groups = {k: v for k, v in by_size.items() if len(v) >= 2 and k > 5000}
    print("ok_total", sum(1 for v in avs.values() if v.get("status") == "ok"))
    print("provider", Counter((v.get("source") or {}).get("provider") for v in avs.values() if v.get("status") == "ok"))
    print("bad_count", len(bad))
    print("dup_size_groups", len(dup_groups))
    for sz, ids in sorted(dup_groups.items(), key=lambda x: -len(x[1]))[:15]:
        print(f"  same_bytes={sz} n={len(ids)}", ids[:8])
    print("--- top50 issues ---")
    for aid in top_ids:
        e = avs.get(aid) or {}
        src = e.get("source") or {}
        reasons = [b["reason"] for b in bad if b["id"] == aid]
        print(
            f"{aid:30} status={e.get('status')} provider={src.get('provider')} "
            f"title={(src.get('title') or '')[:40]!r} bad={reasons or '-'}"
        )
    report = {
        "bad": bad,
        "duplicate_byte_groups": {str(k): v for k, v in dup_groups.items()},
        "top50": [
            {
                "id": aid,
                "status": (avs.get(aid) or {}).get("status"),
                "provider": ((avs.get(aid) or {}).get("source") or {}).get("provider"),
                "title": ((avs.get(aid) or {}).get("source") or {}).get("title"),
                "path": (avs.get(aid) or {}).get("path"),
            }
            for aid in top_ids
        ],
    }
    out = ROOT / "docs/runs/life-board-site/reports/avatar-audit.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("wrote", out)


if __name__ == "__main__":
    main()
