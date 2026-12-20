"use client";

import type {
  ArticleRow,
  Author,
  Dilemma,
  DilemmasData,
  TagDef,
} from "./types";

export type PreviewCorpus = {
  authors: Author[];
  articles: ArticleRow[];
  tags: TagDef[];
  dilemmas: Record<string, Dilemma & { groupId: string; groupName: string }>;
  authorById: Record<string, Author>;
  articleById: Record<string, ArticleRow>;
  tagById: Record<string, TagDef>;
  authorIdSet: Set<string>;
};

let cachedCorpus: PreviewCorpus | null = null;
let pendingPromise: Promise<PreviewCorpus> | null = null;

export function getCachedPreviewCorpus(): PreviewCorpus | null {
  return cachedCorpus;
}

/**
 * 按需客户端懒加载全量静态档案（382 委员 × 589 文章 × 30 标签 × 15 困境），
 * 仅请求一次并常驻内存，既支撑全站 2 层递归预览，又为圆桌辩论 Prompt 提供完整多篇文章依据，
 * 且零膨胀 407+ 静态 HTML 页面体积。
 */
export function loadPreviewCorpus(): Promise<PreviewCorpus> {
  if (cachedCorpus) return Promise.resolve(cachedCorpus);
  if (!pendingPromise) {
    pendingPromise = Promise.all([
      fetch("/data/authors.json").then((r) => {
        if (!r.ok) throw new Error(`authors HTTP ${r.status}`);
        return r.json() as Promise<{ authors: Author[] }>;
      }),
      fetch("/data/articles.json").then((r) => {
        if (!r.ok) throw new Error(`articles HTTP ${r.status}`);
        return r.json() as Promise<{ articles: ArticleRow[] }>;
      }),
      fetch("/data/tags.json").then((r) => {
        if (!r.ok) throw new Error(`tags HTTP ${r.status}`);
        return r.json() as Promise<{ tags: TagDef[] }>;
      }),
      fetch("/data/dilemmas.json").then((r) => {
        if (!r.ok) throw new Error(`dilemmas HTTP ${r.status}`);
        return r.json() as Promise<DilemmasData>;
      }),
    ])
      .then(([authorsJson, articlesJson, tagsJson, dilemmasJson]) => {
        const authors = authorsJson.authors || [];
        const articles = articlesJson.articles || [];
        const tags = tagsJson.tags || [];
        const dilemmas: Record<
          string,
          Dilemma & { groupId: string; groupName: string }
        > = {};
        for (const g of dilemmasJson.groups || []) {
          for (const d of g.dilemmas) {
            dilemmas[d.id] = { ...d, groupId: g.id, groupName: g.name };
          }
        }
        const authorById: Record<string, Author> = {};
        const authorIdSet = new Set<string>();
        for (const a of authors) {
          authorById[a.id] = a;
          authorIdSet.add(a.id);
        }
        const articleById: Record<string, ArticleRow> = {};
        for (const art of articles) {
          articleById[art.id] = art;
        }
        const tagById: Record<string, TagDef> = {};
        for (const t of tags) {
          tagById[t.id] = t;
        }
        cachedCorpus = {
          authors,
          articles,
          tags,
          dilemmas,
          authorById,
          articleById,
          tagById,
          authorIdSet,
        };
        return cachedCorpus;
      })
      .catch((err) => {
        pendingPromise = null;
        throw err;
      });
  }
  return pendingPromise;
}
