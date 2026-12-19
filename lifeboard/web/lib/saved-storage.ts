"use client";

import { useSyncExternalStore } from "react";
import type { SavedMemberEntry, SavedState } from "./types";

export const STORAGE_KEY = "lifeboard.saved.v2";
const LEGACY_KEY = "lifeboard.v1";
const CHANGE_EVENT = "lifeboard-saved-change";

const EMPTY_STATE: SavedState = Object.freeze({
  version: 2,
  members: [],
  readArticles: [],
  note: "",
});

let memoryFallback: SavedState = EMPTY_STATE;
let storageAvailableCache: boolean | null = null;
let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: SavedState = EMPTY_STATE;

function canUseStorage(): boolean {
  if (typeof window === "undefined") return false;
  if (storageAvailableCache !== null) return storageAvailableCache;
  try {
    const testKey = "__lifeboard_test__";
    window.localStorage.setItem(testKey, "1");
    window.localStorage.removeItem(testKey);
    storageAvailableCache = true;
  } catch {
    storageAvailableCache = false;
  }
  return storageAvailableCache;
}

function normalizeState(raw: unknown): SavedState {
  if (!raw || typeof raw !== "object") return EMPTY_STATE;
  const obj = raw as Record<string, unknown>;
  const members: SavedMemberEntry[] = Array.isArray(obj.members)
    ? obj.members
        .filter(
          (m): m is SavedMemberEntry =>
            Boolean(m) &&
            typeof m === "object" &&
            typeof (m as SavedMemberEntry).id === "string",
        )
        .map((m) => ({
          id: m.id,
          savedAt:
            typeof m.savedAt === "string"
              ? m.savedAt
              : new Date().toISOString(),
        }))
    : [];
  const readArticles = Array.isArray(obj.readArticles)
    ? obj.readArticles.filter((x): x is string => typeof x === "string")
    : [];
  const note = typeof obj.note === "string" ? obj.note : "";
  return { version: 2, members, readArticles, note };
}

function migrateLegacyIfNeeded(): SavedState | null {
  if (!canUseStorage()) return null;
  try {
    const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
    if (!legacyRaw) return null;
    const parsed = JSON.parse(legacyRaw) as {
      seats?: Array<{ author_id?: string; seatedAt?: string }>;
    };
    const seats = Array.isArray(parsed?.seats) ? parsed.seats : [];
    const members: SavedMemberEntry[] = [];
    const seen = new Set<string>();
    for (const s of seats) {
      if (s?.author_id && !seen.has(s.author_id)) {
        seen.add(s.author_id);
        members.push({
          id: s.author_id,
          savedAt: s.seatedAt || new Date().toISOString(),
        });
      }
    }
    const migrated: SavedState = {
      version: 2,
      members,
      readArticles: [],
      note: "",
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return null;
  }
}

export function readSavedState(): SavedState {
  if (typeof window === "undefined") return EMPTY_STATE;
  if (!canUseStorage()) return memoryFallback;
  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const migrated = migrateLegacyIfNeeded();
      if (migrated) {
        raw = window.localStorage.getItem(STORAGE_KEY);
      }
    }
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = EMPTY_STATE;
      return cachedSnapshot;
    }
    cachedSnapshot = normalizeState(JSON.parse(raw));
    return cachedSnapshot;
  } catch {
    return EMPTY_STATE;
  }
}

function writeSavedState(next: SavedState) {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(next);
  if (canUseStorage()) {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedSnapshot = next;
    } catch {
      storageAvailableCache = false;
      memoryFallback = next;
    }
  } else {
    memoryFallback = next;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === STORAGE_KEY) {
      cachedRaw = undefined;
      callback();
    }
  };
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", onStorage);
  };
}

export function isStorageAvailable(): boolean {
  return canUseStorage();
}

export function toggleMemberSaved(id: string): boolean {
  const cur = readSavedState();
  const exists = cur.members.some((m) => m.id === id);
  const members = exists
    ? cur.members.filter((m) => m.id !== id)
    : [{ id, savedAt: new Date().toISOString() }, ...cur.members];
  writeSavedState({ ...cur, members });
  return !exists;
}

export function removeMemberSaved(id: string): {
  removed: SavedMemberEntry | null;
  index: number;
} {
  const cur = readSavedState();
  const index = cur.members.findIndex((m) => m.id === id);
  if (index < 0) return { removed: null, index: -1 };
  const removed = cur.members[index];
  const members = cur.members.filter((m) => m.id !== id);
  writeSavedState({ ...cur, members });
  return { removed, index };
}

export function restoreMemberSaved(entry: SavedMemberEntry, index: number) {
  const cur = readSavedState();
  if (cur.members.some((m) => m.id === entry.id)) return;
  const members = [...cur.members];
  const clamped = Math.max(0, Math.min(index, members.length));
  members.splice(clamped, 0, entry);
  writeSavedState({ ...cur, members });
}

export function clearSavedMembers() {
  const cur = readSavedState();
  writeSavedState({ ...cur, members: [] });
}

export function mergeSavedMemberIds(ids: string[]) {
  const cur = readSavedState();
  const seen = new Set(cur.members.map((m) => m.id));
  const now = new Date().toISOString();
  const added = ids
    .filter((id) => !seen.has(id))
    .map((id) => ({ id, savedAt: now }));
  writeSavedState({ ...cur, members: [...cur.members, ...added] });
}

export function replaceSavedMemberIds(ids: string[]) {
  const cur = readSavedState();
  const now = new Date().toISOString();
  const unique = Array.from(new Set(ids));
  writeSavedState({
    ...cur,
    members: unique.map((id) => ({ id, savedAt: now })),
  });
}

export function toggleArticleRead(articleId: string): boolean {
  const cur = readSavedState();
  const exists = cur.readArticles.includes(articleId);
  const readArticles = exists
    ? cur.readArticles.filter((x) => x !== articleId)
    : [...cur.readArticles, articleId];
  writeSavedState({ ...cur, readArticles });
  return !exists;
}

export function updateSavedNote(note: string) {
  const cur = readSavedState();
  writeSavedState({ ...cur, note });
}

/** 分享链接仅编码委员 id，绝不包含个人笔记和已读记录 */
export function encodeShareHash(ids: string[]): string {
  const clean = Array.from(new Set(ids.filter(Boolean)));
  if (!clean.length) return "";
  return `#v2.${clean.join(",")}`;
}

export function decodeShareHash(hash: string): string[] | null {
  let trimmed = hash.replace(/^#/, "").trim();
  if (!trimmed) return null;
  try {
    trimmed = decodeURIComponent(trimmed);
  } catch {
    // 保留原始字符串继续解析
  }
  if (trimmed.startsWith("v2.")) {
    const ids = trimmed
      .slice(3)
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^[a-z0-9-]+$/i.test(s));
    return ids.length ? Array.from(new Set(ids)) : null;
  }
  // 兼容旧版 v1.<dilemmas>.<ids>
  if (trimmed.startsWith("v1.")) {
    const parts = trimmed.split(".");
    const idsPart = parts[2] || "";
    const ids = idsPart
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^[a-z0-9-]+$/i.test(s));
    return ids.length ? Array.from(new Set(ids)) : null;
  }
  return null;
}

export function useSavedStore(): SavedState {
  return useSyncExternalStore(subscribe, readSavedState, () => EMPTY_STATE);
}
