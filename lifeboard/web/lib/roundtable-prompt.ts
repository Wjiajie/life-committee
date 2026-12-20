import { MAX_ROUNDTABLE_SEATS } from "./cache-core";
import type { DebateStyle } from "./types";

export type PromptArticleBrief = {
  title: string;
  published_at: string | null;
  date_status: string;
  mental_models: string[];
  summary: string;
  url: string | null;
};

export type PromptSeatMember = {
  id: string;
  catalog_no?: number;
  name: string;
  name_en?: string | null;
  role: string;
  lens: string[];
  when_to_consult: string;
  quote_hook: string;
  articles: PromptArticleBrief[];
};

export type RoundtablePromptOptions = {
  topic: string;
  seats: PromptSeatMember[];
  style?: DebateStyle;
  includeArticleBriefs?: boolean;
  includeNote?: boolean;
  userNote?: string;
  zoneLabel?: string;
};

const DEFAULT_TOPIC =
  "面对当前的不确定性与能力重构，我该如何看清隐藏的定位偏差，做出兼顾长期护城河与当下行动力的关键抉择？";

const STYLE_INSTRUCTIONS: Record<DebateStyle, string> = {
  sharp:
    "讨论基调：**深度交锋、直刺盲区**。各阵营不必客套迎合，须直接拆解对方框架的适用边界与隐藏假设，把真正的路线冲突摆到台面上。",
  balanced:
    "讨论基调：**多维互补、建构推演**。既要呈现不同阵营的根本分歧，也要提炼在什么前提条件下应采取哪一方的策略组合。",
  socratic:
    "讨论基调：**苏格拉底式反问训练**。各阵营少下武断结论，重在用各自的核心思维模型向提问者抛出穿透表象的追问与边界压力测试。",
};

function formatDateTag(publishedAt: string | null, dateStatus: string): string {
  if (!publishedAt || dateStatus === "undated") return "源站未标日期";
  return dateStatus === "year_only" ? `${publishedAt}（仅年份）` : publishedAt;
}

/**
 * 生成「人生董事会 · 圆桌辩论 Prompt」（最多 7 席）。
 * 核心机制：把入席委员的思想框架与真实收录文章交给外部 Agent，
 * 由外部 Agent 基于这些文章自主判断应划分为多少个阵营（最少 1 个共识阵营，最多 N 个阵营，理论上限 7 席即 7 阵营）。
 */
export function buildRoundtableDebatePrompt(
  options: RoundtablePromptOptions,
): string {
  const topic = options.topic.trim() || DEFAULT_TOPIC;
  const style = options.style ?? "sharp";
  const includeArticleBriefs = options.includeArticleBriefs ?? true;
  const seats = options.seats.slice(0, MAX_ROUNDTABLE_SEATS);
  const count = seats.length;

  if (count === 0) {
    return [
      "【尚未召集圆桌委员】",
      "请先在「思想星图」「委员会图谱」或任意委员人物志中邀请 1–7 位委员入席董事会圆桌，系统将自动在此注入委员档案、收录文章与动态阵营辩论协议。",
      "",
      `【待讨论议题】${topic}`,
    ].join("\n");
  }

  const rosterBlocks = seats.map((m, idx) => {
    const noStr =
      typeof m.catalog_no === "number"
        ? `NO.${String(m.catalog_no).padStart(3, "0")}`
        : m.id;
    const enPart = m.name_en && m.name_en !== m.name ? ` / ${m.name_en}` : "";
    const lines: string[] = [
      `### 席位 ${idx + 1}：${m.name}${enPart}（${noStr}）`,
      `- 身份：${m.role}`,
      `- 三维思想透镜：${m.lens.join(" · ") || "见代表文章"}`,
      `- 何时请教：${m.when_to_consult}`,
      `- 核心观点钩子：${m.quote_hook}`,
    ];

    if (includeArticleBriefs && m.articles.length > 0) {
      lines.push(`- 依据文章（供你阅读并判断阵营归属）：`);
      for (const art of m.articles.slice(0, 4)) {
        const dateLabel = formatDateTag(art.published_at, art.date_status);
        const models = art.mental_models.length
          ? `｜思维模型：${art.mental_models.join("、")}`
          : "";
        const urlPart = art.url ? `｜原文：${art.url}` : "";
        lines.push(`  * 《${art.title}》（${dateLabel}${models}${urlPart}）`);
        if (art.summary) {
          lines.push(`    导读要点：${art.summary}`);
        }
      }
    }
    return lines.join("\n");
  });

  const maxFactions = count;
  const noteBlock =
    options.includeNote && options.userNote?.trim()
      ? [
          "",
          "## 补充背景与我的初步想法",
          options.userNote.trim(),
        ].join("\n")
      : "";

  const zoneLine = options.zoneLabel
    ? `\n- 关联交战区困境：${options.zoneLabel}`
    : "";

  const factionRules: string[] =
    count === 1
      ? [
          "### 阶段 2 · 自主决定阵营划分（当前入席 1 位：1 个主阵营 + 1 位外部反方审计员）",
          "由于当前圆桌仅入席 1 位委员（M = 1），请先完整建立该委员基于其收录文章的核心阵营立场，随后**必须额外增设一位「外部反方审计员」**构成张力对撞，专门质疑该委员框架在当前处境下的隐藏假设、盲区与反例。",
        ]
      : count === 2
        ? [
            "### 阶段 2 · 自主决定阵营划分（允许范围：最少 1 个阵营 ～ 最多 2 个阵营）",
            "请根据两位委员的真实文章立场，**由你自主决定**将他们划分为 1 个还是 2 个阵营（记为 M，满足 1 ≤ M ≤ 2，绝不为了制造戏剧性而硬拆）：",
            "- 若 M = 1（双人共识阵营）：说明为何这两位委员在此题上达成底层共识，并**必须额外增设一位「外部反方审计员」**，专门质疑二人共同忽视的盲区与反例。",
            "- 若 M = 2（双阵营分庭对撞）：为两个阵营分别命名，阐明两位委员的根本分歧轴，以及**划分依据（引用具体文章标题与思维模型）**。",
          ]
        : [
            `### 阶段 2 · 自主决定阵营划分（允许范围：最少 1 个阵营 ～ 最多 ${maxFactions} 个阵营）`,
            `请根据委员们的真实文章立场，**由你自主决定**应该将这 ${count} 位委员划分为多少个阵营（记为 M，满足 1 ≤ M ≤ ${maxFactions}，绝不强行凑成二元对立，也不必为了显得多样而硬拆）：`,
            `- 若 M = 1（高度共识阵营）：说明为何这 ${count} 位委员在此题上达成底层共识，并**必须额外增设一位「外部反方审计员」**，专门质疑整个董事会共同忽视的盲区与反例。`,
            `- 若 2 ≤ M < ${maxFactions}（多阵营分庭）：为每个阵营命名，清晰列出归属委员、该阵营的核心主张，以及**划分依据（引用具体文章标题与思维模型）**。`,
            `- 若 M = ${maxFactions}（各自成派）：说明每位委员为何代表一个不可合并的独立维度，避免观点同质化。`,
          ];

  return [
    `# 人生董事会（Life Committee）· ${count} 席圆桌辩论协议`,
    "",
    "请你作为「人生董事会」的圆桌主持与思想推演引擎，围绕下方议题调度已入席的委员展开讨论。",
    "> **诚实边界声明**：所有发言必须严格基于下方提供的委员公开思想框架与收录文章进行推演，明确区分「基于其文章框架的推演」与「本人原话」，严禁编造不存在的文章、链接或语录。",
    "",
    "## 一、我的讨论议题",
    `- 核心问题：${topic}${zoneLine}`,
    noteBlock,
    "",
    `## 二、入席董事会成员与文章依据（共 ${count} / ${MAX_ROUNDTABLE_SEATS} 席）`,
    "",
    rosterBlocks.join("\n\n"),
    "",
    "## 三、外部 Agent 执行协议（自主阵营划分 × 多轮圆桌辩论）",
    STYLE_INSTRUCTIONS[style],
    "",
    "请严格按以下 **5 个阶段** 组织整场圆桌讨论：",
    "",
    "### 阶段 1 · 阅读文章与思想光谱测绘",
    `先逐一剖析上述 ${count} 位委员的收录文章、思维模型与底层假设（如果你具备联网或 life-committee Skill 检索能力，可优先核验上述原文链接），提炼他们在当前议题上最核心的 **1–2 条根本分歧轴**（例如：长期复利 vs 短期反脆弱试错、组织杠杆 vs 独立主体性、顺势加速 vs 慢观察降噪）。`,
    "",
    ...factionRules,
    "",
    "### 阶段 3 · 圆桌正式交锋（2 轮深度辩论）",
    "- **第 1 轮（阵营立论）**：每个阵营先亮出核心判断与最锋利的思维模型，直接回应我的问题。",
    "- **第 2 轮（交叉质询与互破盲区）**：各阵营互相点名质询对方方案在现实中可能失效的前提条件与二阶副作用；如果同一阵营内部也有细微张力，请一并指出。",
    "",
    "### 阶段 4 · 校准我的定位偏差",
    "跳出阵营争论，结合整场交锋，直接指出我提出这个问题时可能隐藏的 **1–2 个认知假设或定位偏差**（例如把可逆小实验当成不可逆终局、用伪勤奋逃避取舍、或被外部单一坐标系绑架）。",
    "",
    "### 阶段 5 · 收束行动与独立思考反问（不代劳做决定）",
    "1. 给出不同条件下的 **路径分流表**（如果你更看重 A 条件倾向哪个阵营；若处在 B 约束下倾向哪个阵营）。",
    "2. 提出 **1–3 个未来 7 天内低成本可验证的一手小动作**（用行动换取真实反馈）。",
    "3. 留下 **2 个必须由我自己作答的独立思考反问推演题**，并按需列出最值得我优先精读的 1–2 篇原文链接。",
  ]
    .filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))
    .join("\n");
}

/** 生成配合本地 life-committee Skill 使用的 lookup.py 校验命令（使用真实 --id 逗号参数，跨 Shell 兼容） */
export function buildSkillLookupCommand(seatIds: string[]): string {
  const clean = seatIds.slice(0, MAX_ROUNDTABLE_SEATS).filter(Boolean);
  if (!clean.length) {
    return "python skills/life-committee/scripts/lookup.py --list-tags";
  }
  return `python skills/life-committee/scripts/lookup.py --id ${clean.join(",")}`;
}
