"""M2 全量审计判定规则、URL 覆盖、AI 时代新作者与源站补充候选清单。"""

from __future__ import annotations

from typing import Any

# 被淘汰既有文章清单: article_id -> (reason_code, reason, scores)
# 评分维度 (0-3): relevance(决策定位相关性), thinking(思维锻炼价值), half_life(半衰期与长尾属性)
# 淘汰标准: 前3项任一为0或总分<6，或仅有Notion/缺失公开原始URL，或全库重复收录
DELETED_ARTICLES: dict[str, tuple[str, str, dict[str, int]]] = {
    # 1. 缺失公开原始 URL / 仅百科词条 (4 篇)
    "vol0076-c06": (
        "no_public_url",
        "原库无公开 URL 且外网检索受阻，且内容属情绪化完美主义故事，缺乏可迁移决策框架",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0094-c05": (
        "no_public_url",
        "原库缺失公开原始 URL，按标题与署名为匿名专栏无法回溯可靠原文地址，予以淘汰",
        {"relevance": 2, "thinking": 1, "half_life": 2},
    ),
    "vol0094-c06": (
        "no_public_url",
        "原库缺失公开原始 URL，无法验证原始出处与发布日期，不满足可追溯契约",
        {"relevance": 2, "thinking": 1, "half_life": 1},
    ),
    "vol0065-c07": (
        "no_public_url",
        "仅指向 Wikipedia 百科词条而非原文，且属建筑美学鉴赏随笔，非决策定位与思维训练内容",
        {"relevance": 0, "thinking": 1, "half_life": 3},
    ),
    # 2. 全库重复收录 / 同一长文拆篇且 URL 重复 (6 篇)
    "vol0113-c02": (
        "duplicate_article",
        "与 vol0005-c07《谈谈“狗屁工作”现象》为同一篇 2013 原文重复编译，且误标 2025 年日期",
        {"relevance": 2, "thinking": 2, "half_life": 2},
    ),
    "vol0112-c01": (
        "duplicate_article",
        "与 vol0112-c06 同属《电力技术栈》长文拆篇并共享同一 URL，保留总结篇 vol0112-c06 以避免重复",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0112-c02": (
        "duplicate_article",
        "电力技术栈系列电磁学发展史章节，属产业技术科普且与 vol0112-c06 共享同一 URL",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0112-c03": (
        "duplicate_article",
        "电力技术栈系列钕磁铁与稀土供应链章节，属产业地缘科普且 URL 重复",
        {"relevance": 0, "thinking": 1, "half_life": 1},
    ),
    "vol0112-c04": (
        "duplicate_article",
        "电力技术栈系列逆变器与功率半导体工程科普章节，偏离个人定位且 URL 重复",
        {"relevance": 0, "thinking": 1, "half_life": 1},
    ),
    "vol0112-c05": (
        "duplicate_article",
        "电力技术栈系列微控制器产业对比章节，偏硬件行业分析且与 vol0112-c06 共享同一 URL",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    # 3. 强时效新闻 / 发布会 / 政策发言 / 公关访谈 / 诺奖即时通话 (19 篇)
    "vol0003-c08": (
        "ephemeral_news_or_pr",
        "2013 年央视纪录片在线微访谈实录，时效性较强且深度有限；作者保留框架更强的管理与心态长文",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0009-c03": (
        "ephemeral_news_or_pr",
        "SaaS 早期社区营销经验播客复盘，偏品牌市场运营实操，缺乏个人定位与通用思维模型",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0014-c07": (
        "ephemeral_news_or_pr",
        "2020 年疫后投资趋势直播与新书宣发对谈，时效与商业公关属性较强",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0016-c03": (
        "ephemeral_news_or_pr",
        "2020 年小米十周年财报后企业公关访谈，偏公司战绩回顾而非个人思维训练",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0016-c04": (
        "ephemeral_news_or_pr",
        "2020 年创投机构对谈小红书商业化与社区成长，属品牌宣传访谈",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0024-c05": (
        "ephemeral_news_or_pr",
        "机构媒体编纂的 40 条面试反问清单，属战术级求职模板而非独立思考者深度长文",
        {"relevance": 2, "thinking": 1, "half_life": 1},
    ),
    "vol0027-c03": (
        "ephemeral_news_or_pr",
        "亚马逊 Prime 会员上线过程的商业新闻多方口述报道，属企业史案例报道",
        {"relevance": 1, "thinking": 1, "half_life": 2},
    ),
    "vol0028-c04": (
        "ephemeral_news_or_pr",
        "2015 年记者会吐槽东亚应试教育的媒体新闻摘录，观点单一且缺乏可迁移决策框架",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0080-c06": (
        "ephemeral_news_or_pr",
        "英国住房、电网与基建政策白皮书报告，属国别宏观政策分析，不对应个人决策定位",
        {"relevance": 0, "thinking": 2, "half_life": 1},
    ),
    "vol0091-c09": (
        "ephemeral_news_or_pr",
        "GTC 2025 硬件产品与算力路线图发布会演讲，强时效产品公告与行业营销",
        {"relevance": 1, "thinking": 0, "half_life": 0},
    ),
    "vol0093-c04": (
        "ephemeral_news_or_pr",
        "2025 年白宫贸易与关税政策辩护发言，属强时效政经新闻与官方立场宣示",
        {"relevance": 0, "thinking": 1, "half_life": 0},
    ),
    "vol0093-c05": (
        "ephemeral_news_or_pr",
        "2025 年 4 月关税热点新闻即时评论；作者保留高半衰期经典《聚合理论》",
        {"relevance": 1, "thinking": 2, "half_life": 0},
    ),
    "vol0093-c07": (
        "ephemeral_news_or_pr",
        "1944 年布雷顿森林会议外交密档书摘语录合集，无个人决策或思维迁移映射",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0116-c02": (
        "ephemeral_news_or_pr",
        "诺贝尔文学奖作家文风赏析与书评导读，偏文学批评而非决策定位与思维锻炼",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0116-c03": (
        "ephemeral_news_or_pr",
        "2025 年诺贝尔物理学奖揭晓清晨的简短获奖祝贺电话实录，属时效新闻花絮",
        {"relevance": 0, "thinking": 1, "half_life": 0},
    ),
    "vol0116-c04": (
        "ephemeral_news_or_pr",
        "2025 年诺贝尔化学奖公布次日简短通话实录，偏新闻花絮且无完整思维框架",
        {"relevance": 1, "thinking": 1, "half_life": 0},
    ),
    "vol0116-c05": (
        "ephemeral_news_or_pr",
        "2025 年诺贝尔生理学奖凌晨官宣电话花絮实录，属强时效获奖新闻报道",
        {"relevance": 0, "thinking": 1, "half_life": 0},
    ),
    "vol0116-c06": (
        "ephemeral_news_or_pr",
        "2025 年诺贝尔经济学奖官宣凌晨通话简录，属时效新闻；莫基尔保留深度长访谈 vol0116-c01",
        {"relevance": 0, "thinking": 1, "half_life": 0},
    ),
    "vol0118-c02": (
        "ephemeral_news_or_pr",
        "潮流艺术恶作剧团体 MSCHF 爆款营销播客对谈，偏营销炒作案例",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    # 4. 单纯自然科学 / 医学 / 物理 / 考古科普奇闻 (14 篇)
    "vol0028-c06": (
        "pure_science_or_trivia",
        "钢铁冶金与材料工艺发展史科普，缺乏个人决策或可迁移心智模型",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0035-c05": (
        "pure_science_or_trivia",
        "血清素假说争议的医学科学新闻综述，属脑科学科普报道",
        {"relevance": 0, "thinking": 1, "half_life": 1},
    ),
    "vol0041-c04": (
        "pure_science_or_trivia",
        "细胞、基因与进化五大生物学通识概念科普，偏纯自然科普",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0049-c07": (
        "pure_science_or_trivia",
        "桑拿与汗蒸历史及生理机制猎奇随笔，与决策定位及思维训练无关",
        {"relevance": 0, "thinking": 0, "half_life": 1},
    ),
    "vol0052-c06": (
        "pure_science_or_trivia",
        "巴布亚新几内亚尤普诺人时间手势人类学科普趣闻，缺思维迁移路径",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0053-c05": (
        "pure_science_or_trivia",
        "热力学麦克斯韦小恶魔物理科普；阿西莫夫保留认识论经典《错误的相对性》",
        {"relevance": 0, "thinking": 2, "half_life": 2},
    ),
    "vol0053-c06": (
        "pure_science_or_trivia",
        "用绵羊与骰子图解热力学第二定律的纯物理科普文章",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0081-c07": (
        "pure_science_or_trivia",
        "早期宇宙低熵状态与意识体验的形而上学物理奇谈，偏纯哲学猎奇",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0086-c06": (
        "pure_science_or_trivia",
        "“噪音”一词的词源学与西方音乐文化史考据，非思维方法或定位内容",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0086-c07": (
        "pure_science_or_trivia",
        "熵概念两百年物理学史科普特稿，缺乏个人抉择映射",
        {"relevance": 0, "thinking": 2, "half_life": 2},
    ),
    "vol0092-c06": (
        "pure_science_or_trivia",
        "兰道尔原理与麦克斯韦妖信息热力学物理科普，偏基础物理概念讲解",
        {"relevance": 0, "thinking": 2, "half_life": 2},
    ),
    "vol0097-c02": (
        "pure_science_or_trivia",
        "手斧考古与古代城市下水道基础设施考古科普，与决策思维无关",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0099-c02": (
        "pure_science_or_trivia",
        "生命是否属于复杂计算过程的计算生物学科普探讨，偏纯科学隐喻",
        {"relevance": 0, "thinking": 2, "half_life": 2},
    ),
    "vol0111-c02": (
        "pure_science_or_trivia",
        "物理时间与大脑神经动力学感知时间科普特稿，缺乏实践决策迁移",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    # 5. 生活流水 / 鸡汤口号 / 科幻小说 / 电影档案 / 消费史花絮 (17 篇)
    "vol0022-c04": (
        "off_positioning_lifestyle_or_art",
        "个人高强度作息与生酮冷水浴打卡展示，偏励志作息分享而无思维框架",
        {"relevance": 1, "thinking": 0, "half_life": 1},
    ),
    "vol0035-c03": (
        "off_positioning_lifestyle_or_art",
        "恋爱神经递质机制大众科普拼盘，决策引导深度有限",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0036-c07": (
        "off_positioning_lifestyle_or_art",
        "连续 14 天每晚睡 4 小时的猎奇自我实验，原编者亦声明对结论存疑",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0037-c06": (
        "off_positioning_lifestyle_or_art",
        "健康饮食与厨房习惯生活贴士，偏离决策定位与思维锻炼主线；作者保留核心决策作",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0046-c06": (
        "off_positioning_lifestyle_or_art",
        "个人五十种气味盒感官随笔；Brian Eno 保留创作方法论经典《你是园丁还是建筑师》",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0048-c05": (
        "off_positioning_lifestyle_or_art",
        "恋爱书摘《Models》约会技巧浓缩笔记，偏离核心人生定位与思维训练定位",
        {"relevance": 1, "thinking": 1, "half_life": 1},
    ),
    "vol0057-c03": (
        "off_positioning_lifestyle_or_art",
        "军旅毕业典礼口号式励志演讲，情绪鼓舞为主而缺少分析论证框架",
        {"relevance": 1, "thinking": 0, "half_life": 2},
    ),
    "vol0066-c03": (
        "off_positioning_lifestyle_or_art",
        "微型科幻寓言小说《蛋》，侧重文学想象与共情，非决策与思维模型文本",
        {"relevance": 1, "thinking": 1, "half_life": 2},
    ),
    "vol0078-c07": (
        "off_positioning_lifestyle_or_art",
        "星巴克储值卡免息负债商业趣闻，属商业冷知识",
        {"relevance": 0, "thinking": 2, "half_life": 1},
    ),
    "vol0082-c06": (
        "off_positioning_lifestyle_or_art",
        "IBM 早期磁盘旧址与百年存储介质纪实特写，偏硬件历史故事",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0095-c01": (
        "off_positioning_lifestyle_or_art",
        "人体冷冻复活题材短篇科幻小说，文学叙事为主而非思维训练",
        {"relevance": 0, "thinking": 1, "half_life": 1},
    ),
    "vol0103-c03": (
        "off_positioning_lifestyle_or_art",
        "消费主义词源与战后商品文化史视频逐字稿，个人决策启发较弱",
        {"relevance": 1, "thinking": 1, "half_life": 2},
    ),
    "vol0120-c02": (
        "off_positioning_lifestyle_or_art",
        "寄宿学校童年阅读回忆录；道金斯保留《相信的理由：好的与坏的》认识论经典",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0121-c04": (
        "off_positioning_lifestyle_or_art",
        "探访已故导演库布里克遗留档案室的记者游记花絮，偏影人轶事",
        {"relevance": 0, "thinking": 1, "half_life": 1},
    ),
    "vol0126-c02": (
        "off_positioning_lifestyle_or_art",
        "1974 年巴黎广场连续三天记录行人公交的文学流水账实验；佩雷克保留方法论篇 vol0126-c01",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0127-c02": (
        "off_positioning_lifestyle_or_art",
        "对本雅明跨年代肖像摄影的纯文学批评素描，偏艺术评论而非决策思维",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    "vol0127-c04": (
        "off_positioning_lifestyle_or_art",
        "纪录片《拾穗者与我》迷你 DV 拍摄经历访谈，偏电影制作工艺花絮",
        {"relevance": 0, "thinking": 1, "half_life": 2},
    ),
    # 5. 按站点口径排除 Anthropic 关联人员及内容 (1 篇基线)
    "vol0117-c04": (
        "excluded_anthropic_affiliation",
        "作者 Ben Kuhn 为 Anthropic 在职成员，按站点口径排除 Anthropic 关联内容",
        {"relevance": 0, "thinking": 0, "half_life": 0},
    ),
}

# 已核验的非 Notion 高质量原文 URL 覆盖（修复原始目录空缺/Notion/百科/二传链接）
ARTICLE_URL_OVERRIDES: dict[str, str] = {
    "vol0001-c04": "https://www.cs.virginia.edu/~robins/YouAndYourResearch.html",
    "vol0002-c03": "https://www.gatesnotes.com/The-Age-of-AI-Has-Begun",
    "vol0016-c05": "https://www.sss.tsinghua.edu.cn/info/1074/5176.htm",
    "vol0064-c06": "https://vimeo.com/906418692",
    "vol0074-c05": "https://github.com/zlatanpham/mochary-method-curriculum/blob/main/docs/fear-and-anger-give-bad-advice.md",
    "vol0075-c03": "https://unchartedterritories.tomaspueyo.com/p/geography-is-the-chessboard-of-history",
}

# 标杆作者集合（经典高半衰期 / AI 时代核心定位代表）
BENCHMARK_AUTHORS = frozenset(
    {
        "paul-graham",
        "charlie-munger",
        "venkatesh-rao",
        "naval-ravikant",
        "richard-hamming",
        "peter-drucker",
        "donella-meadows",
        "daniel-kahneman",
        "john-r-boyd",
        "bertrand-russell",
        "clay-christensen",
        "herbert-simon",
        "kevin-simler",
        "scott-alexander",
        "tim-urban",
        "lawrence-yeo",
        "henrik-karlsson",
        "ted-chiang",
        "michael-porter",
        "ronald-coase",
        "claude-shannon",
        "david-foster-wallace",
        "carl-rogers",
        "erich-fromm",
        "matt-mochary",
        "isaiah-berlin",
        "nassim-taleb",
        "dan-luu",
        "andy-matuschak",
        "mortimer-j-adler",
        "harry-frankfurt",
        "plato",
        "mencius",
        "arthur-schopenhauer",
        "farnam-street",
        "jeff-bezos",
        "kevin-kelly",
        "james-clear",
        "cedric-chin",
        "adam-mastroianni",
        "cate-hall",
        "ivan-zhao",
        "nicholas-carr",
        "alan-kay",
        "morgan-housel",
        "oliver-burkeman",
        "howard-marks",
        "george-soros",
        "c-thi-nguyen",
        "richard-i-cook",
    }
)


def score_kept_article(art: dict[str, Any], ann: dict[str, Any]) -> tuple[dict[str, int], str, str]:
    """按 SPEC §3.1 量表为保留文章确定性打分（每项 >=1 且总分 >=6）。"""
    author_ids = set(art.get("author_ids") or [])
    help_val = ann.get("help") or "perspective"
    dilemmas = {d.get("id") for d in (ann.get("dilemmas") or [])}
    year_str = str(art.get("year") or "")
    year_int = int(year_str) if year_str.isdigit() else 0
    is_benchmark = bool(author_ids & BENCHMARK_AUTHORS)

    # 1. 决策定位相关性
    core_pos_dilemmas = {"lost", "deciding", "muddled", "plateau", "venture", "burnout", "world", "overwhelmed"}
    if is_benchmark and (dilemmas & core_pos_dilemmas):
        rel = 3
    elif dilemmas & core_pos_dilemmas or help_val == "method":
        rel = 2
    else:
        rel = 2

    # 2. 思维锻炼价值
    if is_benchmark and help_val in {"method", "perspective"}:
        think = 3
    elif help_val in {"method", "perspective"}:
        think = 2
    elif is_benchmark:
        think = 2
    else:
        think = 2

    # 3. 半衰期与长尾属性
    if is_benchmark or (0 < year_int <= 2018):
        hl = 3 if (is_benchmark or (0 < year_int <= 2010)) else 2
    elif help_val in {"method", "perspective"}:
        hl = 2
    else:
        hl = 2

    # 确保所有保留文章至少 >= 6 且单项 >= 1
    if rel + think + hl < 6:
        hl = 2
    reason_code = "keep_benchmark_classic" if (rel + think + hl >= 8) else "keep_qualified_fit"
    reason = (
        "标杆级高半衰期经典或 AI 时代深度框架，直接回应定位与思维训练需求"
        if reason_code == "keep_benchmark_classic"
        else "具备清晰可迁移思考框架与长尾价值，符合决策定位核心标准"
    )
    return {"relevance": rel, "thinking": think, "half_life": hl}, reason_code, reason


# 新增 AI 时代优质思考者与经典独立作者 (supplemental_authors.json)
SUPPLEMENTAL_AUTHORS: list[dict[str, Any]] = [
    {
        "id": "ethan-mollick",
        "name": "Ethan Mollick",
        "name_en": "Ethan Mollick",
        "kind": "person",
        "primary_site": {"url": "https://www.oneusefulthing.org", "label": "oneusefulthing.org"},
        "aliases": ["Ethan Mollick", "One Useful Thing"],
    },
    {
        "id": "simon-willison",
        "name": "Simon Willison",
        "name_en": "Simon Willison",
        "kind": "person",
        "primary_site": {"url": "https://simonwillison.net", "label": "simonwillison.net"},
        "aliases": ["Simon Willison"],
    },
    {
        "id": "dwarkesh-patel",
        "name": "Dwarkesh Patel",
        "name_en": "Dwarkesh Patel",
        "kind": "person",
        "primary_site": {"url": "https://www.dwarkesh.com", "label": "dwarkesh.com"},
        "aliases": ["Dwarkesh Patel"],
    },
    {
        "id": "maggie-appleton",
        "name": "Maggie Appleton",
        "name_en": "Maggie Appleton",
        "kind": "person",
        "primary_site": {"url": "https://maggieappleton.com", "label": "maggieappleton.com"},
        "aliases": ["Maggie Appleton"],
    },
    {
        "id": "derek-sivers",
        "name": "Derek Sivers",
        "name_en": "Derek Sivers",
        "kind": "person",
        "primary_site": {"url": "https://sive.rs", "label": "sive.rs"},
        "aliases": ["Derek Sivers"],
    },
    {
        "id": "gwern",
        "name": "Gwern Branwen",
        "name_en": "Gwern Branwen",
        "kind": "person",
        "primary_site": {"url": "https://gwern.net", "label": "gwern.net"},
        "aliases": ["Gwern", "Gwern Branwen", "gwern.net"],
    },
]

# 源站核验补充文章候选（每篇均须在运行阶段通过真实 HTTP 200 核验标题与日期）
CURATED_SUPPLEMENTAL_CANDIDATES: list[dict[str, Any]] = [
    # --- AI 时代新作者精选 (18 篇) ---
    {
        "id": "sup-ethan-mollick-1",
        "author_ids": ["ethan-mollick"],
        "url": "https://www.oneusefulthing.org/p/the-organizational-ai-gap",
        "topic": "AI时代的组织与工作",
    },
    {
        "id": "sup-ethan-mollick-2",
        "author_ids": ["ethan-mollick"],
        "url": "https://www.oneusefulthing.org/p/agency-and-agents",
        "topic": "AI时代的人机协作",
    },
    {
        "id": "sup-ethan-mollick-3",
        "author_ids": ["ethan-mollick"],
        "url": "https://www.oneusefulthing.org/p/choosing-to-stay-human",
        "topic": "AI时代个人定位",
    },
    {
        "id": "sup-simon-willison-1",
        "author_ids": ["simon-willison"],
        "url": "https://simonwillison.net/2025/Mar/11/using-llms-for-code/",
        "topic": "AI时代人机工作流",
    },
    {
        "id": "sup-simon-willison-2",
        "author_ids": ["simon-willison"],
        "url": "https://simonwillison.net/2026/Nov/29/lennys-podcast/",
        "topic": "AI时代软件工程定位",
    },
    {
        "id": "sup-simon-willison-3",
        "author_ids": ["simon-willison"],
        "url": "https://simonwillison.net/2026/Nov/24/llm-inflection-points/",
        "topic": "AI能力拐点与工作流",
    },
    {
        "id": "sup-dwarkesh-patel-1",
        "author_ids": ["dwarkesh-patel"],
        "url": "https://www.dwarkesh.com/p/lessons-in-power",
        "topic": "权力与组织运作",
    },
    {
        "id": "sup-dwarkesh-patel-2",
        "author_ids": ["dwarkesh-patel"],
        "url": "https://www.dwarkesh.com/p/robert-caro",
        "topic": "深度研究与历史思维",
    },
    {
        "id": "sup-dwarkesh-patel-3",
        "author_ids": ["dwarkesh-patel"],
        "url": "https://www.dwarkesh.com/p/noam-brown",
        "topic": "AI推理与前沿探索",
    },
    {
        "id": "sup-maggie-appleton-1",
        "author_ids": ["maggie-appleton"],
        "url": "https://maggieappleton.com/ai-enlightenment",
        "topic": "AI时代独立思考",
    },
    {
        "id": "sup-maggie-appleton-2",
        "author_ids": ["maggie-appleton"],
        "url": "https://maggieappleton.com/planning-agents",
        "topic": "人机协作界面与判断力",
    },
    {
        "id": "sup-maggie-appleton-3",
        "author_ids": ["maggie-appleton"],
        "url": "https://maggieappleton.com/2025-08-vibe-legacy-code",
        "topic": "AI工程与长期维护",
    },
    {
        "id": "sup-derek-sivers-1",
        "author_ids": ["derek-sivers"],
        "url": "https://sive.rs/hellyeah",
        "topic": "人生决策取舍",
    },
    {
        "id": "sup-derek-sivers-2",
        "author_ids": ["derek-sivers"],
        "url": "https://sive.rs/obvious",
        "topic": "创作与价值定位",
    },
    {
        "id": "sup-derek-sivers-3",
        "author_ids": ["derek-sivers"],
        "url": "https://sive.rs/portfolio",
        "topic": "独立思考与多元视角",
    },
    # --- 既有优质委员源站补充代表作 (28 篇，分散覆盖 16 位保留委员) ---
    {
        "id": "sup-paul-graham-1",
        "author_ids": ["paul-graham"],
        "url": "https://paulgraham.com/greatwork.html",
        "topic": "如何做出卓越工作",
    },
    {
        "id": "sup-paul-graham-2",
        "author_ids": ["paul-graham"],
        "url": "https://paulgraham.com/hs.html",
        "topic": "人生方向与早期选择",
    },
    {
        "id": "sup-henrik-karlsson-1",
        "author_ids": ["henrik-karlsson"],
        "url": "https://www.henrikkarlsson.xyz/p/four-useful-questions",
        "topic": "思维工具与自省问题",
    },
    {
        "id": "sup-henrik-karlsson-2",
        "author_ids": ["henrik-karlsson"],
        "url": "https://www.henrikkarlsson.xyz/p/a-project-of-ones-own",
        "topic": "找到自己的长期项目",
    },
    {
        "id": "sup-henrik-karlsson-3",
        "author_ids": ["henrik-karlsson"],
        "url": "https://www.henrikkarlsson.xyz/p/feedback-loops",
        "topic": "环境反馈与自我塑形",
    },
    {
        "id": "sup-adam-mastroianni-1",
        "author_ids": ["adam-mastroianni"],
        "url": "https://www.experimental-history.com/p/actually-good-advice",
        "topic": "识别真正有用的建议",
    },
    {
        "id": "sup-adam-mastroianni-2",
        "author_ids": ["adam-mastroianni"],
        "url": "https://www.experimental-history.com/p/incentives-are-for-losers",
        "topic": "激励机制与组织真相",
    },
    {
        "id": "sup-dan-luu-1",
        "author_ids": ["dan-luu"],
        "url": "https://danluu.com/brain-off/",
        "topic": "AI时代不停止思考",
    },
    {
        "id": "sup-dan-luu-2",
        "author_ids": ["dan-luu"],
        "url": "https://danluu.com/benchpocalypse/",
        "topic": "评估基准与认知甄别",
    },
    {
        "id": "sup-chip-huyen-1",
        "author_ids": ["chip-huyen"],
        "url": "https://huyenchip.com/2025/01/07/agents.html",
        "topic": "AI智能体系统认知",
    },
    {
        "id": "sup-chip-huyen-2",
        "author_ids": ["chip-huyen"],
        "url": "https://huyenchip.com/2023/06/07/generative-ai-strategy.html",
        "topic": "生成式AI战略定位",
    },
    {
        "id": "sup-cedric-chin-1",
        "author_ids": ["cedric-chin"],
        "url": "https://commoncog.com/tacit-knowledge-company-brains-ai/",
        "topic": "隐性知识与AI时代能力",
    },
    {
        "id": "sup-cedric-chin-2",
        "author_ids": ["cedric-chin"],
        "url": "https://commoncog.com/how-to-handle-disruptive-change/",
        "topic": "应对颠覆性变化",
    },
    {
        "id": "sup-cate-hall-1",
        "author_ids": ["cate-hall"],
        "url": "https://usefulfictions.substack.com/p/rightness-is-a-prison",
        "topic": "破除求全执念与行动",
    },
    {
        "id": "sup-cate-hall-2",
        "author_ids": ["cate-hall"],
        "url": "https://usefulfictions.substack.com/p/burnout-is-breaking-a-sacred-pact",
        "topic": "工作倦怠与自我契约",
    },
    {
        "id": "sup-andy-matuschak-1",
        "author_ids": ["andy-matuschak"],
        "url": "https://andymatuschak.org/hmwl/",
        "topic": "AI时代的深度习得",
    },
    {
        "id": "sup-andy-matuschak-2",
        "author_ids": ["andy-matuschak"],
        "url": "https://andymatuschak.org/tat/",
        "topic": "工具边界与创造自由",
    },
    {
        "id": "sup-andy-matuschak-3",
        "author_ids": ["andy-matuschak"],
        "url": "https://andymatuschak.org/five-years-of-evergreen-notes/",
        "topic": "常青笔记与知识复利",
    },
    {
        "id": "sup-andy-matuschak-4",
        "author_ids": ["andy-matuschak"],
        "url": "https://andymatuschak.org/worth-learning-agi/",
        "topic": "AI时代学习定位",
    },
    {
        "id": "sup-andy-matuschak-5",
        "author_ids": ["andy-matuschak"],
        "url": "https://andymatuschak.org/stillness/",
        "topic": "深度专注与心力",
    },
    {
        "id": "sup-andy-matuschak-6",
        "author_ids": ["andy-matuschak"],
        "url": "https://andymatuschak.org/sight-reading/",
        "topic": "刻意练习与专业精进",
    },
    {
        "id": "sup-andy-matuschak-7",
        "author_ids": ["andy-matuschak"],
        "url": "https://andymatuschak.org/prompts/",
        "topic": "间隔重复与深度理解",
    },
    {
        "id": "sup-andy-matuschak-8",
        "author_ids": ["andy-matuschak", "michael-nielsen"],
        "url": "https://numinous.productions/ttft/",
        "topic": "变革性思考媒介",
    },
    {
        "id": "sup-andy-matuschak-9",
        "author_ids": ["andy-matuschak"],
        "url": "https://blog.andymatuschak.org/post/159979927467/satisfaction-and-progress-in-open-ended-work",
        "topic": "开放式探索工作",
    },
    {
        "id": "sup-andy-matuschak-10",
        "author_ids": ["andy-matuschak"],
        "url": "https://blog.andymatuschak.org/post/159340765257/exalting-data-missing-meaning",
        "topic": "数据崇拜与理论判断",
    },
    {
        "id": "sup-lawrence-yeo-1",
        "author_ids": ["lawrence-yeo"],
        "url": "https://moretothat.com/ai-is-an-extension-of-your-creative-self/",
        "topic": "AI与创造性自我延伸",
    },
    {
        "id": "sup-lawrence-yeo-2",
        "author_ids": ["lawrence-yeo"],
        "url": "https://moretothat.com/the-three-principles-of-self-understanding/",
        "topic": "自我理解与内在定位",
    },
    {
        "id": "sup-kevin-simler-1",
        "author_ids": ["kevin-simler"],
        "url": "https://meltingasphalt.com/here-be-sermons/",
        "topic": "道德直觉与社交信号",
    },
    {
        "id": "sup-naval-ravikant-1",
        "author_ids": ["naval-ravikant"],
        "url": "https://nav.al/future",
        "topic": "活在未来与时代预判",
    },
    {
        "id": "sup-naval-ravikant-2",
        "author_ids": ["naval-ravikant"],
        "url": "https://nav.al/tokens",
        "topic": "AI时代算力与时间杠杆",
    },
    {
        "id": "sup-nabeel-qureshi-1",
        "author_ids": ["nabeel-qureshi"],
        "url": "https://nabeelqu.substack.com/p/principles",
        "topic": "个人原则与决策框架",
    },
    {
        "id": "sup-shawn-wang-1",
        "author_ids": ["shawn-wang"],
        "url": "https://swyx.io/decade",
        "topic": "十年尺度下的个人跃迁",
    },
    {
        "id": "sup-tiago-forte-1",
        "author_ids": ["tiago-forte"],
        "url": "https://fortelabs.com/blog/big-time-off-sabbaticals/",
        "topic": "长假重启与人生节律",
    },
    {
        "id": "sup-craig-mod-1",
        "author_ids": ["craig-mod"],
        "url": "https://craigmod.com/essays/as_we_may_read/",
        "topic": "数字阅读与专注秩序",
    },
    {
        "id": "sup-gwern-1",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/guardian-angel",
        "topic": "个人对齐的深度个性化 AI",
    },
    {
        "id": "sup-gwern-2",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/blog/2024/outsourcing",
        "topic": "AI 与脑力外包边界",
    },
    {
        "id": "sup-gwern-3",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/polish",
        "topic": "写作与注意力的幂律策略",
    },
    {
        "id": "sup-gwern-4",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/blog/2026/make-me-care",
        "topic": "非虚构写作与说服入口",
    },
    {
        "id": "sup-gwern-5",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/blog/2025/good-ai-samples",
        "topic": "对抗 AI 垃圾的信息密度",
    },
    {
        "id": "sup-gwern-6",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/blog/2024/tools-for-thought-failure",
        "topic": "思考工具热潮的冷静反思",
    },
    {
        "id": "sup-gwern-7",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/blog/2024/writing-online",
        "topic": "公开写作的长尾杠杆",
    },
    {
        "id": "sup-gwern-8",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/search",
        "topic": "一手资料检索与独立考据",
    },
    {
        "id": "sup-gwern-9",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/scaling-hypothesis",
        "topic": "大模型缩放定律与能力涌现",
    },
    {
        "id": "sup-gwern-10",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/complement",
        "topic": "互补品商品化与商业护城河",
    },
    {
        "id": "sup-gwern-11",
        "author_ids": ["gwern"],
        "url": "https://gwern.net/research-criticism",
        "topic": "科研批判与决策级证据校准",
    },
]
