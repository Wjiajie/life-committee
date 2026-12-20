"use client";

import { useSyncExternalStore } from "react";
import {
  addRoundtableSeat,
  addRoundtableSeatsBatchInState,
  applyBackupRestore,
  applyRoundtableIds,
  buildBackupFilename,
  buildBackupPayload,
  clearSavedMembersInState,
  EMPTY_USER_CACHE,
  MAX_ROUNDTABLE_SEATS,
  migrateFromLegacySavedV2,
  moveRoundtableSeat,
  normalizeUserCache,
  parseBackupPayload,
  removeRoundtableSeat,
  removeSavedMemberInState,
  toggleReadArticleInState,
  toggleRoundtableSeat,
  toggleSavedMemberInState,
  toggleWantToReadInState,
  toLegacySavedState,
  type BackupParseResult,
  type SeatActionResult,
} from "./cache-core";
import { getStoredTheme, setThemePreference } from "./theme";
import type {
  SavedMemberEntry,
  ThemePreference,
  UserCacheState,
  UserPreferences,
} from "./types";

export const CACHE_STORAGE_KEY = "lifeboard.cache.v3";
export const LEGACY_V2_KEY = "lifeboard.saved.v2";
const LEGACY_V1_KEY = "lifeboard.v1";
export const CACHE_CHANGE_EVENT = "lifeboard-cache-change";
export const TOAST_EVENT = "lifeboard-toast";
export const OPEN_BACKUP_EVENT = "lifeboard-open-backup";
export const OPEN_TRAY_EVENT = "lifeboard-open-tray";
export const OPEN_SEARCH_EVENT = "lifeboard-open-search";
export const ATLAS_MODE_PREF_EVENT = "lifeboard-atlas-mode-pref";

let memoryFallback: UserCacheState = EMPTY_USER_CACHE;
let storageAvailableCache: boolean | null = null;
let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: UserCacheState = EMPTY_USER_CACHE;

export function emitToast(message: string, tone: "info" | "success" | "warn" = "info"): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, { detail: { message, tone } }),
  );
}

export function openBackupCenter(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_BACKUP_EVENT));
}

export function openRoundtableTray(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_TRAY_EVENT));
}

export function openCommandSearch(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

export function canUseBrowserStorage(): boolean {
  if (typeof window === "undefined") return false;
  if (storageAvailableCache !== null) return storageAvailableCache;
  try {
    const testKey = "__lifeboard_cache_test__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    storageAvailableCache = true;
  } catch {
    storageAvailableCache = false;
  }
  return storageAvailableCache;
}

function readLegacyV1AsV2(): unknown | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_V1_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      seats?: Array<{ author_id?: string; seatedAt?: string }>;
    };
    const seats = Array.isArray(parsed?.seats) ? parsed.seats : [];
    const seen = new Set<string>();
    const members: SavedMemberEntry[] = [];
    for (const s of seats) {
      if (s?.author_id && !seen.has(s.author_id)) {
        seen.add(s.author_id);
        members.push({
          id: s.author_id,
          savedAt: s.seatedAt || new Date().toISOString(),
        });
      }
    }
    return { version: 2, members, readArticles: [], note: "" };
  } catch {
    return null;
  }
}

function writeCacheState(next: UserCacheState): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(next);
  if (canUseBrowserStorage()) {
    try {
      window.localStorage.setItem(CACHE_STORAGE_KEY, serialized);
      // 同步维护旧版 lifeboard.saved.v2 镜像，确保与外部或旧逻辑兼容
      window.localStorage.setItem(
        LEGACY_V2_KEY,
        JSON.stringify(toLegacySavedState(next)),
      );
      cachedRaw = serialized;
      cachedSnapshot = next;
    } catch {
      storageAvailableCache = false;
      memoryFallback = next;
    }
  } else {
    memoryFallback = next;
  }
  window.dispatchEvent(new Event(CACHE_CHANGE_EVENT));
}

export function readUserCache(): UserCacheState {
  if (typeof window === "undefined") return EMPTY_USER_CACHE;
  if (!canUseBrowserStorage()) return memoryFallback;
  try {
    const raw = window.localStorage.getItem(CACHE_STORAGE_KEY);
    if (raw === cachedRaw && raw !== null) return cachedSnapshot;
    if (raw) {
      cachedRaw = raw;
      try {
        cachedSnapshot = normalizeUserCache(JSON.parse(raw));
      } catch {
        cachedSnapshot = EMPTY_USER_CACHE;
      }
      return cachedSnapshot;
    }

    // 首次升级迁移：读取旧版 lifeboard.saved.v2 或 lifeboard.v1 与 theme
    const storedTheme: ThemePreference = getStoredTheme() ?? "system";
    const legacyV2Raw = window.localStorage.getItem(LEGACY_V2_KEY);
    let legacyObj: unknown = null;
    if (legacyV2Raw) {
      try {
        legacyObj = JSON.parse(legacyV2Raw);
      } catch {
        legacyObj = null;
      }
    } else {
      legacyObj = readLegacyV1AsV2();
    }

    if (legacyObj || storedTheme !== "system") {
      const migrated = migrateFromLegacySavedV2(legacyObj, storedTheme);
      const serialized = JSON.stringify(migrated);
      window.localStorage.setItem(CACHE_STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedSnapshot = migrated;
      return cachedSnapshot;
    }

    cachedRaw = null;
    cachedSnapshot = EMPTY_USER_CACHE;
    return cachedSnapshot;
  } catch {
    return memoryFallback;
  }
}

function subscribeCache(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (
      !e.key ||
      e.key === CACHE_STORAGE_KEY ||
      e.key === LEGACY_V2_KEY ||
      e.key === "color-scheme"
    ) {
      cachedRaw = undefined;
      callback();
    }
  };
  window.addEventListener(CACHE_CHANGE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CACHE_CHANGE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function useUserCache(): UserCacheState {
  return useSyncExternalStore(
    subscribeCache,
    readUserCache,
    () => EMPTY_USER_CACHE,
  );
}

export function updateUserPreferences(
  patch: Partial<UserPreferences>,
): UserCacheState {
  const cur = readUserCache();
  const nextPrefs: UserPreferences = { ...cur.preferences, ...patch };
  const next: UserCacheState = {
    ...cur,
    updatedAt: new Date().toISOString(),
    preferences: nextPrefs,
  };
  writeCacheState(next);
  if (patch.theme !== undefined) {
    setThemePreference(patch.theme);
  }
  if (patch.atlasMode !== undefined && typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(ATLAS_MODE_PREF_EVENT, { detail: patch.atlasMode }),
    );
  }
  return next;
}

export function toggleRoundtableSeatWithToast(
  authorId: string,
  authorName?: string,
): SeatActionResult {
  const cur = readUserCache();
  const res = toggleRoundtableSeat(cur, authorId);
  if (res.status === "full") {
    emitToast(
      `董事会圆桌最多支持 ${MAX_ROUNDTABLE_SEATS} 位委员入席，请先移出一位再加入。`,
      "warn",
    );
    return res;
  }
  writeCacheState(res.state);
  const label = authorName || authorId;
  if (res.status === "added") {
    emitToast(
      `已邀「${label}」入席董事会圆桌（${res.seatCount} / ${MAX_ROUNDTABLE_SEATS} 席）`,
      "success",
    );
  } else if (res.status === "removed") {
    emitToast(
      `已将「${label}」移出圆桌席位（当前 ${res.seatCount} / ${MAX_ROUNDTABLE_SEATS} 席）`,
      "info",
    );
  }
  return res;
}

export function addRoundtableSeatWithToast(
  authorId: string,
  authorName?: string,
): SeatActionResult {
  const cur = readUserCache();
  const res = addRoundtableSeat(cur, authorId);
  const label = authorName || authorId;
  if (res.status === "full") {
    emitToast(
      `董事会圆桌已满 ${MAX_ROUNDTABLE_SEATS} 席，请先移出一位再邀请「${label}」。`,
      "warn",
    );
    return res;
  }
  if (res.status === "already_seated") {
    emitToast(`「${label}」已在当前圆桌席位中。`, "info");
    return res;
  }
  writeCacheState(res.state);
  emitToast(
    `已邀「${label}」入席圆桌（${res.seatCount} / ${MAX_ROUNDTABLE_SEATS} 席）`,
    "success",
  );
  return res;
}

export function addRoundtableSeatsBatch(
  authorIds: string[],
  presetLabel = "推荐预设",
): { addedCount: number; skippedFull: number; seatCount: number } {
  const cur = readUserCache();
  const res = addRoundtableSeatsBatchInState(cur, authorIds);
  if (res.addedIds.length > 0) {
    writeCacheState(res.state);
  }
  if (res.addedIds.length > 0 && res.skippedFull > 0) {
    emitToast(
      `已载入「${presetLabel}」：新增 ${res.addedIds.length} 席，圆桌已满 ${MAX_ROUNDTABLE_SEATS} 席（${res.skippedFull} 位未能入席）`,
      "warn",
    );
  } else if (res.addedIds.length > 0) {
    emitToast(
      `已载入「${presetLabel}」：新增 ${res.addedIds.length} 席（当前 ${res.seatCount} / ${MAX_ROUNDTABLE_SEATS} 席）`,
      "success",
    );
  } else if (res.skippedFull > 0) {
    emitToast(
      `董事会圆桌已满 ${MAX_ROUNDTABLE_SEATS} 席，请先移出一位再载入预设。`,
      "warn",
    );
  } else {
    emitToast(`「${presetLabel}」中的委员已在当前圆桌席位中。`, "info");
  }
  return {
    addedCount: res.addedIds.length,
    skippedFull: res.skippedFull,
    seatCount: res.seatCount,
  };
}

export function removeRoundtableSeatEntry(authorId: string): {
  removed: SavedMemberEntry | null;
  index: number;
} {
  const cur = readUserCache();
  const res = removeRoundtableSeat(cur, authorId);
  if (res.removed) writeCacheState(res.state);
  return { removed: res.removed, index: res.index };
}

export function restoreRoundtableSeatEntry(
  entry: SavedMemberEntry,
  index: number,
): boolean {
  const cur = readUserCache();
  if (cur.data.roundtableSeats.some((s) => s.id === entry.id)) return true;
  if (cur.data.roundtableSeats.length >= MAX_ROUNDTABLE_SEATS) {
    emitToast(`圆桌已满 ${MAX_ROUNDTABLE_SEATS} 席，无法撤销恢复。`, "warn");
    return false;
  }
  const seats = [...cur.data.roundtableSeats];
  const clamped = Math.max(0, Math.min(index, seats.length));
  seats.splice(clamped, 0, entry);
  writeCacheState({
    ...cur,
    updatedAt: new Date().toISOString(),
    data: { ...cur.data, roundtableSeats: seats },
  });
  return true;
}

export function reorderRoundtableSeat(
  authorId: string,
  direction: "up" | "down",
): void {
  const cur = readUserCache();
  const next = moveRoundtableSeat(cur, authorId, direction);
  if (next !== cur) writeCacheState(next);
}

export function clearRoundtableSeats(): void {
  const cur = readUserCache();
  writeCacheState({
    ...cur,
    updatedAt: new Date().toISOString(),
    data: { ...cur.data, roundtableSeats: [] },
  });
}

export function applySharedRoundtableIds(
  ids: string[],
  mode: "merge" | "replace",
): { truncatedCount: number; seatCount: number } {
  const cur = readUserCache();
  const res = applyRoundtableIds(cur, ids, mode);
  writeCacheState(res.state);
  return { truncatedCount: res.truncatedCount, seatCount: res.seatCount };
}

export function updateDebateTopic(debateTopic: string): void {
  const cur = readUserCache();
  writeCacheState({
    ...cur,
    updatedAt: new Date().toISOString(),
    data: { ...cur.data, debateTopic: debateTopic.slice(0, 2000) },
  });
}

export function toggleWantToRead(articleId: string, title?: string): boolean {
  const cur = readUserCache();
  const res = toggleWantToReadInState(cur, articleId);
  writeCacheState(res.state);
  if (title) {
    emitToast(
      res.added ? `已将《${title}》加入待读队列` : `已从待读队列移除《${title}》`,
      res.added ? "success" : "info",
    );
  }
  return res.added;
}

export function toggleSavedMemberEntry(
  authorId: string,
  authorName?: string,
): boolean {
  const cur = readUserCache();
  const res = toggleSavedMemberInState(cur, authorId);
  if (res.state !== cur) {
    writeCacheState(res.state);
  }
  if (!res.isSaved && res.alsoRemovedFromSeat) {
    emitToast(
      `已取消收藏「${authorName || authorId}」，并同步将其移出圆桌席位`,
      "info",
    );
  }
  return res.isSaved;
}

export function removeSavedMemberEntry(authorId: string): {
  removed: SavedMemberEntry | null;
  index: number;
} {
  const cur = readUserCache();
  const res = removeSavedMemberInState(cur, authorId);
  if (res.removed) writeCacheState(res.state);
  return { removed: res.removed, index: res.index };
}

export function restoreSavedMemberEntry(
  entry: SavedMemberEntry,
  index: number,
): void {
  const cur = readUserCache();
  if (cur.data.savedMembers.some((m) => m.id === entry.id)) return;
  const savedMembers = [...cur.data.savedMembers];
  const clamped = Math.max(0, Math.min(index, savedMembers.length));
  savedMembers.splice(clamped, 0, entry);
  writeCacheState({
    ...cur,
    updatedAt: new Date().toISOString(),
    data: { ...cur.data, savedMembers },
  });
}

export function clearAllSavedMembers(): void {
  const cur = readUserCache();
  writeCacheState(clearSavedMembersInState(cur));
}

export function toggleReadArticleCached(articleId: string): boolean {
  const cur = readUserCache();
  const res = toggleReadArticleInState(cur, articleId);
  writeCacheState(res.state);
  return res.isRead;
}

export function updateNoteCached(note: string): void {
  const cur = readUserCache();
  writeCacheState({
    ...cur,
    updatedAt: new Date().toISOString(),
    data: { ...cur.data, note: note.slice(0, 20000) },
  });
}

/** 将当前浏览器缓存打包为标准 JSON 文件下载到用户本地设备 */
export function downloadLocalBackup(): { filename: string; bytes: number } {
  const cur = readUserCache();
  const now = new Date();
  const nowIso = now.toISOString();
  const payload = buildBackupPayload(cur, nowIso);
  const jsonText = JSON.stringify(payload, null, 2);
  const filename = buildBackupFilename(now);

  if (typeof window !== "undefined") {
    const blob = new Blob([jsonText], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  writeCacheState({
    ...cur,
    lastBackupAt: nowIso,
  });
  emitToast(`已下载本地数据备份：${filename}`, "success");
  return { filename, bytes: jsonText.length };
}

/** 校验用户选择的本地备份 JSON 文本 */
export function validateLocalBackupText(
  rawText: string,
  validAuthorIds?: ReadonlySet<string>,
): BackupParseResult {
  return parseBackupPayload(rawText, validAuthorIds);
}

/** 将校验通过的本地备份加载进浏览器缓存（支持合并或完全覆盖） */
export function restoreFromBackupState(
  incoming: UserCacheState,
  mode: "replace" | "merge",
): { truncatedSeats: number } {
  const cur = readUserCache();
  const res = applyBackupRestore(cur, incoming, mode);
  writeCacheState(res.state);
  if (mode === "replace") {
    setThemePreference(res.state.preferences.theme);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(ATLAS_MODE_PREF_EVENT, {
          detail: res.state.preferences.atlasMode,
        }),
      );
    }
  }
  if (res.truncatedSeats > 0) {
    emitToast(
      `备份已恢复（圆桌保留前 ${MAX_ROUNDTABLE_SEATS} 席，其余 ${res.truncatedSeats} 位已保留在收藏库中）`,
      "warn",
    );
  } else {
    emitToast(
      mode === "replace"
        ? "已从本地备份完整恢复浏览器缓存与偏好设置"
        : "已将本地备份数据合并载入浏览器缓存（保留本机偏好设置）",
      "success",
    );
  }
  return { truncatedSeats: res.truncatedSeats };
}

export function resetEntireLocalCache(): void {
  const nowIso = new Date().toISOString();
  const fresh = normalizeUserCache(null, nowIso);
  writeCacheState(fresh);
  setThemePreference("system");
  emitToast("已重置本地缓存数据与偏好设置", "info");
}
