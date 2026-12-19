"""Gate 2 Challenger 边界回归测试：验证 lookup.py 在独立隔离边界输入下的行为。"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOOKUP_SCRIPT = ROOT / "skills" / "life-committee" / "scripts" / "lookup.py"


def _run_lookup(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(LOOKUP_SCRIPT), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
    )


def test_lookup_sort_latest_without_filters_returns_latest_json() -> None:
    """仅传 --sort latest --limit 5 --format json 时应返回最新日期倒序候选 JSON，而非退出报错。"""
    proc = _run_lookup("--sort", "latest", "--limit", "5", "--format", "json")
    assert proc.returncode == 0, f"expected exit 0, got {proc.returncode}; stdout={proc.stdout!r}; stderr={proc.stderr!r}"
    payload = json.loads(proc.stdout)
    assert payload["sort"] == "latest"
    assert len(payload["candidates"]) == 5


def test_lookup_limit_zero_returns_empty_candidates() -> None:
    """--limit 0 应严格返回 0 个候选，不应被 max(1, limit) 静默夹逼为 1 个。"""
    proc = _run_lookup("--dilemma", "lost", "--limit", "0", "--format", "json")
    assert proc.returncode == 0, f"expected exit 0, got {proc.returncode}; stderr={proc.stderr!r}"
    payload = json.loads(proc.stdout)
    assert payload["candidates"] == []


def test_lookup_empty_query_json_format_outputs_valid_json() -> None:
    """--format json 下传入空 --query "" 时不得向 stdout 输出非 JSON 的 usage 帮助文本。"""
    proc = _run_lookup("--query", "", "--format", "json")
    raw = proc.stdout.strip() or proc.stderr.strip()
    assert raw, "expected JSON output on stdout or stderr"
    parsed = json.loads(raw)
    assert isinstance(parsed, dict)
