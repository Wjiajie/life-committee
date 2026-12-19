# 人生董事会（Life Committee）

一座安静的纯静态思想者书阁 + 配套 Agent Skill。

收录 **438 位**认真写过「如何思考、工作、决策与生活」的作者档案与 **591 篇**精选长文原文外链。项目采用**纯静态网站 + Agent Skill** 双端解耦设计，不引入任何后端服务、账号登录或云端数据库：

- **纯静态网站（`lifeboard/web`）**：专注编辑排版美学、随机偶遇、多维筛选、委员人物志、十四座困境专题馆，以及基于浏览器 `localStorage` 的轻量本地收藏与 `#` 链接分享。
- **配套 Agent Skill（`skills/life-committee`）**：安装到你的 AI 客户端（Antigravity / Claude Code / Codex / Cursor）后，依据 438 位委员的真实档案帮你澄清当下困境、选出 3–5 位视角互补的委员，并给出具体的阅读顺序与破局行动指引。

## 目录结构

```text
catalog/                   原始资料目录引擎（EPUB 切分、作者归并、出处汇总）
data/catalog/              目录产物（authors.json / articles.json / sources.json）
data/curated/lifeboard/    策展数据（14 项困境、438 位委员档案、591 篇原创导读、水墨肖像元数据）
lifeboard/                 数据校验与双端导出引擎（Python）
lifeboard/web/             纯静态网站（Next.js 16 output: "export" + Tailwind 4）
skills/life-committee/     可独立分发的 Agent Skill（SKILL.md + lookup.py + references）
tests/                     Python 单元测试（catalog + lifeboard + Skill 检索脚本）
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

- 本项目**不发布任何文章正文**，仅提供原创撰写的委员简介、一句话导读与公开原文外链；外链文章版权归原作者及原发布方所有。
- 网站零后端、零追踪，所有本地收藏与阅读标记仅保存在用户当前浏览器中。
