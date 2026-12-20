"use client";

export type SearchDilemma = {
  id: string;
  name: string;
  example: string;
  group: string;
};

export type SearchTag = {
  id: string;
  name: string;
  category: string;
  dilemma_ids: string[];
  n: number;
};

export type SearchMember = {
  id: string;
  no: number;
  name: string;
  name_en: string;
  role: string;
  lens: string[];
  dilemmas: string[];
  tags?: string[];
  n: number;
};

export type SearchArticle = {
  id: string;
  title: string;
  url: string | null;
  published_at: string | null;
  date_status: string;
  est_minutes: number | null;
  author_ids: string[];
  tags: string[];
  mental_models: string[];
  dilemmas: string[];
};

export type SearchIndex = {
  dilemmas: SearchDilemma[];
  tags?: SearchTag[];
  members: SearchMember[];
  articles?: SearchArticle[];
};

let cachedIndex: SearchIndex | null = null;
let pendingFetch: Promise<SearchIndex> | null = null;

export function getCachedSearchIndex(): SearchIndex | null {
  return cachedIndex;
}

/**
 * 共享检索索引加载器：允许 GlobalOverlays 在按需拉取 CommandSearch JS 分包的同时
 * 并行预热 `/data/search-index.json`，消除首次 ⌘K 时的串行瀑布延迟。
 */
export function loadSearchIndex(): Promise<SearchIndex> {
  if (cachedIndex) return Promise.resolve(cachedIndex);
  if (!pendingFetch) {
    pendingFetch = fetch("/data/search-index.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<SearchIndex>;
      })
      .then((data) => {
        cachedIndex = data;
        return data;
      })
      .catch((err) => {
        pendingFetch = null;
        throw err;
      });
  }
  return pendingFetch;
}
