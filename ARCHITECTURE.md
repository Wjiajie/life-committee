# ARCHITECTURE.md

## 模块地图

| 模块 | 负责的领域 | 公开接口 | 允许依赖 | 规则文档 |
|------|------------|----------|----------|----------|
| `catalog` | 参考资料目录：把本地「参考答案」EPUB 切分成文章，归属作者，汇总信息源 | `catalog.build` 的阶段函数（`extract` / `names` / `build` / `validate`）；命令行 `python -m catalog <阶段>` | 标准库 | `docs/runs/epub-author-catalog/graph.md` |
| `lifeboard` | 人生董事会：审计过滤（含多作者反向级联）、日期标准化与严格倒序（`lifeboard/core/dates.py`）、委员档案与主站点推导、思想近邻、受控标签与全文零泄密校验、双端导出，以及头像抓取/墨化与多尺寸 WebP 派生物优化（`optimize-avatars`） | `python -m lifeboard export` / `check` / `optimize-avatars` | 只读 `data/catalog/` 产物与 `data/curated/lifeboard/`（含 `audit/`、`tags.json`、`article_dates.json`、`supplemental_*.json`）；不导入 `catalog` 包 | `docs/design/life-board-site.md`、`docs/runs/life-board-upgrade/` |
| `lifeboard/web` | 纯静态网站（Next.js `output: "export"`）：首页定焦与随机偶遇、委员会全景、382 篇委员人物志、15 座困境专题馆、全站文章时间线（`/articles/`）、思想星图（`/atlas/`）、7 席圆桌工作台（`/board/`）、两层递归预览、`⌘K` 快捷检索、纯本地收藏与备份、Skill 指南 | `npm run dev` / `npm run build`（经 `scripts/build-web-data.mjs` 预生成客户端静态分包与头像清单，输出 `lifeboard/web/out/`） | 只读 `public/data/{authors,articles,dilemmas,tags,search-index}.json`、构建期派生分包 `public/data/client/*`、`public/avatars/` 与 `public/avatars-opt/` 及浏览器 `localStorage` | `docs/design/stitch-redesign/stitch-record.md` |
| `skills/life-committee` | 人生董事会 Agent Skill：在用户自己的 AI 客户端里定焦定位偏差、按困境/受控标签/思维模型检索真实委员档案与严格倒序文章、给出反问推演指引 | `SKILL.md` + `scripts/lookup.py`（支持 `--tag`、`--list-tags`、`--sort <relevance\|latest>`） | 仅 Python 标准库 + 同目录 `references/*.json` | `skills/life-committee/README.md` |

## 依赖方向

```text
datasets/参考答案/*.epub（只读，不入库）
  └─ catalog (extract → build) → data/catalog/*.json（只读事实）
                                 data/catalog/fragments/*.md（仅本地策展用，不入库不发布）

data/catalog/*.json + data/curated/lifeboard/{audit/*,dilemmas,tags,featured,avatars,article_dates,supplemental_*,profiles,annotations}
  └─ lifeboard.__main__ → lifeboard.adapters → lifeboard.core (dates, inclusion, marks, profiles, validate)
       ├─ 头像资源管线 → public/avatars/*-ink.png ─(lifeboard optimize-avatars)→ public/avatars-opt/*-{128,384}.webp
       ├─ 导出给网站 → lifeboard/web/public/data/{authors,articles,dilemmas,tags,search-index}.json
       │                  └─ scripts/build-web-data.mjs（predev / prebuild）
       │                       ├─ 生成客户端共享静态分包 → public/data/client/{members-index,articles-timeline,preview-corpus}.json
       │                       └─ 校验 WebP 派生物覆盖 → lib/generated-avatar-manifest.ts（零 404 回退清单）
       │                  └─ Next.js (output: "export") + scripts/fix-export-segments.mjs → lifeboard/web/out/（纯静态 HTML/CSS/JS）
       └─ 导出给 Skill → skills/life-committee/references/{members,dilemmas}.json（dilemmas 内嵌 tags 保持 4 文件远程免克隆兼容）
                          └─ skills/life-committee/scripts/lookup.py（纯标准库）
```

硬性边界（由 `uv run lint-imports` 强制检查）：
- `catalog.core` 不依赖 `catalog.adapters` / `catalog.build` / `catalog.__main__`
- `catalog.adapters` 不依赖 `catalog.build` / `catalog.__main__`
- `lifeboard.core` 不依赖 `lifeboard.adapters` / `lifeboard.scripts` / `lifeboard.__main__`
- `catalog` 与 `lifeboard` 互不导入

## 双端解耦原则

- **纯静态网站（无后端、无登录、无数据库、无站内聊天 API）**：专注高审美浏览、按日期严格倒序探索文章时间线、多维筛选与纯浏览器本地收藏（`localStorage` 键 `lifeboard.cache.v3` 并向下兼容迁移 `lifeboard.saved.v2`，分享链接通过 URL `#v2.<ids>` 传递且永不含私密备忘）。
- **Agent Skill（运行在用户自己的 AI 客户端）**：承接个性化深度问诊、按困境/受控标签/思维模型检索并组席、提出独立思考反问推演；所有委员、日期与外链均通过确定性脚本 `lookup.py` 检索，严禁编造。
- **单一事实源与版权底线**：网站与 Skill 共享同一套 `python -m lifeboard export` 产物；不发布任何文章正文、`evidence` 或 `Vol.xxx` 期数，由 `python -m lifeboard check` 强制检查。

## 新功能放在哪里

| 功能类型 | 归属 |
|----------|------|
| EPUB 解析、作者归并、出处调研 | `catalog/core/` + `data/curated/` |
| 收录过滤、日期解析/倒序、SVG 印记、主站点推导、思想近邻、质量校验 | `lifeboard/core/` |
| 策展数据（审计/标签/日期/补充源）读写与双端 JSON 导出 | `lifeboard/adapters/` + `data/curated/lifeboard/` |
| 静态网站页面（含 `/articles/` 时间线）、视觉与本地收藏交互 | `lifeboard/web/` |
| AI 顾问工作流与检索脚本 | `skills/life-committee/` |

## 已知例外

无。
