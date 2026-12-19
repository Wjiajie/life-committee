"""skills/life-committee/scripts/lookup.py 升级参数与多场景召回回归测试。"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from lifeboard.core import dates

ROOT = Path(__file__).resolve().parents[1]
LOOKUP_SCRIPT = ROOT / "skills" / "life-committee" / "scripts" / "lookup.py"


def _run_lookup(*args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, str(LOOKUP_SCRIPT), *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=check,
    )


def test_list_dilemmas_and_list_tags():
    p_dil = _run_lookup("--list-dilemmas", "--format", "json")
    d_doc = json.loads(p_dil.stdout)
    dilemma_ids = {d["id"] for g in d_doc["groups"] for d in g["dilemmas"]}
    assert "ai-shift" in dilemma_ids
    assert {"lost", "deciding", "office", "leading", "venture", "plateau", "muddled"}.issubset(dilemma_ids)

    p_tags = _run_lookup("--list-tags", "--format", "json")
    t_doc = json.loads(p_tags.stdout)
    assert 24 <= t_doc["count"] <= 40
    assert len(t_doc["tags"]) == t_doc["count"]
    tag_ids = {t["id"] for t in t_doc["tags"]}
    assert {"ai-verifiability", "human-ai-workflow", "first-principles", "solo-business"}.issubset(tag_ids)

    p_tags_txt = _run_lookup("--list-tags", "--format", "text")
    assert "first-principles" in p_tags_txt.stdout
    assert "AI 时代能力" in p_tags_txt.stdout


def test_tag_filter_and_invalid_tag_error():
    p = _run_lookup("--tag", "ai-verifiability", "--limit", "5")
    res = json.loads(p.stdout)
    assert res["tags"] == ["ai-verifiability"]
    assert res["total_matched"] >= 3
    assert len(res["candidates"]) >= 3
    for cand in res["candidates"]:
        assert "ai-verifiability" in cand.get("matched_tags", [])
        assert any("ai-verifiability" in a.get("tags", []) for a in cand["articles"])

    bad = _run_lookup("--tag", "nonexistent-tag-xyz", check=False)
    assert bad.returncode == 2
    assert "未知标签" in bad.stderr


def test_sort_latest_and_article_fields():
    p = _run_lookup("--dilemma", "ai-shift", "--sort", "latest", "--limit", "6")
    res = json.loads(p.stdout)
    assert res["sort"] == "latest"
    assert len(res["candidates"]) == 6

    top_dates = []
    for cand in res["candidates"]:
        assert cand["articles"]
        first_art = cand["articles"][0]
        for field in ("published_at", "date_status", "mental_models", "decision_scenarios", "tags", "url"):
            assert field in first_art
        assert isinstance(first_art["mental_models"], list) and len(first_art["mental_models"]) >= 1
        assert isinstance(first_art["decision_scenarios"], list) and len(first_art["decision_scenarios"]) >= 1
        assert isinstance(first_art["tags"], list) and len(first_art["tags"]) >= 1
        top_dates.append(first_art)

    # 候选列表首篇应按最新日期非增序（有日期排在 undated 之前）
    keys = [dates.article_sort_key({**a, "id": a["id"]})[:5] for a in top_dates]
    assert keys == sorted(keys)


def test_query_recalls_mental_models_and_decision_scenarios():
    # 按思维模型精确召回
    p1 = _run_lookup("--query", "可验证性标尺", "--limit", "5")
    r1 = json.loads(p1.stdout)
    assert r1["total_matched"] >= 1
    assert any(c["id"] == "andrej-karpathy" for c in r1["candidates"])

    # 按决策场景召回
    p2 = _run_lookup("--query", "单向门 双向门 不可逆", "--limit", "5")
    r2 = json.loads(p2.stdout)
    assert r2["total_matched"] >= 1
    assert any(c["id"] == "jeff-bezos" for c in r2["candidates"])


def test_six_core_decision_scenarios_recall():
    scenarios = [
        # 1. 职业转型定位
        ("--dilemma", "lost", "--tag", "career-positioning", "--query", "职业转型 长期定位 护城河"),
        # 2. 复杂多目标取舍
        ("--dilemma", "deciding", "--tag", "opportunity-cost", "--query", "取舍 遗憾最小化 止损"),
        # 3. 信息过载与认知独立
        ("--dilemma", "plateau,muddled", "--tag", "information-diet", "--query", "信息过载 独立思考 去噪"),
        # 4. AI 时代能力重构
        ("--dilemma", "ai-shift", "--tag", "ai-verifiability,human-ai-workflow", "--query", "AI 智能体 主体性"),
        # 5. 一人公司 / 创业可行性
        ("--dilemma", "venture", "--tag", "solo-business,product-strategy", "--query", "一人公司 产品 护城河"),
        # 6. 职场隐性权力与团队管理
        ("--dilemma", "office,leading", "--tag", "organizational-politics,leadership-and-trust", "--query", "权力 信任 向上管理"),
    ]
    for args in scenarios:
        p = _run_lookup(*args, "--limit", "5")
        data = json.loads(p.stdout)
        assert data["total_matched"] >= 5, f"场景召回不足: {args}"
        cands = data["candidates"]
        assert len(cands) >= 3
        help_union = {h for c in cands for h in (c.get("help_types") or [])}
        assert len(help_union) >= 2, f"视角/助益类型不够互补: {args}"
        for c in cands:
            assert c["articles"]
            for a in c["articles"]:
                assert a.get("url") and "notion." not in a["url"].lower()
                assert a.get("mental_models")
                assert a.get("decision_scenarios")
                assert a.get("tags")
