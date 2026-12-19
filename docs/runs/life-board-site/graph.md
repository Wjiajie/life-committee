# 节点图：人生董事会网站

## 立项

| 项 | 内容 |
|----|------|
| 任务 | 从作者目录做出「人生董事会」产品：按困境召集 5 席董事，读原文；后续支持账号与用户数据 |
| 交付物 | Next.js 应用（`lifeboard/web`）+ Python 推荐核心（`lifeboard/core`）+ 策展数据（`data/curated/lifeboard/`、扩展 `catalog`）+ 阿里云可部署产物 |
| 验收标准 | 见设计方案 §9；M0 见下方节点检查 |
| 起始材料 | `docs/design/life-board-site.md`（§10 已拍板）、`data/catalog/*`、`AGENTS.md`、`ARCHITECTURE.md` |
| 变更范围 | `lifeboard/`、`data/curated/lifeboard/`、`docs/runs/life-board-site/`、`docs/design/`；扩展 `catalog` 与 `ARCHITECTURE.md` 时单独说明；不提交正文 `fragments/` 进公开站 |
| 执行上限 | 按里程碑推进；M0 本会话完成可代码化部分，校准批留给用户标注 |

## 阶段

```
M0 决策与校准 → M1 应用骨架与视觉 → M2 数据补齐 → M3 召集与董事会 → M4 上线打磨 → M5 账号与云端
```

## M5 节点（账号先于对话首页，设计 §10.1）

| 节点 | 类型 | 输入 | 产物 | 检查 |
|------|------|------|------|------|
| M5-A 数据模型与 RLS | 代码 | §10.1 | `lifeboard/web/db/migrations/001_*.sql` | users/conversations/messages/boards；RLS 按 `app.user_id`；FORCE RLS |
| M5-B Authing 骨架 | 代码 | Authing OIDC | `lib/auth/*`、`/api/auth/*`、`.env.example`、登录入口 | 无密钥时有 DEV_BYPASS；登录态只来自服务端 session |
| M5-C 董事会云端 API | 代码 | M5-A、M5-B | `GET/PUT/DELETE /api/board` | 未登录 401；只能读写自己的 board |
| M5-D UI 对接 | 代码 | M5-B、M5-C | 顶栏登录态；`/board` 登录后走云端 | 本地仍可作访客缓存；登录后以云端为准 |
| M5-E 架构文档 | 文档 | 以上 | `ARCHITECTURE.md`、`progress.md`、`checks.md` | 标明依赖方向与密钥不入库 |

边：M5-A ∥ M5-B → M5-C → M5-D → M5-E。

## M5.5 节点（访客试聊 + Tool-calling；设计 §10.1–10.2）

| 节点 | 类型 | 输入 | 产物 | 检查 |
|------|------|------|------|------|
| M5.5-A 工具契约 | 代码 | §10.1 #12 | `lib/agent/tools.ts`、`dilemmas-index.ts` | `list_dilemmas` / `propose_dilemmas` / `compose_board`；席位只来自 `boards.json` |
| M5.5-B 试聊 BFF | 代码 | M5.5-A、§10.2 | `/api/chat`、`lib/agent/run.ts`、`llm.ts` | 未登录不落库；无密钥走启发式；有 `ZHIPU_API_KEY` 走 Flash tool-calling；IP 限流 |
| M5.5-C 对话首页 | 代码 | M5.5-B | `ChatHome` 替换首页点选主路径 | 可对话澄清 → 组席预览 → `/convene`；保留点选标签兜底 |
| M5.5-D 文档 | 文档 | 以上 | `ARCHITECTURE.md`、`progress.md`、`checks.md` | 标明 Agent 依赖方向与「禁止 LLM 编席」 |

边：M5.5-A → M5.5-B → M5.5-C → M5.5-D。

说明：真实 Authing/RDS 联调仍属 M5-B/C「未解决」；不阻塞 M5.5 试聊骨架。登录用户对话持久化另开节点。

## M0 节点

| 节点 | 类型 | 输入 | 产物 | 检查 |
|------|------|------|------|------|
| M0-A 困境体系落盘 | 判断（已拍板） | 设计 §3.2 | `data/curated/lifeboard/dilemmas.json` | 14 项、4 组；每项有 id/name/example；id 稳定 |
| M0-B 收录过滤基线 | 代码 | `data/catalog/*`、拍板（排除编辑部与 Notion 原发） | `docs/runs/life-board-site/reports/inclusion-baseline.{json,md}` | 排除 `ouranswers-editors` 及其全部文章；站内作者/文章数可复算 |
| M0-C 主站点推导报告 | 代码 | authors + sources | `docs/runs/life-board-site/reports/primary-sites.{json,md}` | 分类计数与设计 §1.3 同量级；输出待复核清单 |
| M0-D 评估场景 | 判断 | 设计 §2.3、目录 | `docs/runs/life-board-site/eval-scenarios.md` | 恰好 20 条；每条有用户原话、建议困境、必须/不应出现的委员（可用 id） |
| M0-E 校准批模板 | 代码+判断 | 过滤后文章、困境体系 | `data/curated/lifeboard/annotations/batch-00-calibration.json` + 人读清单 | 25 篇；无编辑部；专题/作者尽量分散；字段符合 §3.3；`review.status=pending_user` |

边：M0-A ∥ M0-B ∥ M0-C ∥ M0-D ∥ M0-E（互相独立，可并行）；全部完成后更新 `checks.md` / `progress.md`，用户完成校准标注后进入 M1。

代码节点：M0-B、M0-C、M0-E 的抽样脚本。

## 收尾清单（M0）

- [ ] `dilemmas.json` 存在且 14 项
- [ ] inclusion 基线：编辑部 0 篇进站；计数有文件
- [ ] 主站点报告：有分类统计与待复核列表
- [ ] `eval-scenarios.md` 20 条
- [ ] 校准批 25 篇模板就绪，等待用户标注
- [ ] `graph.md` / `checks.md` / `progress.md` 已更新
