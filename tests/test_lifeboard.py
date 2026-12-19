"""lifeboard 核心逻辑、校验契约、导出流水线与 Skill 检索脚本单测。"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path
from typing import Any

from lifeboard.adapters import curated, export
from lifeboard.core import dates, inclusion, marks, profiles, validate

ROOT = Path(__file__).resolve().parents[1]
LOOKUP_SCRIPT = ROOT / "skills" / "life-committee" / "scripts" / "lookup.py"


def _make_profile(author_id: str, quote_hook: str, primary_dilemmas: list[str] | None = None) -> dict[str, Any]:
    return {
        "author_id": author_id,
        "role": "独立思想者与战略观察家",
        "bio": "长期研究个人定位、认知偏差与长周期决策方法，擅长从第一性原理拆解复杂人生与职业抉择。",
        "lens": ["第一性原理", "决策坐标系"],
        "when_to_consult": "当你在重大方向上摇摆不定、需要重新校准长期定位时。",
        "quote_hook": quote_hook,
        "primary_dilemmas": primary_dilemmas or ["lost"],
    }


def _make_annotation(
    article_id: str,
    summary: str,
    tags: list[str],
    dilemma_id: str = "lost",
    reason: str | None = None,
) -> dict[str, Any]:
    return {
        "article_id": article_id,
        "summary": summary,
        "mental_models": ["第一性原理", "逆向思考"],
        "decision_scenarios": ["职业转型期的长期定位选择", "多目标冲突下的取舍判断"],
        "tags": tags,
        "help": "method",
        "dilemmas": [
            {
                "id": dilemma_id,
                "weight": "primary",
                "reason": reason or f"围绕{article_id}提供长期评估尺度，帮助在迷茫时校准方向",
            }
        ],
    }


def test_dates_parse_and_strict_sort_order():
    d_day = dates.parse_date_info(published_at="2024-02-29")
    assert d_day == {
        "published_at": "2024-02-29",
        "date_precision": "day",
        "date_status": "verified",
        "date_note": None,
        "year": "2024",
    }

    d_mon = dates.parse_date_info(published_at="2024-02")
    assert d_mon["date_precision"] == "month"
    assert d_mon["date_status"] == "verified"
    assert d_mon["year"] == "2024"

    d_yr = dates.parse_date_info(year="1986")
    assert d_yr == {
        "published_at": "1986",
        "date_precision": "year",
        "date_status": "year_only",
        "date_note": None,
        "year": "1986",
    }

    d_bad = dates.parse_date_info(published_at="2023-02-29", date_note="源站日期无效，人工未考证出")
    assert d_bad == {
        "published_at": None,
        "date_precision": "unknown",
        "date_status": "undated",
        "date_note": "源站日期无效，人工未考证出",
        "year": None,
    }

    items = [
        {"id": "u-2", "published_at": None, "date_precision": "unknown"},
        {"id": "y-2024", "published_at": "2024", "date_precision": "year"},
        {"id": "m-2024-05", "published_at": "2024-05", "date_precision": "month"},
        {"id": "d-2024-05-01-b", "published_at": "2024-05-01", "date_precision": "day"},
        {"id": "d-2024-05-01-a", "published_at": "2024-05-01", "date_precision": "day"},
        {"id": "d-2025-01-02", "published_at": "2025-01-02", "date_precision": "day"},
        {"id": "y-1986", "published_at": "1986", "date_precision": "year"},
        {"id": "u-1", "published_at": None, "date_precision": "unknown"},
    ]
    ordered = sorted(items, key=dates.article_sort_key)
    assert [x["id"] for x in ordered] == [
        "d-2025-01-02",
        "d-2024-05-01-a",
        "d-2024-05-01-b",
        "m-2024-05",
        "y-2024",
        "y-1986",
        "u-1",
        "u-2",
    ]
    assert dates.is_strictly_sorted_desc(ordered) is True
    assert dates.is_strictly_sorted_desc(list(reversed(ordered))) is False
    assert dates.is_strictly_sorted_desc([ordered[0], ordered[0]]) is False


def test_inclusion_excludes_editorial_and_cascades_multi_author():
    authors = [
        {"id": "ouranswers-editors", "articles": [{"id": "ed-1"}]},
        {"id": "paul-graham", "articles": [{"id": "pg-1"}, {"id": "ed-1"}, {"id": "co-1"}]},
        {"id": "only-editorial", "articles": [{"id": "ed-1"}]},
        {"id": "deleted-author", "articles": [{"id": "co-1"}, {"id": "del-only"}]},
        {"id": "cascade-author", "articles": [{"id": "del-art"}]},
    ]
    articles = [
        {"id": "ed-1", "author_ids": ["ouranswers-editors", "paul-graham"]},
        {"id": "pg-1", "author_ids": ["paul-graham"]},
        {"id": "co-1", "author_ids": ["deleted-author", "paul-graham"]},
        {"id": "del-only", "author_ids": ["deleted-author"]},
        {"id": "del-art", "author_ids": ["cascade-author"]},
    ]
    kept_a = inclusion.filter_site_authors(
        authors,
        excluded_author_ids={"deleted-author"},
        excluded_article_ids={"del-art"},
    )
    kept_art = inclusion.filter_site_articles(
        articles,
        authors,
        excluded_author_ids={"deleted-author"},
        excluded_article_ids={"del-art"},
    )
    assert [a["id"] for a in kept_a] == ["paul-graham"]
    assert [a["id"] for a in kept_art] == ["pg-1", "co-1"]
    # 多作者反向级联：已淘汰作者必须从 co-1 的 author_ids 中清除
    co_art = next(a for a in kept_art if a["id"] == "co-1")
    assert co_art["author_ids"] == ["paul-graham"]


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


def test_derive_primary_site_excludes_notion_and_passes_through_supplemental():
    sources = {
        "s1": {"id": "s1", "type": "website", "url": "https://ouranswers.notion.site/abc", "site": "ouranswers.notion.site"},
        "s2": {"id": "s2", "type": "website", "url": "https://en.wikipedia.org/wiki/Foo", "site": "en.wikipedia.org"},
        "s3": {"id": "s3", "type": "website", "url": "https://example.org", "site": "example.org", "confidence": "high"},
    }
    author = {"id": "someone", "sources": ["s1", "s2", "s3"]}
    ps = profiles.derive_primary_site(author, sources, report_row={"candidate": "notion.so", "rule": "unique_top_article_domain"})
    assert ps == {"url": "https://example.org", "label": "example.org"}

    # supplemental_authors 自带合法非 Notion primary_site 直接透传
    sup_dict = profiles.derive_primary_site(
        {"id": "simon-willison", "primary_site": {"url": "https://simonwillison.net", "label": "simonwillison.net"}},
        {},
    )
    assert sup_dict == {"url": "https://simonwillison.net", "label": "simonwillison.net"}

    sup_str = profiles.derive_primary_site(
        {"id": "andrej-karpathy", "primary_site": "https://karpathy.ai"},
        {},
    )
    assert sup_str == {"url": "https://karpathy.ai", "label": "karpathy.ai"}

    sup_notion = profiles.derive_primary_site(
        {"id": "bad-sup", "primary_site": {"url": "https://ouranswers.notion.site/page", "label": "notion"}},
        {},
    )
    assert sup_notion is None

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


def test_validate_rejects_banned_phrases_audit_gaps_and_orphan_tags():
    good_profile = _make_profile("a1", "看懂组织三层结构，才能在职场游戏里保持清醒", ["office"])
    bad_ann = {
        "article_id": "art1",
        "summary": "未标专题，暂归入「看不懂世界」供召集参考的模板句",
        "mental_models": [],
        "decision_scenarios": ["短"],
        "tags": ["unknown-tag"],
        "help": "perspective",
        "dilemmas": [{"id": "office", "weight": "primary", "reason": "很有启发，值得一读的好文章内容"}],
    }
    res = validate.validate_curated(
        site_author_ids={"a1"},
        site_article_ids={"art1"},
        valid_dilemma_ids={"office", "burnout"},
        profiles_by_id={"a1": good_profile},
        annotations_by_id={"art1": bad_ann},
        valid_tag_ids={"t-valid", "t-unused"},
        article_urls={"art1": "https://ouranswers.notion.site/art1"},
        article_dates={"art1": {"published_at": None, "date_precision": "unknown", "date_status": "undated", "date_note": ""}},
        members_audit={"members": [{"author_id": "a1", "decision": "delete", "reason": ""}]},
        articles_audit={"articles": []},
        baseline_author_ids={"a1", "a2"},
        baseline_article_ids={"art1"},
    )
    assert not res["ok"]
    joined = "\n".join(res["errors"])
    assert "禁用空话" in joined
    assert "mental_models" in joined
    assert "decision_scenarios" in joined
    assert "未定义标签" in joined
    assert "孤立标签" in joined
    assert "Notion" in joined
    assert "undated" in joined
    assert "未覆盖基线委员" in joined
    assert "删除条目缺少非空 reason" in joined
    assert "未覆盖基线文章" in joined

    # 正文连续照抄检测
    body = "这是一段用于测试防泄露机制的较长原始正文文本内容，确保系统能够可靠拦截直接复制粘贴的行为。"
    assert validate.has_verbatim_leak(body, body) is True
    assert validate.has_verbatim_leak("完全原创的一句话导读说明", body) is False


def test_validate_exported_payload_checks_sort_closure_and_dead_tags():
    authors_out = [
        {
            "id": "a1",
            "avatar": None,
            "primary_site": {"url": "https://example.org", "label": "example.org"},
            "related": [],
            "articles": [
                {"id": "art-old", "published_at": "2020-01-01", "date_precision": "day", "date_status": "verified"},
                {"id": "art-new", "published_at": "2024-01-01", "date_precision": "day", "date_status": "verified"},
            ],
        }
    ]
    articles_out = [
        {
            "id": "art-old",
            "author_ids": ["a1", "ghost-author"],
            "url": "https://example.org/old",
            "published_at": "2020-01-01",
            "date_precision": "day",
            "date_status": "verified",
            "tags": ["t1"],
        },
        {
            "id": "art-new",
            "author_ids": ["a1"],
            "url": "https://example.org/new",
            "published_at": "2024-01-01",
            "date_precision": "day",
            "date_status": "verified",
            "tags": ["t1"],
        },
    ]
    errs = validate.validate_exported_payload(
        authors_out,
        articles_out,
        existing_avatar_paths=set(),
        skill_members=[{"id": "a1", "articles": authors_out[0]["articles"]}],
        tags_out=[{"id": "t1"}, {"id": "t-dead"}],
    )
    joined = "\n".join(errs)
    assert "articles.json 未满足严格日期倒序" in joined
    assert "author[a1].articles 未满足严格日期倒序" in joined
    assert "skill member[a1].articles 未满足严格日期倒序" in joined
    assert "不存在的 author_id: ghost-author" in joined
    assert "零引用标签" in joined


def test_curated_optional_loaders_graceful_defaults(tmp_path: Path):
    assert curated.load_tags(curated_dir=tmp_path) == {"version": 1, "tags": []}
    assert curated.load_article_dates(curated_dir=tmp_path) == {}
    assert curated.load_supplemental_authors(curated_dir=tmp_path) == []
    assert curated.load_supplemental_articles(curated_dir=tmp_path) == []
    assert curated.load_members_audit(curated_dir=tmp_path) is None
    assert curated.load_articles_audit(curated_dir=tmp_path) is None


def test_export_all_and_check_all_synthetic_pipeline(tmp_path: Path):
    curated_dir = tmp_path / "curated"
    (curated_dir / "annotations").mkdir(parents=True)
    (curated_dir / "profiles").mkdir(parents=True)
    (curated_dir / "audit").mkdir(parents=True)

    dilemmas_doc = {
        "version": 2,
        "groups": [
            {
                "id": "self",
                "name": "关于自己",
                "dilemmas": [
                    {"id": "lost", "name": "迷失方向", "example": "不知道未来怎么走"},
                ],
            }
        ],
        "aliases": {"old-lost": "lost"},
    }
    tags_doc = {
        "version": 1,
        "tags": [
            {
                "id": "first-principles",
                "name": "第一性原理",
                "category": "思维模型",
                "description": "从底层基本事实出发推演问题",
                "dilemma_ids": ["lost"],
            },
            {
                "id": "ai-workflow",
                "name": "AI 协作流",
                "category": "AI 时代",
                "description": "建立人机协同的高杠杆工作流",
                "dilemma_ids": ["lost"],
            },
        ],
    }

    (curated_dir / "dilemmas.json").write_text(json.dumps(dilemmas_doc, ensure_ascii=False), encoding="utf-8")
    (curated_dir / "tags.json").write_text(json.dumps(tags_doc, ensure_ascii=False), encoding="utf-8")
    (curated_dir / "featured.json").write_text(json.dumps({"author_ids": ["a-kept"]}), encoding="utf-8")

    # 基线 catalog：2 位站内作者、2 篇文章（含 1 篇多作者文章与 1 个将被淘汰的作者）
    catalog_authors = [
        {"id": "a-kept", "name": "保留作者", "name_en": "Kept Author", "kind": "person", "articles": [{"id": "art-1"}, {"id": "art-del"}], "sources": []},
        {"id": "a-dropped", "name": "淘汰作者", "name_en": "Dropped Author", "kind": "person", "articles": [{"id": "art-1"}, {"id": "art-del"}], "sources": []},
    ]
    catalog_articles = [
        {
            "id": "art-1",
            "title": "经典定位指南",
            "author_ids": ["a-dropped", "a-kept"],
            "year": "2018",
            "char_count": 3200,
            "topic": "自我定位",
            "source_ids": ["s-notion"],
        },
        {
            "id": "art-del",
            "title": "过时新闻快评",
            "author_ids": ["a-dropped", "a-kept"],
            "year": "2020",
            "char_count": 800,
            "topic": "资讯",
            "source_ids": ["s-notion"],
        },
    ]
    catalog_sources = [
        {"id": "s-notion", "type": "article", "url": "https://ouranswers.notion.site/legacy", "site": "ouranswers.notion.site"},
    ]

    # 审计记录 100% 覆盖基线 2 位作者与 2 篇文章
    (curated_dir / "audit" / "members_audit.json").write_text(
        json.dumps(
            {
                "version": 1,
                "members": [
                    {"author_id": "a-kept", "decision": "keep", "reason": "符合定位且具备长期价值"},
                    {"author_id": "a-dropped", "decision": "delete", "reason": "偏离个人定位与思维锻炼主旨"},
                ],
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (curated_dir / "audit" / "articles_audit.json").write_text(
        json.dumps(
            {
                "version": 1,
                "articles": [
                    {"article_id": "art-1", "decision": "keep", "reason": "具有清晰决策框架"},
                    {"article_id": "art-del", "decision": "delete", "reason": "时效性快餐评论，半衰期不足"},
                ],
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    # article_dates.json 覆盖 art-1 的 Notion URL，并显式补充 est_minutes 与完整日期
    (curated_dir / "article_dates.json").write_text(
        json.dumps(
            {
                "articles": {
                    "art-1": {
                        "published_at": "2018-06-15",
                        "date_precision": "day",
                        "date_status": "verified",
                        "date_note": None,
                        "url": "https://kept.example.org/positioning",
                        "est_minutes": 11,
                    }
                }
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    # 补充新作者与两篇新文章（1 篇挂载到老作者、1 篇挂载到新作者且 undated）
    (curated_dir / "supplemental_authors.json").write_text(
        json.dumps(
            {
                "version": 1,
                "authors": [
                    {
                        "id": "a-ai-new",
                        "name": "AI 时代新作者",
                        "name_en": "AI Builder",
                        "kind": "person",
                        "primary_site": {"url": "https://aibuilder.dev", "label": "aibuilder.dev"},
                        "aliases": ["AI Builder"],
                    }
                ],
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (curated_dir / "supplemental_articles.json").write_text(
        json.dumps(
            {
                "version": 1,
                "articles": [
                    {
                        "id": "sup-kept-1",
                        "title": "AI 时代的个人护城河重构",
                        "author_ids": ["a-kept"],
                        "url": "https://kept.example.org/ai-moat",
                        "published_at": "2025-03-01",
                        "date_precision": "day",
                        "date_status": "verified",
                        "date_note": None,
                        "est_minutes": 15,
                        "topic": "AI 定位",
                    },
                    {
                        "id": "sup-ai-1",
                        "title": "常青型工作流手册",
                        "author_ids": ["a-ai-new"],
                        "url": "https://aibuilder.dev/evergreen-workflow",
                        "published_at": None,
                        "date_precision": "unknown",
                        "date_status": "undated",
                        "date_note": "源站常青指南页面未标注出版日期",
                        "est_minutes": 18,
                        "topic": "工作流",
                    },
                ],
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    (curated_dir / "profiles" / "batch-01.json").write_text(
        json.dumps(
            {
                "profiles": [
                    _make_profile("a-kept", "先定好长期坐标系，再谈短期效率优化", ["lost"]),
                    _make_profile("a-ai-new", "把重复工作交给工具，把判断力留给自己", ["lost"]),
                ]
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (curated_dir / "annotations" / "batch-01.json").write_text(
        json.dumps(
            {
                "articles": [
                    _make_annotation("art-1", "系统拆解个人职业与人生坐标系的校准方法，帮助在迷茫阶段找到可检验的方向。", ["first-principles"]),
                    _make_annotation("sup-kept-1", "分析大模型普及后个人不可替代性的来源，提出以判断力和品味重构工作重心。", ["ai-workflow", "first-principles"]),
                    _make_annotation("sup-ai-1", "介绍如何把大模型纳入日常研究与写作常规流程之外的独立思考工作流设计原则。", ["ai-workflow"]),
                ]
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

    web_out = tmp_path / "web_data"
    skill_out = tmp_path / "skill_refs"
    public_root = tmp_path / "public"
    fragments_root = tmp_path / "fragments"

    report = export.check_all(
        authors=catalog_authors,
        articles=catalog_articles,
        sources=catalog_sources,
        curated_dir=curated_dir,
        public_root=public_root,
        fragments_root=fragments_root,
    )
    assert report["ok"] is True, report["errors"]

    stats = export.export_all(
        authors=catalog_authors,
        articles=catalog_articles,
        sources=catalog_sources,
        curated_dir=curated_dir,
        public_root=public_root,
        web_data_dir=web_out,
        skill_ref_dir=skill_out,
    )
    assert stats["authors"] == 2
    assert stats["articles"] == 3
    assert stats["tags"] == 2

    # 校验 Web 端产出
    web_articles = json.loads((web_out / "articles.json").read_text(encoding="utf-8"))["articles"]
    assert [a["id"] for a in web_articles] == ["sup-kept-1", "art-1", "sup-ai-1"]
    assert web_articles[1]["author_ids"] == ["a-kept"]  # 多作者反向级联生效
    assert web_articles[1]["url"] == "https://kept.example.org/positioning"  # URL 覆盖生效
    assert web_articles[1]["est_minutes"] == 11  # est_minutes 覆盖生效
    assert web_articles[0]["est_minutes"] == 15  # char_count=None 兼容

    web_authors = json.loads((web_out / "authors.json").read_text(encoding="utf-8"))["authors"]
    kept_author = next(a for a in web_authors if a["id"] == "a-kept")
    assert [a["id"] for a in kept_author["articles"]] == ["sup-kept-1", "art-1"]
    ai_author = next(a for a in web_authors if a["id"] == "a-ai-new")
    assert ai_author["primary_site"] == {"url": "https://aibuilder.dev", "label": "aibuilder.dev"}

    web_dilemmas = json.loads((web_out / "dilemmas.json").read_text(encoding="utf-8"))
    assert "tags" not in web_dilemmas
    assert web_dilemmas["aliases"] == {"old-lost": "lost"}

    web_tags = json.loads((web_out / "tags.json").read_text(encoding="utf-8"))["tags"]
    tag_map = {t["id"]: t for t in web_tags}
    assert tag_map["first-principles"]["article_count"] == 2
    assert tag_map["first-principles"]["author_count"] == 1
    assert tag_map["ai-workflow"]["article_count"] == 2
    assert tag_map["ai-workflow"]["author_count"] == 2

    search_idx = json.loads((web_out / "search-index.json").read_text(encoding="utf-8"))
    assert len(search_idx["tags"]) == 2
    assert [a["id"] for a in search_idx["articles"]] == ["sup-kept-1", "art-1", "sup-ai-1"]

    # 校验 Skill 端产出（保持 4 文件远程兼容：tags 内嵌于 dilemmas.json）
    skill_dilemmas = json.loads((skill_out / "dilemmas.json").read_text(encoding="utf-8"))
    assert len(skill_dilemmas["tags"]) == 2
    skill_members = json.loads((skill_out / "members.json").read_text(encoding="utf-8"))["members"]
    sm_kept = next(m for m in skill_members if m["id"] == "a-kept")
    assert [a["id"] for a in sm_kept["articles"]] == ["sup-kept-1", "art-1"]
    assert sm_kept["articles"][0]["min"] == 15
    assert sm_kept["articles"][0]["mental_models"] == ["第一性原理", "逆向思考"]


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
    assert len(d_doc["groups"]) >= 1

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


def test_search_index_export_aligned():
    data_dir = ROOT / "lifeboard" / "web" / "public" / "data"
    idx_path = data_dir / "search-index.json"
    dilemmas_path = data_dir / "dilemmas.json"
    authors_path = data_dir / "authors.json"
    assert idx_path.is_file()
    data = json.loads(idx_path.read_text(encoding="utf-8"))
    dilemmas_doc = json.loads(dilemmas_path.read_text(encoding="utf-8"))
    authors_doc = json.loads(authors_path.read_text(encoding="utf-8"))

    expected_dilemmas = sum(len(g.get("dilemmas") or []) for g in (dilemmas_doc.get("groups") or []))
    expected_authors = len(authors_doc.get("authors") or [])
    assert len(data["dilemmas"]) == expected_dilemmas
    assert len(data["members"]) == expected_authors
    sample = data["members"][0]
    assert sample["no"] == 1
    assert "bio" not in sample
    assert "articles" not in sample
