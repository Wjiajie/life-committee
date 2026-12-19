"""lifeboard 核心逻辑与 Skill 检索脚本单测。"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from lifeboard.core import inclusion, marks, profiles, validate

ROOT = Path(__file__).resolve().parents[1]
LOOKUP_SCRIPT = ROOT / "skills" / "life-committee" / "scripts" / "lookup.py"


def test_inclusion_excludes_editorial():
    authors = [
        {"id": "ouranswers-editors", "articles": [{"id": "ed-1"}]},
        {"id": "paul-graham", "articles": [{"id": "pg-1"}, {"id": "ed-1"}]},
        {"id": "only-editorial", "articles": [{"id": "ed-1"}]},
    ]
    articles = [
        {"id": "ed-1", "author_ids": ["ouranswers-editors", "paul-graham"]},
        {"id": "pg-1", "author_ids": ["paul-graham"]},
    ]
    kept_a = inclusion.filter_site_authors(authors)
    kept_art = inclusion.filter_site_articles(articles, authors)
    assert [a["id"] for a in kept_a] == ["paul-graham"]
    assert [a["id"] for a in kept_art] == ["pg-1"]


def test_marks_deterministic_and_glyphs():
    m1 = marks.build_mark("paul-graham", "保罗·格雷厄姆", "Paul Graham", "person", 16)
    m2 = marks.build_mark("paul-graham", "保罗·格雷厄姆", "Paul Graham", "person", 16)
    assert m1 == m2
    assert m1["glyph"] == "格"
    assert m1["size"] == "l"

    m_en = marks.build_mark("venkatesh-rao", "Venkatesh Rao", "Venkatesh Rao", "person", 22)
    assert m_en["glyph"] == "VR"

    m_org = marks.build_mark("37signals", "37signals", "37signals", "organization", 1)
    assert m_org["kind"] == "organization"
    assert m_org["size"] == "s"


def test_derive_primary_site_excludes_notion_and_wikipedia():
    sources = {
        "s1": {"id": "s1", "type": "website", "url": "https://ouranswers.notion.site/abc", "site": "ouranswers.notion.site"},
        "s2": {"id": "s2", "type": "website", "url": "https://en.wikipedia.org/wiki/Foo", "site": "en.wikipedia.org"},
        "s3": {"id": "s3", "type": "website", "url": "https://example.org", "site": "example.org", "confidence": "high"},
    }
    author = {"id": "someone", "sources": ["s1", "s2", "s3"]}
    ps = profiles.derive_primary_site(author, sources, report_row={"candidate": "notion.so", "rule": "unique_top_article_domain"})
    assert ps == {"url": "https://example.org", "label": "example.org"}

    # 显式覆盖优先级最高
    ps_override = profiles.derive_primary_site(
        {"id": "paul-graham", "sources": []},
        {},
    )
    assert ps_override == {"url": "https://paulgraham.com", "label": "paulgraham.com"}


def test_compute_related_authors_deterministic_and_non_self():
    authors = [
        {"id": "a1", "primary_dilemmas": ["office"], "articles": [{"help": "perspective"}], "avatar": "/avatars/a1.png", "featured": True},
        {"id": "a2", "primary_dilemmas": ["office"], "articles": [{"help": "method"}], "avatar": None, "featured": False},
        {"id": "a3", "primary_dilemmas": ["burnout"], "articles": [{"help": "solace"}], "avatar": None, "featured": False},
    ]
    dgroups = {"office": "work", "burnout": "work"}
    rel = profiles.compute_related_authors(authors, dgroups, limit=4)
    assert all(item["id"] != "a1" for item in rel["a1"])
    assert {item["id"] for item in rel["a1"]} == {"a2", "a3"}


def test_validate_rejects_banned_phrases_and_verbatim_leak():
    good_profile = {
        "author_id": "a1",
        "role": "组织理论作家",
        "bio": "长期研究公司权力结构与个体策略，擅长以清奇视角拆解现代职场里的隐性博弈与叙事规律。",
        "lens": ["组织权力", "反直觉视角"],
        "when_to_consult": "当你看不懂大公司晋升规则、怀疑努力为何失效时。",
        "quote_hook": "看懂组织三层结构，才能在职场游戏里保持清醒",
        "primary_dilemmas": ["office"],
    }
    bad_ann = {
        "article_id": "art1",
        "summary": "未标专题，暂归入「看不懂世界」供召集参考的模板句",
        "help": "perspective",
        "dilemmas": [{"id": "office", "weight": "primary", "reason": "很有启发，值得一读的好文章内容"}],
    }
    res = validate.validate_curated(
        site_author_ids={"a1"},
        site_article_ids={"art1"},
        valid_dilemma_ids={"office", "burnout"},
        profiles_by_id={"a1": good_profile},
        annotations_by_id={"art1": bad_ann},
    )
    assert not res["ok"]
    assert any("禁用空话" in e for e in res["errors"])

    # 正文连续照抄检测
    body = "这是一段用于测试防泄露机制的较长原始正文文本内容，确保系统能够可靠拦截直接复制粘贴的行为。"
    assert validate.has_verbatim_leak(body, body) is True
    assert validate.has_verbatim_leak("完全原创的一句话导读说明", body) is False


def test_skill_lookup_cli():
    # 1. --list-dilemmas
    p1 = subprocess.run(
        [sys.executable, str(LOOKUP_SCRIPT), "--list-dilemmas"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    d_doc = json.loads(p1.stdout)
    assert len(d_doc["groups"]) == 4

    # 2. --dilemma + --query
    p2 = subprocess.run(
        [sys.executable, str(LOOKUP_SCRIPT), "--dilemma", "office,burnout", "--query", "晋升 倦怠", "--limit", "5"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    res = json.loads(p2.stdout)
    assert len(res["candidates"]) == 5
    assert all(c["id"] and c["role"] and c["bio"] for c in res["candidates"])

    # 3. --id
    p3 = subprocess.run(
        [sys.executable, str(LOOKUP_SCRIPT), "--id", "venkatesh-rao,paul-graham"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    res3 = json.loads(p3.stdout)
    assert {m["id"] for m in res3["found"]} == {"venkatesh-rao", "paul-graham"}
    assert res3["missing"] == []


def test_search_index_export():
    idx_path = ROOT / "lifeboard" / "web" / "public" / "data" / "search-index.json"
    assert idx_path.is_file()
    data = json.loads(idx_path.read_text(encoding="utf-8"))
    assert len(data["dilemmas"]) == 14
    assert len(data["members"]) == 438
    sample = data["members"][0]
    assert sample["no"] == 1
    assert "bio" not in sample
    assert "articles" not in sample

