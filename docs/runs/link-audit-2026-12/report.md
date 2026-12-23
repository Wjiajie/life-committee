# 人生董事会（life-committee）全量链接核查与长半衰期文章补充报告（2026-12）

> 本报告由核查与评审台账确定性生成，仅记录公开元数据、链接状态、处置动作与验证结果；不含任何文章正文、参考目录期数标记或敏感配置。

## 1. 总览与全流程漏斗指标（Overview & Metrics）

### 1.1 核心规模变化

| 阶段 | 委员总数 | 保留文章总数 | 受控标签 | 含主站点委员数 | 关键变更说明 |
|---|---:|---:|---:|---:|---|
| 基线（审计前导出） | 382 | 589 | 30 | 349（含非独立站点自动推导规则前基线） | R1 覆盖全部 382 位委员与 589 篇文章（585 个唯一 URL） |
| R1/M2 链接修复与淘汰后 | 382 | 587 | 30 | — | 修复/升级 34 篇、核验保留特殊可达 26 篇、全网无可用出处淘汰 2 篇（零委员级联淘汰） |
| R2/M3 源站补充与最终导出 | 382 | 632 | 30 | 344 | 新增独立站点主站覆写 5 位；经独立 Judge 审核新增 45 篇 `sup-*` 长半衰期文章 |

### 1.2 R1 全量链接核查与 M2 处置漏斗

| 维度 | 类别 / 动作 | 篇数 | 说明 |
|---|---|---:|---|
| M1 初筛分类 | `OK`（常规可达 `full_ok` 503 + `pdf_ok` 24 + 特殊可达 14） | 541 | 全部经过 Tier 1 HTTP/PDF 或 Tier 2 真实浏览器正文一致性核验 |
| M1 初筛分类 | `ANCHOR_OR_CANONICAL_UPGRADE` | 29 | 重复锚点拆分、通用 Substack/重定向链接规范化、反爬/跳转源升级 |
| M1 初筛分类 | `BROKEN` | 18 | 404/502/503/403/TLS 失效/超时 |
| M1 初筛分类 | `MISMATCH` | 1 | 重定向至 `/welcome` 软报错 |
| M2 核验处置（总计 62 篇） | `upgraded_canonical` + `upgraded_anchor` | 21 | 16 篇规范永久地址升级 + 5 篇精确章节/单集锚点拆分 |
| M2 核验处置（总计 62 篇） | `replaced_live` + `replaced_wayback` + `verified_live_restored` | 18 | 9 篇替换为活跃一手原文 URL + 8 篇 Wayback 完整原文快照 + 1 篇短暂 503 恢复实测 200 |
| M2 核验处置（总计 62 篇） | `kept_canonical_verified` + `kept_anchor_verified` | 7 | 6 篇规范源站经快照复核正文一致后保留 + 1 篇 `#part-1` 锚点实测保留 |
| M2 核验处置（总计 62 篇） | `kept_soft_paywall_ok` + `kept_wayback_ok` + `kept_wechat_ok` | 14 | 14 篇特殊可达 `OK` 复查无更优免费作者官方页后保留 |
| M2 核验处置（总计 62 篇） | `deleted` | 2 | `vol0029-c04`（Julian Shapiro）、`vol0119-c01`（Herbert Simon）全网无可用全文出处，按规则淘汰 |

### 1.3 R2 源站排查、`primary_site: null` 补查与 Agent-as-Judge 评审漏斗

| 环节 | 统计项 | 数量 | 说明 |
|---|---|---:|---|
| 382 位委员扫库覆盖 | `scanned_no_new_fit` | 122 | 已完成原始出处扫库，现有收录已较完整或近期篇目不满足长半衰期三项标准 |
| 382 位委员扫库覆盖 | `scanned_found_candidates` | 42 | 成功发现并打包候选进入独立 Judge 评审的委员数 |
| 382 位委员扫库覆盖 | `blocked_after_tier2` | 19 | 经 Tier 2 浏览器及多路检索仍受强验证拦截或无归档更新 |
| 382 位委员扫库覆盖 | `historical_or_static` | 64 | 已故经典作者或静态一次性作品，无新发表文章 |
| 382 位委员扫库覆盖 | `no_independent_site` | 135 | 无独立个人博客/专栏（仅综合媒体、社交平台或静态引文） |
| 33 位 `primary_site: null` 补查 | 发现独立站点并写入覆写 | 5 | `helen-pluckrose`, `jimmy-soni`, `n-gregory-mankiw`, `paul-buchheit`, `sarah-cooper` |
| 33 位 `primary_site: null` 补查 | 平台主页/无个人站/已故/政策排除 | 28 | 社区或平台主页 7 位、Notion 政策排除 1 位、确认无个人站 9 位、历史/已停站 11 位 |
| 独立评审（Agent-as-Judge） | 打包送审候选（Panel A/B/C，5 批） | 65 | 每批 10–15 篇，独立子代理逐篇核验真实正文与三项准入标准 |
| 独立评审（Agent-as-Judge） | 评审通过（`PASS`） | 47 | Panel A: 22/26，Panel B: 20/26，Panel C: 5/13 |
| 独立评审（Agent-as-Judge） | 评审淘汰（`REJECT`） | 18 | 未达长半衰期标准、时效工具评测、社媒短随感或浅层综述 |
| 独立评审（Agent-as-Judge） | Judge `PASS` 后二次去重拦截 | 2 | `cand_02_07`（Ivan Zhao）、`cand_03_01`（Gurwinder Bhogal）已在 M2 升级至同一规范 URL，防重排除 |
| 最终新增入库 | `supplemental_articles.json` + `batch-17.json` | 45 | 全部通过 `has_verbatim_leak()` 零照抄校验与 `lifeboard check` |

## 2. R1 完整核查与处置明细表（62 项：18 BROKEN + 1 MISMATCH + 29 ANCHOR/CANONICAL + 14 特殊 OK）

| 文章 ID | 作者 | 标题 | M1 分类（子状态） | 处置动作 | 原 URL | 新 URL / 处置说明 |
|---|---|---|---|---|---|---|
| `sup-henrik-karlsson-2` | `henrik-karlsson` | A project of one’s own | `OK` (`soft_paywall_ok`) | `kept_soft_paywall_ok` | `https://www.henrikkarlsson.xyz/p/a-project-of-ones-own` | `https://www.henrikkarlsson.xyz/p/a-project-of-ones-own` — M1 已实测验证内容与作者一致（soft_paywall_ok），无更优免费作者官方页，保留现行 URL |
| `sup-adam-mastroianni-1` | `adam-mastroianni` | Actually good advice | `OK` (`soft_paywall_ok`) | `kept_soft_paywall_ok` | `https://www.experimental-history.com/p/actually-good-advice` | `https://www.experimental-history.com/p/actually-good-advice` — M1 已实测验证内容与作者一致（soft_paywall_ok），无更优免费作者官方页，保留现行 URL |
| `vol0072-c06` | `frederick-wiseman` | 顶级纪录片导演是如何工作的？？ | `OK` (`soft_paywall_ok`) | `kept_soft_paywall_ok` | `https://www.theparisreview.org/interviews/7210/the-art-of-documentary-no-1-frederick-wiseman` | `https://www.theparisreview.org/interviews/7210/the-art-of-documentary-no-1-frederick-wiseman` — M1 已实测验证内容与作者一致（soft_paywall_ok），无更优免费作者官方页，保留现行 URL |
| `vol0123-c03` | `andrew-mcluhan` | 编译长文｜新媒介法则 | `ANCHOR_OR_CANONICAL_UPGRADE` (`generic_substack_redirect`) | `upgraded_canonical` | `https://substack.com/home/post/p-181691242` | `https://www.a16z.news/p/laws-of-new-media` — Substack 通用链接升级为规范永久地址 a16z.news/p/laws-of-new-media（HTTP 200） |
| `vol0116-c01` | `joel-mokyr, sonal-chokshi` | 2025 年诺贝尔奖得主乔尔·莫基尔访谈：技术进步如何促进经济增长 | `ANCHOR_OR_CANONICAL_UPGRADE` (`domain_redirect`) | `upgraded_canonical` | `https://a16zcrypto.com/posts/article/joel-mokyr-tech-progress-economic-growth/` | `https://a16zfrontier.com/posts/article/joel-mokyr-tech-progress-economic-growth/` — 域名跳转升级为规范地址 a16zfrontier.com（HTTP 200） |
| `vol0111-c04` | `gurwinder-bhogal` | 社交媒体如何偷走你的时间 | `ANCHOR_OR_CANONICAL_UPGRADE` (`generic_substack_redirect`) | `upgraded_canonical` | `https://substack.com/home/post/p-170001065` | `https://www.gurwinder.blog/p/how-social-media-shortens-your-life` — Substack 通用链接升级为作者独立域 gurwinder.blog（HTTP 200） |
| `vol0109-c04` | `michael-hudson` | 迈克尔·赫德森：从巴比伦到华尔街——银行家如何让你变穷 | `ANCHOR_OR_CANONICAL_UPGRADE` (`cloudflare_turnstile`) | `kept_canonical_verified` | `https://www.nakedcapitalism.com/2025/08/michael-hudson-from-babylon-to-wall-street-how-bankers-make-you-poor.html` | `https://www.nakedcapitalism.com/2025/08/michael-hudson-from-babylon-to-wall-street-how-bankers-make-you-poor.html` — nakedcapitalism.com 为该访谈文字稿原始首发页（作者官网未收录），已通过 Wayback 快照核验 77451 字全文完全匹配，保留现行规范 URL |
| `vol0119-c05` | `andrew-huberman` | ADHD 与任何人都能提升专注力的方法 | `ANCHOR_OR_CANONICAL_UPGRADE` (`path_redirect_third_party`) | `upgraded_canonical` | `https://scripod.com/episode/63zpy4adlcd6k6yfgyk7fvev/transcript` | `https://www.hubermanlab.com/episode/essentials-adhd-how-anyone-can-improve-their-focus` — 从第三方转录站 scripod.com 升级为官方 hubermanlab.com 单集页（HTTP 200，49765 字） |
| `vol0107-c03` | `adam-mastroianni` | 热爱的表现是具体 | `ANCHOR_OR_CANONICAL_UPGRADE` (`generic_substack_redirect`) | `upgraded_canonical` | `https://substack.com/home/post/p-166676460` | `https://www.experimental-history.com/p/face-it-youre-a-crazy-person` — Substack 通用链接升级为作者独立域 experimental-history.com（HTTP 200） |
| `vol0099-c03` | `lee-bressler` | LLMs：电力炼就的智能引擎 | `MISMATCH` (`redirect_to_welcome`) | `replaced_wayback` | `https://leebressler.substack.com/p/llms-convert-electricity-into-intelligence-fff` | `https://web.archive.org/web/20250514143557/https://leebressler.substack.com/p/llms-convert-electricity-into-intelligence-fff` — 作者将 Substack 设为私密导致重定向至 /welcome，核验 Wayback Machine 2025-05-14 完整原文快照（10540 字） |
| `vol0108-c03` | `andy-masley` | 学习的策略 | `ANCHOR_OR_CANONICAL_UPGRADE` (`subdomain_redirect`) | `upgraded_canonical` | `https://andymasley.substack.com/p/strategies-for-learning` | `https://blog.andymasley.com/p/strategies-for-learning` — Substack 子域升级为作者独立域 blog.andymasley.com（HTTP 200） |
| `vol0095-c03` | `elna-schutz` | 你就是你的身体：身体即自我：如何找回身心合一的归属 | `ANCHOR_OR_CANONICAL_UPGRADE` (`path_redirect`) | `upgraded_canonical` | `https://psyche.co/ideas/you-are-your-body-heres-how-to-feel-more-at-home-in-it` | `https://psyche.co/guides/you-are-your-body-heres-how-to-feel-more-at-home-in-it` — 路径 /ideas/ 迁移至 /guides/ 规范地址（HTTP 200） |
| `vol0052-c05` | `drew-austin` | 协议造不出金字塔 | `BROKEN` (`http_404`) | `replaced_live` | `https://summerofprotocols.com/wp-content/uploads/2023/12/02-AUSTIN-2023-12-13.pdf` | `https://files.protocolized.io/02-AUSTIN-2023-12-13.pdf` — Summer of Protocols 迁移至 protocolized.io 官方 PDF 库，实测 HTTP 200（16 页完整论文） |
| `vol0022-c07` | `karri-saarinen` | Linear 是如何构建产品 How Linear builds product | `OK` (`soft_paywall_ok`) | `kept_soft_paywall_ok` | `https://www.lennysnewsletter.com/p/how-linear-builds-product` | `https://www.lennysnewsletter.com/p/how-linear-builds-product` — M1 已实测验证内容与作者一致（soft_paywall_ok），无更优免费作者官方页，保留现行 URL |
| `vol0033-c05` | `ethan-evans` | 职场中的魔力循环 | `OK` (`soft_paywall_ok`) | `kept_soft_paywall_ok` | `https://www.lennysnewsletter.com/p/the-magic-loop` | `https://www.lennysnewsletter.com/p/the-magic-loop` — M1 已实测验证内容与作者一致（soft_paywall_ok），无更优免费作者官方页，保留现行 URL |
| `vol0076-c07` | `seth-godin` | 不要再说它们是「软技能 」了 | `ANCHOR_OR_CANONICAL_UPGRADE` (`domain_redirect`) | `upgraded_canonical` | `https://ideas.ted.com/soft-skills-and-real-skills/` | `https://www.ted.com/ideas/soft-skills-and-real-skills/` — 域名跳转升级为规范地址 www.ted.com/ideas/...（HTTP 200） |
| `vol0026-c03` | `michael-manapat` | Notion 是如何打造产品的？ | `OK` (`soft_paywall_ok`) | `kept_soft_paywall_ok` | `https://www.lennysnewsletter.com/p/how-notion-builds-product` | `https://www.lennysnewsletter.com/p/how-notion-builds-product` — M1 已实测验证内容与作者一致（soft_paywall_ok），无更优免费作者官方页，保留现行 URL |
| `vol0073-c08` | `mario-gabriele` | 伟大的想法从何而来？ | `ANCHOR_OR_CANONICAL_UPGRADE` (`redirect_tracking_paywall`) | `upgraded_canonical` | `https://thegeneralist.substack.com/p/where-do-great-ideas-come-from?s=r` | `https://www.generalist.com/p/where-do-great-ideas-come-from` — 域名迁移并剥离 ?s=r 追踪参数，升级为 www.generalist.com 规范地址（HTTP 200） |
| `vol0125-c01` | `ezra-klein` | 我们衡量生活的方式，是否从一开始就错了？ | `OK` (`wayback_ok`) | `kept_wayback_ok` | `https://web.archive.org/web/20220323115800/https://www.nytimes.com/2022/02/25/podcasts/transcript-ezra-klein-interviews-c-thi-nguyen.html` | `https://web.archive.org/web/20220323115800/https://www.nytimes.com/2022/02/25/podcasts/transcript-ezra-klein-interviews-c-thi-nguyen.html` — M1 已实测验证内容与作者一致（wayback_ok），无更优免费作者官方页，保留现行 URL |
| `vol0015-c06` | `dai-jinhua` | 对话戴锦华：改变自己是改变世界的开始 | `BROKEN` (`http_502`) | `replaced_live` | `http://wzr-share.wzqmt.com/top/folder17/2021-09-10/oP592TTmR5capX4P.html` | `https://www.douban.com/note/812353414/` — 原 wzr-share 转载页 502，实测智族Life 官方豆瓣长文全文转录页（2021-09-10，7454 字） |
| `vol0012-c06` | `zhang-yiming` | 平常心做非常事 | `OK` (`wechat_ok`) | `kept_wechat_ok` | `https://mp.weixin.qq.com/s/AgvuGQuHjstezvZAA7Wcpw` | `https://mp.weixin.qq.com/s/AgvuGQuHjstezvZAA7Wcpw` — M1 已实测验证内容与作者一致（wechat_ok），无更优免费作者官方页，保留现行 URL |
| `vol0067-c03` | `sven-schnieders` | 何为遍历性？ | `BROKEN` (`http_503`) | `verified_live_restored` | `https://unfashionable.blog/p/an-introduction-to-ergodicity/` | `https://unfashionable.blog/p/an-introduction-to-ergodicity/` — M1 期间站点短暂维护 503，M2 实测已恢复 HTTP 200 并匹配完整正文（11638 字） |
| `vol0060-c03` | `tobi-lutke` | Shopify 创始人的一天是如何度过的？ | `OK` (`wayback_ok`) | `kept_wayback_ok` | `https://web.archive.org/web/20201216171520/https:/www.theobservereffect.org/tobi.html` | `https://web.archive.org/web/20201216171520/https:/www.theobservereffect.org/tobi.html` — M1 已实测验证内容与作者一致（wayback_ok），无更优免费作者官方页，保留现行 URL |
| `vol0069-c03` | `naval-ravikant` | Part1：财富是你睡觉时还在帮你赚钱的资产 | `ANCHOR_OR_CANONICAL_UPGRADE` (`shared_url`) | `upgraded_anchor` | `https://nav.al/rich` | `https://nav.al/seek-wealth` — 从合集页 nav.al/rich 精确拆分至单集官方 URL nav.al/seek-wealth（HTTP 200，2019-02-28） |
| `vol0069-c06` | `naval-ravikant` | Part4：承担起责任，才能发挥影响力 | `ANCHOR_OR_CANONICAL_UPGRADE` (`shared_url`) | `upgraded_anchor` | `https://nav.al/rich` | `https://nav.al/accountability-leverage` — 从合集页 nav.al/rich 精确拆分至单集官方 URL nav.al/accountability-leverage（HTTP 200，2019-04-11） |
| `vol0027-c06` | `kazuo-inamori` | 稻盛和夫告别演讲：如何讲述企业哲学 | `BROKEN` (`http_404`) | `replaced_live` | `https://www.163.com/dy/article/EKL8J7P20514EL4A.html` | `https://finance.sina.cn/chanjing/gl/2019-07-21/detail-ihytcitm3522943.d.html` — 原 163 转载 404，核验《中国企业家》杂志社新浪财经官方账号完整演讲实录（2019-07-21，5814 字） |
| `vol0049-c03` | `peter-kaufman` | 彼得·考夫曼：什么是多学科思维？ | `BROKEN` (`tls_cert_invalid`) | `replaced_live` | `https://latticeworkinvesting.com/2018/04/06/peter-kaufman-on-the-multidisciplinary-approach-to-thinking/` | `https://fs.blog/great-talks/multidisciplinary-approach-thinking-peter-kaufman/` — 原 latticeworkinvesting 证书失效，核验作者授权 Farnam Street 官方演讲全文页面（ego-browser HTTP 200，37735 字） |
| `vol0013-c04` | `brandon-chu` | 人人可用的16个产品管理心智模型 | `BROKEN` (`tls_conn_closed`) | `replaced_live` | `https://blackboxofpm.com/product-management-mental-models-for-everyone-31e7828cb50b` | `https://brandonmchu.com/blog/2018-08-19-product-management-mental-models-for-everyone` — 原 blackboxofpm.com TLS 失效，作者已迁移至个人官网 brandonmchu.com，实测 HTTP 200（18588 字） |
| `vol0127-c03` | `joan-didion` | 论笔记本的意义 | `ANCHOR_OR_CANONICAL_UPGRADE` (`cloudflare_turnstile`) | `replaced_live` | `https://sanmiguelwritersconference.org/wp-content/uploads/2017/10/406-706-Looking-Back-Moving-Forward-Jessica-Handler.pdf` | `http://pdf-objects.com/files/00-On-Keeping-a-Notebook.pdf` — 原 sanmiguelwritersconference.org 文件名疑似错配且 Cloudflare 拦截，替换为已核验全文的 Joan Didion《On Keeping a Notebook》7 页 PDF（HTTP 200） |
| `vol0110-c03` | `james-a-lindsay, helen-pluckrose` | 现代性正在被左右两边吞噬 | `OK` (`wayback_ok`) | `kept_wayback_ok` | `https://web.archive.org/web/20180205174617/https://areomagazine.com/2017/08/22/a-manifesto-against-the-enemies-of-modernity/` | `https://web.archive.org/web/20180205174617/https://areomagazine.com/2017/08/22/a-manifesto-against-the-enemies-of-modernity/` — M1 已实测验证内容与作者一致（wayback_ok），无更优免费作者官方页，保留现行 URL |
| `sup-andy-matuschak-9` | `andy-matuschak` | Satisfaction and progress in open-ended work | `ANCHOR_OR_CANONICAL_UPGRADE` (`bot_captcha`) | `kept_canonical_verified` | `https://blog.andymatuschak.org/post/159979927467/satisfaction-and-progress-in-open-ended-work` | `https://blog.andymatuschak.org/post/159979927467/satisfaction-and-progress-in-open-ended-work` — blog.andymatuschak.org 为作者官方 Tumblr 博客（受 Bunny Shield 人机验证保护），已通过 Wayback 2018-09-09 快照核验全文完全匹配，保留现行官方 URL |
| `sup-andy-matuschak-10` | `andy-matuschak` | Exalting data, missing meaning | `ANCHOR_OR_CANONICAL_UPGRADE` (`bot_captcha`) | `kept_canonical_verified` | `https://blog.andymatuschak.org/post/159340765257/exalting-data-missing-meaning` | `https://blog.andymatuschak.org/post/159340765257/exalting-data-missing-meaning` — blog.andymatuschak.org 为作者官方 Tumblr 博客（受 Bunny Shield 人机验证保护），已通过 Wayback 2018-06-25 快照核验全文完全匹配，保留现行官方 URL |
| `vol0033-c07` | `brandon-chu` | 高效团队的优先级排序指南 | `BROKEN` (`tls_conn_closed`) | `replaced_live` | `https://blackboxofpm.com/ruthless-prioritization-e4256e3520a9` | `https://brandonmchu.com/blog/2017-03-06-ruthless-prioritization` — 原 blackboxofpm.com TLS 失效，作者已迁移至个人官网 brandonmchu.com，实测 HTTP 200（18497 字） |
| `vol0074-c04` | `javier-grillo-marxuach` | 电视剧大师 Marxuach 的十一条工作法则 | `BROKEN` (`http_404`) | `replaced_wayback` | `https://okbjgm.weebly.com/uploads/3/1/5/0/31506003/11_laws_of_showrunning_nice_version.pdf` | `https://web.archive.org/web/20180619040312/http://okbjgm.weebly.com/uploads/3/1/5/0/31506003/11_laws_of_showrunning_nice_version.pdf` — 原站迁至 screenlifementor.com 未保留旧 PDF，核验 Wayback Machine 完整 25 页原始 PDF |
| `vol0034-c03` | `xiang-biao` | 项飚：贴着地皮看世界 | `BROKEN` (`http_404`) | `replaced_wayback` | `http://www.nfcmag.com/article/5546.html` | `https://web.archive.org/web/20150709145916/http://www.nfcmag.com/article/5546.html` — 原南风窗链接 404，核验 Wayback Machine 2015-07-09《南风窗》2015年第10期原文快照（5504 字） |
| `vol0108-c01` | `graydon-hoare` | 永远押注于文本 | `BROKEN` (`timeout`) | `replaced_wayback` | `https://graydon.livejournal.com/196162.html` | `https://web.archive.org/web/20241225050316/https://graydon2.dreamwidth.org/193447.html` — LiveJournal 与 Dreamwidth 均已不可访问，核验 Wayback Machine 2024-12-25 Dreamwidth 完整原文快照（9223 字） |
| `vol0070-c05` | `richard-lewis` | 不同文化的人如何理解时间 | `OK` (`wayback_ok`) | `kept_wayback_ok` | `https://web.archive.org/web/20140603005839/https:/www.businessinsider.com/how-different-cultures-understand-time-2014-5` | `https://web.archive.org/web/20140603005839/https:/www.businessinsider.com/how-different-cultures-understand-time-2014-5` — M1 已实测验证内容与作者一致（wayback_ok），无更优免费作者官方页，保留现行 URL |
| `vol0086-c04` | `george-soros` | 对冲基金教父乔治·索罗斯谈：何为反身性？ | `ANCHOR_OR_CANONICAL_UPGRADE` (`cloudflare_turnstile`) | `upgraded_canonical` | `https://www.tandfonline.com/doi/full/10.1080/1350178X.2013.859415` | `https://www.georgesoros.com/2014/01/13/fallibility-reflexivity-and-the-human-uncertainty-principle-2/` — 从受 Cloudflare 拦截的 tandfonline.com 升级为索罗斯官网免费全文页（HTTP 200，75424 字，2014-01-13） |
| `vol0022-c06` | `jason-pargin` | 这个世界比以往任何时候都需要你 | `OK` (`wayback_ok`) | `kept_wayback_ok` | `https://web.archive.org/web/20121229235022/https:/www.cracked.com/blog/6-harsh-truths-that-will-make-you-better-person` | `https://web.archive.org/web/20121229235022/https:/www.cracked.com/blog/6-harsh-truths-that-will-make-you-better-person` — M1 已实测验证内容与作者一致（wayback_ok），无更优免费作者官方页，保留现行 URL |
| `vol0070-c04` | `jason-ho` | 培养柔术心态 | `BROKEN` (`timeout_conn_closed`) | `replaced_wayback` | `https://qaboom.com/cultivating-a-jiu-jitsu-mindset/` | `https://web.archive.org/web/20130814041512/http://qaboom.com/cultivating-a-jiu-jitsu-mindset/` — 原站 qaboom.com 永久下线，核验 Wayback Machine 2013-08-14 原博客完整原文快照（34539 字） |
| `vol0050-c05` | `john-tierney` | 你有「决策疲劳症」吗？ | `ANCHOR_OR_CANONICAL_UPGRADE` (`bot_or_paywall_empty`) | `kept_canonical_verified` | `https://www.nytimes.com/2011/08/21/magazine/do-you-suffer-from-decision-fatigue.html` | `https://www.nytimes.com/2011/08/21/magazine/do-you-suffer-from-decision-fatigue.html` — 纽约时报官方首发页（已通过 Wayback 2011-10-01 快照核验标题与正文完全一致，补充精准日期 2011-08-17），保留规范官方 URL |
| `vol0022-c03` | `freeman-dyson` | 飞鸟与青蛙 | `ANCHOR_OR_CANONICAL_UPGRADE` (`cloudflare_turnstile`) | `kept_canonical_verified` | `https://www.ams.org/notices/200902/rtx090200212p.pdf` | `https://www.ams.org/notices/200902/rtx090200212p.pdf` — American Mathematical Society 官方期刊 PDF（受 Cloudflare 验证保护），已通过 Wayback 2018-05-27 快照核验 12 页全文匹配且无更好无拦截开源替代，保留官方 URL |
| `vol0035-c06` | `bill-george` | 如何提升你的领导力？ | `BROKEN` (`http_403_access_denied`) | `replaced_live` | `https://projects.iq.harvard.edu/files/wappp/files/discovering_your_authentic_leadership21.pdf` | `https://hbr.org/2007/02/discovering-your-authentic-leadership` — 原哈佛镜像 PDF Akamai 403 拦截，更新为首刊官方出版商 HBR 页面（HTTP 200，soft paywall，另核验哈佛 PDF Wayback 备份存在） |
| `vol0011-c08` | `jeff-bezos` | 亚马逊16条领导力法则 | `ANCHOR_OR_CANONICAL_UPGRADE` (`domain_redirect`) | `upgraded_canonical` | `https://amazon.jobs/content/en/our-workplace/leadership-principles` | `https://atoz.amazon/en-us/discover/leadership-principles` — amazon.jobs 跳转至官方新域 atoz.amazon 规范地址（HTTP 200，已去除 #origurl 参数） |
| `vol0008-c08` | `bowen-h-mccoy` | 苦行僧的启示（The Parable of the Sadhu） | `ANCHOR_OR_CANONICAL_UPGRADE` (`pubmed_cookie_gate`) | `upgraded_canonical` | `https://pubmed.ncbi.nlm.nih.gov/10167597` | `https://hbr.org/1997/05/the-parable-of-the-sadhu` — 从 PubMed 摘要/验证码拦截页升级为首刊官方出版商 HBR 页面（HTTP 200） |
| `vol0018-c07` | `herbert-simon` | 关于学习，我们知道些什么 | `ANCHOR_OR_CANONICAL_UPGRADE` (`cloudflare_turnstile`) | `upgraded_canonical` | `https://onlinelibrary.wiley.com/doi/10.1002/j.2168-9830.1998.tb00363.x` | `https://eldri.ssh.is/images/stories/S%C3%B3knar%C3%A1%C3%A6tlun/heimas%C3%AD%C3%B0a/Herbert%20Simon-What%20We%20Know%20About%20Learning.pdf` — 从受 Cloudflare 拦截的 Wiley 付费墙升级为开放访问的 6 页完整论文 PDF（HTTP 200） |
| `vol0062-c03` | `n-gregory-mankiw` | 《经济学原理》作者曼昆分享：我的6条工作原则 | `BROKEN` (`tls_conn_closed`) | `replaced_wayback` | `https://doi.org/10.1177/056943459604000102` | `https://web.archive.org/web/20170329085151/http://scholar.harvard.edu/files/mankiw/files/my_rules_of_thumb.pdf` — SagePub DOI 连接关闭且哈佛现行站点 Akamai 403，核验 Wayback Machine 2017-03-29 哈佛个人主页 4 页完整 PDF |
| `vol0026-c07` | `peter-drucker` | 德鲁克：必须学会在没有指挥权和控制权的环境中进行管理 | `ANCHOR_OR_CANONICAL_UPGRADE` (`pubmed_cookie_gate`) | `upgraded_canonical` | `https://pubmed.ncbi.nlm.nih.gov/10126150` | `https://hbr.org/1993/05/the-post-capitalist-executive-an-interview-with-peter-f-drucker` — 从 PubMed 摘要/验证码拦截页升级为首刊官方出版商 HBR 页面（HTTP 200） |
| `vol0096-c01` | `clifford-geertz` | 深度游戏：巴厘岛斗鸡笔记 | `OK` (`wayback_ok`) | `kept_wayback_ok` | `https://web.archive.org/web/20170205011535/http://hypergeertz.jku.at/GeertzTexts/Deep_Play.htm` | `https://web.archive.org/web/20170205011535/http://hypergeertz.jku.at/GeertzTexts/Deep_Play.htm` — M1 已实测验证内容与作者一致（wayback_ok），无更优免费作者官方页，保留现行 URL |
| `vol0088-c04` | `j-b-s-haldane` | 论适宜的大小 | `OK` (`wayback_ok`) | `kept_wayback_ok` | `https://web.archive.org/web/20180216202640/https:/irl.cs.ucla.edu/papers/right-size.html` | `https://web.archive.org/web/20180216202640/https:/irl.cs.ucla.edu/papers/right-size.html` — M1 已实测验证内容与作者一致（wayback_ok），无更优免费作者官方页，保留现行 URL |
| `vol0029-c04` | `julian-shapiro` | 小心你人生中的“虚荣指标” | `BROKEN` (`timeout`) | `deleted` | `https://blogdice.com/articles/julian-shapiro/blog-vanity-metrics/` | （已淘汰移除） — 原站 julian.com/blog/vanity-metrics 已下线 404，转载站 blogdice.com 永久超时，Wayback 403 拒绝归档，全网无可用英文原文出处；按 SPEC §3.3 淘汰 |
| `vol0030-c07` | `scott-adams` | 你应该拥有系统而非目标 | `ANCHOR_OR_CANONICAL_UPGRADE` (`hard_paywall_401`) | `kept_canonical_verified` | `https://www.wsj.com/articles/SB10001424052702304626104579121813075903866` | `https://www.wsj.com/articles/SB10001424052702304626104579121813075903866` — WSJ 官方首发页（已通过 Wayback 2015-12-20 快照核验正文匹配，作者个人博客 scottadamssays.com 已关停），补充日期 2013-10-12 并保留 WSJ 官方 URL |
| `vol0085-c04` | `cyril-northcote-parkinson` | 何为帕金森定律？ | `BROKEN` (`tls_decrypt_failure`) | `replaced_wayback` | `https://www.conniff.com/wp-content/uploads/Parkinsons-Law-The-Economist.pdf` | `https://web.archive.org/web/20240630005444/https://www.conniff.com/wp-content/uploads/Parkinsons-Law-The-Economist.pdf` — 原 conniff.com TLS 失败，核验 Wayback Machine 2024-06-30《经济学人》1955-11-19 原文 6 页 PDF 快照 |
| `vol0093-c08` | `mencius` | 《孟子》公孙丑章句 | `ANCHOR_OR_CANONICAL_UPGRADE` (`anti_scraping_wall`) | `upgraded_canonical` | `https://ctext.org/mengzi/gong-sun-chou-i/zhs` | `https://zh.wikisource.org/wiki/%E5%AD%9F%E5%AD%90/%E5%85%AC%E5%AD%AB%E4%B8%91%E4%B8%8A` — 从反爬拦截的 ctext.org 升级为开放古籍规范来源维基文库《孟子/公孫丑上》（ego-browser 实测 4100 字完整古籍原文） |
| `vol0113-c01` | `harry-frankfurt` | 论扯淡：一种比谎言更可怕的语言腐败 | `BROKEN` (`timeout`) | `replaced_live` | `https://www.math.mcgill.ca/rags/JAC/124/bs.html` | `https://www2.csudh.edu/ccauthen/576f12/frankfurt__harry_-_on_bullshit.pdf` — 原 McGill 镜像超时，核验 CSU Dominguez Hills 学术课程托管 20 页完整英文 PDF（HTTP 200） |
| `vol0114-c01` | `alan-watts` | 没有笑声的制度会变得危险 | `ANCHOR_OR_CANONICAL_UPGRADE` (`shared_anchor`) | `kept_anchor_verified` | `https://www.organism.earth/library/document/the-joker#part-1` | `https://www.organism.earth/library/document/the-joker#part-1` — 核验 organism.earth/library/document/the-joker 含精确锚点 #part-1（Part 1 The Game），与本文开篇逐句匹配 |
| `vol0114-c02` | `alan-watts` | 世界不是任务，而是一场游戏 | `ANCHOR_OR_CANONICAL_UPGRADE` (`shared_anchor`) | `upgraded_anchor` | `https://www.organism.earth/library/document/the-joker#part-1` | `https://www.organism.earth/library/document/the-joker#part-2` — 拆分共享锚点，显式覆写精确分章锚点 #part-2（Part 2 The Insight），与本文开篇逐句匹配 |
| `vol0114-c03` | `alan-watts` | 焦虑和笑声其实是一回事 | `ANCHOR_OR_CANONICAL_UPGRADE` (`shared_anchor`) | `upgraded_anchor` | `https://www.organism.earth/library/document/the-joker#part-1` | `https://www.organism.earth/library/document/the-joker#part-3` — 拆分共享锚点，显式覆写精确分章锚点 #part-3（Part 3 The Relief），与本文开篇逐句匹配 |
| `vol0114-c04` | `alan-watts` | 死亡不是终点，而是最大的玩笑 | `ANCHOR_OR_CANONICAL_UPGRADE` (`shared_anchor`) | `upgraded_anchor` | `https://www.organism.earth/library/document/the-joker#part-1` | `https://www.organism.earth/library/document/the-joker#part-4` — 拆分共享锚点，显式覆写精确分章锚点 #part-4（Part 4 The Joke），与本文开篇逐句匹配 |
| `vol0119-c01` | `herbert-simon` | 西蒙的“最后一课”：好奇心杀不死的猫 | `BROKEN` (`tls_conn_closed`) | `deleted` | `https://iiif.library.cmu.edu/file/Simon_box00021_fld01438_bdl0001_doc0001/Simon_box00021_fld01438_bdl0001_doc0001.pdf` | （已淘汰移除） — CMU 档案 PDF iiif.library.cmu.edu 连接失败/502，且 Wayback Machine 与全网均无可用全文存档；按 SPEC §3.3 淘汰 |
| `vol0123-c04` | `ivan-zhao` | 编译长文｜无尽心智：重塑组织与时代的新钢火 | `ANCHOR_OR_CANONICAL_UPGRADE` (`x_post_link`) | `upgraded_canonical` | `https://x.com/ivanhzhao/status/2003192654545539400` | `https://www.notion.com/blog/steam-steel-and-infinite-minds-ai` — 从 X.com 帖子升级为 Notion 官方公司博客全文页 notion.com/blog/steam-steel-and-infinite-minds-ai（HTTP 200，12670 字，2025-12-22，非 notion.so/.notion.site） |
| `vol0130-c18` | `isaiah-berlin` | 狐狸与刺猬 | `BROKEN` (`tls_decrypt_failure`) | `replaced_wayback` | `https://www.arvindguptatoys.com/arvindgupta/hedgehog-berlin.pdf` | `https://web.archive.org/web/20160313030040/http://arvindguptatoys.com/arvindgupta/hedgehog-berlin.pdf` — 原 arvindguptatoys.com TLS 失败，核验 Wayback Machine 2016-03-13 96 页完整 PDF 快照 |

## 3. R2 新增文章与独立评审（Agent-as-Judge）明细

### 3.1 最终入库新增文章清单（45 篇 `sup-*`）

| 文章 ID | 作者 ID | 标题 | 发布日期 | 主题定位 | 助益 / 主困境 | 原文 URL |
|---|---|---|---|---|---|---|
| `sup-george-mack-1` | `george-mack` | The Adults Don't Exist | `2026-06-16` | 破除权威滤镜与开始行动 | `solace` / `anxious` | `https://essays.highagency.com/p/adults-dont-exist` |
| `sup-george-mack-2` | `george-mack` | How to engineer luck | `2025-10-22` | 如何系统性制造好运 | `method` / `deciding` | `https://essays.highagency.com/p/how-could-you-double-your-luck-in` |
| `sup-utsav-mamoria-1` | `utsav-mamoria` | Friction is the answer to the human desire for meaning | `2026-08-02` | 算法时代的建设性摩擦 | `perspective` / `ai-shift` | `https://utsavmamoria.substack.com/p/friction-is-the-answer-to-the-human` |
| `sup-utsav-mamoria-2` | `utsav-mamoria` | Why are we so tired all the time? | `2024-12-02` | 现代人的疲惫与欲望陷阱 | `solace` / `burnout` | `https://utsavmamoria.substack.com/p/why-are-we-so-tired-all-the-time` |
| `sup-nate-soares-1` | `nate-soares` | Deliberate Once | `2016-05-23` | 只审慎一次的决策纪律 | `method` / `deciding` | `https://mindingourway.com/deliberate-once/` |
| `sup-david-chapman-1` | `david-chapman` | The collapse of rational certainty | `undated` | 确定性崩塌后的理性坐标 | `perspective` / `muddled` | `https://meaningness.com/collapse-of-rational-certainty` |
| `sup-duncan-sabien-1` | `duncan-sabien` | No Arrogance Like That Of The Recently Humbled | `2024-03-03` | 警惕过来人的宽宏谬误 | `perspective` / `muddled` | `https://homosabiens.substack.com/p/no-arrogance-like-that-of-the-recently` |
| `sup-duncan-sabien-2` | `duncan-sabien` | Thresholding | `2024-07-06` | 识别低烈度边界侵蚀 | `perspective` / `office` | `https://homosabiens.substack.com/p/thresholding` |
| `sup-alex-mccann-1` | `alex-mccann` | The Nature of Meaningless Work | `2026-02-03` | 工作无意义感的五重病灶 | `method` / `burnout` | `https://thestillwandering.substack.com/p/the-nature-of-meaningless-work` |
| `sup-sascha-fast-1` | `sascha-fast` | You Cannot Avoid the Strain When You Want Good Notes | `2026-12-18` | AI 时代为何记笔记要吃力 | `method` / `plateau` | `https://zettelkasten.de/posts/strain-of-writing-good-notes/` |
| `sup-nadia-asparouhova-1` | `nadia-asparouhova` | Explaining tech’s notion of talent scarcity | `2023-04-25` | 三种组织人才分布与定位 | `perspective` / `office` | `https://nadia.xyz/top-talent` |
| `sup-nintil-1` | `nintil` | How to figure it out | `2026-12-08` | 独立弄懂一件事的启发法 | `method` / `muddled` | `https://nintil.com/how-to-figure-it-out/` |
| `sup-nintil-2` | `nintil` | Therapy is like dating: how to know if it's working | `2026-09-17` | 理性派如何挑选心理咨询 | `method` / `anxious` | `https://nintil.com/therapy-howto/` |
| `sup-brandon-chu-1` | `brandon-chu` | Making Good Decisions as a Product Manager | `2017-07-11` | 按决策赌注动态分配时间 | `method` / `deciding` | `https://www.brandonmchu.com/blog/2017-07-11-making-good-decisions-as-a-product-manager` |
| `sup-brandon-chu-2` | `brandon-chu` | The First Principles of Product Management | `2018-01-07` | 产品战略与资源约束求解 | `method` / `leading` | `https://www.brandonmchu.com/blog/2018-01-07-the-first-principles-of-product-management` |
| `sup-cate-hall-3` | `cate-hall` | Maybe you’re not Actually Trying | `2025-05-28` | 识别选择性能动性的盲区 | `method` / `anxious` | `https://usefulfictions.substack.com/p/maybe-youre-not-actually-trying` |
| `sup-cate-hall-4` | `cate-hall` | Learn to love the Moat of Low Status | `2025-07-02` | 跨越低地位护城河去学习 | `solace` / `blocked` | `https://usefulfictions.substack.com/p/learn-to-love-the-moat-of-low-status` |
| `sup-nabeel-qureshi-2` | `nabeel-qureshi` | Advice That Actually Worked For Me | `2022-07-04` | 可实操的精力与估值法则 | `method` / `overwhelmed` | `https://nabeelqu.substack.com/p/advice` |
| `sup-nabeel-qureshi-3` | `nabeel-qureshi` | What Makes Art Great? | `2026-05-03` | 生成式时代伟大作品的标准 | `perspective` / `blocked` | `https://nabeelqu.substack.com/p/what-makes-art-great` |
| `sup-simon-sarris-1` | `simon-sarris` | Reading Well | `2023-07-17` | 对抗僵化思维的慢读之道 | `perspective` / `plateau` | `https://map.simonsarris.com/p/reading-well` |
| `sup-simon-sarris-2` | `simon-sarris` | In Praise of the Gods | `2020-07-19` | 警惕抽象理性的离身化 | `perspective` / `world` | `https://map.simonsarris.com/p/in-praise-of-the-gods` |
| `sup-gurwinder-bhogal-1` | `gurwinder-bhogal` | Avoiding the Automation of your Heart | `2025-03-16` | 谨防内心判断力被自动化 | `perspective` / `ai-shift` | `https://www.gurwinder.blog/p/avoiding-the-automation-of-your-heart` |
| `sup-neil-kakkar-1` | `neil-kakkar` | What I learned about burnout and anxiety at 30 | `2026-02-16` | 三十岁倦怠与焦虑复原笔记 | `solace` / `burnout` | `https://neilkakkar.com/burnout-anxiety-at-30.html` |
| `sup-nicholas-carr-1` | `nicholas-carr` | Is Google Making Us Stupid? | `2025-08-31` | 媒介如何重塑大脑阅读回路 | `perspective` / `plateau` | `https://www.newcartographies.com/p/is-google-making-us-stupid` |
| `sup-nicholas-carr-2` | `nicholas-carr` | The Myth of Automated Learning | `2025-05-27` | 自动化学习为何是个伪命题 | `perspective` / `ai-shift` | `https://www.newcartographies.com/p/the-myth-of-automated-learning` |
| `sup-celine-nguyen-1` | `celine-nguyen` | writing is an inherently dignified human activity | `2025-12-29` | 全职之外守住创作的尊严 | `method` / `blocked` | `https://www.personalcanon.com/p/writing-is-an-inherently-dignified` |
| `sup-rosie-spinks-1` | `rosie-spinks` | A project will save you | `2026-04-14` | 一个自有项目如何托住你 | `solace` / `lost` | `https://rojospinks.substack.com/p/a-project-will-save-you` |
| `sup-rosie-spinks-2` | `rosie-spinks` | Everyone I know is worried about work | `2025-04-18` | 拆解知识工作者的绝缘幻觉 | `perspective` / `world` | `https://rojospinks.substack.com/p/everyone-i-know-is-worried-about` |
| `sup-visakan-veerasamy-1` | `visakan-veerasamy` | We were voyagers | `2022-02-04` | 给孤独求知者的精神谱系 | `solace` / `people` | `https://visakanv.substack.com/p/we-were-voyagers` |
| `sup-julian-lehr-1` | `julian-lehr` | The power of defaults | `2021-12-20` | 网络效应之外的默认位置壁垒 | `perspective` / `venture` | `https://julian.digital/2021/12/20/the-power-of-defaults/` |
| `sup-julian-lehr-2` | `julian-lehr` | The case against conversational interfaces | `2025-03-27` | 对话界面的带宽局限与补位 | `perspective` / `ai-shift` | `https://julian.digital/2025/03/27/the-case-against-conversational-interfaces/` |
| `sup-mark-manson-1` | `mark-manson` | How to Conquer Your Biggest Fear | `2024-05-09` | 拆解并战胜恐惧的五种策略 | `method` / `anxious` | `https://markmanson.net/how-to-conquer-your-biggest-fear` |
| `sup-morgan-housel-1` | `morgan-housel` | Different Kinds of Smart | `2025-06-11` | 书本分数之外的五种智慧 | `perspective` / `muddled` | `https://collabfund.com/blog/different-kinds-of-smart/` |
| `sup-morgan-housel-2` | `morgan-housel` | Beautiful vs. Practical Advice | `2025-03-18` | 华丽理论与实用建议之别 | `perspective` / `money` | `https://collabfund.com/blog/beautiful-vs-practical-advice/` |
| `sup-michael-nielsen-1` | `michael-nielsen` | Developing creative identity | `2026-03-25` | 跨界转型期重塑创造性身份 | `perspective` / `lost` | `https://michaelnotebook.com/dci/index.html` |
| `sup-michael-nielsen-2` | `michael-nielsen` | How to be a wise optimist about science and technology? | `2024-12-01` | 高能科技时代的审慎乐观 | `perspective` / `world` | `https://michaelnotebook.com/optimism/index.html` |
| `sup-eugene-wei-1` | `eugene-wei` | How to Blow Up a Timeline | `2023-07-07` | 自发演化社区的脆弱性解剖 | `perspective` / `leading` | `https://www.eugenewei.com/blog/2023/7/6/how-to-blow-up-a-timeline` |
| `sup-dan-luu-3` | `dan-luu` | What to learn | `undated` | 打破盲从的技能学习决策 | `method` / `plateau` | `https://danluu.com/learn-what/` |
| `sup-jimmy-soni-1` | `jimmy-soni` | How My 76-Year-Old Ex-Con Friend Taught Me How To Really Live | `2025-04-15` | 三十六年冤狱淬炼的生命课 | `exemplar` / `anxious` | `https://jimmysoni.substack.com/p/how-my-76-year-old-ex-con-friend` |
| `sup-alex-danco-1` | `alex-danco` | The Michael Scott Theory of Social Class | `2021-01-24` | 中产受教育阶层的表演困局 | `perspective` / `office` | `https://danco.substack.com/p/the-michael-scott-theory-of-social` |
| `sup-paul-graham-3` | `paul-graham` | Superlinear Returns | `2023-10` | 识别并驾驭超线性回报 | `perspective` / `lost` | `https://paulgraham.com/superlinear.html` |
| `sup-dwarkesh-patel-4` | `dwarkesh-patel` | What fully automated firms will look like | `2025-01-31` | 全自动数字组织的运行逻辑 | `perspective` / `ai-shift` | `https://www.dwarkesh.com/p/ai-firm` |
| `sup-henrik-karlsson-4` | `henrik-karlsson` | Everything that turned out well in my life followed the same design process | `2024-08-05` | 顺应现实语境的展开决策法 | `method` / `deciding` | `https://www.henrikkarlsson.xyz/p/unfolding` |
| `sup-henrik-karlsson-5` | `henrik-karlsson` | Cultivating a state of mind where new ideas are born | `2023-07-26` | 呵护脆弱新想法的心智独处 | `perspective` / `blocked` | `https://www.henrikkarlsson.xyz/p/good-ideas` |
| `sup-adam-mastroianni-3` | `adam-mastroianni` | Underrated ways to change the world | `2024-11-19` | 被低估的改变世界普通路径 | `perspective` / `world` | `https://www.experimental-history.com/p/underrated-ways-to-change-the-world` |

### 3.2 独立评审淘汰与去重拦截清单（20 篇：18 篇 Judge `REJECT` + 2 篇去重拦截）

| 候选 ID | 作者 ID | 标题 | 裁决 | 淘汰 / 去重原因摘要 |
|---|---|---|---|---|
| `cand_01_10` | `alex-mccann` | The 7 Stages of Career Confusion | `REJECT` | 作者归属与出处真实，但内容以常见的七阶段情绪叙事清单为主，分析深度明显浅于同作者另一篇候选文，且正文在关键抉择处留下悬念引导下期阅读并附带个人平台 Rumbo 的上线导流，作为独立长半衰期文章的决策启发力不足。 |
| `cand_01_12` | `richard-meadows` | AI and the Death of the Author | `REJECT` | 确系 Richard Meadows 原创博文，但全文大量篇幅围绕 2026 年 ACX 征文比赛 AI 参赛风波及特定模型文风套路展开时事评述与逐句挑刺，虽偶涉「作者已死」概念，整体仍属时效性较强的圈层热点随感，缺乏扎实的长半衰期决策或思维模型沉淀。 |
| `cand_02_03` | `anne-laure-le-cunff` | Metacognition: the mind’s Swiss Army knife | `REJECT` | 确系 Anne-Laure Le Cunff 在 Ness Labs 发表的科普文章，但核心内容基本是对心理学教材中元认知三要素、计划—监控—评估流程及写日志、出声思考等常见学习建议的浅层综述，缺少独创洞察与高门槛认知杠杆，未达本站严选标准。 |
| `cand_02_04` | `anne-laure-le-cunff` | The science of decision-making: why smart people do dumb things | `REJECT` | 确系 Anne-Laure Le Cunff 原创梳理文章，主题紧扣决策，但整体结构仍属于通识通讯型拼盘综述（依次罗列躯体标记假说、常见偏误、双系统/最大化与满意化二分以及现成的 DECIDE 首字母缩写模型），缺少实战权衡细节与独到思想深度。 |
| `cand_02_07` | `ivan-zhao` | Steam, Steel, and Infinite Minds | `PASS_DEDUP_EXCLUDED` | 确系 Notion 联合创始人 Ivan Zhao 署名发表于 Notion 官方博客的原始长文（非产品更新公告）。借钢铁与蒸汽机历史隐喻，拆解知识工作 AI 化的两大瓶颈（上下文碎片化与可验证性）及组织重塑方向，注：该文与项目内已收录的 X 帖《无尽心智》实为同一篇原著的官方正源。 |
| `cand_03_01` | `gurwinder-bhogal` | How Social Media Shortens Your Life | `PASS_DEDUP_EXCLUDED` | 作者与个人独立域名出处明确，深入剖析信息流如何破坏记忆编码与时间感知，具备长半衰期注意力防御价值。注意：与 authors.json 现有条目 vol0111-c04《社交媒体如何偷走你的时间》(2025-08-03, substack.com/home/post/p-170001065) 为同一篇文章，不可作为新文章重复收录，但此 URL 可作规范原文链接参考。 |
| `cand_03_04` | `neil-kakkar` | AI Made Me Braver | `REJECT` | 确系本人博客文章，但仅六百余词，主要是用 AI 编码工具快速搭原型与排查故障的轻量随感，缺少足够深入、可迁移的认知框架或人生抉择厚度，未达高标准长半衰期门槛。 |
| `cand_03_07` | `celine-nguyen` | how to begin | `REJECT` | 虽开篇提出“深度临摹（deep copying）”的练习思路，但全文绝大部分篇幅是对六篇文学评论开篇段落的修辞细读与写作技法拆解，偏重专业文体写作训练，对大众读者通用决策力、思维模型或人生困境的支撑较弱。 |
| `cand_03_12` | `haseeb-qureshi` | Silicon Valley doesn't punish failure | `REJECT` | 系本人从 X 平台转贴至个人博客的短文（约七百词），主要针对一条具体推文中创业者薪酬争议作即时回应，虽点出硅谷不羞辱失败的文化特点，但整体偏社交媒体口水论战且篇幅单薄，缺少系统思维深度。 |
| `cand_04_10` | `sam-altman` | The Gentle Singularity | `REJECT` | 确为 Sam Altman 个人博客文章，但本质是一篇带有行业掌门人乐观宣讲色彩的宏大技术时间表预测（按 2025/2026/2027/2030s 推演奇点并回应 ChatGPT 能耗），缺乏可检验的思维模型或帮助普通人做具体决策的深度。 |
| `cand_04_11` | `shawn-wang` | Take a hard game, and make it shorter | `REJECT` | 虽出自本人博客，但全篇八百余词中有大半篇幅是直接贴出的 Claude 对比表格（网球/高尔夫/冲浪的短时化变体），作者原创提炼仅两百余字，过于单薄浅层，不符合高标准长半衰期思维价值要求。 |
| `cand_04_13` | `eli-dourado` | Notes on technology in the 2020s | `REJECT` | 2020 年底撰写的“2020 年代技术前瞻清单”，大量篇幅围绕当时新冠疫苗、2021 年技术预测及特定抗衰实验等强时效信息展开，随时间推移已明显过期，且偏趋势盘点而非帮读者提升决策力或走出困境的长半衰期文章。 |
| `cand_05_02` | `ethan-mollick` | Claude Code and What Comes Next | `REJECT` | 确为作者原创，但内容聚焦 2026 年初特定工具（基于 Opus 4.5 的 Claude Code）的功能演示与技术机制科普（上下文压缩、Skills、MCP 等），属于时效性较强的工具与版本解析，缺乏持久可迁移的个人决策或认知框架。 |
| `cand_05_03` | `ethan-mollick` | What it feels like to work with Mythos | `REJECT` | 本质是一篇面向新模型（Claude 5 Fable）的早期上手评测与案例展示，大量篇幅围绕特定版本的成本、安全护栏与生成示例展开，时效性过强；结尾对黑盒委托的感触在深度上也远不及作者已被收录的《Agency and Agents》。 |
| `cand_05_04` | `maggie-appleton` | One Developer, Two Dozen Agents, Zero Alignment | `REJECT` | 该文为 GitHub Next 研究原型 Ace 的首次公开演示与技术预览发布演讲，虽前半部分提出编码成本骤降后团队对齐与机会成本成为新瓶颈的洞见，但后半段直接进入特定原型界面演示，兼具产品宣发与时效性，且相关界面反思已有更凝练的代表作收录。 |
| `cand_05_05` | `maggie-appleton` | Speculative Design in Unreasonable Times | `REJECT` | 面向 GitHub 内部设计大会的演讲实录，已抓取正文包含大量幻灯片占位符、实验室履历及 2026 年阶段性基准降本图表，且后半部分核心论点围绕 GitHub Next 的界面演进押注，与已收录的《Planning with Agents》部分重合，对普通读者的人生决策迁移度偏低。 |
| `cand_05_07` | `dwarkesh-patel` | The avalanche that hit math is coming for AI development | `REJECT` | 虽为作者原创长文，但核心是基于 2026 年下半年实验室研发提速与数学竞赛突破所做的 AGI 时间线预测更新（推测 2028 年前后实现研发自动化），属于强时代坐标的进度研判，而非帮助读者应对人生困境或提升决策能力的长半衰期思维工具。 |
| `cand_05_11` | `adam-mastroianni` | Face it: you're a crazy person | `REJECT` | 文章质量上乘且确为作者原创（以开咖啡馆进货咖啡豆为例教人拆解职业日常细节），但经核对 `authors.json`，该文已以中文译题《热爱的表现是具体》（id: vol0107-c03，链接为 substack.com/home/post/p-166676460）收录在库中，属于重复条目，不可重复新增。 |
| `cand_05_12` | `naval-ravikant` | The AI Industrial Revolution | `REJECT` | 该文为 Nivi 主持的五人圆桌播客全集转录，其中作者最具代表性的观点章节「Waste Tokens, Save Time」已作为独立条目（sup-naval-ravikant-2）收录于库中；其余大量篇幅为多位创始人围绕当下编码工具与数据库选型的随性交谈，结构松散且与现有收录实质重复。 |
| `cand_05_13` | `cedric-chin` | When Can You Ignore Demand? | `REJECT` | 作者原创商业分析文章，但定位偏重配合当周铁路翻盘案例库发布的导读短文，主要围绕 20 世纪末北美货运铁路在地理垄断与高转换成本下「仅凭运营可靠性无视客户压价」的特殊案例展开，语境偏窄且缺乏面向普通读者的广泛决策迁移深度。 |

## 4. 全部 382 位委员全量审计与变动台账（All 382 Committee Members Full Ledger）

| # | `author_id` | 姓名 | `primary_site` | R1 原篇数 | R1 核查/修复/淘汰 | R2 扫描状态 | R2 新增 | 最终篇数 |
|---:|---|---|---|---:|---|---|---:|---:|
| 1 | `venkatesh-rao` | Venkatesh Rao | `ribbonfarm.com` | 22 | OK 22 | `scanned_no_new_fit` | 0 | 22 |
| 2 | `paul-graham` | 保罗·格雷厄姆 (Paul Graham) | `paulgraham.com` | 18 | OK 18 | `scanned_found_candidates` | 1 | 19 |
| 3 | `kevin-simler` | Kevin Simler | `meltingasphalt.com` | 10 | OK 10 | `scanned_no_new_fit` | 0 | 10 |
| 4 | `scott-alexander` | Scott Alexander | `astralcodexten.com` | 8 | OK 8 | `blocked_after_tier2` | 0 | 8 |
| 5 | `naval-ravikant` | 纳瓦尔 (Naval Ravikant) | `nav.al` | 9 | OK 7，修复/升级 2 | `scanned_found_candidates` | 0 | 9 |
| 6 | `packy-mccormick` | Packy McCormick | `notboring.co` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 7 | `david-perell` | David Perell | `perell.com` | 6 | OK 6 | `scanned_no_new_fit` | 0 | 6 |
| 8 | `lawrence-yeo` | Lawrence Yeo | `moretothat.com` | 8 | OK 8 | `scanned_no_new_fit` | 0 | 8 |
| 9 | `tim-urban` | Tim Urban | `waitbutwhy.com` | 6 | OK 6 | `blocked_after_tier2` | 0 | 6 |
| 10 | `charlie-munger` | 查理·芒格 (Charlie Munger) | `mungerarchive.com` | 5 | OK 5 | `historical_or_static` | 0 | 5 |
| 11 | `henrik-karlsson` | Henrik Karlsson | `henrikkarlsson.xyz` | 8 | OK 7，复核保留 1 | `scanned_found_candidates` | 2 | 10 |
| 12 | `james-clear` | James Clear | `jamesclear.com` | 4 | OK 4 | `scanned_no_new_fit` | 0 | 4 |
| 13 | `sarah-perry` | Sarah Perry | `ribbonfarm.com` | 5 | OK 5 | `scanned_no_new_fit` | 0 | 5 |
| 14 | `tiago-forte` | Tiago Forte | `fortelabs.com` | 5 | OK 5 | `blocked_after_tier2` | 0 | 5 |
| 15 | `alan-watts` | Alan Watts | `organism.earth` | 4 | 复核保留 1，修复/升级 3 | `historical_or_static` | 0 | 4 |
| 16 | `bertrand-russell` | 伯特兰·罗素 (Bertrand Russell) | `plato.stanford.edu` | 4 | OK 4 | `no_independent_site` | 0 | 4 |
| 17 | `jeff-bezos` | 杰夫·贝索斯 (Jeff Bezos) | `aboutamazon.com` | 4 | OK 3，修复/升级 1 | `scanned_no_new_fit` | 0 | 4 |
| 18 | `kevin-kelly` | 凯文·凯利 (Kevin Kelly) | `kk.org` | 4 | OK 4 | `scanned_no_new_fit` | 0 | 4 |
| 19 | `adam-mastroianni` | Adam Mastroianni | `experimental-history.com` | 5 | OK 3，复核保留 1，修复/升级 1 | `scanned_found_candidates` | 1 | 6 |
| 20 | `alan-kay` | 艾伦·凯 (Alan Kay) | `futuretextpublishing.com` | 3 | OK 3 | `historical_or_static` | 0 | 3 |
| 21 | `andrew-huberman` | Andrew Huberman | `hubermanlab.com` | 3 | OK 2，修复/升级 1 | `scanned_no_new_fit` | 0 | 3 |
| 22 | `cedric-chin` | Cedric Chin | `commoncog.com` | 5 | OK 5 | `scanned_found_candidates` | 0 | 5 |
| 23 | `eliezer-yudkowsky` | Eliezer Yudkowsky | `yudkowsky.net` | 3 | OK 3 | `scanned_no_new_fit` | 0 | 3 |
| 24 | `herbert-simon` | 赫伯特·西蒙 (Herbert A. Simon) | `cs.cmu.edu` | 3 | OK 1，修复/升级 1，淘汰 1 (`vol0119-c01`) | `historical_or_static` | 0 | 2 |
| 25 | `jerry-neumann` | Jerry Neumann | `reactionwheel.net` | 3 | OK 3 | `scanned_no_new_fit` | 0 | 3 |
| 26 | `morgan-housel` | Morgan Housel | `collabfund.com` | 3 | OK 3 | `scanned_found_candidates` | 2 | 5 |
| 27 | `patrick-collison` | Patrick Collison | `patrickcollison.com` | 3 | OK 3 | `scanned_no_new_fit` | 0 | 3 |
| 28 | `richard-dawkins` | 理查德·道金斯 (Richard Dawkins) | `richarddawkins.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 29 | `taylor-pearson` | Taylor Pearson | `taylorpearson.me` | 3 | OK 3 | `scanned_no_new_fit` | 0 | 3 |
| 30 | `ted-chiang` | Ted Chiang | 无（confirmed_no_personal_site） | 3 | OK 3 | `no_independent_site` | 0 | 3 |
| 31 | `xiang-biao` | 项飙 (Xiang Biao) | `eth.mpg.de` | 3 | OK 2，修复/升级 1 | `historical_or_static` | 0 | 3 |
| 32 | `zhang-yiming` | 张一鸣 (Zhang Yiming) | `bytedance.com` | 2 | OK 1，复核保留 1 | `no_independent_site` | 0 | 2 |
| 33 | `agnes-callard` | Agnes Callard | `agnescallard.substack.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 34 | `alex-danco` | Alex Danco | `danco.substack.com` | 2 | OK 2 | `scanned_found_candidates` | 1 | 3 |
| 35 | `alex-soojung-kim-pang` | Alex Soojung-Kim Pang | `askpang.com` | 2 | OK 2 | `blocked_after_tier2` | 0 | 2 |
| 36 | `allen-zhang` | 张小龙 (Allen Zhang) | `tencent.com` | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 37 | `andrew-abbott` | 安德鲁·阿伯特 (Andrew Abbott) | `home.uchicago.edu` | 2 | OK 2 | `blocked_after_tier2` | 0 | 2 |
| 38 | `atul-gawande` | Atul Gawande | `atulgawande.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 39 | `ben-thompson` | Ben Thompson | `stratechery.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 40 | `brandon-chu` | Brandon Chu | `brandonmchu.com` | 2 | 修复/升级 2 | `scanned_found_candidates` | 2 | 4 |
| 41 | `brene-brown` | 布琳·布朗 (Brené Brown) | `brenebrown.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 42 | `brian-eno` | Brian Eno | `enoweb.co.uk` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 43 | `c-s-lewis` | C. S. Lewis | `cslewis.com` | 2 | OK 2 | `historical_or_static` | 0 | 2 |
| 44 | `christopher-alexander` | 克里斯托弗·亚历山大 (Christopher Alexander) | `patternlanguage.com` | 2 | OK 2 | `historical_or_static` | 0 | 2 |
| 45 | `clay-shirky` | Clay Shirky | `shirky.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 46 | `dan-silvestre` | Dan Silvestre | `dansilvestre.com` | 2 | OK 2 | `blocked_after_tier2` | 0 | 2 |
| 47 | `dan-wang` | Dan Wang | `danwang.co` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 48 | `daniel-jeffries` | Daniel Jeffries | `danieljeffries.substack.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 49 | `david-brooks` | David Brooks | 无（confirmed_no_personal_site） | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 50 | `david-graeber` | 大卫·格雷伯 (David Graeber) | `strikemag.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 51 | `donella-meadows` | 多内拉·梅多斯 (Donella Meadows) | `donellameadows.org` | 2 | OK 2 | `historical_or_static` | 0 | 2 |
| 52 | `dylan-field` | Dylan Field | `figma.com` | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 53 | `elon-musk` | 埃隆·马斯克 (Elon Musk) | 无（confirmed_no_personal_site） | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 54 | `eugene-wei` | Eugene Wei | `eugenewei.com` | 2 | OK 2 | `scanned_found_candidates` | 1 | 3 |
| 55 | `farnam-street` | Farnam Street | `fs.blog` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 56 | `georges-perec` | Georges Perec | 无（historical_no_personal_site） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 57 | `graham-duncan` | Graham Duncan | `grahamduncan.blog` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 58 | `gurwinder-bhogal` | Gurwinder Bhogal | `gurwinder.blog` | 2 | OK 1，修复/升级 1 | `scanned_found_candidates` | 1 | 3 |
| 59 | `isaac-asimov` | Isaac Asimov | `asimovonline.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 60 | `jason-pargin` | Jason Pargin | `cracked.com` | 2 | OK 1，复核保留 1 | `no_independent_site` | 0 | 2 |
| 61 | `joan-didion` | Joan Didion | `penguinrandomhouse.com` | 2 | OK 1，修复/升级 1 | `historical_or_static` | 0 | 2 |
| 62 | `joel-mokyr` | Joel Mokyr | `economics.northwestern.edu` | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 63 | `jordan-hall` | Jordan Hall | 无（platform_profile_only） | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 64 | `julian-shapiro` | Julian Shapiro | `julian.com` | 2 | OK 1，淘汰 1 (`vol0029-c04`) | `scanned_no_new_fit` | 0 | 1 |
| 65 | `li-xiang` | 李想 (Li Xiang) | `ir.lixiang.com` | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 66 | `luis-von-ahn` | Luis von Ahn | `investors.duolingo.com` | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 67 | `marc-andreessen` | 马克·安德森 (Marc Andreessen) | `a16z.com` | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 68 | `melanie-perkins` | Melanie Perkins | `canva.com` | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 69 | `michael-nielsen` | Michael Nielsen | `michaelnotebook.com` | 3 | OK 3 | `scanned_found_candidates` | 2 | 5 |
| 70 | `nicholas-carr` | Nicholas Carr | `newcartographies.com` | 2 | OK 2 | `scanned_found_candidates` | 2 | 4 |
| 71 | `peter-drucker` | 彼得·德鲁克 (Peter Drucker) | `drucker.institute` | 2 | OK 1，修复/升级 1 | `historical_or_static` | 0 | 2 |
| 72 | `randy-pausch` | 兰迪·波许 (Randy Pausch) | `cs.cmu.edu` | 2 | OK 2 | `historical_or_static` | 0 | 2 |
| 73 | `ray-dalio` | 瑞·达利欧 (Ray Dalio) | `principles.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 74 | `richard-feynman` | 理查德·费曼 (Richard Feynman) | `richardfeynman.com` | 2 | OK 2 | `historical_or_static` | 0 | 2 |
| 75 | `richard-hamming` | 理查德·汉明 (Richard Hamming) | `savage.nps.edu` | 2 | OK 2 | `historical_or_static` | 0 | 2 |
| 76 | `sam-altman` | Sam Altman | `blog.samaltman.com` | 2 | OK 2 | `scanned_found_candidates` | 0 | 2 |
| 77 | `scott-young` | Scott H. Young | `scotthyoung.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 78 | `seth-godin` | Seth Godin | `seths.blog` | 2 | OK 1，修复/升级 1 | `scanned_no_new_fit` | 0 | 2 |
| 79 | `simon-sarris` | Simon Sarris | `map.simonsarris.com` | 2 | OK 2 | `scanned_found_candidates` | 2 | 4 |
| 80 | `stephen-wolfram` | Stephen Wolfram | `writings.stephenwolfram.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 81 | `steve-jobs` | 史蒂夫·乔布斯 (Steve Jobs) | `stevejobsarchive.com` | 2 | OK 2 | `historical_or_static` | 0 | 2 |
| 82 | `steven-pinker` | 史蒂芬·平克 (Steven Pinker) | `stevenpinker.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 83 | `stewart-butterfield` | Stewart Butterfield | 无（platform_profile_only） | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 84 | `william-deresiewicz` | William Deresiewicz | `theamericanscholar.org` | 2 | OK 2 | `no_independent_site` | 0 | 2 |
| 85 | `37signals` | 37signals | `37signals.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 86 | `aaron-swartz` | Aaron Swartz | `aaronsw.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 87 | `abram-demski` | Abram Demski | 无（community_profile_only） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 88 | `ada-palmer` | Ada Palmer | `exurbe.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 89 | `adam-elkus` | Adam Elkus | `ribbonfarm.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 90 | `adam-garfinkle` | Adam Garfinkle | `nationalaffairs.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 91 | `adam-grant` | Adam Grant | `podcasts.happyscribe.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 92 | `alan-jacobs` | Alan Jacobs | `blog.ayjay.org` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 93 | `alex-mccann` | Alex McCann | `thestillwandering.substack.com` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 94 | `alex-murrell` | Alex Murrell | `alexmurrell.co.uk` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 95 | `alexander-rose` | Alexander Rose | `edge.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 96 | `alexandra-schwartz` | Alexandra Schwartz | 无（confirmed_no_personal_site） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 97 | `alisa-cohn` | Alisa Cohn | `alisacohn.com` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 98 | `alison-gopnik` | Alison Gopnik | `alisongopnik.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 99 | `alkjash` | alkjash | `radimentary.wordpress.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 100 | `amy-hoy` | Amy Hoy | `stackingthebricks.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 101 | `andrew-mcluhan` | Andrew McLuhan | `mcluhan.substack.com` | 1 | 修复/升级 1 | `scanned_no_new_fit` | 0 | 1 |
| 102 | `andrew-solomon` | 安德鲁·所罗门 (Andrew Solomon) | `andrewsolomon.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 103 | `andy-masley` | Andy Masley | `andymasley.substack.com` | 1 | 修复/升级 1 | `scanned_no_new_fit` | 0 | 1 |
| 104 | `andy-matuschak` | Andy Matuschak | `andymatuschak.org` | 11 | OK 9，复核保留 2 | `scanned_no_new_fit` | 0 | 11 |
| 105 | `anne-raimondi` | Anne Raimondi | `review.firstround.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 106 | `anne-laure-le-cunff` | Anne-Laure Le Cunff | `nesslabs.com` | 1 | OK 1 | `scanned_found_candidates` | 0 | 1 |
| 107 | `anne-marie-slaughter` | Anne-Marie Slaughter | `slaughter.scholar.princeton.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 108 | `applied-divinity-studies` | Applied Divinity Studies | `applieddivinitystudies.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 109 | `arnold-bennett` | Arnold Bennett | `artofmanliness.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 110 | `arthur-schopenhauer` | 亚瑟·叔本华 (Arthur Schopenhauer) | `mnei.nl` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 111 | `autotranslucence` | Autotranslucence | `autotranslucence.wordpress.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 112 | `barry-schwartz` | Barry Schwartz | `bschwartz.domains.swarthmore.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 113 | `ben-horowitz` | Ben Horowitz | `a16z.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 114 | `benjamin-hardy` | Benjamin Hardy | `benjaminhardy.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 115 | `bill-gates` | 比尔·盖茨 (Bill Gates) | `mp.weixin.qq.com` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 116 | `bill-george` | Bill George | `billgeorge.org` | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 117 | `blaise-pascal` | 布莱兹·帕斯卡尔 (Blaise Pascal) | `plato.stanford.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 118 | `bowen-h-mccoy` | Bowen H. McCoy | 无（historical_no_personal_site） | 1 | 修复/升级 1 | `historical_or_static` | 0 | 1 |
| 119 | `bret-victor` | Bret Victor | `bilibili.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 120 | `brian-armstrong` | Brian Armstrong | `barmstrong.medium.com` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 121 | `brian-chesky` | Brian Chesky | `news.airbnb.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 122 | `brie-wolfson` | Brie Wolfson | `are.na` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 123 | `bronwyn-fryer` | Bronwyn Fryer | `bronwynfryer.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 124 | `c-thi-nguyen` | C. Thi Nguyen | `cambridge.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 125 | `carl-rogers` | 卡尔·罗杰斯 (Carl Rogers) | `apa.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 126 | `cate-hall` | Cate Hall | `usefulfictions.substack.com` | 3 | OK 3 | `scanned_found_candidates` | 2 | 5 |
| 127 | `catherine-mccarthy` | Catherine McCarthy | `bigspeak.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 128 | `celine-nguyen` | Celine Nguyen | `personalcanon.com` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 129 | `chen-jiaying` | 陈嘉映 (Chen Jiaying) | `thepaper.cn` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 130 | `chip-huyen` | Chip Huyen | `huyenchip.com` | 3 | OK 3 | `scanned_no_new_fit` | 0 | 3 |
| 131 | `chip-wilson` | Chip Wilson | `karagoldin.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 132 | `chris-anderson` | Chris Anderson | 无（confirmed_no_personal_site） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 133 | `claude-shannon` | 克劳德·香农 (Claude Shannon) | `jamesclear.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 134 | `clay-christensen` | Clayton Christensen | `claytonchristensen.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 135 | `clifford-geertz` | Clifford Geertz | `amacad.org` | 1 | 复核保留 1 | `historical_or_static` | 0 | 1 |
| 136 | `conor-barnes` | Conor Barnes | `ideopunk.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 137 | `craig-mod` | Craig Mod | `craigmod.com` | 2 | OK 2 | `scanned_no_new_fit` | 0 | 2 |
| 138 | `cyril-northcote-parkinson` | Cyril Northcote Parkinson | 无 | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 139 | `dai-jinhua` | 戴锦华 (Dai Jinhua) | 无 | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 140 | `dan-luu` | Dan Luu | `danluu.com` | 3 | OK 3 | `scanned_found_candidates` | 1 | 4 |
| 141 | `dan-shipper` | Dan Shipper | `danshipper.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 142 | `daniel-duane` | Daniel Duane | `huffpost.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 143 | `daniel-ek` | Daniel Ek | `blakeir.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 144 | `daniel-f-chambliss` | Daniel F. Chambliss | `people.hamilton.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 145 | `daniel-goleman` | Daniel Goleman | `danielgoleman.info` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 146 | `daniel-kahneman` | 丹尼尔·卡尼曼 (Daniel Kahneman) | `mp.weixin.qq.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 147 | `david-chapman` | David Chapman | `meaningness.com` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 148 | `david-dunning` | David Dunning | `psmag.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 149 | `david-foster-wallace` | 大卫·福斯特·华莱士 (David Foster Wallace) | `kenyon.edu` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 150 | `david-harvey` | David Harvey | `lefteast.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 151 | `david-manheim` | David Manheim | `ribbonfarm.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 152 | `david-robson` | David Robson | `davidrobson.me` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 153 | `debbie-sorensen` | Debbie Sorensen | `psyche.co` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 154 | `deborah-m-gordon` | Deborah M Gordon | `web.stanford.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 155 | `delian-asparouhov` | Delian Asparouhov | `delian.io` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 156 | `devin-kelly` | Devin Kelly | `longreads.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 157 | `donald-l-wass` | Donald L. Wass | 无（historical_no_personal_site） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 158 | `douglas-engelbart` | Douglas Engelbart | `dougengelbart.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 159 | `douglas-r-hofstadter` | Douglas R. Hofstadter | `worrydream.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 160 | `drew-austin` | Drew Austin | `summerofprotocols.com` | 1 | 修复/升级 1 | `scanned_no_new_fit` | 0 | 1 |
| 161 | `drew-houston` | 德鲁·休斯顿 (Drew Houston) | `news.mit.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 162 | `duan-yongping` | 段永平 (Duan Yongping) | 无（platform_profile_only） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 163 | `duncan-sabien` | Duncan Sabien | `homosabiens.substack.com` | 1 | OK 1 | `scanned_found_candidates` | 2 | 3 |
| 164 | `dynomight` | dynomight | `dynomight.net` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 165 | `e-m-forster` | E. M. 福斯特 (E. M. Forster) | `en.wikisource.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 166 | `edward-jay-epstein` | Edward Jay Epstein | 无（historical_domain_defunct） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 167 | `eli-dourado` | Eli Dourado | `elidourado.com` | 1 | OK 1 | `scanned_found_candidates` | 0 | 1 |
| 168 | `elna-schutz` | Elna Schütz | `psyche.co` | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 169 | `ephrat-livni` | Ephrat Livni | `qz.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 170 | `eric-norden` | Eric Norden | `scrapsfromtheloft.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 171 | `erich-fromm` | 埃里希·弗洛姆 (Erich Fromm) | 无（historical_no_personal_site） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 172 | `ethan-evans` | Ethan Evans | `lennysnewsletter.com` | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 173 | `ethan-morse` | Ethan Morse | `ethanmorse.github.io` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 174 | `ev-williams` | Ev Williams | `ev.medium.com` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 175 | `evan-thompson` | Evan Thompson | `evanthompson.me` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 176 | `ezra-klein` | Ezra Klein | 无（confirmed_no_personal_site） | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 177 | `frank-slootman` | 弗兰克·斯洛特曼 (Frank Slootman) | 无（confirmed_no_personal_site） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 178 | `fred-kofman` | Fred Kofman | `thesystemsthinker.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 179 | `frederic-laloux` | Frederic Laloux | `reinventingorganizationswiki.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 180 | `frederick-wiseman` | Frederick Wiseman | `theparisreview.org` | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 181 | `freeman-dyson` | 弗里曼·戴森 (Freeman Dyson) | 无 | 1 | 复核保留 1 | `historical_or_static` | 0 | 1 |
| 182 | `friedrich-hayek` | 弗里德里希·哈耶克 (Friedrich Hayek) | `uni-kassel.de` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 183 | `friedrich-nietzsche` | 弗里德里希·尼采 (Friedrich Nietzsche) | `plato.stanford.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 184 | `fu-sheng` | 傅盛 (Fu Sheng) | `cj.sina.com.cn` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 185 | `gareth-jones` | Gareth Jones | `creativemanagementassociates.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 186 | `george-kedenburg` | George Kedenburg III | `gk3fyi.substack.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 187 | `george-mack` | George Mack | `essays.highagency.com` | 1 | OK 1 | `scanned_found_candidates` | 2 | 3 |
| 188 | `george-r-r-martin` | George R. R. Martin | `georgerrmartin.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 189 | `george-soros` | 乔治·索罗斯 (George Soros) | `georgesoros.com` | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 190 | `glenna-gerard` | Glenna Gerard | `thesystemsthinker.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 191 | `graydon-hoare` | Graydon Hoare | `graydon.livejournal.com` | 1 | 修复/升级 1 | `historical_or_static` | 0 | 1 |
| 192 | `guan-jie-fung` | Guan Jie Fung | `commoncog.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 193 | `guy-debord` | Guy Debord | `rohandrape.net` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 194 | `harry-f-harlow` | Harry F. Harlow | `psychclassics.yorku.ca` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 195 | `harry-frankfurt` | Harry Frankfurt | 无 | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 196 | `harvey-whitehouse` | Harvey Whitehouse | `anthro.ox.ac.uk` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 197 | `haseeb-qureshi` | Haseeb Qureshi | `haseebq.com` | 1 | OK 1 | `scanned_found_candidates` | 0 | 1 |
| 198 | `helen-pluckrose` | Helen Pluckrose | `hpluckrose.com`（R2 新增） | 1 | 复核保留 1 | `scanned_no_new_fit` | 0 | 1 |
| 199 | `henrik-werdelin` | Henrik Werdelin | `werdelin.substack.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 200 | `howard-h-stevenson` | Howard H. Stevenson | `hbs.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 201 | `howard-marks` | Howard Marks | `oaktreecapital.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 202 | `howard-raiffa` | Howard Raiffa | 无（historical_no_personal_site） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 203 | `howard-schubiner` | Howard Schubiner | `ifs-institute.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 204 | `isaiah-berlin` | 以赛亚·伯林 (Isaiah Berlin) | 无 | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 205 | `italo-calvino` | 伊塔洛·卡尔维诺 (Italo Calvino) | `nybooks.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 206 | `ivan-zhao` | Ivan Zhao | 无（notion_site_excluded_by_policy） | 1 | 修复/升级 1 | `scanned_found_candidates` | 0 | 1 |
| 207 | `ivaylo-durmonski` | Ivaylo Durmonski | `durmonski.com` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 208 | `j-b-s-haldane` | J. B. S. Haldane | 无（historical_no_personal_site） | 1 | 复核保留 1 | `historical_or_static` | 0 | 1 |
| 209 | `j-robert-oppenheimer` | 罗伯特·奥本海默 (J. Robert Oppenheimer) | `archives.ias.edu` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 210 | `jacob-falkovich` | Jacob Falkovich | `read.mantaoshiguang.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 211 | `jakub-jilek` | Jakub Jílek | `scotthyoung.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 212 | `james-a-lindsay` | James A. Lindsay | `newdiscourses.com` | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 213 | `james-altucher` | James Altucher | `thought.is` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 214 | `james-carse` | James Carse | `podcasts.happyscribe.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 215 | `james-currier` | James Currier | `nfx.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 216 | `james-fallows` | James Fallows | `fallows.substack.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 217 | `james-somers` | James Somers | `jsomers.net` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 218 | `janani-ramanathan` | Janani Ramanathan | `cadmusjournal.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 219 | `jason-ho` | Jason Ho | 无 | 1 | 修复/升级 1 | `historical_or_static` | 0 | 1 |
| 220 | `javier-grillo-marxuach` | Javier Grillo-Marxuach | `screenlifementor.com` | 1 | 修复/升级 1 | `historical_or_static` | 0 | 1 |
| 221 | `jeremy-bernstein` | Jeremy Bernstein | 无（historical_no_personal_site） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 222 | `jerry-chen` | Jerry Chen | `greylock.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 223 | `jessica-livingston` | Jessica Livingston | `ycombinator.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 224 | `jim-dethmer` | Jim Dethmer | `conscious.is` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 225 | `jimmy-soni` | Jimmy Soni | `jimmysoni.substack.com`（R2 新增） | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 226 | `joe-zadeh` | Joe Zadeh | `noemamag.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 227 | `john-brockman` | John Brockman | `edge.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 228 | `john-cleese` | John Cleese | `timotijhof.net` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 229 | `john-j-gabarro` | John J. Gabarro | `alumni.hbs.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 230 | `john-odonohue` | John O’Donohue | `onbeing.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 231 | `john-p-kotter` | John P. Kotter | `hbs.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 232 | `john-r-boyd` | John R. Boyd | `coljohnboyd.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 233 | `john-rosengren` | John Rosengren | `johnrosengren.net` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 234 | `john-s-hammond` | John S. Hammond | `hbrtaiwan.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 235 | `john-salvatier` | John Salvatier | `johnsalvatier.org` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 236 | `john-tierney` | John Tierney | `city-journal.org` | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 237 | `john-gardner` | John W. Gardner | `pbs.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 238 | `johnny-uzan` | Johnny Uzan | `hackernoon.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 239 | `jonathan-rowson` | Jonathan Rowson | `jonathanrowson.me` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 240 | `jordan-fisher-smith` | Jordan Fisher Smith | `psyche.co` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 241 | `joseph-brodsky` | Joseph Brodsky | `static1.squarespace.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 242 | `joseph-henrich` | Joseph Henrich | `edge.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 243 | `joshua-rothman` | Joshua Rothman | 无（confirmed_no_personal_site） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 244 | `joshua-wolf-shenk` | Joshua Wolf Shenk | `shenk.net` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 245 | `julian-lehr` | Julian Lehr | `julian.digital` | 1 | OK 1 | `scanned_found_candidates` | 2 | 3 |
| 246 | `julie-beck` | Julie Beck | `julieebeck.beehiiv.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 247 | `jurgen-schmidhuber` | Jürgen Schmidhuber | `people.idsia.ch` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 248 | `kaj-sotala` | Kaj Sotala | `kajsotala.substack.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 249 | `karri-saarinen` | Karri Saarinen | `lennysnewsletter.com` | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 250 | `kazuo-inamori` | 稻盛和夫 (Kazuo Inamori) | 无 | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 251 | `kevin-kwok` | Kevin Kwok | `kwokchain.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 252 | `kurt-armstrong` | Kurt Armstrong | `comment.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 253 | `lars-doucet` | Lars Doucet | `astralcodexten.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 254 | `laura-nash` | Laura Nash | `hbs.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 255 | `lee-bressler` | Lee Bressler | 无 | 1 | 修复/升级 1 | `scanned_no_new_fit` | 0 | 1 |
| 256 | `lee-fischman` | Lee Fischman | `uxdesign.cc` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 257 | `lenny-rachitsky` | Lenny Rachitsky | `lennyrachitsky.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 258 | `leonard-e-read` | Leonard E. Read | `fee.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 259 | `lera-boroditsky` | Lera Boroditsky | `edge.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 260 | `li-jin` | Li Jin | `lisnewsletter.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 261 | `li-ka-shing` | 李嘉诚 (Li Ka-shing) | `lksf.org` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 262 | `linda-ellinor` | Linda Ellinor | `thesystemsthinker.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 263 | `luke-burgis` | Luke Burgis | `psyche.co` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 264 | `malcolm-ocean` | Malcolm Ocean | `ribbonfarm.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 265 | `marc-randolph` | Marc Randolph | `marcrandolph.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 266 | `maria-konnikova` | Maria Konnikova | `archive.nytimes.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 267 | `mariam-mahmoud` | Mariam Mahmoud | `kasurian.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 268 | `marilyn-paul` | Marilyn Paul | `thesystemsthinker.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 269 | `mario-gabriele` | Mario Gabriele | `thegeneralist.substack.com` | 1 | 修复/升级 1 | `scanned_no_new_fit` | 0 | 1 |
| 270 | `mark-leary` | Mark Leary | `greatergood.berkeley.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 271 | `mark-manson` | Mark Manson | `markmanson.net` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 272 | `mark-monmonier` | Mark Monmonier | `bibliovault.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 273 | `mark-zuckerberg` | 马克·扎克伯格 (Mark Zuckerberg) | `ycombinator.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 274 | `marshall-mcluhan` | 马歇尔·麦克卢汉 (Marshall McLuhan) | `hannemyr.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 275 | `matt-mochary` | Matt Mochary | `app.notion.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 276 | `matthew-b-crawford` | Matthew B. Crawford | `thenewatlantis.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 277 | `mencius` | 孟子 (Mencius) | 无 | 1 | 修复/升级 1 | `historical_or_static` | 0 | 1 |
| 278 | `michael-grothaus` | Michael Grothaus | `fastcompany.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 279 | `michael-hudson` | Michael Hudson | `michael-hudson.com` | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 280 | `michael-j-prietula` | Michael J. Prietula | `goizueta.emory.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 281 | `michael-manapat` | Michael Manapat | `lennysnewsletter.com` | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 282 | `michael-mauboussin` | Michael Mauboussin | `michaelmauboussin.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 283 | `michael-porter` | 迈克尔·波特 (Michael Porter) | `hbs.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 284 | `michael-simmons` | Michael Simmons | `michaeldsimmons.medium.com` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 285 | `michele-gelfand` | Michele Gelfand | `michelegelfand.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 286 | `mihir-a-desai` | Mihir A. Desai | `thecrimson.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 287 | `mike-cannon-brookes` | 迈克·坎农-布鲁克斯 (Mike Cannon-Brookes) | `tomwhitenoise.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 288 | `mike-caulfield` | Mike Caulfield | `hapgood.us` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 289 | `mike-travers` | Mike Travers | `ribbonfarm.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 290 | `milan-cvitkovic` | Milan Cvitkovic | `milan.cvitkovic.net` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 291 | `morgan-shipley` | Morgan Shipley | `psyche.co` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 292 | `morris-chang` | 张忠谋 (Morris Chang) | `businessweekly.com.tw` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 293 | `mortimer-j-adler` | Mortimer J. Adler | `socrates.acadiau.ca` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 294 | `mrcbarbier` | mrcbarbier | 无（community_profile_only） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 295 | `murray-gell-mann` | Murray Gell-Mann | `europhysicsnews.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 296 | `n-gregory-mankiw` | N. Gregory Mankiw | `gregmankiw.blogspot.com`（R2 新增） | 1 | 修复/升级 1 | `scanned_no_new_fit` | 0 | 1 |
| 297 | `nabeel-qureshi` | Nabeel S. Qureshi | `nabeelqu.substack.com` | 2 | OK 2 | `scanned_found_candidates` | 2 | 4 |
| 298 | `nadia-asparouhova` | Nadia Asparouhova | `nadia.xyz` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 299 | `nassim-taleb` | 纳西姆·塔勒布 (Nassim Nicholas Taleb) | `edge.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 300 | `nate-soares` | Nate Soares | `mindingourway.com` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 301 | `nathan-barry` | Nathan Barry | `nathanbarry.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 302 | `neil-kakkar` | Neil Kakkar | `neilkakkar.com` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 303 | `neil-postman` | Neil Postman | `web.williams.edu` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 304 | `nintil` | Nintil | `nintil.com` | 1 | OK 1 | `scanned_found_candidates` | 2 | 3 |
| 305 | `nir-eyal` | Nir Eyal | `psyche.co` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 306 | `oliver-burkeman` | Oliver Burkeman | `oliverburkeman.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 307 | `paras-chopra` | Paras Chopra | `invertedpassion.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 308 | `patrick-ewers` | Patrick Ewers | `mindmaven.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 309 | `patrick-oshaughnessy` | Patrick O'Shaughnessy | `colossus.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 310 | `paul-buchheit` | Paul Buchheit | `paulbuchheit.blogspot.com`（R2 新增） | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 311 | `peter-kaufman` | 彼得·考夫曼 (Peter Kaufman) | 无 | 1 | 修复/升级 1 | `blocked_after_tier2` | 0 | 1 |
| 312 | `piotr-wozniak` | Piotr Wozniak | `supermemo.guru` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 313 | `plato` | 柏拉图 (Plato) | `perseus.tufts.edu` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 314 | `polina-pompliano` | Polina Pompliano | `readtheprofile.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 315 | `rahul-vohra` | Rahul Vohra | `blog.superhuman.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 316 | `ralph-l-keeney` | Ralph L. Keeney | `ralphkeeney.com` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 317 | `ramit-sethi` | Ramit Sethi | `iwillteachyoutoberich.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 318 | `renee-mauborgne` | Renée Mauborgne | `blueoceanstrategy.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 319 | `richard-i-cook` | Richard I. Cook | `how.complexsystems.fail` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 320 | `richard-lewis` | Richard Lewis | `crossculture.com` | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 321 | `richard-meadows` | Richard Meadows | `thedeepdish.org` | 1 | OK 1 | `scanned_found_candidates` | 0 | 1 |
| 322 | `richard-schwartz` | Richard Schwartz | `ifs-institute.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 323 | `rob-goodman` | Rob Goodman | 无（confirmed_no_personal_site） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 324 | `robert-cialdini` | 罗伯特·西奥迪尼 (Robert B. Cialdini) | `cialdini.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 325 | `robert-breedlove` | Robert Breedlove | `breedlove22.substack.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 326 | `robert-goffee` | Robert Goffee | `london.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 327 | `robin-sloan` | Robin Sloan | `snarkmarket.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 328 | `ronald-coase` | 罗纳德·科斯 (Ronald Coase) | `chicagounbound.uchicago.edu` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 329 | `ronald-siegel` | Ronald Siegel | `ifs-institute.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 330 | `ronald-w-dworkin` | 罗纳德·W·德沃金 (Ronald W. Dworkin) | `ronaldwdworkin.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 331 | `rory-sutherland` | Rory Sutherland | `edge.org` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 332 | `rosie-spinks` | Rosie Spinks | `rojospinks.substack.com` | 1 | OK 1 | `scanned_found_candidates` | 2 | 3 |
| 333 | `russell-ackoff` | Russell Ackoff | `thesystemsthinker.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 334 | `russell-roberts` | Russell Roberts | `econlib.org` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 335 | `ryan-holiday` | Ryan Holiday | `ryanholiday.net` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 336 | `samuel-h-scudder` | Samuel H. Scudder | `philosophy.lander.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 337 | `santiago-ramon-y-cajal` | 圣地亚哥·拉蒙·卡哈尔 (Santiago Ramón y Cajal) | `santiagoramonycajal.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 338 | `sarah-cooper` | Sarah Cooper | `sarahcpr.substack.com`（R2 新增） | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 339 | `sascha-fast` | Sascha Fast | `zettelkasten.de` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 340 | `sb-tang` | Sb Tang | `thecricketmonthly.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 341 | `scott-aaronson` | Scott Aaronson | `scottaaronson.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 342 | `scott-adams` | Scott Adams | 无（platform_community_only） | 1 | 复核保留 1 | `no_independent_site` | 0 | 1 |
| 343 | `shawn-wang` | Shawn Wang（swyx） (Shawn Wang) | `swyx.io` | 2 | OK 2 | `scanned_found_candidates` | 0 | 2 |
| 344 | `simon-sinek` | Simon Sinek | `simonsinek.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 345 | `sonal-chokshi` | Sonal Chokshi | `a16zcrypto.com` | 1 | 修复/升级 1 | `no_independent_site` | 0 | 1 |
| 346 | `stanley-kubrick` | 斯坦利·库布里克 (Stanley Kubrick) | 无（historical_no_personal_site） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 347 | `stefano-zorzi` | Stefano Zorzi | `ribbonfarm.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 348 | `steve-pavlina` | Steve Pavlina | `stevepavlina.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 349 | `stewart-brand` | Stewart Brand | `jods.mitpress.mit.edu` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 350 | `sven-schnieders` | Sven Schnieders | `unfashionable.blog` | 1 | 修复/升级 1 | `scanned_no_new_fit` | 0 | 1 |
| 351 | `teppo-felin` | Teppo Felin | `teppofelin.com` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 352 | `theodore-levitt` | Theodore Levitt | 无（historical_no_personal_site） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 353 | `thom-hartmann` | Thom Hartmann | `hunterinafarmersworld.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 354 | `thomas-waschenfelder` | Thomas Waschenfelder | `wealest.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 355 | `tim-brown` | Tim Brown | `readings.design` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 356 | `tim-cahill` | Tim Cahill | `scrapsfromtheloft.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 357 | `tim-francis` | Tim Francis | `profitfactory.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 358 | `tim-ingold` | Tim Ingold | `soc.kuleuven.be` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 359 | `tobi-lutke` | Tobi Lütke | `tobi.lutke.com` | 1 | 复核保留 1 | `scanned_no_new_fit` | 0 | 1 |
| 360 | `tom-morgan` | Tom Morgan | `newsletter.theleading-edge.org` | 1 | OK 1 | `blocked_after_tier2` | 0 | 1 |
| 361 | `tomas-pueyo` | Tomas Pueyo | `unchartedterritories.tomaspueyo.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 362 | `tony-schwartz` | Tony Schwartz | `theenergyproject.com` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 363 | `tulika-bahadur` | Tulika Bahadur | `onartandaesthetics.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 364 | `tyler-cowen` | Tyler Cowen | `conversationswithtyler.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 365 | `unreal` | Unreal | 无（community_profile_only） | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 366 | `utsav-mamoria` | Utsav Mamoria | `utsavmamoria.substack.com` | 1 | OK 1 | `scanned_found_candidates` | 2 | 3 |
| 367 | `vannevar-bush` | Vannevar Bush | `lemelson.mit.edu` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 368 | `visakan-veerasamy` | Visakan Veerasamy | `visakanv.substack.com` | 1 | OK 1 | `scanned_found_candidates` | 1 | 2 |
| 369 | `w-chan-kim` | W. Chan Kim | `blueoceanstrategy.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 370 | `wang-xing` | 王兴 (Wang Xing) | `money.163.com` | 1 | OK 1 | `scanned_no_new_fit` | 0 | 1 |
| 371 | `warren-buffett` | 沃伦·巴菲特 (Warren Buffett) | `rbcpa.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 372 | `william-james` | William James | `plato.stanford.edu` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 373 | `william-oncken-jr` | William Oncken Jr. | 无（historical_no_personal_site） | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 374 | `wu-guosheng` | 吴国盛 (Wu Guosheng) | `etthink.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 375 | `yi-fu-tuan` | 段义孚 (Yi-Fu Tuan) | `yifutuan.org` | 1 | OK 1 | `historical_or_static` | 0 | 1 |
| 376 | `zhang-kaifu` | 张凯夫 (Zhang Kaifu) | `36kr.com` | 1 | OK 1 | `no_independent_site` | 0 | 1 |
| 377 | `ethan-mollick` | Ethan Mollick | `oneusefulthing.org` | 3 | OK 3 | `scanned_found_candidates` | 0 | 3 |
| 378 | `simon-willison` | Simon Willison | `simonwillison.net` | 3 | OK 3 | `scanned_no_new_fit` | 0 | 3 |
| 379 | `dwarkesh-patel` | Dwarkesh Patel | `dwarkesh.com` | 3 | OK 3 | `scanned_found_candidates` | 1 | 4 |
| 380 | `maggie-appleton` | Maggie Appleton | `maggieappleton.com` | 3 | OK 3 | `scanned_found_candidates` | 0 | 3 |
| 381 | `derek-sivers` | Derek Sivers | `sive.rs` | 3 | OK 3 | `scanned_no_new_fit` | 0 | 3 |
| 382 | `gwern` | Gwern Branwen | `gwern.net` | 11 | OK 11 | `scanned_no_new_fit` | 0 | 11 |

