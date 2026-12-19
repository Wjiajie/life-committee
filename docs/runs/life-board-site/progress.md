# 进度交接：人生董事会（纯静态网站 + Agent Skill）

## 当前状态

已完成架构简化与全面重构，目标收束为**纯静态网站（`lifeboard/web`）+ 标准化 Agent Skill（`skills/life-committee`）**：

1. **架构瘦身**：
   - 删除旁路目录：`ebook/`、`industry-studies/`、`docs/runs/author-epub/`、`docs/runs/nev-industry-research/`。
   - 删除全部服务端/认证/数据库/站内 Agent（26 个文件，移除 `iron-session`、`jose`、`postgres`、`zod` 依赖）与旧 `/convene` 问卷页。
   - 移出 `lifeboard/web/public/avatars/` 中未被引用的 136 张原图（42.5 MB）至 `data/work/avatars-raw/`（保留 121 张水墨肖像）。
   - `next.config.ts` 切换为 `output: "export"` + `trailingSlash: true`，彻底去除 Google Fonts 外链。
2. **数据充实（100% 覆盖，0 errors）**：
   - 基于本地 `fragments/` 与 `sources.json` 完成 15 批离线原创提炼，补齐全部 **438 位委员档案**（`role / bio / lens / when_to_consult / quote_hook / primary_dilemmas / primary_site / related`）与 **591 篇文章原创导读与困境标注**，移除旧模板草稿 `batch-draft-topic.json`。
   - `python -m lifeboard export` 同步输出至 `lifeboard/web/public/data/` 与 `skills/life-committee/references/`。
3. **静态网站双主题改版（「昼 · 策展画廊 / 夜 · 思想沙龙」）**：
   - 亮色为精修 C（`#FAFAFA` 画布 + `#111110` 炭黑 + 策展红 `#A62626`）；暗色为精修 E（`#0D0D0F` 黑曜 + `#ECEBE4` 象牙 + 香槟暖金 `#D4A574`），统一 `2px–4px` 建筑微圆角，移除 `.paper-grain` 做旧纸纹。
   - 零闪烁主题切换（`<meta name="color-scheme">` + 同步内联脚本 + `light-dark()` + 底层三态/顶栏两态还原逻辑）、暗房银盐肖像处理与瑞士策展 Monogram、原生 `<dialog closedby="any">` 全局 `⌘K` / `/` 检索（按需加载 107 KB `search-index.json`）、委员会名录索引悬停预览侧栏、滚动自动隐藏顶栏。
   - 完整静态路由：首页、委员会全景（画廊/名录双视图）、438 篇委员人物志（精简 RSC 载荷，`out/` 体积从 84.38 MB 降至 78.21 MB）、14 座困境专题馆、纯本地收藏夹、远程直连版 Skill 指南页、关于页、404 页。
4. **Agent Skill**：
   - 交付 `skills/life-committee/`（`SKILL.md`、`scripts/lookup.py`、`references/{members,dilemmas}.json`、`README.md`）。

## 本地构建与预览

```bash
uv run python -m lifeboard check
uv run python -m lifeboard export
cd lifeboard/web
npm run build
# 预览纯静态产物
python -m http.server 4173 -d out
```

## 注意事项

- `lifeboard/web/.env.local` 仍保留在本地（已 `.gitignore`），本项目已不再需要任何环境变量，可按需自行删除。
- 所有改动均未提交 git，待人工复核后授权提交。
