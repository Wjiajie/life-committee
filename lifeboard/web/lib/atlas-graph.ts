import type {
  AtlasMemberNode,
  AtlasMode,
  AtlasSector,
  AtlasZone,
  DilemmaGroup,
  TagDef,
} from "./types";

export type AtlasFocus =
  | { type: "sector"; id: string; tagId?: string }
  | { type: "zone"; id: string }
  | { type: "member"; id: string }
  | null;

export type AtlasSortMode = "relevance" | "latest" | "articles";
export type ZoneRoleFilter = "all" | "primary" | "secondary";

export type StarfieldPoint = {
  id: string;
  name: string;
  x: number;
  y: number;
  r: number;
  brightness: number;
  sectorIdx: number;
  sectorId: string;
  accentHex: string;
  archivalHex: string;
  featured: boolean;
};

export type OrbitalInnerNode = {
  type: "sector" | "zone";
  id: string;
  code: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  angle: number;
  accentHex: string;
  archivalHex: string;
  memberCount: number;
};

export type VirtualWindow = {
  visibleStart: number;
  visibleEnd: number;
  renderStart: number;
  renderEnd: number;
  primaryIndex: number;
  prewarmIndices: number[];
};

export type ActiveStarSignal = {
  member: AtlasMemberNode;
  listIndex: number;
  x: number;
  y: number;
  label: string;
  lx: number;
  ly: number;
  anchor: "start" | "end" | "middle";
  tier: "l3" | "l2";
  isPrimaryInZone: boolean;
  isSeated: boolean;
  accentHex: string;
  archivalHex: string;
};

export type PrewarmStarSignal = {
  id: string;
  x: number;
  y: number;
  accentHex: string;
  archivalHex: string;
};

export type GalaxyEdge = {
  id: string;
  sourceId: string;
  targetId: string;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  isPrimary: boolean;
  tier: "l3" | "l2" | "prewarm";
};

export type GalaxyFrame = {
  matchedIdSet: Set<string>;
  primaryZoneMemberSet: Set<string>;
  activeStars: ActiveStarSignal[];
  prewarmStars: PrewarmStarSignal[];
  edges: GalaxyEdge[];
  litInnerIds: Set<string>;
  spotlightId: string | null;
};

const SECTOR_META: Record<
  string,
  {
    id: string;
    code: string;
    shortName: string;
    subtitle: string;
    accentHex: string;
    archivalHex: string;
  }
> = {
  思维模型: {
    id: "sector-mind",
    code: "SEC-01",
    shortName: "思维星域",
    subtitle: "第一性原理 · 系统思维 · 认知校准 · 逆向思维",
    accentHex: "#38BDF8",
    archivalHex: "#0E5A8A",
  },
  决策框架: {
    id: "sector-decision",
    code: "SEC-02",
    shortName: "抉择星域",
    subtitle: "非对称下注 · 机会成本 · 可逆门 · 长期坐标系",
    accentHex: "#E2B86B",
    archivalHex: "#8C5A08",
  },
  职业定位: {
    id: "sector-career",
    code: "SEC-03",
    shortName: "定位星域",
    subtitle: "职业护城河 · 品味手艺 · 一人公司 · 能动性",
    accentHex: "#34D399",
    archivalHex: "#1B6B50",
  },
  "AI 时代能力": {
    id: "sector-ai",
    code: "SEC-04",
    shortName: "AI 奇点星域",
    subtitle: "人机工作流 · 可验证边界 · 守住人类主体性",
    accentHex: "#A78BFA",
    archivalHex: "#6339A6",
  },
  组织博弈: {
    id: "sector-org",
    code: "SEC-05",
    shortName: "博弈星域",
    subtitle: "显隐权力 · 领导信任 · 激励结构 · 深度沟通",
    accentHex: "#FB923C",
    archivalHex: "#A64412",
  },
  个人系统与认知独立: {
    id: "sector-self",
    code: "SEC-06",
    shortName: "内核星域",
    subtitle: "信息降噪 · 深度习得 · 注意力保护 · 财富自由度",
    accentHex: "#F472B6",
    archivalHex: "#9E2955",
  },
};

const SECTOR_ARCHIVAL_BY_ID: Record<string, string> = Object.fromEntries(
  Object.values(SECTOR_META).map((m) => [m.id, m.archivalHex]),
);

const ZONE_GROUP_COLORS: Record<string, string> = {
  self: "#F59E0B",
  work: "#F97316",
  mind: "#38BDF8",
  world: "#FB7185",
};

const ZONE_GROUP_ARCHIVAL_COLORS: Record<string, string> = {
  self: "#9A5B06",
  work: "#A64412",
  mind: "#0E5A8A",
  world: "#A62646",
};

const SAFE_MIN_X = 58;
const SAFE_MAX_X = 942;
const SAFE_MIN_Y = 48;
const SAFE_MAX_Y = 672;
const INNER_EX_RX = 224;
const INNER_EX_RY = 190;
const OUTER_RX = 442;
const OUTER_RY = 312;

const round1 = (v: number): number => Math.round(v * 10) / 10;

const clamp = (val: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, val));

/** 确定性字符串哈希（32-bit FNV-1a） */
export function hashString32(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 格式化星图恒星标签（兼容中英文长名） */
export function formatStarLabel(name: string, nameEn: string | null): string {
  if (name.length <= 11) return name;
  if (/^[A-Za-z0-9 .'-]+$/.test(name)) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}. ${parts[parts.length - 1]}`;
    }
    return `${name.slice(0, 10)}…`;
  }
  if (nameEn && nameEn.length <= 13) return nameEn;
  return `${name.slice(0, 7)}…`;
}

const topologyCache = new WeakMap<
  AtlasMemberNode[],
  {
    groups: DilemmaGroup[];
    tags: TagDef[];
    result: {
      sectors: AtlasSector[];
      zones: AtlasZone[];
      memberSectorMap: Record<string, string[]>;
    };
  }
>();

const starfieldCache = new WeakMap<
  AtlasMemberNode[],
  Map<
    string,
    {
      sectors: AtlasSector[];
      memberSectorMap: Record<string, string[]>;
      points: StarfieldPoint[];
    }
  >
>();

/** 构建 6 大【星域】与 15 项【交战区】拓扑模型 */
export function buildAtlasTopology(
  members: AtlasMemberNode[],
  groups: DilemmaGroup[],
  tags: TagDef[],
): {
  sectors: AtlasSector[];
  zones: AtlasZone[];
  memberSectorMap: Record<string, string[]>;
} {
  const cached = topologyCache.get(members);
  if (cached && cached.groups === groups && cached.tags === tags) {
    return cached.result;
  }
  const categoryOrder = Array.from(new Set(tags.map((t) => t.category)));
  const tagToSectorId = new Map<string, string>();
  const sectors: AtlasSector[] = categoryOrder.map((category, idx) => {
    const meta = SECTOR_META[category] ?? {
      id: `sector-${idx + 1}`,
      code: `SEC-0${idx + 1}`,
      shortName: category,
      subtitle: "",
      accentHex: "#38BDF8",
    };
    const catTags = tags.filter((t) => t.category === category);
    for (const t of catTags) tagToSectorId.set(t.id, meta.id);
    return {
      id: meta.id,
      code: meta.code,
      name: category,
      shortName: meta.shortName,
      subtitle:
        meta.subtitle ||
        catTags
          .slice(0, 4)
          .map((t) => t.name)
          .join(" · "),
      accentHex: meta.accentHex,
      tagIds: catTags.map((t) => t.id),
      memberIds: [],
      articleCount: catTags.reduce((sum, t) => sum + t.article_count, 0),
    };
  });

  const sectorMemberSet = new Map<string, Set<string>>(
    sectors.map((s) => [s.id, new Set<string>()]),
  );
  const memberSectorMap: Record<string, string[]> = {};

  for (const m of members) {
    const counts = new Map<string, number>();
    for (const tid of m.tags) {
      const sid = tagToSectorId.get(tid);
      if (sid) counts.set(sid, (counts.get(sid) ?? 0) + 1);
    }
    const orderedSectors = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([sid]) => sid);
    memberSectorMap[m.id] = orderedSectors;
    for (const sid of orderedSectors) {
      sectorMemberSet.get(sid)?.add(m.id);
    }
  }

  for (const s of sectors) {
    s.memberIds = Array.from(sectorMemberSet.get(s.id) ?? []);
  }

  let zoneIdx = 0;
  const zones: AtlasZone[] = [];
  for (const g of groups) {
    for (const d of g.dilemmas) {
      zoneIdx += 1;
      const primaryMemberIds: string[] = [];
      const secondaryMemberIds: string[] = [];
      for (const m of members) {
        if (m.primary_dilemmas.includes(d.id)) {
          primaryMemberIds.push(m.id);
        } else if (m.all_dilemmas.includes(d.id)) {
          secondaryMemberIds.push(m.id);
        }
      }
      zones.push({
        id: d.id,
        code: `ZONE-${String(zoneIdx).padStart(2, "0")}`,
        name: d.name,
        example: d.example,
        groupId: g.id,
        groupName: g.name,
        primaryMemberIds,
        secondaryMemberIds,
        allMemberIds: [...primaryMemberIds, ...secondaryMemberIds],
      });
    }
  }

  const result = { sectors, zones, memberSectorMap };
  topologyCache.set(members, { groups, tags, result });
  return result;
}

/** 计算内环核心节点坐标（6 大星域行星核 或 15 项交战区战术菱标） */
export function buildInnerNodes(
  mode: AtlasMode,
  sectors: AtlasSector[],
  zones: AtlasZone[],
  cx = 500,
  cy = 360,
): OrbitalInnerNode[] {
  const rInner = mode === "sectors" ? 132 : 162;
  if (mode === "sectors") {
    return sectors.map((s, idx) => {
      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / sectors.length;
      return {
        type: "sector",
        id: s.id,
        code: s.code,
        label: s.shortName,
        sublabel: `${s.memberIds.length} 委员`,
        x: round1(cx + rInner * Math.cos(angle) * 1.12),
        y: round1(cy + rInner * Math.sin(angle) * 0.96),
        angle,
        accentHex: s.accentHex,
        archivalHex: SECTOR_ARCHIVAL_BY_ID[s.id] ?? "#9A2B22",
        memberCount: s.memberIds.length,
      };
    });
  }
  return zones.map((z, idx) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / zones.length;
    return {
      type: "zone",
      id: z.id,
      code: z.code,
      label: z.name,
      sublabel: `${z.primaryMemberIds.length} 主攻`,
      x: round1(cx + rInner * Math.cos(angle) * 1.14),
      y: round1(cy + rInner * Math.sin(angle) * 0.94),
      angle,
      accentHex: ZONE_GROUP_COLORS[z.groupId] ?? "#F59E0B",
      archivalHex: ZONE_GROUP_ARCHIVAL_COLORS[z.groupId] ?? "#9A2B22",
      memberCount: z.allMemberIds.length,
    };
  });
}

function projectIntoOuterBelt(
  x: number,
  y: number,
  cx: number,
  cy: number,
): [number, number] {
  let px = x - cx;
  let py = y - cy;

  // 若落入内环核心禁区，向外径向推出
  const inNorm = Math.hypot(px / INNER_EX_RX, py / INNER_EX_RY);
  if (inNorm < 1) {
    if (inNorm < 1e-4) {
      px = 0;
      py = -INNER_EX_RY * 1.02;
    } else {
      const scale = 1.02 / inNorm;
      px *= scale;
      py *= scale;
    }
  }

  // 若超出外银河带椭圆，向内径向拉回
  const outNorm = Math.hypot(px / OUTER_RX, py / OUTER_RY);
  if (outNorm > 1) {
    const scale = 0.995 / outNorm;
    px *= scale;
    py *= scale;
  }

  const finalX = clamp(cx + px, SAFE_MIN_X, SAFE_MAX_X);
  const finalY = clamp(cy + py, SAFE_MIN_Y, SAFE_MAX_Y);

  // 夹紧安全盒后再次校验内环禁区，防止贴边点挤回核心
  const reNorm = Math.hypot(
    (finalX - cx) / INNER_EX_RX,
    (finalY - cy) / INNER_EX_RY,
  );
  if (reNorm < 1 && reNorm > 1e-4) {
    const push = 1.02 / reNorm;
    return [
      clamp(cx + (finalX - cx) * push, SAFE_MIN_X, SAFE_MAX_X),
      clamp(cy + (finalY - cy) * push, SAFE_MIN_Y, SAFE_MAX_Y),
    ];
  }
  return [finalX, finalY];
}

/**
 * 为全库 382 位委员生成固定、无重叠、严格避开内环核心的深空银河坐标。
 * 使用扇区黄金角初始化 + 18 轮确定性成对排斥松弛，确保 SSR 与客户端逐位一致。
 */
export function buildFullStarfield(
  members: AtlasMemberNode[],
  sectors: AtlasSector[],
  memberSectorMap: Record<string, string[]>,
  cx = 500,
  cy = 360,
): StarfieldPoint[] {
  const cacheKey = `${cx}:${cy}:${sectors.length}`;
  let byKey = starfieldCache.get(members);
  const hit = byKey?.get(cacheKey);
  if (hit && hit.sectors === sectors && hit.memberSectorMap === memberSectorMap) {
    return hit.points;
  }

  const sectorCount = Math.max(1, sectors.length);
  const sectorIdxById = new Map(sectors.map((s, i) => [s.id, i]));
  const sectorSpan = (2 * Math.PI) / sectorCount;

  // 按主星域分组并确定性排序，避免相邻节点拥挤
  const grouped = new Map<number, AtlasMemberNode[]>();
  for (let i = 0; i < sectorCount; i++) grouped.set(i, []);
  for (const m of members) {
    const primId = memberSectorMap[m.id]?.[0];
    const sIdx = primId !== undefined ? (sectorIdxById.get(primId) ?? 0) : 0;
    grouped.get(sIdx)!.push(m);
  }
  for (const list of grouped.values()) {
    list.sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        b.article_count - a.article_count ||
        (a.catalog_no ?? 9999) - (b.catalog_no ?? 9999) ||
        a.id.localeCompare(b.id),
    );
  }

  type DraftPoint = {
    member: AtlasMemberNode;
    sIdx: number;
    sectorId: string;
    accentHex: string;
    archivalHex: string;
    x: number;
    y: number;
  };

  const drafts: DraftPoint[] = [];
  const GOLDEN_ANGLE = 2.399963229728653;

  for (let sIdx = 0; sIdx < sectorCount; sIdx++) {
    const sec = sectors[sIdx];
    const list = grouped.get(sIdx) ?? [];
    const baseAngle = -Math.PI / 2 + sIdx * sectorSpan;
    const total = Math.max(1, list.length);

    for (let k = 0; k < list.length; k++) {
      const m = list[k];
      const h1 = hashString32(m.id);
      const h2 = hashString32(`${m.id}:radial`);

      // 在本星域 60° 扇区内做确定性黄金角扩散
      const slotNorm = (k + 0.5) / total;
      const goldenWave = ((k * GOLDEN_ANGLE) % (2 * Math.PI)) / (2 * Math.PI);
      const angleJitter = (((h1 % 1000) / 1000) - 0.5) * 0.14;
      const relAngle = (goldenWave - 0.5) * 0.9 + angleJitter;
      const angle = baseAngle + clamp(relAngle, -0.47, 0.47) * sectorSpan;

      // featured/高产委员略靠中环，长尾单篇向外延展开；整体做面积均匀分布
      const rJitter = (((h2 % 1000) / 1000) - 0.5) * 0.16;
      const rBias = m.featured
        ? slotNorm * 0.55 + 0.06
        : Math.pow(slotNorm, 0.68) * 0.92 + 0.08;
      const t = clamp(rBias + rJitter, 0.03, 0.98);
      const rx = INNER_EX_RX + 6 + t * (OUTER_RX - INNER_EX_RX - 10);
      const ry = INNER_EX_RY + 6 + t * (OUTER_RY - INNER_EX_RY - 10);
      const [px, py] = projectIntoOuterBelt(
        cx + rx * Math.cos(angle),
        cy + ry * Math.sin(angle),
        cx,
        cy,
      );

      drafts.push({
        member: m,
        sIdx,
        sectorId: sec?.id ?? `sector-${sIdx + 1}`,
        accentHex: sec?.accentHex ?? "#38BDF8",
        archivalHex: sec
          ? (SECTOR_ARCHIVAL_BY_ID[sec.id] ?? "#0E5A8A")
          : "#0E5A8A",
        x: px,
        y: py,
      });
    }
  }

  // 固定排序确保松弛遍历顺序与输入成员顺序无关，绝对可复现
  drafts.sort((a, b) => a.member.id.localeCompare(b.member.id));

  // 18 轮确定性成对排斥松弛（22px 均匀空间网格加速，仅检查 3×3 邻域，结果逐位等价）
  const ITERATIONS = 18;
  const MIN_DIST = 22;
  const MIN_DIST_SQ = MIN_DIST * MIN_DIST;
  const MAX_STEP = 14;
  const n = drafts.length;
  const dispX = new Float64Array(n);
  const dispY = new Float64Array(n);
  const GRID_W = 48;
  const GRID_H = 36;
  const buckets: number[][] = Array.from({ length: GRID_W * GRID_H }, () => []);
  const touchedBuckets: number[] = [];
  const candidateJs: number[] = [];

  for (let iter = 0; iter < ITERATIONS; iter++) {
    dispX.fill(0);
    dispY.fill(0);
    touchedBuckets.length = 0;

    for (let i = 0; i < n; i++) {
      const gx = clamp(Math.floor(drafts[i].x / MIN_DIST), 0, GRID_W - 1);
      const gy = clamp(Math.floor(drafts[i].y / MIN_DIST), 0, GRID_H - 1);
      const bIdx = gy * GRID_W + gx;
      const bucket = buckets[bIdx];
      if (bucket.length === 0) touchedBuckets.push(bIdx);
      bucket.push(i);
    }

    for (let i = 0; i < n; i++) {
      const pi = drafts[i];
      const gx = clamp(Math.floor(pi.x / MIN_DIST), 0, GRID_W - 1);
      const gy = clamp(Math.floor(pi.y / MIN_DIST), 0, GRID_H - 1);
      candidateJs.length = 0;

      const xMin = gx > 0 ? gx - 1 : 0;
      const xMax = gx < GRID_W - 1 ? gx + 1 : GRID_W - 1;
      const yMin = gy > 0 ? gy - 1 : 0;
      const yMax = gy < GRID_H - 1 ? gy + 1 : GRID_H - 1;

      for (let ny = yMin; ny <= yMax; ny++) {
        const rowOff = ny * GRID_W;
        for (let nx = xMin; nx <= xMax; nx++) {
          const cell = buckets[rowOff + nx];
          for (let c = 0; c < cell.length; c++) {
            const j = cell[c];
            if (j > i) candidateJs.push(j);
          }
        }
      }

      if (candidateJs.length > 1) candidateJs.sort((a, b) => a - b);

      for (let c = 0; c < candidateJs.length; c++) {
        const j = candidateJs[c];
        const pj = drafts[j];
        let dx = pj.x - pi.x;
        let dy = pj.y - pi.y;
        let dSq = dx * dx + dy * dy;
        if (dSq >= MIN_DIST_SQ) continue;
        if (dSq < 1e-4) {
          const angle = ((i * 7 + j * 13) % 360) * (Math.PI / 180);
          dx = Math.cos(angle) * 0.5;
          dy = Math.sin(angle) * 0.5;
          dSq = 0.25;
        }
        const d = Math.sqrt(dSq);
        const push = (MIN_DIST - d) * 0.48;
        const ux = dx / d;
        const uy = dy / d;
        dispX[i] -= ux * push;
        dispY[i] -= uy * push;
        dispX[j] += ux * push;
        dispY[j] += uy * push;
      }
    }

    for (let t = 0; t < touchedBuckets.length; t++) {
      buckets[touchedBuckets[t]].length = 0;
    }

    for (let i = 0; i < n; i++) {
      const stepX = clamp(dispX[i], -MAX_STEP, MAX_STEP);
      const stepY = clamp(dispY[i], -MAX_STEP, MAX_STEP);
      const [nx, ny] = projectIntoOuterBelt(
        drafts[i].x + stepX,
        drafts[i].y + stepY,
        cx,
        cy,
      );
      drafts[i].x = nx;
      drafts[i].y = ny;
    }
  }

  // 按输入 members 顺序输出并四舍五入至 1 位小数
  const pointById = new Map<string, StarfieldPoint>();
  for (const d of drafts) {
    const m = d.member;
    const r = m.featured
      ? 2.8
      : m.article_count >= 4
        ? 2.2
        : m.article_count >= 2
          ? 1.75
          : 1.35;
    const brightness = m.featured
      ? 0.94
      : Math.min(0.78, 0.34 + m.article_count * 0.08);
    pointById.set(m.id, {
      id: m.id,
      name: m.name,
      x: round1(d.x),
      y: round1(d.y),
      r,
      brightness,
      sectorIdx: d.sIdx,
      sectorId: d.sectorId,
      accentHex: d.accentHex,
      archivalHex: d.archivalHex,
      featured: m.featured,
    });
  }

  const result = members
    .map((m) => pointById.get(m.id))
    .filter((pt): pt is StarfieldPoint => Boolean(pt));

  if (!byKey) {
    byKey = new Map();
    starfieldCache.set(members, byKey);
  }
  byKey.set(cacheKey, { sectors, memberSectorMap, points: result });
  return result;
}

function memberRankScore(
  m: AtlasMemberNode,
  seatedSet: ReadonlySet<string>,
  focusedMemberId: string | null,
): number {
  let score = 0;
  if (m.id === focusedMemberId) score += 10000;
  if (seatedSet.has(m.id)) score += 300;
  if (m.featured) score += 120;
  if (m.avatar) score += 25;
  score += Math.min(80, m.article_count * 6);
  return score;
}

function sortableSigDate(m: AtlasMemberNode): string {
  if (!m.sig_date || m.sig_status === "undated") return "";
  return m.sig_date;
}

/**
 * 过滤并确定性排序全量匹配委员（无分页截断，返回当前条件下的全部委员）。
 */
export function filterAndSortAtlasMembers(params: {
  mode: AtlasMode;
  focus: AtlasFocus;
  members: AtlasMemberNode[];
  sectors: AtlasSector[];
  zones: AtlasZone[];
  memberSectorMap: Record<string, string[]>;
  seatedIds: string[];
  sortMode?: AtlasSortMode;
  zoneRoleFilter?: ZoneRoleFilter;
}): AtlasMemberNode[] {
  const {
    mode,
    focus,
    members,
    sectors,
    zones,
    memberSectorMap,
    seatedIds,
    sortMode = "relevance",
    zoneRoleFilter = "all",
  } = params;

  const seatedSet = new Set(seatedIds);
  const memberById = new Map(members.map((m) => [m.id, m]));
  const sectorById = new Map(sectors.map((s) => [s.id, s]));
  const zoneById = new Map(zones.map((z) => [z.id, z]));
  const focusedMemberId = focus?.type === "member" ? focus.id : null;

  let matched: AtlasMemberNode[] = [];

  if (focus?.type === "sector") {
    const sec = sectorById.get(focus.id);
    if (sec) {
      matched = members.filter((m) => {
        if (focus.tagId) return m.tags.includes(focus.tagId);
        return (memberSectorMap[m.id] ?? []).includes(sec.id);
      });
    }
  } else if (focus?.type === "zone") {
    const zone = zoneById.get(focus.id);
    if (zone) {
      if (zoneRoleFilter === "primary") {
        const primSet = new Set(zone.primaryMemberIds);
        matched = members.filter((m) => primSet.has(m.id));
      } else if (zoneRoleFilter === "secondary") {
        const secSet = new Set(zone.secondaryMemberIds);
        matched = members.filter((m) => secSet.has(m.id));
      } else {
        const allSet = new Set(zone.allMemberIds);
        matched = members.filter((m) => allSet.has(m.id));
      }
    }
  } else if (focus?.type === "member") {
    const target = memberById.get(focus.id);
    if (target) {
      const targetSectors = new Set(memberSectorMap[target.id] ?? []);
      const targetDilemmas = new Set(target.primary_dilemmas);
      matched = members.filter((m) => {
        if (m.id === target.id) return true;
        if (mode === "sectors") {
          return (memberSectorMap[m.id] ?? []).some((sid) =>
            targetSectors.has(sid),
          );
        }
        return m.primary_dilemmas.some((did) => targetDilemmas.has(did));
      });
    }
  } else {
    matched = [...members];
  }

  const secTagSet =
    focus?.type === "sector"
      ? new Set(sectorById.get(focus.id)?.tagIds ?? [])
      : null;

  matched.sort((a, b) => {
    // 锁定单个委员时，该委员永远置顶于 index 0
    if (focusedMemberId) {
      if (a.id === focusedMemberId && b.id !== focusedMemberId) return -1;
      if (b.id === focusedMemberId && a.id !== focusedMemberId) return 1;
    }

    if (sortMode === "latest") {
      const da = sortableSigDate(a);
      const db = sortableSigDate(b);
      if (da !== db) return db.localeCompare(da);
      if (a.article_count !== b.article_count) {
        return b.article_count - a.article_count;
      }
      return a.id.localeCompare(b.id);
    }

    if (sortMode === "articles") {
      if (a.article_count !== b.article_count) {
        return b.article_count - a.article_count;
      }
      if (a.featured !== b.featured) return Number(b.featured) - Number(a.featured);
      const ca = a.catalog_no ?? 9999;
      const cb = b.catalog_no ?? 9999;
      if (ca !== cb) return ca - cb;
      return a.id.localeCompare(b.id);
    }

    // relevance（综合推荐）
    if (focus?.type === "zone") {
      const aPrim = a.primary_dilemmas.includes(focus.id) ? 1 : 0;
      const bPrim = b.primary_dilemmas.includes(focus.id) ? 1 : 0;
      if (aPrim !== bPrim) return bPrim - aPrim;
    }
    if (secTagSet) {
      const aHits = a.tags.filter((t) => secTagSet.has(t)).length;
      const bHits = b.tags.filter((t) => secTagSet.has(t)).length;
      if (aHits !== bHits) return bHits - aHits;
    }
    const scoreDiff =
      memberRankScore(b, seatedSet, focusedMemberId) -
      memberRankScore(a, seatedSet, focusedMemberId);
    if (scoreDiff !== 0) return scoreDiff;
    const ca = a.catalog_no ?? 9999;
    const cb = b.catalog_no ?? 9999;
    if (ca !== cb) return ca - cb;
    return a.id.localeCompare(b.id);
  });

  return matched;
}

/** O(1) 计算虚拟列表渲染切片与左侧星图当前聚焦窗口 */
export function computeVirtualWindow(params: {
  scrollTop: number;
  viewportHeight: number;
  itemHeight: number;
  totalCount: number;
  overscan?: number;
  maxVisibleStars?: number;
}): VirtualWindow {
  const {
    scrollTop,
    viewportHeight,
    itemHeight,
    totalCount,
    overscan = 4,
    maxVisibleStars = 6,
  } = params;

  if (totalCount <= 0 || itemHeight <= 0) {
    return {
      visibleStart: 0,
      visibleEnd: -1,
      renderStart: 0,
      renderEnd: -1,
      primaryIndex: -1,
      prewarmIndices: [],
    };
  }

  const safeViewport = Math.max(itemHeight, viewportHeight);
  const maxScroll = Math.max(0, totalCount * itemHeight - safeViewport);
  const safeScrollTop = clamp(scrollTop, 0, maxScroll);

  const visibleStart = clamp(
    Math.floor((safeScrollTop + itemHeight * 0.25) / itemHeight),
    0,
    totalCount - 1,
  );
  let visibleEnd = clamp(
    Math.floor((safeScrollTop + safeViewport - itemHeight * 0.25) / itemHeight),
    visibleStart,
    totalCount - 1,
  );

  if (visibleEnd - visibleStart + 1 > maxVisibleStars) {
    visibleEnd = visibleStart + maxVisibleStars - 1;
  }

  const primaryIndex =
    safeScrollTop < itemHeight * 0.45
      ? visibleStart
      : Math.min(
          visibleEnd,
          visibleStart + Math.floor((visibleEnd - visibleStart) * 0.35),
        );

  const prewarmIndices: number[] = [];
  for (const idx of [
    visibleStart - 2,
    visibleStart - 1,
    visibleEnd + 1,
    visibleEnd + 2,
  ]) {
    if (idx >= 0 && idx < totalCount && (idx < visibleStart || idx > visibleEnd)) {
      prewarmIndices.push(idx);
    }
  }

  return {
    visibleStart,
    visibleEnd,
    renderStart: Math.max(0, visibleStart - overscan),
    renderEnd: Math.min(totalCount - 1, visibleEnd + overscan),
    primaryIndex,
    prewarmIndices,
  };
}

function estimateLabelWidth(text: string): number {
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += text.charCodeAt(i) > 127 ? 11.2 : 6.6;
  }
  return Math.max(28, w + 12);
}

/**
 * 为当前 5–6 颗激活恒星计算无重叠、不裁切画布边缘的标签坐标。
 */
export function resolveActiveLabelPositions(
  items: Array<{ id: string; x: number; y: number; label: string }>,
  cx = 500,
  cy = 360,
  viewW = 1000,
  viewH = 720,
): Array<{ id: string; lx: number; ly: number; anchor: "start" | "end" | "middle" }> {
  type Box = {
    id: string;
    starX: number;
    starY: number;
    lx: number;
    ly: number;
    anchor: "start" | "end" | "middle";
    w: number;
    h: number;
  };

  const LABEL_H = 18;
  const PAD_X = 16;
  const PAD_Y = 22;

  const boxes: Box[] = items.map((it) => {
    const w = estimateLabelWidth(it.label);
    let anchor: "start" | "end" | "middle";
    let lx: number;
    let ly: number;

    if (it.x > viewW - 195) {
      anchor = "end";
      lx = it.x - 22;
      ly = it.y;
    } else if (it.x < 195) {
      anchor = "start";
      lx = it.x + 22;
      ly = it.y;
    } else {
      const dx = it.x - cx;
      const dy = it.y - cy;
      const len = Math.max(1, Math.hypot(dx, dy));
      const cos = dx / len;
      const sin = dy / len;
      anchor = cos > 0.25 ? "start" : cos < -0.25 ? "end" : "middle";
      lx = it.x + cos * 24;
      ly = it.y + sin * 26;
    }

    return { id: it.id, starX: it.x, starY: it.y, lx, ly, anchor, w, h: LABEL_H };
  });

  const boundsOf = (b: Box) => {
    const left =
      b.anchor === "start"
        ? b.lx
        : b.anchor === "end"
          ? b.lx - b.w
          : b.lx - b.w / 2;
    return {
      left,
      right: left + b.w,
      top: b.ly - b.h / 2,
      bottom: b.ly + b.h / 2,
    };
  };

  const clampBox = (b: Box) => {
    if (b.anchor === "start") {
      b.lx = clamp(b.lx, PAD_X, viewW - PAD_X - b.w);
    } else if (b.anchor === "end") {
      b.lx = clamp(b.lx, PAD_X + b.w, viewW - PAD_X);
    } else {
      b.lx = clamp(b.lx, PAD_X + b.w / 2, viewW - PAD_X - b.w / 2);
    }
    b.ly = clamp(b.ly, PAD_Y, viewH - PAD_Y);
  };

  // 先做一次初始水平/垂直边界夹紧
  for (const b of boxes) clampBox(b);

  // 10 轮标签间与标签-恒星圆盘间的垂直排斥松弛
  const STAR_CLEAR_R = 17;
  for (let iter = 0; iter < 10; iter++) {
    // 1. 标签-标签分离
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const ba = boundsOf(a);
        const bb = boundsOf(b);
        const overlapX = Math.min(ba.right, bb.right) - Math.max(ba.left, bb.left);
        const overlapY = Math.min(ba.bottom, bb.bottom) - Math.max(ba.top, bb.top);
        if (overlapX > 0 && overlapY > 0) {
          const pushY = overlapY * 0.56 + 1;
          if (a.ly <= b.ly) {
            a.ly -= pushY;
            b.ly += pushY;
          } else {
            a.ly += pushY;
            b.ly -= pushY;
          }
          // 若贴近上下边界，水平错开一点避免无处可推
          if (a.ly <= PAD_Y + 2 || b.ly >= viewH - PAD_Y - 2) {
            const altFlip = a.anchor === "start" ? "end" : "start";
            if (b.starX > 220 && b.starX < viewW - 220) {
              b.anchor = altFlip;
              b.lx = b.starX + (altFlip === "start" ? 22 : -22);
            }
          }
        }
      }
    }

    // 2. 标签避开同屏其它激活恒星圆盘
    for (const b of boxes) {
      const bb = boundsOf(b);
      for (const st of items) {
        if (st.id === b.id) continue;
        const nearestX = clamp(st.x, bb.left, bb.right);
        const nearestY = clamp(st.y, bb.top, bb.bottom);
        const dSq = (nearestX - st.x) ** 2 + (nearestY - st.y) ** 2;
        if (dSq < STAR_CLEAR_R * STAR_CLEAR_R) {
          b.ly += b.ly <= st.y ? -10 : 10;
        }
      }
      clampBox(b);
    }
  }

  return boxes.map((b) => ({
    id: b.id,
    lx: round1(b.lx),
    ly: round1(b.ly),
    anchor: b.anchor,
  }));
}

function buildEdge(
  source: OrbitalInnerNode,
  targetId: string,
  tx: number,
  ty: number,
  isPrimary: boolean,
  tier: "l3" | "l2" | "prewarm",
  cx: number,
  cy: number,
): GalaxyEdge {
  const midX = (source.x + tx) / 2;
  const midY = (source.y + ty) / 2;
  return {
    id: `${source.id}__${targetId}`,
    sourceId: source.id,
    targetId,
    x1: round1(source.x),
    y1: round1(source.y),
    cx: round1(midX * 0.84 + cx * 0.16),
    cy: round1(midY * 0.84 + cy * 0.16),
    x2: round1(tx),
    y2: round1(ty),
    isPrimary,
    tier,
  };
}

/**
 * 依据当前滚动视窗 [visibleStart, visibleEnd] 生成单帧四级星图渲染信号：
 * 仅对视窗内 5–6 颗激活恒星与最多 4 颗预热星生成标签与航线，保持极低渲染开销。
 */
export function computeGalaxyFrame(params: {
  mode: AtlasMode;
  focus: AtlasFocus;
  innerNodes: OrbitalInnerNode[];
  starById: Map<string, StarfieldPoint>;
  matchedMembers: AtlasMemberNode[];
  window: VirtualWindow;
  spotlightMemberId: string | null;
  memberSectorMap: Record<string, string[]>;
  seatedSet: ReadonlySet<string>;
  cx?: number;
  cy?: number;
  precomputed?: {
    innerMap?: ReadonlyMap<string, OrbitalInnerNode>;
    matchedIdSet?: Set<string>;
    primaryZoneMemberSet?: Set<string>;
  };
}): GalaxyFrame {
  const {
    mode,
    focus,
    innerNodes,
    starById,
    matchedMembers,
    window: win,
    spotlightMemberId,
    memberSectorMap,
    seatedSet,
    cx = 500,
    cy = 360,
    precomputed,
  } = params;

  const innerMap =
    precomputed?.innerMap ?? new Map(innerNodes.map((n) => [n.id, n]));
  const matchedIdSet =
    precomputed?.matchedIdSet ?? new Set(matchedMembers.map((m) => m.id));
  let primaryZoneMemberSet = precomputed?.primaryZoneMemberSet;
  if (!primaryZoneMemberSet) {
    primaryZoneMemberSet = new Set<string>();
    if (focus?.type === "zone") {
      for (const m of matchedMembers) {
        if (m.primary_dilemmas.includes(focus.id)) {
          primaryZoneMemberSet.add(m.id);
        }
      }
    }
  }

  // 选定当前 L2/L3 激活委员（保证唯一 L3 靶标准星）
  const activeEntries: Array<{ member: AtlasMemberNode; listIndex: number }> = [];
  const activeIdSet = new Set<string>();

  if (win.visibleEnd >= win.visibleStart && matchedMembers.length > 0) {
    for (
      let idx = win.visibleStart;
      idx <= Math.min(win.visibleEnd, matchedMembers.length - 1);
      idx++
    ) {
      const m = matchedMembers[idx];
      if (!m || !starById.has(m.id) || activeIdSet.has(m.id)) continue;
      activeEntries.push({ member: m, listIndex: idx });
      activeIdSet.add(m.id);
    }
  }

  // 若悬停或跨区锁定成员刚好在视窗外，临时追加为 L3 焦点星
  let resolvedSpotlightId: string | null = null;
  if (spotlightMemberId && starById.has(spotlightMemberId)) {
    resolvedSpotlightId = spotlightMemberId;
    if (!activeIdSet.has(spotlightMemberId)) {
      const matchIdx = matchedMembers.findIndex((m) => m.id === spotlightMemberId);
      if (matchIdx >= 0) {
        activeEntries.push({
          member: matchedMembers[matchIdx],
          listIndex: matchIdx,
        });
        activeIdSet.add(spotlightMemberId);
      }
    }
  } else if (focus?.type === "member" && starById.has(focus.id)) {
    resolvedSpotlightId = focus.id;
  } else if (
    win.primaryIndex >= 0 &&
    win.primaryIndex < matchedMembers.length
  ) {
    resolvedSpotlightId = matchedMembers[win.primaryIndex].id;
  }

  const labelInputs = activeEntries.map(({ member }) => {
    const pt = starById.get(member.id)!;
    return {
      id: member.id,
      x: pt.x,
      y: pt.y,
      label: formatStarLabel(member.name, member.name_en),
    };
  });
  const labelPosList = resolveActiveLabelPositions(labelInputs, cx, cy);
  const labelPosById = new Map(labelPosList.map((p) => [p.id, p]));

  const activeStars: ActiveStarSignal[] = activeEntries.map(
    ({ member, listIndex }) => {
      const pt = starById.get(member.id)!;
      const lp = labelPosById.get(member.id)!;
      const isL3 = member.id === resolvedSpotlightId;
      return {
        member,
        listIndex,
        x: pt.x,
        y: pt.y,
        label: formatStarLabel(member.name, member.name_en),
        lx: lp.lx,
        ly: lp.ly,
        anchor: lp.anchor,
        tier: isL3 ? "l3" : "l2",
        isPrimaryInZone:
          focus?.type === "zone"
            ? primaryZoneMemberSet.has(member.id)
            : member.featured,
        isSeated: seatedSet.has(member.id),
        accentHex: pt.accentHex,
        archivalHex: pt.archivalHex,
      };
    },
  );

  // L1.5 预热相邻星（视窗上下各最多 2 颗）
  const prewarmStars: PrewarmStarSignal[] = [];
  const prewarmMemberById = new Map<string, AtlasMemberNode>();
  for (const idx of win.prewarmIndices) {
    const m = matchedMembers[idx];
    if (!m || activeIdSet.has(m.id)) continue;
    const pt = starById.get(m.id);
    if (!pt) continue;
    prewarmStars.push({
      id: m.id,
      x: pt.x,
      y: pt.y,
      accentHex: pt.accentHex,
      archivalHex: pt.archivalHex,
    });
    prewarmMemberById.set(m.id, m);
  }

  // 构建航线与点亮内环集合
  const edges: GalaxyEdge[] = [];
  const edgeSeen = new Set<string>();
  const litInnerIds = new Set<string>();
  const focusedSectorId = focus?.type === "sector" ? focus.id : null;
  const focusedZoneId = focus?.type === "zone" ? focus.id : null;

  if (focusedSectorId && innerMap.has(focusedSectorId)) {
    litInnerIds.add(focusedSectorId);
  }
  if (focusedZoneId && innerMap.has(focusedZoneId)) {
    litInnerIds.add(focusedZoneId);
  }

  const pushEdge = (
    sourceId: string,
    targetId: string,
    tx: number,
    ty: number,
    isPrimary: boolean,
    tier: "l3" | "l2" | "prewarm",
  ) => {
    const inn = innerMap.get(sourceId);
    if (!inn) return;
    const key = `${sourceId}__${targetId}`;
    if (edgeSeen.has(key)) return;
    edgeSeen.add(key);
    edges.push(buildEdge(inn, targetId, tx, ty, isPrimary, tier, cx, cy));
    if (tier !== "prewarm") litInnerIds.add(sourceId);
  };

  for (const st of activeStars) {
    const m = st.member;
    const isL3 = st.tier === "l3";

    if (mode === "sectors") {
      const allSectors = memberSectorMap[m.id] ?? [];
      if (focusedSectorId && allSectors.includes(focusedSectorId)) {
        pushEdge(focusedSectorId, m.id, st.x, st.y, true, st.tier);
        if (isL3) {
          const extras = allSectors
            .filter((sid) => sid !== focusedSectorId)
            .slice(0, 2);
          for (const sid of extras) {
            pushEdge(sid, m.id, st.x, st.y, false, "l3");
          }
        }
      } else {
        const limit =
          focus?.type === "member" && focus.id === m.id
            ? allSectors.length
            : isL3
              ? 3
              : 2;
        allSectors.slice(0, limit).forEach((sid, i) => {
          pushEdge(sid, m.id, st.x, st.y, i === 0, st.tier);
        });
      }
    } else {
      const primarySet = new Set(m.primary_dilemmas);
      const allZones = Array.from(
        new Set([...m.primary_dilemmas, ...m.all_dilemmas]),
      );
      if (focusedZoneId && allZones.includes(focusedZoneId)) {
        pushEdge(
          focusedZoneId,
          m.id,
          st.x,
          st.y,
          primarySet.has(focusedZoneId),
          st.tier,
        );
        if (isL3) {
          const extras = m.primary_dilemmas
            .filter((zid) => zid !== focusedZoneId)
            .slice(0, 2);
          for (const zid of extras) {
            pushEdge(zid, m.id, st.x, st.y, false, "l3");
          }
        }
      } else {
        const limit =
          focus?.type === "member" && focus.id === m.id
            ? allZones.length
            : isL3
              ? 3
              : 2;
        allZones.slice(0, limit).forEach((zid) => {
          pushEdge(zid, m.id, st.x, st.y, primarySet.has(zid), st.tier);
        });
      }
    }
  }

  // 预热微光引导丝（每个预热星 1 条）
  for (const pw of prewarmStars) {
    let sourceId: string | undefined;
    if (mode === "sectors") {
      if (focusedSectorId) {
        sourceId = focusedSectorId;
      } else {
        sourceId = memberSectorMap[pw.id]?.[0];
      }
    } else if (focusedZoneId) {
      sourceId = focusedZoneId;
    } else {
      const m = prewarmMemberById.get(pw.id);
      sourceId = m?.primary_dilemmas[0] ?? m?.all_dilemmas[0];
    }
    if (sourceId) {
      pushEdge(sourceId, pw.id, pw.x, pw.y, false, "prewarm");
    }
  }

  return {
    matchedIdSet,
    primaryZoneMemberSet,
    activeStars,
    prewarmStars,
    edges,
    litInnerIds,
    spotlightId: resolvedSpotlightId,
  };
}

export type PlanisphereStar = {
  id: string;
  name: string;
  role: string;
  quote_hook: string;
  avatar: string | null;
  article_count: number;
  featured: boolean;
  sectorIdx: number;
  sectorId: string;
  sectorIds: string[];
  x: number;
  y: number;
  r: number;
  bright: boolean;
};

export type PlanisphereConstellationEdge = {
  sectorIdx: number;
  sectorId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
};

export type PlanisphereSectorSummary = {
  id: string;
  idx: number;
  name: string;
  shortName: string;
  subtitle: string;
  count: number;
  archivalHex: string;
};

export type PlanisphereData = {
  sectors: PlanisphereSectorSummary[];
  stars: PlanisphereStar[];
  constellations: PlanisphereConstellationEdge[];
  brightestBySector: Record<string, PlanisphereStar[]>;
  brightestAll: PlanisphereStar[];
};

/**
 * 构建首页古典天文星盘（1000×1000 圆形星图）的确定性坐标与星座连线。
 * 与全幅思想星图共享 buildAtlasTopology 域规则，保持 6 大星域与 382 颗恒星严格同源。
 */
export function buildPlanisphereData(
  members: AtlasMemberNode[],
  groups: DilemmaGroup[],
  tags: TagDef[],
): PlanisphereData {
  const { sectors, memberSectorMap } = buildAtlasTopology(
    members,
    groups,
    tags,
  );
  const sectorCount = Math.max(1, sectors.length);
  const sectorIdxById = new Map(sectors.map((s, i) => [s.id, i]));
  const cx = 500;
  const cy = 500;
  const sectorSummaries: PlanisphereSectorSummary[] = sectors.map((s, idx) => ({
    id: s.id,
    idx,
    name: s.name,
    shortName: s.shortName,
    subtitle: s.subtitle,
    count: s.memberIds.length,
    archivalHex: SECTOR_ARCHIVAL_BY_ID[s.id] ?? "#81574a",
  }));

  // 按主星域归类并按文章数、精选状态确定性排序
  const grouped = new Map<number, AtlasMemberNode[]>();
  for (let i = 0; i < sectorCount; i++) grouped.set(i, []);
  for (const m of members) {
    const primId = memberSectorMap[m.id]?.[0];
    const sIdx = primId !== undefined ? (sectorIdxById.get(primId) ?? 0) : 0;
    grouped.get(sIdx)!.push(m);
  }

  const stars: PlanisphereStar[] = [];
  const constellations: PlanisphereConstellationEdge[] = [];
  const GOLDEN_ANGLE = 2.399963229728653;

  for (let sIdx = 0; sIdx < sectorCount; sIdx++) {
    const sec = sectors[sIdx];
    const list = [...(grouped.get(sIdx) ?? [])].sort(
      (a, b) =>
        b.article_count - a.article_count ||
        Number(b.featured) - Number(a.featured) ||
        a.id.localeCompare(b.id),
    );
    const total = Math.max(1, list.length);
    const startDeg = sIdx * (360 / sectorCount);
    const spanDeg = 360 / sectorCount;

    const sectorStars: PlanisphereStar[] = [];
    for (let k = 0; k < list.length; k++) {
      const m = list[k];
      const h1 = hashString32(`planisphere:${m.id}:a`);
      const h2 = hashString32(`planisphere:${m.id}:r`);
      const goldenNorm = ((k * GOLDEN_ANGLE) % (2 * Math.PI)) / (2 * Math.PI);
      const jitterDeg = ((h1 % 1000) / 1000 - 0.5) * 7.5;
      const deg =
        startDeg +
        clamp(6 + goldenNorm * (spanDeg - 12) + jitterDeg, 4.5, spanDeg - 4.5);
      // 数学极角：0° 从正上方 12 点钟顺时针起算，与古典星盘刻度环一致
      const rad = ((deg - 90) * Math.PI) / 180;
      const radialT = clamp(
        0.16 +
          Math.sqrt((k + 0.6) / total) * 0.78 +
          ((h2 % 1000) / 1000 - 0.5) * 0.12,
        0.14,
        0.93,
      );
      const radius = 86 + radialT * (418 - 86);
      const x = round1(cx + radius * Math.cos(rad));
      const y = round1(cy + radius * Math.sin(rad));
      const bright = m.article_count >= 5 || (m.featured && k < 3);
      const r = bright
        ? clamp(2.8 + Math.min(m.article_count, 16) * 0.14, 3.0, 5.0)
        : clamp(1.5 + Math.min(m.article_count, 8) * 0.16, 1.6, 2.7);

      const star: PlanisphereStar = {
        id: m.id,
        name: m.name,
        role: m.role,
        quote_hook: m.quote_hook,
        avatar: m.avatar,
        article_count: m.article_count,
        featured: m.featured,
        sectorIdx: sIdx,
        sectorId: sec.id,
        sectorIds: memberSectorMap[m.id] ?? [sec.id],
        x,
        y,
        r: round1(r),
        bright,
      };
      sectorStars.push(star);
      stars.push(star);
    }

    // 在每个星域内取最亮的 6-8 颗星按极角顺次连成星座折线
    const anchors = sectorStars
      .slice(0, Math.min(7, sectorStars.length))
      .sort((a, b) => {
        const angA = Math.atan2(a.y - cy, a.x - cx);
        const angB = Math.atan2(b.y - cy, b.x - cx);
        return angA - angB;
      });
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i];
      const b = anchors[i + 1];
      constellations.push({
        sectorIdx: sIdx,
        sectorId: sec.id,
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
      });
    }
  }

  const brightestAll = [...stars]
    .sort(
      (a, b) =>
        b.article_count - a.article_count ||
        Number(b.featured) - Number(a.featured) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, 8);

  const brightestBySector: Record<string, PlanisphereStar[]> = {};
  for (const s of sectors) {
    brightestBySector[s.id] = stars
      .filter((st) => st.sectorIds.includes(s.id))
      .sort(
        (a, b) =>
          b.article_count - a.article_count ||
          Number(b.featured) - Number(a.featured) ||
          a.id.localeCompare(b.id),
      )
      .slice(0, 8);
  }

  return {
    sectors: sectorSummaries,
    stars,
    constellations,
    brightestBySector,
    brightestAll,
  };
}
