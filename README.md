# 人生董事会（Life Committee）

一座安静的纯静态思想者书阁 + 配套 Agent Skill，围绕「帮助遇到决策困难的人重新找到定位、锻炼独立思维能力、应对 AI 时代能力重构」构建。

收录经全量审计与源站补充后的 **382 位**委员档案与 **589 篇**高半衰期经典及 AI 时代长文原文外链（含 **15 项**困境分类、**30 个**受控标签、每篇文章的核心**思维模型**与**决策适用场景**，并按发表/更新日期严格从最新到最旧排列）。项目采用**纯静态网站 + Agent Skill** 双端解耦设计，不引入任何后端服务、账号登录或云端数据库：

- **纯静态网站（`lifeboard/web`）**：专注编辑排版美学、随机偶遇、全局快捷检索（`⌘K`）、382 篇委员人物志、15 座困境专题馆、全站文章时间线（`/articles/`，严格按日期倒序展示与受控标签筛选），以及基于浏览器 `localStorage` 的轻量本地收藏与 `#` 链接分享。
- **配套 Agent Skill（`skills/life-committee`）**：安装到你的 AI 客户端（Antigravity / Claude Code / Codex / Cursor）后，依据 382 位委员的真实档案与 589 篇文章索引帮你定焦定位偏差、选出 3–5 位视角互补的委员，拆解核心思维模型与适用场景，并提出锻炼独立思考的反问推演。

## 目录结构

```text
catalog/                   原始资料目录引擎（EPUB 切分、作者归并、出处汇总）
data/catalog/              目录产物（authors.json / articles.json / sources.json）
data/curated/lifeboard/    策展数据（15 项困境、30 个受控标签、382 位委员档案、589 篇导读与日期/审计清单、水墨肖像元数据）
lifeboard/                 数据校验与双端导出引擎（Python，含 dates/inclusion/validate 模块）
lifeboard/web/             纯静态网站（Next.js 16 output: "export" + Tailwind 4）
skills/life-committee/     可独立分发的 Agent Skill（SKILL.md + lookup.py + references）
tests/                     Python 单元测试（catalog + lifeboard + Skill 检索脚本回归）
```

## 常用命令

### 1. 校验并导出双端数据（网站 JSON + Skill 索引）

```bash
uv run python -m lifeboard check
uv run python -m lifeboard export
```

### 2. 本地预览与纯静态构建网站

```bash
cd lifeboard/web
npm install
npm run dev      # 本地开发预览
npm run build    # 生成纯静态产物到 lifeboard/web/out/
```

生成的 `lifeboard/web/out/` 为完全自包含的静态 HTML/CSS/JS，可直接部署到 GitHub Pages、Cloudflare Pages、Vercel 或任意静态对象存储。

### 3. 安装并使用 Agent Skill（无需手动下载仓库）

**方式一（最推荐）：直接发一句话给你的 AI 助手**

> 请访问 https://raw.githubusercontent.com/Wjiajie/life-committee/main/skills/life-committee/SKILL.md ，按其中「首次远程读取与自动安装」步骤把「人生董事会」Skill 安装到你的 skills 目录，无需我手动下载仓库。

**方式二：使用 `skills` CLI 一键安装**

```bash
npx skills add Wjiajie/life-committee --skill life-committee
```

（加 `-g` 全局安装，`-a claude-code` / `-a cursor` 指定客户端，`-y` 跳过确认。）

**公开地址**：[GitHub Skill 目录](https://github.com/Wjiajie/life-committee/tree/main/skills/life-committee) · [SKILL.md Raw 直链](https://raw.githubusercontent.com/Wjiajie/life-committee/main/skills/life-committee/SKILL.md)

### 4. 运行测试与架构边界检查

```bash
uv run python -m pytest -q
uv run lint-imports
```

## 版权与隐私

- 本项目**不发布任何文章正文**，仅提供原创撰写的委员简介、导读摘要、思维模型与公开原文外链；外链文章版权归原作者及原发布方所有。
- 网站零后端、零追踪，所有本地收藏、备忘与阅读标记仅保存在用户当前浏览器中。
