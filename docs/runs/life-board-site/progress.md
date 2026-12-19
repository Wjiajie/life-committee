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
3. **静态网站重设计**：
   - 「纸上石庭 / 思想书阁」编辑排版风格，统一 4:5 水墨肖像（`mix-blend-multiply` 融纸）与藏书票印谱画框。
   - 完整静态路由：首页（随机偶遇 + 14 座困境馆入口 + 精选/一文封神卷宗 + Skill 联动）、委员会全景（多维筛选 + 画廊/名录双视图）、438 篇委员人物志（含思想近邻与文章已读标记）、14 座困境专题馆、纯本地收藏夹（`localStorage` + `#v2.` 分享链接 + 撤销 + 本机私密备忘）、Skill 指南页、关于页、404 页。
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
