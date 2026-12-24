import type {
  ArticleTimelineItem,
  Author,
  DateStatus,
  DilemmaGroup,
  MarkDef,
} from "./types";

export type ShowcaseMemberChip = {
  id: string;
  catalog_no?: number;
  name: string;
  name_en: string | null;
  role: string;
  avatar: string | null;
  mark: MarkDef;
  lens: string[];
  quote_hook: string;
  when_to_consult: string;
  article_count: number;
};

export type LandingStickyNote = {
  id: string;
  title: string;
  summary: string;
  published_at: string | null;
  date_status: DateStatus;
  est_minutes: number | null;
  char_count: number | null;
  url: string | null;
  mental_models: string[];
  is_signature: boolean;
  group_id: string;
  dilemma_ids: string[];
  author_id: string;
  author_name: string;
  author_avatar: string | null;
  author_mark: MarkDef;
  tone: "cream" | "apricot" | "sage" | "rose" | "butter";
  tiltDeg: number;
  tapeStyle: "washi-left" | "washi-center" | "washi-right" | "pin";
};

export type HomeScenarioPreset = {
  id: string;
  kicker: string;
  label: string;
  question: string;
  topic: string;
  dilemmaId: string;
  dilemmaName: string;
  seats: ShowcaseMemberChip[];
  campA: { label: string; member: ShowcaseMemberChip };
  campB: { label: string; member: ShowcaseMemberChip };
};

export type HomeDilemmaGroupShowcase = {
  id: string;
  name: string;
  dilemmas: Array<{
    id: string;
    name: string;
    example: string;
    count: number;
    samples: ShowcaseMemberChip[];
  }>;
};

export type HomeShowcaseData = {
  scenarios: HomeScenarioPreset[];
  heroBackdropMembers: ShowcaseMemberChip[];
  driftMembers: ShowcaseMemberChip[];
  portraitRibbonMembers: ShowcaseMemberChip[];
  marqueeMembers: ShowcaseMemberChip[];
  highlightPortraitSamples: ShowcaseMemberChip[];
  dilemmaGroups: HomeDilemmaGroupShowcase[];
  stats: {
    authorCount: number;
    portraitCount: number;
    articleCount: number;
    dilemmaCount: number;
    tagCount: number;
  };
};

type ScenarioSeed = {
  id: string;
  kicker: string;
  label: string;
  question: string;
  topic: string;
  seatIds: readonly string[];
  campA: { label: string; memberId: string };
  campB: { label: string; memberId: string };
};

const SCENARIO_SEEDS: readonly ScenarioSeed[] = [
  {
    id: "ai-shift",
    kicker: "SCENARIO 01 · AI TRANSITION",
    label: "AI 时代重构",
    question: "AI 越写越快，我该继续深耕还是重塑工作流？",
    topic:
      "AI 写代码与生成内容越来越快，未来 3 年我该继续深耕专业技术，还是转型做独立产品与一人公司？",
    seatIds: [
      "ethan-mollick",
      "simon-willison",
      "andy-matuschak",
      "naval-ravikant",
      "richard-hamming",
    ],
    campA: { label: "守住判断与工程壁垒", memberId: "simon-willison" },
    campB: { label: "借无许可杠杆重塑位置", memberId: "naval-ravikant" },
  },
  {
    id: "deciding",
    kicker: "SCENARIO 02 · HIGH-STAKES CHOICE",
    label: "重大抉择",
    question: "信息收藏很多，真到关键路口却迟迟不敢下注",
    topic:
      "面临职业或人生的关键分岔口，我手里收藏了很多方法论却依然焦虑内耗、不敢下注，该如何建立自己的决策尺子？",
    seatIds: [
      "charlie-munger",
      "jeff-bezos",
      "daniel-kahneman",
      "nassim-taleb",
      "derek-sivers",
    ],
    campA: { label: "双向门快试 × 反脆弱下注", memberId: "jeff-bezos" },
    campB: { label: "逆向排雷 × 识别认知偏差", memberId: "charlie-munger" },
  },
  {
    id: "plateau",
    kicker: "SCENARIO 03 · BREAKING PLATEAU",
    label: "突破平台期",
    question: "工作三五年能力停滞，越努力越像在原地打转",
    topic:
      "在目前岗位干了几年进入平台期，每天忙碌却感觉没有实质成长，该如何挑出真正高杠杆的问题与刻意练习方向？",
    seatIds: [
      "richard-hamming",
      "andy-matuschak",
      "herbert-simon",
      "patrick-collison",
      "dan-wang",
    ],
    campA: { label: "重选真问题 × 深耕过程知识", memberId: "richard-hamming" },
    campB: { label: "压缩反馈环 × 重建认知工具", memberId: "andy-matuschak" },
  },
  {
    id: "venture",
    kicker: "SCENARIO 04 · GOING INDEPENDENT",
    label: "想自己干",
    question: "想做独立产品或一人公司，从哪里切入才不盲目？",
    topic:
      "我想尝试做独立产品或一人公司，但不确定该先辞职、做小切口验证，还是继续留在组织里积累杠杆？",
    seatIds: [
      "paul-graham",
      "kevin-kelly",
      "patrick-collison",
      "morgan-housel",
      "wang-xing",
    ],
    campA: { label: "从真痛点小步动手验证", memberId: "paul-graham" },
    campB: { label: "修底层壁垒 × 守住长线定力", memberId: "morgan-housel" },
  },
  {
    id: "leading",
    kicker: "SCENARIO 05 · LEADING & CONTEXT",
    label: "带人与组织",
    question: "带团队越来越累，管细了窒息、放手又失控",
    topic:
      "带团队进入瓶颈：盯细节让自己精疲力竭，放权又担心结果走偏，该如何通过上下文和文化而非微管理带出高水平团队？",
    seatIds: [
      "zhang-yiming",
      "ben-horowitz",
      "peter-drucker",
      "allen-zhang",
      "steve-jobs",
    ],
    campA: { label: "透明上下文 × 自发涌现", memberId: "zhang-yiming" },
    campB: { label: "硬决策定文化 × 拒绝流程平庸", memberId: "steve-jobs" },
  },
];

const CJK_RE = /[\u3400-\u9fff]/;

function toMemberChip(a: Author): ShowcaseMemberChip {
  return {
    id: a.id,
    catalog_no: a.catalog_no,
    name: a.name,
    name_en: a.name_en,
    role: a.role,
    avatar: a.avatar ?? null,
    mark: a.mark,
    lens: a.lens || [],
    quote_hook: a.quote_hook || "",
    when_to_consult: a.when_to_consult || "",
    article_count: a.article_count,
  };
}

function rankAuthors(a: Author, b: Author): number {
  return (
    Number(b.featured) - Number(a.featured) ||
    Number(Boolean(b.avatar)) - Number(Boolean(a.avatar)) ||
    b.article_count - a.article_count ||
    a.id.localeCompare(b.id)
  );
}

function isLikelyChineseAuthor(a: Author): boolean {
  if (!a.name_en) return CJK_RE.test(a.name);
  // 常见译名含中点或无空格中文姓名为中国思想者或高知名汉译者；这里优先判断 name 与 name_en 差异和常见拼音
  return (
    CJK_RE.test(a.name) &&
    !a.name.includes("·") &&
    /^[a-z]+-[a-z]+$/i.test(a.id) &&
    /^(zhang|wang|li|liu|chen|xiang|wu|huang|zhou|xu|sun|ma|zhu|hu|guo|he|gao|lin|luo|zheng|liang|xie|song|tang|han|feng|yu|dong|xiao|cheng|cao|yuan|deng|fu|shen|zeng|peng|lu|su|cai|pan|tian|jiang)-/i.test(
      a.id,
    )
  );
}

function pickScenarioSeats(
  seed: ScenarioSeed,
  byId: Map<string, Author>,
  sortedAuthors: Author[],
): Author[] {
  const chosen: Author[] = [];
  const seen = new Set<string>();

  for (const id of seed.seatIds) {
    const found = byId.get(id);
    if (found && !seen.has(found.id)) {
      chosen.push(found);
      seen.add(found.id);
    }
  }

  if (chosen.length < 5) {
    const dilemmaFallbacks = sortedAuthors.filter(
      (a) =>
        !seen.has(a.id) &&
        Boolean(a.avatar) &&
        a.primary_dilemmas.includes(seed.id),
    );
    const pool = dilemmaFallbacks.length
      ? dilemmaFallbacks
      : sortedAuthors.filter((a) => !seen.has(a.id) && Boolean(a.avatar));
    for (const candidate of pool) {
      if (chosen.length >= 5) break;
      chosen.push(candidate);
      seen.add(candidate.id);
    }
  }

  return chosen.slice(0, 5);
}

function buildPortraitRibbon(sortedWithAvatar: Author[]): ShowcaseMemberChip[] {
  const target = 18;
  const chinesePool = sortedWithAvatar.filter(isLikelyChineseAuthor);
  const otherPool = sortedWithAvatar.filter((a) => !isLikelyChineseAuthor(a));

  const picked: Author[] = [];
  const seen = new Set<string>();

  const pushUnique = (a: Author | undefined) => {
    if (!a || seen.has(a.id) || picked.length >= target) return;
    seen.add(a.id);
    picked.push(a);
  };

  // 交替穿插中外代表思想者，确保肖像带视野丰富均衡
  const maxCjkTarget = Math.min(6, chinesePool.length);
  let ci = 0;
  let oi = 0;
  let cjkAdded = 0;
  while (picked.length < target && (oi < otherPool.length || ci < chinesePool.length)) {
    if (oi < otherPool.length) pushUnique(otherPool[oi++]);
    if (oi < otherPool.length && picked.length < target) pushUnique(otherPool[oi++]);
    if (cjkAdded < maxCjkTarget && ci < chinesePool.length && picked.length < target) {
      pushUnique(chinesePool[ci++]);
      cjkAdded += 1;
    } else if (oi >= otherPool.length && ci < chinesePool.length) {
      pushUnique(chinesePool[ci++]);
    }
  }

  return picked.map(toMemberChip);
}

export function buildHomeShowcaseData(params: {
  authors: Author[];
  groups: DilemmaGroup[];
  articleCount: number;
  tagCount: number;
}): HomeShowcaseData {
  const { authors, groups, articleCount, tagCount } = params;
  const byId = new Map(authors.map((a) => [a.id, a]));
  const sortedAuthors = [...authors].sort(rankAuthors);
  const sortedWithAvatar = sortedAuthors.filter((a) => Boolean(a.avatar));

  const dilemmaNameById = new Map<string, string>();
  for (const g of groups) {
    for (const d of g.dilemmas) {
      dilemmaNameById.set(d.id, d.name);
    }
  }

  const scenarios: HomeScenarioPreset[] = SCENARIO_SEEDS.map((seed) => {
    const seatAuthors = pickScenarioSeats(seed, byId, sortedAuthors);
    const seats = seatAuthors.map(toMemberChip);
    const fallbackA = seats[0];
    const fallbackB = seats[1] ?? seats[0];
    const campAMember =
      seats.find((s) => s.id === seed.campA.memberId) ?? fallbackA;
    const campBMember =
      seats.find((s) => s.id === seed.campB.memberId) ??
      (campAMember.id === fallbackB.id ? fallbackA : fallbackB);

    return {
      id: seed.id,
      kicker: seed.kicker,
      label: seed.label,
      question: seed.question,
      topic: seed.topic,
      dilemmaId: seed.id,
      dilemmaName: dilemmaNameById.get(seed.id) ?? seed.label,
      seats,
      campA: { label: seed.campA.label, member: campAMember },
      campB: { label: seed.campB.label, member: campBMember },
    };
  });

  const featuredWithAvatar = sortedWithAvatar.filter((a) => a.featured);
  const heroSource =
    featuredWithAvatar.length >= 10 ? featuredWithAvatar : sortedWithAvatar;
  const heroBackdropMembers = heroSource.slice(0, 10).map(toMemberChip);

  const highlightPortraitSamples = (
    featuredWithAvatar.length >= 8 ? featuredWithAvatar : sortedWithAvatar
  )
    .slice(0, 8)
    .map(toMemberChip);

  const portraitRibbonMembers = buildPortraitRibbon(sortedWithAvatar);

  // Hero 随机漂浮池（优先高辨识度肖像，36 位）与全宽横向双排长廊（48 位中外穿插）
  const driftMembers = sortedWithAvatar.slice(0, 36).map(toMemberChip);
  const marqueeMembers = buildMarqueePool(sortedWithAvatar, 48);

  const dilemmaGroups: HomeDilemmaGroupShowcase[] = groups.map((group) => ({
    id: group.id,
    name: group.name,
    dilemmas: group.dilemmas.map((d) => {
      const matched = sortedAuthors.filter((a) =>
        a.primary_dilemmas.includes(d.id),
      );
      return {
        id: d.id,
        name: d.name,
        example: d.example,
        count: matched.length,
        samples: matched.slice(0, 4).map(toMemberChip),
      };
    }),
  }));

  const dilemmaCount = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  return {
    scenarios,
    heroBackdropMembers,
    driftMembers,
    portraitRibbonMembers,
    marqueeMembers,
    highlightPortraitSamples,
    dilemmaGroups,
    stats: {
      authorCount: authors.length,
      portraitCount: sortedWithAvatar.length,
      articleCount,
      dilemmaCount,
      tagCount,
    },
  };
}

function buildMarqueePool(
  sortedWithAvatar: Author[],
  target: number,
): ShowcaseMemberChip[] {
  const chinesePool = sortedWithAvatar.filter(isLikelyChineseAuthor);
  const otherPool = sortedWithAvatar.filter((a) => !isLikelyChineseAuthor(a));
  const picked: Author[] = [];
  const seen = new Set<string>();
  const push = (a: Author | undefined) => {
    if (!a || seen.has(a.id) || picked.length >= target) return;
    seen.add(a.id);
    picked.push(a);
  };

  let ci = 0;
  let oi = 0;
  while (
    picked.length < target &&
    (oi < otherPool.length || ci < chinesePool.length)
  ) {
    if (oi < otherPool.length) push(otherPool[oi++]);
    if (oi < otherPool.length && picked.length < target) push(otherPool[oi++]);
    if (oi < otherPool.length && picked.length < target) push(otherPool[oi++]);
    if (ci < chinesePool.length && picked.length < target) push(chinesePool[ci++]);
  }
  return picked.map(toMemberChip);
}

function hashNoteSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const GROUP_NOTE_TONE: Record<string, LandingStickyNote["tone"]> = {
  self: "cream",
  work: "apricot",
  mind: "sage",
  world: "rose",
};

const TAPE_VARIANTS: ReadonlyArray<LandingStickyNote["tapeStyle"]> = [
  "washi-center",
  "washi-left",
  "washi-right",
  "pin",
];

/**
 * 为首页「最新收录 · 仿真便利贴墙」与文章页便签视图生成确定性纸张质感参数。
 */
export function buildLandingStickyNotes(params: {
  articles: ArticleTimelineItem[];
  authors: Author[];
  groups: DilemmaGroup[];
  limit?: number;
}): LandingStickyNote[] {
  const { articles, authors, groups, limit = 36 } = params;
  const authorById = new Map(authors.map((a) => [a.id, a]));
  const dilemmaToGroup = new Map<string, string>();
  for (const g of groups) {
    for (const d of g.dilemmas) dilemmaToGroup.set(d.id, g.id);
  }

  return articles.slice(0, limit).map((art) => {
    const primaryAuthorId = art.author_ids[0] ?? "";
    const author = authorById.get(primaryAuthorId);
    const groupId =
      art.dilemma_ids.map((d) => dilemmaToGroup.get(d)).find(Boolean) ??
      groups[0]?.id ??
      "self";
    const h = hashNoteSeed(art.id);
    const tiltRaw = ((h % 21) - 10) * 0.12; // -1.2deg ~ +1.2deg 克制微倾角
    const tiltDeg = Math.round(tiltRaw * 100) / 100;
    const baseTone = GROUP_NOTE_TONE[groupId] ?? "cream";
    const tone: LandingStickyNote["tone"] =
      art.is_signature && h % 3 === 0 ? "butter" : baseTone;
    const tapeStyle = TAPE_VARIANTS[(h >>> 4) % TAPE_VARIANTS.length];

    return {
      id: art.id,
      title: art.title,
      summary: art.summary,
      published_at: art.published_at,
      date_status: art.date_status,
      est_minutes: art.est_minutes,
      char_count: art.char_count,
      url: art.url,
      mental_models: art.mental_models.slice(0, 3),
      is_signature: art.is_signature,
      group_id: groupId,
      dilemma_ids: art.dilemma_ids,
      author_id: primaryAuthorId,
      author_name: author?.name || primaryAuthorId,
      author_avatar: author?.avatar ?? null,
      author_mark: author?.mark ?? {
        glyph: (author?.name || primaryAuthorId || "?").slice(0, 1),
        kind: "person",
        size: "md",
        gap_deg: 90,
        start_deg: 0,
        stroke_scale: 1,
        rotate_deg: 0,
      },
      tone,
      tiltDeg,
      tapeStyle,
    };
  });
}

export type DriftItemFrame = {
  cx: number;
  cy: number;
  translateX: number;
  translateY: number;
  scale: number;
  fade: number;
  finalOpacity: number;
  zIndex: number;
  visible: boolean;
  interactive: boolean;
};

/**
 * 计算首页 Hero 景深漂浮节点的实时几何位置、可见度与键盘/指针可交互阈值。
 * 保持纯函数以便在减少动效、窗口缩放与自动化单测中严格验证边界。
 */
export function computeDriftItemFrame(params: {
  kind: "celestial" | "member";
  size: number;
  heightRatio: number;
  angle: number;
  t: number;
  stageWidth: number;
  stageHeight: number;
}): DriftItemFrame {
  const { kind, size, heightRatio, angle, t, stageWidth, stageHeight } = params;
  if (stageWidth <= 0 || stageHeight <= 0 || size <= 0) {
    return {
      cx: 0,
      cy: 0,
      translateX: 0,
      translateY: 0,
      scale: 0.18,
      fade: 0,
      finalOpacity: 0,
      zIndex: 0,
      visible: false,
      interactive: false,
    };
  }

  const maxDist = Math.hypot(stageWidth, stageHeight) * 0.58;
  const eased = t * t * 0.58 + t * 0.42;
  const dist = 28 + eased * maxDist;
  const aspectX = stageWidth >= stageHeight ? 1.12 : 0.76;
  const aspectY = stageWidth >= stageHeight ? 0.74 : 1.04;
  const cx = stageWidth / 2 + Math.cos(angle) * dist * aspectX;
  const cy = stageHeight / 2 + Math.sin(angle) * dist * aspectY;
  const scale = 0.18 + eased * 1.24;
  const itemH = size * heightRatio;
  const halfW = (size * scale) / 2;
  const halfH = (itemH * scale) / 2;
  const margin = Math.min(
    cx - halfW,
    stageWidth - cx - halfW,
    cy - halfH,
    stageHeight - cy - halfH,
  );
  const fade =
    Math.min(1, t / 0.16) *
    Math.min(1, (1 - t) / 0.09) *
    Math.max(0, Math.min(1, margin / 48));
  const finalOpacity = fade * (0.34 + 0.66 * Math.min(1, eased * 2.3));
  const visible = finalOpacity > 0.01;
  const interactive =
    kind === "member" && visible && scale * size >= 42 && fade >= 0.22;

  return {
    cx,
    cy,
    translateX: cx - size / 2,
    translateY: cy - itemH / 2,
    scale,
    fade,
    finalOpacity,
    zIndex: Math.round(eased * 100),
    visible,
    interactive,
  };
}

export type DriftNodePresentation = {
  translateX: number;
  translateY: number;
  scale: number;
  opacity: number;
  zIndex: number;
  visible: boolean;
  canInteract: boolean;
  tabIndex: 0 | -1;
  ariaHidden: boolean;
};

/**
 * 将几何帧解析为 DOM 呈现状态：
 * 当键盘焦点停留在某个委员卡片上、窗口缩放导致其移出自然可视区时，
 * 临时钳位在画布内并维持高可见度（避免焦点落入 opacity:0 隐形节点）；
 * 一旦失焦即恢复真实帧状态并移出 Tab 序。
 */
export function resolveDriftNodePresentation(params: {
  kind: "celestial" | "member";
  frame: DriftItemFrame;
  isFocused: boolean;
  size: number;
  heightRatio: number;
  stageWidth: number;
  stageHeight: number;
}): DriftNodePresentation {
  const { kind, frame, isFocused, size, heightRatio, stageWidth, stageHeight } =
    params;

  if (kind !== "member") {
    return {
      translateX: frame.translateX,
      translateY: frame.translateY,
      scale: frame.scale,
      opacity: frame.finalOpacity,
      zIndex: frame.zIndex,
      visible: frame.visible,
      canInteract: false,
      tabIndex: -1,
      ariaHidden: true,
    };
  }

  const keepVisibleForFocus = isFocused && !frame.interactive;
  const itemH = size * heightRatio;
  const pad = 12;
  const translateX = keepVisibleForFocus
    ? Math.max(pad, Math.min(Math.max(pad, stageWidth - size - pad), frame.translateX))
    : frame.translateX;
  const translateY = keepVisibleForFocus
    ? Math.max(pad, Math.min(Math.max(pad, stageHeight - itemH - pad), frame.translateY))
    : frame.translateY;
  const scale = keepVisibleForFocus ? Math.max(frame.scale, 0.85) : frame.scale;
  const opacity = isFocused ? Math.max(frame.finalOpacity, 0.92) : frame.finalOpacity;
  const canInteract = frame.interactive || isFocused;
  const visible = frame.visible || isFocused;

  return {
    translateX,
    translateY,
    scale,
    opacity,
    zIndex: isFocused ? 115 : frame.zIndex,
    visible,
    canInteract,
    tabIndex: canInteract ? 0 : -1,
    ariaHidden: !canInteract,
  };
}
