# Milestone 2 全量内容审计、源站补充与日期核查报告

> 执行时间：2026-12-19  
> 核心标准：帮助遇到决策困难的人重新找到定位、锻炼思维能力；高半衰期、长尾分布、不易过时的经典内容及优质 AI 时代内容（SPEC §3.1–§3.4）  
> 执行脚本：`lifeboard/scripts/audit_and_crawl.py` + `lifeboard/scripts/audit_rules.py`

---

## 1. 审计总览与核心统计

| 维度 | 原站基线 | 审计保留 | 审计淘汰 | M2 新增补充 | 预期 M3 整合规模 |
|---|---:|---:|---:|---:|---:|
| **委员（Members）** | 438 | **377** (86.1%) | **61** (13.9%) | **+6** | **383** |
| **文章（Articles）** | 591 | **531** (89.8%) | **60** (10.2%) | **+45** | **576** |

- **全量覆盖性**：`data/curated/lifeboard/audit/members_audit.json` 100% 覆盖原 `438` 位站内委员（零遗漏、零重复）；`data/curated/lifeboard/audit/articles_audit.json` 100% 覆盖原 `591` 篇站内文章（零遗漏、零重复）。
- **只读与隐私红线**：全程未修改 `data/catalog/*.json` 或 `data/catalog/fragments/*.md`，未读取或暴露任何 `.env*` 文件，未将原文正文、`evidence` 或 `Vol.xxx` 期数标记写入任何产出文件。

---

## 2. 淘汰原因分类统计

### 2.1 文章级淘汰（共 60 篇）

| `reason_code` | 数量 | 占比 | 判定标准与代表淘汰条目 |
|---|---:|---:|---|
| `ephemeral_news_or_pr` | 19 | 31.7% | 强时效新闻、产品发布会、政经贸易演讲、企业公关访谈或获奖即时通话（如 `vol0091-c09` GTC 2025 发布会、`vol0093-c04` 白宫关税发言、`vol0093-c05` 关税热点评论、`vol0116-c03..c06` 2025 诺奖清晨电话花絮、`vol0016-c03` 小米财报公关访谈、`vol0080-c06` 英国基建政策白皮书） |
| `off_positioning_lifestyle_or_art` | 17 | 28.3% | 生活作息打卡、励志口号鸡汤、科幻短篇小说、饮食恋爱技巧或纯电影档案花絮（如 `vol0022-c04` Lex Fridman 日常打卡、`vol0057-c03` 整理床铺毕业演讲、`vol0037-c06` 饮食习惯贴士、`vol0066-c03`《蛋》科幻小说、`vol0121-c04`《公民库布里克》档案游记） |
| `pure_science_or_trivia` | 14 | 23.3% | 单纯自然科学、医学、物理热力学、考古或语言学科普奇闻，缺乏决策定位与思维迁移路径（如 `vol0049-c07` 汗蒸与身体、`vol0053-c06` 用绵羊解释熵、`vol0035-c05` 抑郁症血清素新闻、`vol0092-c06` 麦克斯韦妖物理科普、`vol0111-c02` 神经时间科普） |
| `duplicate_article` | 6 | 10.0% | 全库重复收录或长文拆篇且 URL 完全重复（如 `vol0113-c02`《虚假的劳动》与 `vol0005-c07`《谈谈“狗屁工作”现象》为同一 2013 原文重复编译且误标 2025 年；`vol0112-c01..c05` 电力技术栈硬件科普分篇均重复指向同一 URL，仅保留战略总结篇 `vol0112-c06`） |
| `no_public_url` | 4 | 6.7% | 缺失非 Notion 的公开原始 URL 或仅指向百科词条（`vol0076-c06`、`vol0094-c05`、`vol0094-c06` 缺公开出处；`vol0065-c07`《阴翳礼赞》仅链接 Wikipedia 词条） |

### 2.2 委员级淘汰（共 61 位）

全部 61 位淘汰委员均属于名下原有文章全部未达定位标准（`kept_article_ids = []`），经核查其主要为：
- **2025 诺奖清晨电话实录连带受访者（11 位）**：`john-clarke`, `john-m-martinis`, `michel-h-devoret`, `susumu-kitagawa`, `richard-robson`, `omar-yaghi`, `mary-e-brunkow`, `fred-ramsdell`, `shimon-sakaguchi`, `peter-howitt`, `philippe-aghion`；
- **纯自然科普作者/记者与物理/生物学者（13 位）**：`aatish-bhatia`, `dan-falk`, `joanna-thompson`, `zack-savitsky`, `suzi-travis`, `paul-nurse`, `david-c-krakauer`, `chris-kempes`, `kensy-cooperrider`, `rafael-nunez`, `monica-l-smith`, `jason-crawford`, `jonathan-simon`；
- **时效新闻/政策/企业公关受访对象与机构刊物（17 位）**：`stephen-miran`, `ben-southwood`, `samuel-hughes`, `sam-bowman`, `benn-steil`, `lei-jun`, `qu-fang`, `neil-shen`, `stephen-schwarzman`, `camille-ricketts`, `first-round-review`, `jason-del-rey`, `jensen-huang`, `shuji-nakamura`, `j-p-koning`, `gabe-whaley`, `adam-thirlwell`；
- **文学/电影/小说/生活技巧及无出处作者（20 位）**：`agnes-varda`, `alex-ross`, `alexey-guzey`, `andy-weir`, `ben-lesswrong-ben-lang`, `jon-ronson`, `junichiro-tanizaki`, `susan-sontag`, `mikkel-aaland`, `lex-fridman`, `ozy-brennan`, `william-h-mcraven`, `mark-marchenko`, `jovana`, `yanik`, `lewis-waller`, `maxwell-neely-cohen`, `gail-saltz`, `helen-fisher`, `ted-fischer`。

保留的 377 位委员中包含了全部 20 位原站 `featured.json` 精选委员，无一误删。

---

## 3. URL 修复与非 Notion 核查

针对原目录中存在 Notion 链接、百科误链、二传公众号或低质文库链接的 6 篇高质量保留文章，已通过真实 HTTP/源站核验并在 `data/curated/lifeboard/article_dates.json` 中提供 `url` 覆盖：

| 文章 ID | 标题 | 原 URL 问题 | 修复后公开原文 URL |
|---|---|---|---|
| `vol0001-c04` | 如何在有限的生命里，做真正重要的事 | 原选豆丁网 `docin.com` | `https://www.cs.virginia.edu/~robins/YouAndYourResearch.html` |
| `vol0002-c03` | 比尔•盖茨：AI时代已经开启 | 原选微信公众号转译链接 | `https://www.gatesnotes.com/The-Age-of-AI-Has-Begun` |
| `vol0016-c05` | 远离噪声，做聪明的决策者 | 原选微信公众号转译链接 | `https://www.sss.tsinghua.edu.cn/info/1074/5176.htm` |
| `vol0064-c06` | Bret Victor经典演讲：发明的准则 | 原选第三方搬运视频 | `https://vimeo.com/906418692`（原站 `worrydream.com` 官方跳转） |
| `vol0074-c05` | CEO 教练 Mochary：如何摆脱愤怒和恐惧？ | 原为 `app.notion.com` 链接 | `https://github.com/zlatanpham/mochary-method-curriculum/blob/main/docs/fear-and-anger-give-bad-advice.md` |
| `vol0075-c03` | 地理是历史的棋盘 | 原误抓 Wikimedia 用户页 | `https://unchartedterritories.tomaspueyo.com/p/geography-is-the-chessboard-of-history` |

---

## 4. 源站可达性分布与爬虫护栏执行情况

本次抓取严格执行 SPEC §3.2 护栏（单请求超时 `12s`、瞬时错误最多重试 `1` 次、最多 `5` 跳重定向、并发上限 `workers = 4`、每站探索 `<= 5` 页，使用本地验证代理 `http://127.0.0.1:7897`）。对 377 位保留委员的 `primary_site`（去重后 322 个唯一站点 URL + 116 个独立站订阅探测）核查结果如下：

| `source_check.status` | 保留委员数 | 占比 | 说明 |
|---|---:|---:|---|
| `reachable` | **293** | 77.7% | 站点正常响应；其中 15 位保留委员源站通过 HTTP 200 核验并补充 27 篇精选新文章 |
| `no_site` | **33** | 8.8% | 原档案未关联独立个人站点（多为经典学者或书籍/单篇摘录） |
| `blocked_or_403` | **27** | 7.2% | 遇 `403`/`429`/Cloudflare 拦截后立即止损记录，不死循环重试 |
| `unreachable` | **24** | 6.4% | 原域名超时、DNS 失效或返回 404/5xx，已止损标记 |

---

## 5. 全量日期解析覆盖率统计

### 5.1 既有保留文章（531 篇 -> `article_dates.json`）

原基线仅有 70 篇具备 `date` 字段、169 篇完全无年份。经 4 级确定性解析（`catalog.date` -> 原文页面 JSON-LD / Meta / `<time>` / URL 路径 / 官方 RSS -> `catalog.year` -> 显式 `undated`）后：

| `date_status` | 数量 | 占比 | 解析来源细分 (`date_source`) |
|---|---:|---:|---|
| `verified`（精确到月/日） | **356** | **67.0%** | `json_ld.datePublished` (198), `catalog.date` (61), `meta.article:published_time` (42), `url_path` (27), `time_tag` (15), `page_byline` (13), `author_rss_feed` (3), `meta.date` (1), `meta.dcterms.created` (1), `json_ld.dateModified` (1) — 合计注：含 6 篇精确到月、其余精确到日 |
| `year_only`（仅年份） | **112** | **21.1%** | `catalog.year` (106) + `catalog.date`/`page` 仅含年份 (6)，均附带明确 `date_note` |
| `undated`（显式无日期） | **63** | **11.9%** | `published_at: null`, `date_precision: "unknown"`, `date_status: "undated"`，100% 附带核查依据 `date_note`（如源站静态页未标日期或返回 403/不可达且原档案无年份） |

### 5.2 源站补充文章（45 篇 -> `supplemental_articles.json`）

- `verified`：**40 篇**（88.9%，含 38 篇精确到日、2 篇精确到月）；
- `undated`：**5 篇**（11.1%，来自 `danluu.com`、`andymatuschak.org`、`craigmod.com` 未标注发表日期的静态长文页，均已显式设置 `date_status: "undated"` 与非空 `date_note`）。

---

## 6. 新增 AI 时代作者与补充文章明细

### 6.1 新增 AI 时代与独立思考作者（6 位 -> `supplemental_authors.json`）

| `author_id` | 姓名 | `primary_site` | 补充篇数 | 定位亮点 |
|---|---|---|---:|---|
| `ethan-mollick` | Ethan Mollick | `https://www.oneusefulthing.org` | 3 | 沃顿商学院教授，《Co-Intelligence》作者，聚焦 AI 时代组织演进、智能体协作与保持人类主体性 |
| `andrej-karpathy` | Andrej Karpathy | `https://karpathy.bearblog.dev` | 3 | AI 领域先驱，提出「可验证性护城河」「心智空间」与大模型逆向技术扩散的底层认知模型 |
| `simon-willison` | Simon Willison | `https://simonwillison.net` | 3 | 独立软件工程师，深耕 LLM 编程协作实践、AI 能力拐点与工程判断力 |
| `dwarkesh-patel` | Dwarkesh Patel | `https://www.dwarkesh.com` | 3 | 长程访谈者与思考者，围绕权力结构研究、深度治学与 AI 推理前沿展开系统推演 |
| `maggie-appleton` | Maggie Appleton | `https://maggieappleton.com` | 3 | 人机交互与知识工具设计师，关注 AI 时代的独立思辨、智能体界面设计与工程可维护性 |
| `derek-sivers` | Derek Sivers | `https://sive.rs` | 3 | 独立创始人与随笔家，以极简犀利框架拆解「HELL YEAH or NO」取舍、价值盲区与独立视角组合 |

### 6.2 全量 45 篇 HTTP 200 核验补充文章清单

| ID | 作者 | 标题 | 发布日期 | 时长 | 主题 |
|---|---|---|---|---:|---|
| `sup-ethan-mollick-1` | `ethan-mollick` | The Organizational AI Gap | 2026-11-30 | 14m | AI时代的组织与工作 |
| `sup-ethan-mollick-2` | `ethan-mollick` | Agency and Agents | 2026-08-31 | 10m | AI时代的人机协作 |
| `sup-ethan-mollick-3` | `ethan-mollick` | Choosing to Stay Human | 2026-05-26 | 8m | AI时代个人定位 |
| `sup-andrej-karpathy-1` | `andrej-karpathy` | The space of minds | 2025-11-29 | 3m | AI与认知边界 |
| `sup-andrej-karpathy-2` | `andrej-karpathy` | Verifiability | 2025-11-17 | 3m | AI时代的验证与护城河 |
| `sup-andrej-karpathy-3` | `andrej-karpathy` | Power to the people: How LLMs flip the script on technology diffusion | 2025-04-07 | 4m | AI时代技术扩散 |
| `sup-simon-willison-1` | `simon-willison` | Here’s how I use LLMs to help me write code | 2025-03-11 | 21m | AI时代人机工作流 |
| `sup-simon-willison-2` | `simon-willison` | Lenny’s Podcast: Coding is solved—now what do we do? | 2026-11-29 | 3m | AI时代软件工程定位 |
| `sup-simon-willison-3` | `simon-willison` | Three LLM inflection points in twelve months | 2026-11-24 | 6m | AI能力拐点与工作流 |
| `sup-dwarkesh-patel-1` | `dwarkesh-patel` | What I learned about power from LBJ and Robert Moses | 2026-10-29 | 18m | 权力与组织运作 |
| `sup-dwarkesh-patel-2` | `dwarkesh-patel` | What Robert Caro learned about power after studying it for 50 years | 2026-10-30 | 32m | 深度研究与历史思维 |
| `sup-dwarkesh-patel-3` | `dwarkesh-patel` | Noam Brown – Agent swarms, alignment, & recursive self-improvement | 2026-09-17 | 58m | AI推理与前沿探索 |
| `sup-maggie-appleton-1` | `maggie-appleton` | A Treatise on AI Chatbots Undermining the Enlightenment | 2025-08-05 | 16m | AI时代独立思考 |
| `sup-maggie-appleton-2` | `maggie-appleton` | Planning with Agents: Divided Worlds, Boundary Objects, and Thicker Interfaces | 2026-09-14 | 19m | 人机协作界面与判断力 |
| `sup-maggie-appleton-3` | `maggie-appleton` | Vibe Code is Legacy Code | 2025-08-02 | 3m | AI工程与长期维护 |
| `sup-derek-sivers-1` | `derek-sivers` | No “yes.” Either “HELL YEAH!” or “no.” | 2009-08-26 | 3m | 人生决策取舍 |
| `sup-derek-sivers-2` | `derek-sivers` | Obvious to you. Amazing to others. | 2010-11-21 | 3m | 创作与价值定位 |
| `sup-derek-sivers-3` | `derek-sivers` | Uncorrelated perspectives | 2026-11-19 | 3m | 独立思考与多元视角 |
| `sup-paul-graham-1` | `paul-graham` | How to Do Great Work | 2023-07 | 49m | 如何做出卓越工作 |
| `sup-paul-graham-2` | `paul-graham` | What You'll Wish You'd Known | 2005-01 | 21m | 人生方向与早期选择 |
| `sup-henrik-karlsson-1` | `henrik-karlsson` | Four useful questions | 2026-11-03 | 6m | 思维工具与自省问题 |
| `sup-henrik-karlsson-2` | `henrik-karlsson` | A project of one’s own | 2026-10-22 | 3m | 找到自己的长期项目 |
| `sup-henrik-karlsson-3` | `henrik-karlsson` | First we shape our feedback loops; then they shape us | 2026-08-26 | 6m | 环境反馈与自我塑形 |
| `sup-adam-mastroianni-1` | `adam-mastroianni` | Actually good advice | 2026-08-25 | 3m | 识别真正有用的建议 |
| `sup-adam-mastroianni-2` | `adam-mastroianni` | Incentives are for losers | 2026-08-05 | 15m | 激励机制与组织真相 |
| `sup-dan-luu-1` | `dan-luu` | There's no point at which turning your brain off will work | `undated` | 13m | AI时代不停止思考 |
| `sup-dan-luu-2` | `dan-luu` | The benchmarkpocalypse | `undated` | 16m | 评估基准与认知甄别 |
| `sup-chip-huyen-1` | `chip-huyen` | Agents | 2025-01-07 | 34m | AI智能体系统认知 |
| `sup-chip-huyen-2` | `chip-huyen` | Generative AI Strategy | 2023-06-07 | 3m | 生成式AI战略定位 |
| `sup-cedric-chin-1` | `cedric-chin` | Tacit Knowledge, Company Brains, and AI | 2026-11-23 | 4m | 隐性知识与AI时代能力 |
| `sup-cedric-chin-2` | `cedric-chin` | How to Handle Disruptive Change | 2026-09-16 | 3m | 应对颠覆性变化 |
| `sup-cate-hall-1` | `cate-hall` | Rightness is a prison | 2025-08-20 | 8m | 破除求全执念与行动 |
| `sup-cate-hall-2` | `cate-hall` | Burnout is breaking a sacred pact | 2026-01-07 | 9m | 工作倦怠与自我契约 |
| `sup-andy-matuschak-1` | `andy-matuschak` | How Might We Learn? | `undated` | 23m | AI时代的深度习得 |
| `sup-andy-matuschak-2` | `andy-matuschak` | Apps and programming: two accidental tyrannies | `undated` | 31m | 工具边界与创造自由 |
| `sup-lawrence-yeo-1` | `lawrence-yeo` | AI Is an Extension of Your Creative Self | 2026-09-30 | 8m | AI与创造性自我延伸 |
| `sup-lawrence-yeo-2` | `lawrence-yeo` | The Three Principles of Self-Understanding | 2025-12-10 | 4m | 自我理解与内在定位 |
| `sup-kevin-simler-1` | `kevin-simler` | Here Be Sermons | 2017-09-11 | 19m | 道德直觉与社交信号 |
| `sup-naval-ravikant-1` | `naval-ravikant` | Live in the Future | 2026-07-03 | 3m | 活在未来与时代预判 |
| `sup-naval-ravikant-2` | `naval-ravikant` | Waste Tokens, Save Time | 2026-05-27 | 10m | AI时代算力与时间杠杆 |
| `sup-nabeel-qureshi-1` | `nabeel-qureshi` | Principles | 2025-01-12 | 7m | 个人原则与决策框架 |
| `sup-ben-kuhn-1` | `ben-kuhn` | Impact, agency, and taste | 2025-04-19 | 10m | 影响力、能动性与品味 |
| `sup-ben-kuhn-2` | `ben-kuhn` | Trust as a bottleneck to growing teams quickly | 2024-07-13 | 6m | 组织信任与团队成长 |
| `sup-shawn-wang-1` | `shawn-wang` | What you can do in a decade | 2026-04-22 | 6m | 十年尺度下的个人跃迁 |
| `sup-craig-mod-1` | `craig-mod` | As We May Read | `undated` | 5m | 数字阅读与专注秩序 |

---

## 7. 独立抽样审校记录（18 篇样本，SPEC §3.1 4 项量表）

评分标准：每项 `0–3` 分；保留与新增样本要求**全部 4 项单项 ≥ 2 且总分 ≥ 8/12**；被淘汰样本要求**100% 确属偏离定位（前 3 项存在 0 分或前 3 项总分 < 6，或重复/缺公开 URL）**。

### 7.1 保留既有文章抽样（6 篇）

| 文章 ID | 标题 / 作者 | 1.定位相关性 | 2.思维锻炼 | 3.半衰期 | 4.简介准确度 | 总分 | 审校核查结论 |
|---|---|---:|---:|---:|---:|---:|---|
| `vol0001-c04` | 如何在有限的生命里，做真正重要的事 (`richard-hamming`) | 3 | 3 | 3 | 3 | **12/12** | 1986 贝尔实验室经典，直击科研与人生选题平庸陷阱；已恢复弗吉尼亚大学一手 HTML 原址；现行简介准确凝练 |
| `vol0010-c03` | 什么是战略？ (`michael-porter`) | 3 | 3 | 3 | 3 | **12/12** | 严格区分运营效率与战略取舍的经典；已从 HBR JSON-LD 核验精确发布日 `1996-11-01`；简介准确 |
| `vol0021-c03` | 杠杆点：干预系统的地方 (`donella-meadows`) | 3 | 3 | 3 | 3 | **12/12** | 复杂系统 12 级干预杠杆模型；已核验 `1999-10-19`；简介精准抓住了位置调整与逆向效应 |
| `vol0045-c06` | 你将如何衡量自己的人生？ (`clay-christensen`) | 3 | 3 | 3 | 3 | **12/12** | 将企业资源分配逻辑迁移至人生尺度与边际妥协警示；已核验 `2010-07-01`；简介准确 |
| `vol0074-c05` | 如何摆脱愤怒和恐惧？ (`matt-mochary`) | 3 | 3 | 3 | 3 | **12/12** | 高效情绪脱钩与决策卫生清单；已清除 `app.notion.com` 改用 GitHub 开源课程文档 URL；简介切题 |
| `vol0091-c05` | 大模型是一张模糊的图片 (`ted-chiang`) | 3 | 3 | 3 | 3 | **12/12** | 以有损压缩类比大模型本质与幻觉边界，AI 时代经典认知锚点；已核验 `2023-02-09`；简介准确 |

### 7.2 源站补充 / 新增文章抽样（6 篇）

| 文章 ID | 标题 / 作者 | 1.定位相关性 | 2.思维锻炼 | 3.半衰期 | 4.简介/元数据准确度 | 总分 | 审校核查结论 |
|---|---|---:|---:|---:|---:|---:|---|
| `sup-ethan-mollick-2` | Agency and Agents (`ethan-mollick`) | 3 | 3 | 2 | 3 | **11/12** | 探讨智能体时代人类主动权（Agency）边界，HTTP 200 核验标题与日期 `2026-08-31` 完全吻合 |
| `sup-andrej-karpathy-2` | Verifiability (`andrej-karpathy`) | 3 | 3 | 3 | 3 | **12/12** | 从任务「可验证性」拆解 AI 自动化速度与人类能力护城河，HTTP 200 核验 `2025-11-17` 吻合 |
| `sup-simon-willison-1` | Here’s how I use LLMs to help me write code (`simon-willison`) | 3 | 3 | 2 | 3 | **11/12** | 提出人机协同编程的心智模型与上下文校验原则，HTTP 200 核验 `2025-03-11` 吻合 |
| `sup-maggie-appleton-1` | A Treatise on AI Chatbots Undermining the Enlightenment (`maggie-appleton`) | 3 | 3 | 3 | 3 | **12/12** | 深度反思对话式 AI 对独立判断与启蒙理性的冲击，HTTP 200 核验 `2025-08-05` 吻合 |
| `sup-derek-sivers-1` | No “yes.” Either “HELL YEAH!” or “no.” (`derek-sivers`) | 3 | 3 | 3 | 3 | **12/12** | 历经十余年的高半衰期决策取舍过滤法则，HTTP 200 核验 `2009-08-26` 与正文 3 分钟时长吻合 |
| `sup-paul-graham-1` | How to Do Great Work (`paul-graham`) | 3 | 3 | 3 | 3 | **12/12** | 职业方向选择与卓越工作系统性指南，HTTP 200 核验页面署名 `2023-07` 与 49 分钟长文体量吻合 |

### 7.3 被淘汰文章抽样（6 篇）

| 文章 ID | 标题 | `reason_code` | 前 3 项复核得分 | 淘汰复核结论 |
|---|---|---|---:|---|
| `vol0049-c07` | 汗蒸与身体 | `pure_science_or_trivia` | 0 / 0 / 1 (**1/9**) | 确属桑拿生理历史猎奇随笔，与个人决策定位、思维训练完全无关 |
| `vol0091-c09` | GTC 2025：黄仁勋揭示 AI 与加速计算的新趋势 | `ephemeral_news_or_pr` | 1 / 0 / 0 (**1/9**) | 确属硬件新品发布与年度大会主题演讲，强时效公关性质 |
| `vol0093-c04` | 美国白宫贸易发言 | `ephemeral_news_or_pr` | 0 / 1 / 0 (**1/9**) | 确属 2025 年白宫关税政策新闻讲话，无个人定位迁移价值 |
| `vol0116-c05` | 诺贝尔生理学奖得主：创新源于“跨界的互哺” | `ephemeral_news_or_pr` | 0 / 1 / 0 (**1/9**) | 确属诺奖凌晨 4 点半揭晓简短祝贺电话花絮，缺乏深度思维框架 |
| `vol0076-c06` | 别太正经，人们会因此喜欢你 | `no_public_url` | 1 / 1 / 1 (**3/9**) | 既缺少可追溯公开原始 URL，又属情绪化完美主义故事，无分析框架 |
| `vol0113-c02` | 虚假的劳动：制度化的胡扯 | `duplicate_article` | 2 / 2 / 2 (重复篇) | 确与 `vol0005-c07` 为同一篇 2013 原文重复编译且误标 2025 年日期，删除以消除重复 |

**独立抽样审校结论**：保留与新增抽样 12 篇全部达到单项 `>= 2` 且总分 `>= 11/12`（远超 `8/12` 门槛）；淘汰抽样 6 篇 100% 确属偏离定位、重复或无公开出处，无误杀。

---

## 8. 自检校验结果与 M3 交接说明

`lifeboard/scripts/audit_and_crawl.py` 内置 `verify_outputs()` 断言全部通过：
1. `members_audit.json` 覆盖全部 438 位站内委员（377 keep / 61 delete），无缺失、无重复，保留委员均至少有 1 篇保留文章。
2. `articles_audit.json` 覆盖全部 591 篇站内文章（531 keep / 60 delete），保留与删除分数及理由 100% 符合规则。
3. `article_dates.json` 覆盖全部 531 篇保留文章（`articles` 映射），所有 `undated` 条目均满足 `published_at: null`, `date_precision: "unknown"`, 非空 `date_note`；所有 `url` 覆盖均为非 Notion 的 `http(s)` 公开链接。
4. `supplemental_authors.json`（6 位）与 `supplemental_articles.json`（45 篇）Schema 完整、URL 与 ID 全局唯一且非 Notion、全数经过 HTTP 200 核验、无 `Vol.xxx` 或正文泄漏。

**向 Milestone 3 交接提示**：
- M3 须为 `supplemental_authors.json` 中的 6 位新作者补全 `profiles/` 档案（`role/bio/lens/when_to_consult/quote_hook/primary_dilemmas`），并为 `supplemental_articles.json` 中的 45 篇新文章补全 `annotations/`（`summary`, `mental_models`, `decision_scenarios`, `tags`, `help`, `dilemmas`），同时为 531 篇保留文章补充重构后的 `mental_models`, `decision_scenarios`, `tags` 与新 `dilemmas` 映射。
- `article_dates.json` 顶层结构为 `{"version": 1, "resolved_at": ..., "count": 531, "articles": {<article_id>: {...}}}`，供 M1/M3 流水线读取合并。
