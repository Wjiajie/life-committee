# 校准批 25 篇（请你标注）

对照 `data/curated/lifeboard/dilemmas.json`。把结果写回 `annotations/batch-00-calibration.json` 对应条目，或在本文件下记录后让助手代填。

| # | article_id | 标题 | 作者 id | 专题 | 字数 | 片段 |
|---|------------|------|---------|------|------|------|
| 1 | `vol0058-c06` | 仔细观察就是一切 | craig-mod | 如何更好地工作 | 7768 | `fragments/vol0058-c06.md` |
| 2 | `vol0042-c07` | 学会彼此负责，而非相互指责 | marilyn-paul | 更好地工作 | 8120 | `fragments/vol0042-c07.md` |
| 3 | `vol0028-c07` | 提高工作效率的终极秘诀是说“不" | james-clear | 更好的工作 | 2895 | `fragments/vol0028-c07.md` |
| 4 | `vol0001-c07` | 如何选择真正适合你的职业？ | tim-urban | 如何找到人生方向 | 26158 | `fragments/vol0001-c07.md` |
| 5 | `vol0045-c07` | 你本可以做得更好的事项清单 | milan-cvitkovic | 他/她们的人生建议 | 9501 | `fragments/vol0045-c07.md` |
| 6 | `vol0041-c07` | 单方面未经充分讨论的断绝关系是一种施暴 | agnes-callard | 了解内心的声音 | 3742 | `fragments/vol0041-c07.md` |
| 7 | `vol0005-c06` | 大脑清空：如何停止“不堪重负”？ | dan-silvestre | 效率/个人管理 | 4169 | `fragments/vol0005-c06.md` |
| 8 | `vol0053-c03` | 摩根·豪泽尔：花钱的艺术与科学 | morgan-housel | 钱，我所欲也 | 8697 | `fragments/vol0053-c03.md` |
| 9 | `vol0041-c09` | OpenAI创始人Sam Altman：超级成功公司的 16 条特质 | sam-altman | 如何经营一家公司 | 3581 | `fragments/vol0041-c09.md` |
| 10 | `vol0024-c04` | 学习型组织的语言 | fred-kofman | 组织管理 | 4169 | `fragments/vol0024-c04.md` |
| 11 | `vol0018-c04` | Stripe 创始人：如何经营一家创业公司 | patrick-collison | 创业 | 13055 | `fragments/vol0018-c04.md` |
| 12 | `vol0022-c07` | Linear 是如何构建产品 How Linear builds product | karri-saarinen | 公司即产品 | 7141 | `fragments/vol0022-c07.md` |
| 13 | `vol0039-c05` | 马斯克给Tesla的全员邮件：中途离开，是对低效会议最大的尊重 | elon-musk | 如何做出好产品 | 2864 | `fragments/vol0039-c05.md` |
| 14 | `vol0053-c07` | 理性的十二种美德 | eliezer-yudkowsky | 如何更好地思考 | 5546 | `fragments/vol0053-c07.md` |
| 15 | `vol0008-c04` | 香农：创造性思维 | claude-shannon | 思维方式 | 4472 | `fragments/vol0008-c04.md` |
| 16 | `vol0038-c06` | 行动产生信息：微笑会让你感觉更好，即使它是假的 | cedric-chin | 如何做出好决策 | 6616 | `fragments/vol0038-c06.md` |
| 17 | `vol0040-c04` | 人是环境的反应器 | henrik-karlsson | 如何高效学习 | 6896 | `fragments/vol0040-c04.md` |
| 18 | `vol0041-c06` | 打造独特的对话“肌肉”：对话的实践艺术 | linda-ellinor, glenna-gerard | 如何写作与表达 | 8915 | `fragments/vol0041-c06.md` |
| 19 | `vol0028-c04` | 诺贝尔奖得主中村彦二：所有人都深受东亚教育其苦 | shuji-nakamura | 提出好问题 | 8037 | `fragments/vol0028-c04.md` |
| 20 | `vol0035-c03` | 关于性、爱、吸引力和痴迷的科学 | helen-fisher, gail-saltz, ted-fischer | 亲密关系 | 3970 | `fragments/vol0035-c03.md` |
| 21 | `vol0037-c07` | 好的对话有很多的“门把手” | adam-mastroianni | 更好的沟通 | 3188 | `fragments/vol0037-c07.md` |
| 22 | `vol0041-c04` | 生命是什么？ | paul-nurse | 世界是如何运转的 | 2326 | `fragments/vol0041-c04.md` |
| 23 | `vol0022-c05` | 瑞·达利欧：经济这台机器是怎样运转的 | ray-dalio | 人类和社会 | 8504 | `fragments/vol0022-c05.md` |
| 24 | `vol0001-c03` | 永远假设自己在某种程度上是错误的 | elon-musk | — | 6843 | `fragments/vol0001-c03.md` |
| 25 | `vol0066-c04` | 压缩推动进步 | jurgen-schmidhuber | 世界是如何运转的 | 44152 | `fragments/vol0066-c04.md` |

## 标注字段（每篇）

- `dilemmas`: `[{id, weight: primary|secondary, reason}]`
- `help`: `method` | `perspective` | `solace` | `exemplar`
- 或不回应：`dilemmas: []`，填 `none_reason`
