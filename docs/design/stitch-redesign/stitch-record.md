# Stitch Design 重设计留痕与前端落地映射 (`stitch-record.md`)

> 阶段：Milestone 4a（Stitch Canvas 设计生成与留痕）  
> 生成日期：2026-12-19  
> 目标工程：`lifeboard/web/`（Next.js 16 纯静态导出 `output: "export"`）

---

## 1. Stitch Canvas 真实项目凭证

- **`projectId`**: `9926129612267524806`
- **`canvasUrl`**: `https://stitch.google.com/projects/9926129612267524806`（`stitch url project 9926129612267524806` 原始返回值）
- **`conversationId`**: `1825855738820272139`（对话标题：`Life Committee Full Redesign`）
- **生成轮次说明**：
  - 第 1 轮：同步设计规范 `DESIGN.md` 后生成组件套件、`home-desktop.html`、`home-mobile.html`、`articles-desktop.html`、`articles-mobile.html`（服务端完成并进入 `IDLE`，消息 `msg-8d4d21ebd87feeda-192`）。
  - 第 2 轮：生成 `members-desktop.html`、`members-mobile.html`、`member-detail-desktop.html`、`member-detail-mobile.html`。
  - 第 3 轮：生成 `dilemmas-desktop.html`、`dilemma-detail-desktop.html`、`dilemma-detail-mobile.html`。
  - 第 4 轮：生成 `board-desktop.html`、`board-mobile.html` 与暗色主题变体 `home-dark-desktop.html`。
- **位图说明**：全站保持既有水墨肖像（`.portrait-ink`）+ 内联几何 SVG 印记（`Mark`）+ 纯 CSS 排版，未生成或依赖 Stitch 外部位图。

---

## 2. Canvas 节点与拉取文件清单

### 2.1 Canvas 节点清单（共 15 个节点，`stitch find nodes` 实测）

| 序号 | Canvas Node ID | 类型 / 设备 | 尺寸 | 画布坐标 | 节点标题 | 对应文件 (`sourceUri`) | 对应前端路由 |
|---|---|---|---|---|---|---|---|
| 1 | `node_2469838786779273883` | `design_system` | 960×540 | (0, 0) | 人生董事会 · Life Committee Design System | `DESIGN.md` | 全站设计系统 |
| 2 | `node_11589112723641486957` | `screen` / DESKTOP | 1440×1024 | (1060, 0) | Home — 人生董事会 (Desktop 1440px) | `screens/home-desktop.html` | `/`（桌面端） |
| 3 | `node_17752595162468885405` | `screen` / MOBILE | 390×884 | (2600, 0) | Home — 人生董事会 (Mobile 375px) | `screens/home-mobile.html` | `/`（移动端） |
| 4 | `node_15058245664119858512` | `screen` / DESKTOP | 1440×1024 | (3090, 0) | Articles Timeline — 文章时间线 (Desktop 1440px) | `screens/articles-desktop.html` | `/articles/`（桌面端） |
| 5 | `node_13707700036881126583` | `screen` / MOBILE | 390×884 | (4630, 0) | Articles Timeline — 文章时间线 (Mobile 375px) | `screens/articles-mobile.html` | `/articles/`（移动端） |
| 6 | `node_6474193193909577335` | `screen` / DESKTOP | 1440×1024 | (1060, 1224) | Members Directory — 委员会 (Desktop 1440px) | `screens/members-desktop.html` | `/members/`（桌面端） |
| 7 | `node_6474193193909575857` | `screen` / MOBILE | 390×884 | (2600, 1224) | Members Directory — 委员会 (Mobile 390px) | `screens/members-mobile.html` | `/members/`（移动端） |
| 8 | `node_17267310862156048466` | `screen` / DESKTOP | 1440×1024 | (3090, 1224) | Member Dossier — 委员卷宗 (Desktop 1440px) | `screens/member-detail-desktop.html` | `/members/[id]/`（桌面端） |
| 9 | `node_13566627583199657558` | `screen` / MOBILE | 390×884 | (4630, 1224) | Member Dossier — 委员卷宗 (Mobile 390px) | `screens/member-detail-mobile.html` | `/members/[id]/`（移动端） |
| 10 | `node_1671257411475942963` | `screen` / DESKTOP | 1440×1024 | (1060, 2448) | Dilemma Halls Overview — 困境专题馆 (Desktop 1440px) | `screens/dilemmas-desktop.html` | `/dilemmas/`（桌面端） |
| 11 | `node_7660530149260243224` | `screen` / DESKTOP | 1440×1024 | (2600, 2448) | Dilemma Detail Hall — 困境详情馆 (Desktop 1440px) | `screens/dilemma-detail-desktop.html` | `/dilemmas/[id]/`（桌面端） |
| 12 | `node_4579616883550660085` | `screen` / MOBILE | 390×884 | (4140, 2448) | Dilemma Detail Hall — 困境详情馆 (Mobile 390px) | `screens/dilemma-detail-mobile.html` | `/dilemmas/[id]/`（移动端） |
| 13 | `node_8536373931825522332` | `screen` / DESKTOP | 1440×1024 | (1060, 3672) | My Board — 我的董事会 (Desktop 1440px) | `screens/board-desktop.html` | `/board/`（桌面端） |
| 14 | `node_15965642920882570929` | `screen` / MOBILE | 390×884 | (2600, 3672) | My Board — 我的董事会 (Mobile 390px) | `screens/board-mobile.html` | `/board/`（移动端） |
| 15 | `node_2232651180181576015` | `screen` / DESKTOP | 1440×1024 | (3090, 3672) | Home — 夜·思想沙龙 Dark Variant (Desktop 1440px) | `screens/home-dark-desktop.html` | `/`（夜·思想沙龙暗色变体） |

### 2.2 本地归档文件清单（`docs/design/stitch-redesign/`，共 21 个文件）

- `docs/design/stitch-redesign/DESIGN.md`（Stitch 更新回写后的完整设计系统规范，含 YAML token 块）
- `docs/design/stitch-redesign/tailwind.config.js`（Stitch 生成的色板、字体阶梯、间距与圆角 Token 配置）
- `docs/design/stitch-redesign/components/badge.html`、`button.html`、`card.html`、`input-field.html`
- `docs/design/stitch-redesign/screens/*.html`（上述 14 个屏幕 HTML 参照稿）
- `docs/design/stitch-redesign/stitch-record.md`（本留痕与映射文档）

---

## 3. 前端落地映射表（Milestone 4b 实施指南）

### 3.1 设计 Token 与双主题系统（`lifeboard/web/app/globals.css`）

| 维度 | 昼 · 策展画廊 (`light`) | 夜 · 思想沙龙 (`dark`) | CSS Token / 实现要点 |
|---|---|---|---|
| 画布底色 | `#fafafa` | `#0d0d0f` | `--bg`（延续 `light-dark()` + `<meta name="color-scheme">`） |
| 卡片/浮层面 | `#ffffff` | `#141417` | `--surface`（顶栏 `92%` + `blur(10px)`） |
| 嵌板/引语底 | `#f1f1ee` | `#1b1b1f` | `--surface-2`、`--portrait-mat` |
| 强调色 / 印章 | `#a62626`（朱砂印） | `#d4a574`（古铜金） | `--accent`，柔底色 `--accent-soft`（浅 `#f6e9e9` / 深 `#211c19` 语义等价于 `color-mix(in oklab, var(--accent) 10%, transparent)`） |
| 已读完成态 | `#2f5e41`（苔绿） | `#8fb996` | `--read`，柔底色 `--read-soft` |
| 文字层级 | `#111110` / `#4a4a46` / `#63635e` | `#ecebe4` / `#b0aea6` / `#8e8c84` | `--text` / `--text-2` / `--text-3`（暗色模式 `body` 保持 `letter-spacing: 0.01em`） |
| **微字号可辨识度升级** | `12px` 起步（Stitch Agent 审校调整） | `12px` 起步 | 将原 `text-[11px]` 的 `label-sm` / `mono-sm` 徽章与角标统一提升至 `text-xs` (`12px`)，确保中英文混合与等宽日期可读性 |
| 圆角与分隔 | `2px` 标签 / `3px` 建筑卡片按钮 / `8px` 弹窗 | 同左 | `--radius-arch: 3px`，`1px solid var(--border)` 替代阴影 |

### 3.2 信息架构、导航与组件映射（`lifeboard/web/`）

| 页面 / 组件 | 参照 Stitch 屏幕 | 核心交互与布局升级映射 | 对应实现文件 |
|---|---|---|---|
| **全站顶栏与全局检索** | `home-desktop.html` / `home-mobile.html` | 1. 保留 `董` 朱砂方印 + `人生董事会`，`INDEX {authors.length}` 改为动态传参（**清除 `INDEX 438`**）；<br>2. 导航新增 **`文章时间线` (`/articles/`)**；<br>3. `CommandSearch` (`⌘K` / `/`) 扩展支持检索 **委员 + 困境馆 + 受控标签 (`tags.json`) + 思维模型/文章**，弹窗底部动态显示实际统计数。 | `components/SiteHeader.tsx`, `components/CommandSearch.tsx`, `app/layout.tsx` |
| **首页 `/`** | `home-desktop.html`, `home-mobile.html`, `home-dark-desktop.html` | 1. **12 栏非对称认知校准 Hero**：左 7 栏聚焦「校准思考坐标系」、直达困境胶囊（动态从 `groups` 取代表项）与双 CTA（`进入文章时间线` + `按困境找定位`）；右 5 栏升级 `SerendipityCard` 增加**思维模型标签 (`lens`)** 展示；<br>2. **Section 01「最新收录 · 严格日期倒序」**：直接展示前 4–5 篇最新 `published_at` 高半衰期/AI 时代文章预览行（含日期、`约 N 分钟`、`mental_models`、`decision_scenarios`）及前往 `/articles/` 入口；<br>3. **Section 02「困境专题馆」**：动态分组与数量，保留症候例句与重叠印记预览；<br>4. **Section 03「精选委员卷宗」+「Remote AI Skill」**：清除 `438/591/14/约八成` 等硬编码旧数字，改用实时数据计算。 | `app/page.tsx`, `components/SerendipityCard.tsx`, `components/HomeGalleryTabs.tsx` |
| **文章时间线 `/articles/`（新增路由）** | `articles-desktop.html`, `articles-mobile.html` | 1. 纯静态消费 `articles.json`（严格按 `published_at` 从新到旧，`undated` 置底并显式渲染虚线边框 `源站未标日期` 标签）；<br>2. 多维客户端筛选：关键词/思维模型搜索 + 困境下拉 + 帮助类型分段按钮（`全部`/`方法论`/`换个视角`/`安慰共鸣`/`榜样案例`）+ 受控标签 (`tags.json`) 胶囊栏；<br>3. 文章卡片展示标准化日期、`est_minutes`（`约 N 分钟`）、作者链接、外链 `↗`、`ReadToggle`、`summary`、`mental_models` 胶囊、`decision_scenarios` 适用场景及受控 `tags`。 | `app/articles/page.tsx`, `components/ArticlesTimelineClient.tsx`（新建）, `lib/data.ts`, `lib/types.ts`, `lib/format.ts` |
| **委员会全景 `/members/`** | `members-desktop.html`, `members-mobile.html` | 1. 在画廊卡片 / 名录索引双视图及桌面端 `300px` 悬停预览侧栏基础上，新增**受控标签筛选**与**按最新收录文章排序**；<br>2. 清除 `438`、`全部 14 项困境` 等硬编码，动态显示 `groups.flatMap(g => g.dilemmas).length` 与实际委员数。 | `app/members/page.tsx`, `components/MembersClient.tsx`, `components/MemberCard.tsx` |
| **委员人物志 `/members/[id]/`** | `member-detail-desktop.html`, `member-detail-mobile.html` | 1. 保持 4:8 人物志抬头与 7:5 简介/思想透镜+「何时请教 TA」布局；<br>2. **阅读列表严格按 `published_at` 由新到旧展示**：每条展示标准化日期或显式 `源站未标日期` 虚线标签、`est_minutes`、`mental_models` 胶囊、`decision_scenarios` 适用场景与受控 `tags`；`signature_article_id` 以朱砂 `"代表篇"` 角标原位高亮，**不打乱日期倒序**。 | `app/members/[id]/page.tsx` |
| **困境专题馆 `/dilemmas/` & `/dilemmas/[id]/`** | `dilemmas-desktop.html`, `dilemma-detail-desktop.html`, `dilemma-detail-mobile.html` | 1. 概览页动态分组展示各困境馆主命中人数、例句与核心思维模型提示；<br>2. 详情页顶部增加该困境高频 `mental_models` 聚合胶囊条，主推荐列表展示推荐理由、首读篇目日期/`est_minutes`/`decision_scenarios`/`mental_models` 与 `SaveButton`；<br>3. 若 `dilemmas.json` 含 `aliases`，`generateStaticParams` 为旧 ID 生成 `<meta http-equiv="refresh">` + canonical 静态兼容跳转页。 | `app/dilemmas/page.tsx`, `app/dilemmas/[id]/page.tsx` |
| **我的收藏 `/board/`** | `board-desktop.html`, `board-mobile.html` | 1. **100% 向后兼容本地存储与分享契约**：保持 `lifeboard.saved.v2`（兼容迁移 `lifeboard.v1`）、`#v2.<ids>`（兼容 `#v1.<dilemmas>.<ids>`）与主题键 `color-scheme`；<br>2. 新增名册操作栏「打印名册」（`@media print` A5/整洁打印样式）、单卡片展示最近/代表篇日期与 `mental_models`、对已淘汰分享 ID 优雅跳过并提示；<br>3. 底部保留「此刻的备忘（仅保存在本机浏览器，永不进入分享链接）」。 | `app/board/page.tsx`, `components/BoardClient.tsx`, `lib/saved-storage.ts` |
| **Skill 与关于页** | 沿用全站统一壳层 | 动态替换 `/skill/` 与 `/about/` 中的旧数字（`438`、`591`、`14`、`四百余位`），同步最新文章时间线、受控标签与思维模型说明。 | `app/skill/page.tsx`, `app/about/page.tsx` |

---

## 4. 数据字段与无障碍底线检查表（M4b 自检用）

1. **只读数据消费**：前端仅只读消费 `lifeboard/web/public/data/{authors,articles,dilemmas,tags,search-index}.json`。
2. **阅读时长兼容**：`readingMinutes(art.est_minutes, art.char_count)` 优先使用正整数 `est_minutes`（`约 N 分钟`），仅在缺失时回退 `char_count / 400`。
3. **日期诚实标注**：`published_at` 为 `null` 或 `date_status === "undated"` 时显式渲染 `源站未标日期` 虚线标签并统一置于有日期条目之后，不伪造年份。
4. **响应式与无障碍**：移动端（`375px`）零横向溢出、所有可交互按钮高度 `min-h-[44px]`（或 `>= 40px` + 充裕边距）、`focus-visible` 2px 强调环、长列表保留 `.cv-card` / `.cv-row` `content-visibility: auto`。
