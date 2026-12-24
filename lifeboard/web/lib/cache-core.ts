import type {
  AtlasMode,
  AtlasTheme,
  BackupEnvelopeV3,
  DebateStyle,
  SavedMemberEntry,
  SavedState,
  ThemePreference,
  UserCacheData,
  UserCacheState,
  UserPreferences,
} from "./types";

export const MAX_ROUNDTABLE_SEATS = 7;
export const CACHE_SCHEMA_VERSION = 3 as const;
export const BACKUP_FORMAT_ID = "life-committee-backup" as const;
export const MAX_BACKUP_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

export const DEFAULT_PRISM_PAIR: [string, string] = [
  "charlie-munger",
  "ethan-mollick",
];

export const DEFAULT_PREFERENCES: UserPreferences = Object.freeze({
  theme: "system",
  atlasMode: "sectors",
  atlasTheme: "archival",
  hoverPreview: true,
  debateStyle: "sharp",
  includeNotesInPrompt: false,
  includeArticleBriefs: true,
});

export const EMPTY_CACHE_DATA: UserCacheData = Object.freeze({
  roundtableSeats: [],
  savedMembers: [],
  readArticles: [],
  wantToReadArticles: [],
  debateTopic: "",
  note: "",
  prismPair: DEFAULT_PRISM_PAIR,
});

export const EMPTY_USER_CACHE: UserCacheState = Object.freeze({
  schemaVersion: CACHE_SCHEMA_VERSION,
  updatedAt: "1970-01-01T00:00:00.000Z",
  lastBackupAt: null,
  preferences: DEFAULT_PREFERENCES,
  data: EMPTY_CACHE_DATA,
});

const VALID_THEMES = new Set<ThemePreference>(["system", "light", "dark"]);
const VALID_ATLAS_MODES = new Set<AtlasMode>(["sectors", "zones"]);
const VALID_ATLAS_THEMES = new Set<AtlasTheme>(["cosmic", "archival"]);
const VALID_DEBATE_STYLES = new Set<DebateStyle>([
  "sharp",
  "balanced",
  "socratic",
]);
const SAFE_ID_RE = /^[a-z0-9][a-z0-9-_:.]{0,120}$/i;

function sanitizeId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || !SAFE_ID_RE.test(trimmed)) return null;
  return trimmed;
}

function sanitizeStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    const id = sanitizeId(item);
    if (id && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

function sanitizeMemberEntries(
  raw: unknown,
  fallbackIso: string,
  limit?: number,
): { entries: SavedMemberEntry[]; truncated: number } {
  if (!Array.isArray(raw)) return { entries: [], truncated: 0 };
  const seen = new Set<string>();
  const all: SavedMemberEntry[] = [];
  for (const item of raw) {
    let id: string | null = null;
    let savedAt = fallbackIso;
    if (typeof item === "string") {
      id = sanitizeId(item);
    } else if (item && typeof item === "object") {
      const rec = item as Record<string, unknown>;
      id = sanitizeId(rec.id ?? rec.author_id);
      if (typeof rec.savedAt === "string" && rec.savedAt.trim()) {
        savedAt = rec.savedAt;
      } else if (typeof rec.seatedAt === "string" && rec.seatedAt.trim()) {
        savedAt = rec.seatedAt;
      }
    }
    if (id && !seen.has(id)) {
      seen.add(id);
      all.push({ id, savedAt });
    }
  }
  if (typeof limit === "number" && all.length > limit) {
    return { entries: all.slice(0, limit), truncated: all.length - limit };
  }
  return { entries: all, truncated: 0 };
}

export function normalizePreferences(raw: unknown): UserPreferences {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_PREFERENCES };
  const rec = raw as Record<string, unknown>;
  const theme = VALID_THEMES.has(rec.theme as ThemePreference)
    ? (rec.theme as ThemePreference)
    : DEFAULT_PREFERENCES.theme;
  const atlasMode = VALID_ATLAS_MODES.has(rec.atlasMode as AtlasMode)
    ? (rec.atlasMode as AtlasMode)
    : DEFAULT_PREFERENCES.atlasMode;
  const atlasTheme = VALID_ATLAS_THEMES.has(rec.atlasTheme as AtlasTheme)
    ? (rec.atlasTheme as AtlasTheme)
    : DEFAULT_PREFERENCES.atlasTheme;
  const debateStyle = VALID_DEBATE_STYLES.has(rec.debateStyle as DebateStyle)
    ? (rec.debateStyle as DebateStyle)
    : DEFAULT_PREFERENCES.debateStyle;
  return {
    theme,
    atlasMode,
    atlasTheme,
    hoverPreview:
      typeof rec.hoverPreview === "boolean"
        ? rec.hoverPreview
        : DEFAULT_PREFERENCES.hoverPreview,
    debateStyle,
    includeNotesInPrompt:
      typeof rec.includeNotesInPrompt === "boolean"
        ? rec.includeNotesInPrompt
        : DEFAULT_PREFERENCES.includeNotesInPrompt,
    includeArticleBriefs:
      typeof rec.includeArticleBriefs === "boolean"
        ? rec.includeArticleBriefs
        : DEFAULT_PREFERENCES.includeArticleBriefs,
  };
}

export function normalizeUserCache(
  raw: unknown,
  nowIso = new Date().toISOString(),
): UserCacheState {
  if (!raw || typeof raw !== "object") {
    return {
      ...EMPTY_USER_CACHE,
      updatedAt: nowIso,
      preferences: { ...DEFAULT_PREFERENCES },
      data: {
        ...EMPTY_CACHE_DATA,
        roundtableSeats: [],
        savedMembers: [],
        readArticles: [],
        wantToReadArticles: [],
        prismPair: [...DEFAULT_PRISM_PAIR],
      },
    };
  }
  const rec = raw as Record<string, unknown>;
  const dataObj = (
    rec.data && typeof rec.data === "object" ? rec.data : rec
  ) as Record<string, unknown>;

  const allSeatEntries = sanitizeMemberEntries(
    dataObj.roundtableSeats,
    nowIso,
  );
  const seatsRes = {
    entries: allSeatEntries.entries.slice(0, MAX_ROUNDTABLE_SEATS),
    truncated: Math.max(0, allSeatEntries.entries.length - MAX_ROUNDTABLE_SEATS),
  };
  const savedRes = sanitizeMemberEntries(
    dataObj.savedMembers ?? dataObj.members,
    nowIso,
  );

  // 确保所有入席与溢出圆桌席位都在 savedMembers 中完整留存（避免超 7 席截断丢数据，并保持 roundtableSeats ⊆ savedMembers 不变量）
  const savedMap = new Map<string, SavedMemberEntry>();
  for (const s of savedRes.entries) savedMap.set(s.id, s);
  for (const r of allSeatEntries.entries) {
    if (!savedMap.has(r.id)) savedMap.set(r.id, r);
  }

  const readArticles = sanitizeStringList(dataObj.readArticles);
  const readSet = new Set(readArticles);
  const wantToReadArticles = sanitizeStringList(
    dataObj.wantToReadArticles,
  ).filter((id) => !readSet.has(id));

  const prismRaw = Array.isArray(dataObj.prismPair) ? dataObj.prismPair : [];
  const p0 = sanitizeId(prismRaw[0]) ?? DEFAULT_PRISM_PAIR[0];
  const p1 = sanitizeId(prismRaw[1]) ?? DEFAULT_PRISM_PAIR[1];

  return {
    schemaVersion: CACHE_SCHEMA_VERSION,
    updatedAt:
      typeof rec.updatedAt === "string" && rec.updatedAt.trim()
        ? rec.updatedAt
        : nowIso,
    lastBackupAt:
      typeof rec.lastBackupAt === "string" && rec.lastBackupAt.trim()
        ? rec.lastBackupAt
        : null,
    preferences: normalizePreferences(rec.preferences),
    data: {
      roundtableSeats: seatsRes.entries,
      savedMembers: Array.from(savedMap.values()),
      readArticles,
      wantToReadArticles,
      debateTopic:
        typeof dataObj.debateTopic === "string"
          ? dataObj.debateTopic.slice(0, 2000)
          : "",
      note: typeof dataObj.note === "string" ? dataObj.note.slice(0, 20000) : "",
      prismPair: [p0, p1],
    },
  };
}

/** 从旧版 lifeboard.saved.v2 与主题存储平滑迁移：保留全部收藏，前 7 位同步成为圆桌席位 */
export function migrateFromLegacySavedV2(
  rawV2: unknown,
  storedTheme: ThemePreference = "system",
  nowIso = new Date().toISOString(),
): UserCacheState {
  if (!rawV2 || typeof rawV2 !== "object") {
    return normalizeUserCache(
      { preferences: { ...DEFAULT_PREFERENCES, theme: storedTheme } },
      nowIso,
    );
  }
  const obj = rawV2 as Record<string, unknown>;
  const savedRes = sanitizeMemberEntries(obj.members, nowIso);
  const seats = savedRes.entries.slice(0, MAX_ROUNDTABLE_SEATS);
  return normalizeUserCache(
    {
      schemaVersion: CACHE_SCHEMA_VERSION,
      updatedAt: nowIso,
      lastBackupAt: null,
      preferences: { ...DEFAULT_PREFERENCES, theme: storedTheme },
      data: {
        roundtableSeats: seats,
        savedMembers: savedRes.entries,
        readArticles: sanitizeStringList(obj.readArticles),
        wantToReadArticles: [],
        debateTopic: "",
        note: typeof obj.note === "string" ? obj.note : "",
        prismPair: [...DEFAULT_PRISM_PAIR],
      },
    },
    nowIso,
  );
}

/** 投影为旧版 SavedState，保持现有组件（SaveButton / ReadToggle / Header 计数）无缝兼容 */
export function toLegacySavedState(cache: UserCacheState): SavedState {
  return {
    version: 2,
    members: cache.data.savedMembers,
    readArticles: cache.data.readArticles,
    note: cache.data.note,
  };
}

export type SeatActionResult = {
  state: UserCacheState;
  status: "added" | "removed" | "already_seated" | "full" | "not_found";
  seatCount: number;
};

export function addRoundtableSeat(
  current: UserCacheState,
  authorId: string,
  nowIso = new Date().toISOString(),
): SeatActionResult {
  const id = sanitizeId(authorId);
  if (!id) {
    return {
      state: current,
      status: "not_found",
      seatCount: current.data.roundtableSeats.length,
    };
  }
  if (current.data.roundtableSeats.some((s) => s.id === id)) {
    return {
      state: current,
      status: "already_seated",
      seatCount: current.data.roundtableSeats.length,
    };
  }
  if (current.data.roundtableSeats.length >= MAX_ROUNDTABLE_SEATS) {
    return {
      state: current,
      status: "full",
      seatCount: current.data.roundtableSeats.length,
    };
  }
  const entry: SavedMemberEntry = { id, savedAt: nowIso };
  const roundtableSeats = [...current.data.roundtableSeats, entry];
  const savedMembers = current.data.savedMembers.some((m) => m.id === id)
    ? current.data.savedMembers
    : [entry, ...current.data.savedMembers];

  return {
    state: {
      ...current,
      updatedAt: nowIso,
      data: {
        ...current.data,
        roundtableSeats,
        savedMembers,
      },
    },
    status: "added",
    seatCount: roundtableSeats.length,
  };
}

export function removeRoundtableSeat(
  current: UserCacheState,
  authorId: string,
  nowIso = new Date().toISOString(),
): {
  state: UserCacheState;
  removed: SavedMemberEntry | null;
  index: number;
} {
  const idx = current.data.roundtableSeats.findIndex((s) => s.id === authorId);
  if (idx < 0) {
    return { state: current, removed: null, index: -1 };
  }
  const removed = current.data.roundtableSeats[idx];
  const roundtableSeats = current.data.roundtableSeats.filter(
    (s) => s.id !== authorId,
  );
  return {
    state: {
      ...current,
      updatedAt: nowIso,
      data: {
        ...current.data,
        roundtableSeats,
      },
    },
    removed,
    index: idx,
  };
}

export function toggleRoundtableSeat(
  current: UserCacheState,
  authorId: string,
  nowIso = new Date().toISOString(),
): SeatActionResult {
  if (current.data.roundtableSeats.some((s) => s.id === authorId)) {
    const res = removeRoundtableSeat(current, authorId, nowIso);
    return {
      state: res.state,
      status: "removed",
      seatCount: res.state.data.roundtableSeats.length,
    };
  }
  return addRoundtableSeat(current, authorId, nowIso);
}

export function moveRoundtableSeat(
  current: UserCacheState,
  authorId: string,
  direction: "up" | "down",
  nowIso = new Date().toISOString(),
): UserCacheState {
  const list = [...current.data.roundtableSeats];
  const idx = list.findIndex((s) => s.id === authorId);
  if (idx < 0) return current;
  const target = direction === "up" ? idx - 1 : idx + 1;
  if (target < 0 || target >= list.length) return current;
  const [item] = list.splice(idx, 1);
  list.splice(target, 0, item);
  return {
    ...current,
    updatedAt: nowIso,
    data: {
      ...current.data,
      roundtableSeats: list,
    },
  };
}

export function applyRoundtableIds(
  current: UserCacheState,
  ids: string[],
  mode: "merge" | "replace",
  nowIso = new Date().toISOString(),
): { state: UserCacheState; truncatedCount: number; seatCount: number } {
  const cleanIds = sanitizeStringList(ids);
  const baseSeatIds =
    mode === "merge" ? current.data.roundtableSeats.map((s) => s.id) : [];
  const combinedUnique = Array.from(new Set([...baseSeatIds, ...cleanIds]));
  const truncatedCount = Math.max(
    0,
    combinedUnique.length - MAX_ROUNDTABLE_SEATS,
  );
  const nextSeatIds = combinedUnique.slice(0, MAX_ROUNDTABLE_SEATS);

  const existingSeatMap = new Map(
    current.data.roundtableSeats.map((s) => [s.id, s]),
  );
  const roundtableSeats: SavedMemberEntry[] = nextSeatIds.map(
    (id) => existingSeatMap.get(id) ?? { id, savedAt: nowIso },
  );

  const existingSavedMap = new Map(
    current.data.savedMembers.map((m) => [m.id, m]),
  );
  // 无论 merge 还是 replace 圆桌，均把本次涉及的新委员并入候补收藏库，不静默销毁用户既往收藏
  const nextSavedMembers = Array.from(
    new Map(
      [
        ...current.data.savedMembers,
        ...combinedUnique.map(
          (id) => existingSavedMap.get(id) ?? { id, savedAt: nowIso },
        ),
      ].map((m) => [m.id, m]),
    ).values(),
  );

  return {
    state: {
      ...current,
      updatedAt: nowIso,
      data: {
        ...current.data,
        roundtableSeats,
        savedMembers: nextSavedMembers,
      },
    },
    truncatedCount,
    seatCount: roundtableSeats.length,
  };
}

/** 批量邀入圆桌席位（保证不超过 7 席，且同步维护 savedMembers 不变量） */
export function addRoundtableSeatsBatchInState(
  current: UserCacheState,
  authorIds: string[],
  nowIso = new Date().toISOString(),
): {
  state: UserCacheState;
  addedIds: string[];
  skippedAlreadySeated: number;
  skippedFull: number;
  seatCount: number;
} {
  let state = current;
  const addedIds: string[] = [];
  let skippedAlreadySeated = 0;
  let skippedFull = 0;

  for (const rawId of authorIds) {
    const res = addRoundtableSeat(state, rawId, nowIso);
    state = res.state;
    if (res.status === "added") {
      addedIds.push(rawId);
    } else if (res.status === "already_seated") {
      skippedAlreadySeated += 1;
    } else if (res.status === "full") {
      skippedFull += 1;
    }
  }

  return {
    state,
    addedIds,
    skippedAlreadySeated,
    skippedFull,
    seatCount: state.data.roundtableSeats.length,
  };
}

/**
 * 切换收藏状态并严格维护 roundtableSeats ⊆ savedMembers 不变量：
 * 若取消收藏一位当前已入席圆桌的委员，将同步将其移出圆桌，彻底防止刷新后复活。
 */
export function toggleSavedMemberInState(
  current: UserCacheState,
  authorId: string,
  nowIso = new Date().toISOString(),
): {
  state: UserCacheState;
  isSaved: boolean;
  alsoRemovedFromSeat: boolean;
} {
  const id = sanitizeId(authorId);
  if (!id) {
    return { state: current, isSaved: false, alsoRemovedFromSeat: false };
  }
  const existsInSaved = current.data.savedMembers.some((m) => m.id === id);
  const existsInSeats = current.data.roundtableSeats.some((s) => s.id === id);
  if (existsInSaved || existsInSeats) {
    return {
      state: {
        ...current,
        updatedAt: nowIso,
        data: {
          ...current.data,
          savedMembers: current.data.savedMembers.filter((m) => m.id !== id),
          roundtableSeats: current.data.roundtableSeats.filter(
            (s) => s.id !== id,
          ),
        },
      },
      isSaved: false,
      alsoRemovedFromSeat: existsInSeats,
    };
  }
  const entry: SavedMemberEntry = { id, savedAt: nowIso };
  return {
    state: {
      ...current,
      updatedAt: nowIso,
      data: {
        ...current.data,
        savedMembers: [entry, ...current.data.savedMembers],
      },
    },
    isSaved: true,
    alsoRemovedFromSeat: false,
  };
}

export function removeSavedMemberInState(
  current: UserCacheState,
  authorId: string,
  nowIso = new Date().toISOString(),
): {
  state: UserCacheState;
  removed: SavedMemberEntry | null;
  index: number;
  alsoRemovedFromSeat: boolean;
} {
  const idx = current.data.savedMembers.findIndex((m) => m.id === authorId);
  const wasSeated = current.data.roundtableSeats.some((s) => s.id === authorId);
  if (idx < 0 && !wasSeated) {
    return {
      state: current,
      removed: null,
      index: -1,
      alsoRemovedFromSeat: false,
    };
  }
  const removed =
    idx >= 0
      ? current.data.savedMembers[idx]
      : current.data.roundtableSeats.find((s) => s.id === authorId) ?? null;
  return {
    state: {
      ...current,
      updatedAt: nowIso,
      data: {
        ...current.data,
        savedMembers: current.data.savedMembers.filter(
          (m) => m.id !== authorId,
        ),
        roundtableSeats: current.data.roundtableSeats.filter(
          (s) => s.id !== authorId,
        ),
      },
    },
    removed,
    index: idx,
    alsoRemovedFromSeat: wasSeated,
  };
}

export function clearSavedMembersInState(
  current: UserCacheState,
  nowIso = new Date().toISOString(),
): UserCacheState {
  return {
    ...current,
    updatedAt: nowIso,
    data: {
      ...current.data,
      savedMembers: [],
      roundtableSeats: [],
    },
  };
}

export function toggleWantToReadInState(
  current: UserCacheState,
  articleId: string,
  nowIso = new Date().toISOString(),
): { state: UserCacheState; added: boolean } {
  const id = sanitizeId(articleId);
  if (!id) return { state: current, added: false };
  const exists = current.data.wantToReadArticles.includes(id);
  const wantToReadArticles = exists
    ? current.data.wantToReadArticles.filter((x) => x !== id)
    : [id, ...current.data.wantToReadArticles];
  return {
    state: {
      ...current,
      updatedAt: nowIso,
      data: {
        ...current.data,
        wantToReadArticles,
      },
    },
    added: !exists,
  };
}

export function toggleReadArticleInState(
  current: UserCacheState,
  articleId: string,
  nowIso = new Date().toISOString(),
): { state: UserCacheState; isRead: boolean } {
  const id = sanitizeId(articleId);
  if (!id) return { state: current, isRead: false };
  const exists = current.data.readArticles.includes(id);
  const readArticles = exists
    ? current.data.readArticles.filter((x) => x !== id)
    : [...current.data.readArticles, id];
  const wantToReadArticles = exists
    ? current.data.wantToReadArticles
    : current.data.wantToReadArticles.filter((x) => x !== id);
  return {
    state: {
      ...current,
      updatedAt: nowIso,
      data: {
        ...current.data,
        readArticles,
        wantToReadArticles,
      },
    },
    isRead: !exists,
  };
}

/** 构造可下载到本地设备的标准备份 JSON 结构 */
export function buildBackupPayload(
  state: UserCacheState,
  nowIso = new Date().toISOString(),
): BackupEnvelopeV3 {
  return {
    app: "life-committee",
    format: BACKUP_FORMAT_ID,
    schemaVersion: CACHE_SCHEMA_VERSION,
    exportedAt: nowIso,
    summary: {
      roundtableSeatCount: state.data.roundtableSeats.length,
      savedMemberCount: state.data.savedMembers.length,
      readArticleCount: state.data.readArticles.length,
      wantToReadCount: state.data.wantToReadArticles.length,
      hasDebateTopic: Boolean(state.data.debateTopic.trim()),
      hasPrivateNote: Boolean(state.data.note.trim()),
    },
    preferences: { ...state.preferences },
    data: {
      roundtableSeats: state.data.roundtableSeats.slice(0, MAX_ROUNDTABLE_SEATS),
      savedMembers: [...state.data.savedMembers],
      readArticles: [...state.data.readArticles],
      wantToReadArticles: [...state.data.wantToReadArticles],
      debateTopic: state.data.debateTopic,
      note: state.data.note,
      prismPair: [...state.data.prismPair] as [string, string],
    },
  };
}

export function buildBackupFilename(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `life-committee-backup-${stamp}.json`;
}

export type BackupParseSuccess = {
  ok: true;
  state: UserCacheState;
  exportedAt: string | null;
  sourceVersion: 2 | 3;
  warnings: string[];
};

export type BackupParseFailure = {
  ok: false;
  error: string;
};

export type BackupParseResult = BackupParseSuccess | BackupParseFailure;

/**
 * 严格解析并校验用户从本地加载的备份 JSON 文本。
 * 兼容 v3 标准备份信封、原始 v3 缓存快照以及旧版 v2 收藏数据。
 */
export function parseBackupPayload(
  rawText: string,
  validAuthorIds?: ReadonlySet<string>,
  nowIso = new Date().toISOString(),
): BackupParseResult {
  if (!rawText || typeof rawText !== "string") {
    return { ok: false, error: "备份文件内容为空，请选择有效的 JSON 备份文件。" };
  }
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > MAX_BACKUP_FILE_BYTES) {
    return { ok: false, error: "备份文件体积超过 2 MB 上限，已拒绝读取。" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: "无法解析 JSON 格式，请确认选择的是本站导出的 .json 备份文件。",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "备份文件根结构必须是 JSON 对象。" };
  }

  const obj = parsed as Record<string, unknown>;
  const warnings: string[] = [];

  // 识别是否为本站合法备份格式（v3 信封 / v3 状态 / 旧版 v2 状态）
  const isV3Envelope =
    obj.format === BACKUP_FORMAT_ID ||
    obj.app === "life-committee" ||
    (obj.schemaVersion === 3 && Boolean(obj.data));
  const isLegacyV2 =
    obj.version === 2 &&
    (Array.isArray(obj.members) ||
      Array.isArray(obj.readArticles) ||
      typeof obj.note === "string");

  if (!isV3Envelope && !isLegacyV2) {
    return {
      ok: false,
      error:
        "该 JSON 文件不是「人生董事会」的数据备份格式（缺少 format 或有效字段）。",
    };
  }

  let state: UserCacheState;
  let sourceVersion: 2 | 3 = 3;
  let exportedAt: string | null = null;

  if (isLegacyV2 && !isV3Envelope) {
    sourceVersion = 2;
    state = migrateFromLegacySavedV2(obj, "system", nowIso);
    const uniqueLegacyCount = state.data.savedMembers.length;
    if (uniqueLegacyCount > MAX_ROUNDTABLE_SEATS) {
      warnings.push(
        `检测到旧版 v2 备份包含 ${uniqueLegacyCount} 位收藏委员，已将前 ${MAX_ROUNDTABLE_SEATS} 位自动入席圆桌，全部收藏均完整保留。`,
      );
    }
  } else {
    sourceVersion = 3;
    exportedAt = typeof obj.exportedAt === "string" ? obj.exportedAt : null;
    const rawData = (
      obj.data && typeof obj.data === "object" ? obj.data : obj
    ) as Record<string, unknown>;
    const uniqueSeatCount = sanitizeMemberEntries(
      rawData.roundtableSeats,
      nowIso,
    ).entries.length;
    if (uniqueSeatCount > MAX_ROUNDTABLE_SEATS) {
      warnings.push(
        `备份中圆桌席位超过 ${MAX_ROUNDTABLE_SEATS} 席上限（共 ${uniqueSeatCount} 席），已按序保留前 ${MAX_ROUNDTABLE_SEATS} 席，其余保留在收藏库中。`,
      );
    }
    state = normalizeUserCache(obj, nowIso);
  }

  // 可选校验：过滤已淘汰或不存在的委员 ID（含 prismPair 回退修复）
  if (validAuthorIds && validAuthorIds.size > 0) {
    const droppedIds = new Set<string>();
    const filteredSeats = state.data.roundtableSeats.filter((s) => {
      const ok = validAuthorIds.has(s.id);
      if (!ok) droppedIds.add(s.id);
      return ok;
    });
    const filteredSaved = state.data.savedMembers.filter((m) => {
      const ok = validAuthorIds.has(m.id);
      if (!ok) droppedIds.add(m.id);
      return ok;
    });
    const firstValidId = Array.from(validAuthorIds)[0] ?? DEFAULT_PRISM_PAIR[0];
    const secondValidId =
      Array.from(validAuthorIds)[1] ?? firstValidId ?? DEFAULT_PRISM_PAIR[1];
    const [rawP0, rawP1] = state.data.prismPair;
    const safeP0 = validAuthorIds.has(rawP0)
      ? rawP0
      : validAuthorIds.has(DEFAULT_PRISM_PAIR[0])
        ? DEFAULT_PRISM_PAIR[0]
        : firstValidId;
    const safeP1 = validAuthorIds.has(rawP1)
      ? rawP1
      : validAuthorIds.has(DEFAULT_PRISM_PAIR[1])
        ? DEFAULT_PRISM_PAIR[1]
        : secondValidId;

    if (droppedIds.size > 0) {
      warnings.push(
        `已自动过滤 ${droppedIds.size} 条不在当前最新版名录内的旧委员标识。`,
      );
    }
    state = {
      ...state,
      data: {
        ...state.data,
        roundtableSeats: filteredSeats,
        savedMembers: filteredSaved,
        prismPair: [safeP0, safeP1],
      },
    };
  }

  return {
    ok: true,
    state,
    exportedAt,
    sourceVersion,
    warnings,
  };
}

export function applyBackupRestore(
  current: UserCacheState,
  incoming: UserCacheState,
  mode: "replace" | "merge",
  nowIso = new Date().toISOString(),
): { state: UserCacheState; truncatedSeats: number } {
  if (mode === "replace") {
    const normalized = normalizeUserCache(incoming, nowIso);
    return {
      state: {
        ...normalized,
        updatedAt: nowIso,
        lastBackupAt: current.lastBackupAt ?? incoming.lastBackupAt,
      },
      truncatedSeats: 0,
    };
  }

  // merge 模式：合并席位（上限 7 席，溢出留存在收藏候补）、收藏、已读、待读；非空议题/备忘优先保留或补充
  const mergedSeatIds = Array.from(
    new Set([
      ...current.data.roundtableSeats.map((s) => s.id),
      ...incoming.data.roundtableSeats.map((s) => s.id),
    ]),
  );
  const truncatedSeats = Math.max(
    0,
    mergedSeatIds.length - MAX_ROUNDTABLE_SEATS,
  );
  const seatEntryLookup = new Map<string, SavedMemberEntry>();
  for (const e of [
    ...current.data.roundtableSeats,
    ...incoming.data.roundtableSeats,
  ]) {
    if (!seatEntryLookup.has(e.id)) seatEntryLookup.set(e.id, e);
  }
  const roundtableSeats = mergedSeatIds
    .slice(0, MAX_ROUNDTABLE_SEATS)
    .map((id) => seatEntryLookup.get(id)!);

  const savedLookup = new Map<string, SavedMemberEntry>();
  for (const e of [
    ...current.data.savedMembers,
    ...incoming.data.savedMembers,
    ...incoming.data.roundtableSeats,
  ]) {
    if (!savedLookup.has(e.id)) savedLookup.set(e.id, e);
  }

  const readArticles = Array.from(
    new Set([...current.data.readArticles, ...incoming.data.readArticles]),
  );
  const readSet = new Set(readArticles);
  const wantToReadArticles = Array.from(
    new Set([
      ...current.data.wantToReadArticles,
      ...incoming.data.wantToReadArticles,
    ]),
  ).filter((id) => !readSet.has(id));

  const debateTopic = current.data.debateTopic.trim()
    ? current.data.debateTopic
    : incoming.data.debateTopic;

  const note = (
    current.data.note.trim() && incoming.data.note.trim()
      ? current.data.note.trim() === incoming.data.note.trim()
        ? current.data.note
        : `${current.data.note.trim()}\n\n--- 导入备份备忘 ---\n${incoming.data.note.trim()}`
      : current.data.note.trim() || incoming.data.note
  ).slice(0, 20000);

  return {
    state: {
      schemaVersion: CACHE_SCHEMA_VERSION,
      updatedAt: nowIso,
      lastBackupAt: current.lastBackupAt ?? incoming.lastBackupAt,
      // merge 模式保留当前设备的界面与交互偏好（尤其是避免旧版 v2 备份冲掉主题/星图配置）
      preferences: { ...current.preferences },
      data: {
        roundtableSeats,
        savedMembers: Array.from(savedLookup.values()),
        readArticles,
        wantToReadArticles,
        debateTopic,
        note,
        prismPair: current.data.prismPair,
      },
    },
    truncatedSeats,
  };
}
