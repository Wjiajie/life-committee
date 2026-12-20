"use client";

import { useMemo } from "react";
import { toLegacySavedState } from "./cache-core";
import {
  applySharedRoundtableIds,
  canUseBrowserStorage,
  clearAllSavedMembers,
  LEGACY_V2_KEY,
  readUserCache,
  removeSavedMemberEntry,
  restoreSavedMemberEntry,
  toggleReadArticleCached,
  toggleSavedMemberEntry,
  updateNoteCached,
  useUserCache,
} from "./user-cache";
import type { SavedMemberEntry, SavedState } from "./types";

export const STORAGE_KEY = LEGACY_V2_KEY;

export function readSavedState(): SavedState {
  return toLegacySavedState(readUserCache());
}

export function isStorageAvailable(): boolean {
  return canUseBrowserStorage();
}

export function toggleMemberSaved(id: string): boolean {
  return toggleSavedMemberEntry(id);
}

export function removeMemberSaved(id: string): {
  removed: SavedMemberEntry | null;
  index: number;
} {
  return removeSavedMemberEntry(id);
}

export function restoreMemberSaved(entry: SavedMemberEntry, index: number) {
  restoreSavedMemberEntry(entry, index);
}

export function clearSavedMembers() {
  clearAllSavedMembers();
}

export function mergeSavedMemberIds(ids: string[]) {
  applySharedRoundtableIds(ids, "merge");
}

export function replaceSavedMemberIds(ids: string[]) {
  applySharedRoundtableIds(ids, "replace");
}

export function toggleArticleRead(articleId: string): boolean {
  return toggleReadArticleCached(articleId);
}

export function updateSavedNote(note: string) {
  updateNoteCached(note);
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
  const cache = useUserCache();
  return useMemo(() => toLegacySavedState(cache), [cache]);
}
