# 浏览器实测验收报告 (`browser-verification.md`)

> 阶段：Milestone 4b（纯静态前端重设计落地与真实浏览器验收）  
> 验证时间：2026-12-19  
> 目标工程：`lifeboard/web/`（静态导出目录 `lifeboard/web/out/`）  
> 验证环境：Windows 11 + Python `http.server` + Google Chrome Headless（CDP 协议自动化实测）

---

## 1. 构建与静态导出门禁

在 `lifeboard/web/` 目录下依次执行：

| 检查命令 | 结果 | 详情 |
|---|---|---|
| `npm run lint` | 通过（exit 0） | ESLint 0 errors, 0 warnings |
| `npx tsc --noEmit` | 通过（exit 0） | TypeScript 严格类型检查零错误 |
| `npm run build` | 通过（exit 0） | Next.js 16.4.6 (`output: "export"`) 生成 **408 个静态页面**至 `lifeboard/web/out/` |

静态页面覆盖：`/`、`/_not-found`、`/about/`、`/articles/`、`/board/`、`/dilemmas/`、15 个 `/dilemmas/[id]/`（含 `ai-shift`）、`/members/`、383 个 `/members/[id]/`、`/skill/`。

---

## 2. 桌面端与移动端页面渲染及视口溢出现场检查

### 2.1 桌面端（`1280 × 800`）

| 路由 | 页面标题 (`<title>`) | 主标题 (`<h1>`) | `scrollWidth / innerWidth` | 横向溢出 | 旧硬编码命中 (`438/591/十四...`) |
|---|---|---|---|---|---|
| `/` | `人生董事会 · Life Committee` | `在喧嚣与变局中，校准你的思考坐标系。` | `1265 / 1280` | 无 | 0 |
| `/articles/` | `文章时间线 · 人生董事会` | `文章时间线` | `1265 / 1280` | 无 | 0 |
| `/members/` | `委员会全景 · 人生董事会` | `委员会全景` | `1265 / 1280` | 无 | 0 |
| `/members/ethan-mollick/` | `Ethan Mollick · 人生董事会` | `Ethan Mollick` | `1265 / 1280` | 无 | 0 |
| `/members/paul-graham/` | `保罗·格雷厄姆 · 人生董事会` | `保罗·格雷厄姆` | `1265 / 1280` | 无 | 0 |
| `/dilemmas/` | `困境专题馆 · 人生董事会` | `从你此刻的困惑出发` | `1265 / 1280` | 无 | 0 |
| `/dilemmas/ai-shift/` | `AI 时代重构 · 困境馆 · 人生董事会` | `AI 时代重构` | `1265 / 1280` | 无 | 0 |
| `/board/` | `我的收藏 · 人生董事会` | `我的董事会名册` | `1265 / 1280` | 无 | 0 |
| `/skill/` | `配套 AI Skill · 人生董事会` | `在你的 AI 客户端里召集董事会` | `1265 / 1280` | 无 | 0 |
| `/about/` | `关于与版权 · 人生董事会` | `关于人生董事会` | `1265 / 1280` | 无 | 0 |

### 2.2 移动端（`375 × 812`, `deviceScaleFactor: 2`）

| 路由 | `scrollWidth / innerWidth` | 横向溢出 | 结论 |
|---|---|---|---|
| `/` | `375 / 375` | 无 | 正常（抽屉菜单含 `/`, `/articles/`, `/members/`, `/dilemmas/`, `/skill/`, `/about/` 可正常展开收起） |
| `/articles/` | `375 / 375` | 无 | 正常 |
| `/members/` | `375 / 375` | 无 | 正常 |
| `/members/ethan-mollick/` | `375 / 375` | 无 | 正常 |
| `/members/paul-graham/` | `375 / 375` | 无 | 正常 |
| `/dilemmas/` | `375 / 375` | 无 | 正常 |
| `/dilemmas/ai-shift/` | `375 / 375` | 无 | 正常 |
| `/board/` | `375 / 375` | 无 | 正常 |
| `/skill/` | `375 / 375` | 无 | 正常 |
| `/about/` | `375 / 375` | 无 | 正常 |

---

## 3. 核心交互与严格日期倒序验证

| 验证项 | 实测结果 | 结论 |
|---|---|---|
| **`/articles/` 全量日期倒序** | 点击「展开全部」渲染全部 **576 篇**：前 **508 篇**有日期（首 3 篇 `2026-11-30`、`2026-11-29`、`2026-11-24`）严格单调非增，后 **68 篇** `undated` 置于有日期条目之后，并显示「源站未标日期」分组提示条 (`orderOk: true`) | 通过 |
| **`/articles/` 筛选与已读持久化** | 困境切换为 `ai-shift` 匹配 **48 篇**；点击 `标为已读` 切换 `aria-pressed="true"` 并持久化写入 `localStorage["lifeboard.saved.v2"].readArticles` | 通过 |
| **`/members/[id]/` 日期倒序与代表篇角标** | • `ethan-mollick`：3 篇（`2026-11-30`, `2026-08-31`, `2026-05-26`），`orderOk: true`，1 枚「代表篇」角标；<br>• `paul-graham`：18 篇（`2024-10-01` → `2002-02`），`orderOk: true`，1 枚「代表篇」角标；<br>• `tiago-forte`：5 篇（`2016-04-21`, `2016`, `2016`, `2016`, `UNDATED`），`orderOk: true`，1 枚「代表篇」角标，1 枚「源站未标日期」虚线角标置底 | 通过 |
| **`/members/` 筛选与排序** | 困境下拉显示动态项 `全部 15 项困境`；切换排序为「按最新收录文章」后首卡更新为 `Ethan Mollick` | 通过 |
| **`/dilemmas/ai-shift/` 专题馆** | 展示主推荐 20 位委员与 70 处思维模型跳转链接 | 通过 |
| **昼 / 夜双主题切换** | 点击主题按钮后 `<meta name="color-scheme">` 由 `light dark` 切换为 `dark`，`body` 背景色由 `rgb(250, 250, 250)` 变为 `rgb(13, 13, 15)`，`localStorage["color-scheme"] = "dark"`，再次点击恢复 `light dark` | 通过 |
| **全局检索 `⌘K` (`CommandSearch`)** | 打开 `<dialog>`，检索 `第一性原理` 命中 5 条（含受控标签 `#第一性原理`），弹窗底栏动态显示 `383 委员 · 576 篇 · 15 困境 · 30 标签` | 通过 |
| **`/board/` 收藏、打印与分享兼容** | • 收藏委员后卡片正常展示，备忘 `<textarea>` 实时持久化至 `localStorage["lifeboard.saved.v2"].note`；<br>• `#v1.lost.paul-graham,retired-old-999` 与 `#v2.paul-graham,retired-old-id-999` 均正确识别有效委员并提示已自动跳过旧 ID；<br>• 页面提供「打印名册」按钮与 `@media print` 样式 | 通过 |

---

## 4. 浏览器控制台与网络异常检查

- **`console.error` 数量**：`0`
- **`pageerror`（未捕获 JS 异常）数量**：`0`
- **静态资源请求失败（HTML / JS / CSS / JSON / PNG / SVG）**：`0`
- **补充技术观察（Windows 下 Next.js 16.4.6 静态导出路径分隔符说明）**：
  - 在 Windows 本地执行 `next build` 时，Next.js `16.4.6` 内部的 `node_modules/next/dist/esm/export/index.js`（第 689 行）对反斜杠路径调用 `convertSegmentPathToStaticExportFilename()` 时仅替换 `/` 为 `.`，导致磁盘生成子目录 `out/articles/__next.articles/__PAGE__.txt` 而非平铺文件 `out/articles/__next.articles.__PAGE__.txt`，因此在 Windows 本地 `http.server` 静态预览下 `<Link>` 预取请求会产生静默 404（浏览器会自动降级为正常导航，无 `console.error` 与 `pageerror`）。在 Linux / Cloudflare Pages CI 环境下该上游路径分隔符为 `/`，会正常生成平铺 `.txt` 文件返回 200。

---

## 5. 总结

- 全站已完成 Stitch 重设计落地，清除了全部旧硬编码数字（`438`、`591`、`14`、`四百余位`、`十四座`、`约八成` 等），所有计数均由 `lifeboard/web/public/data/*.json` 动态计算。
- 桌面端与移动端 10 个核心路由均正常渲染、零横向溢出、严格日期倒序准确、全部交互与本地存储/分享向后兼容链路实测通过。
