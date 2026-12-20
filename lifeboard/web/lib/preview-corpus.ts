"use client";

import type {
  ArticleRow,
  Author,
  Dilemma,
  DilemmaGroup,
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

type CompactCorpusPayload = {
  version: number;
  authors: Author[];
  tags: TagDef[];
  groups: DilemmaGroup[];
  articleOrder?: string[];
  multiAuthorIds?: Record<string, string[]>;
};

let cachedCorpus: PreviewCorpus | null = null;
let pendingPromise: Promise<PreviewCorpus> | null = null;

export function getCachedPreviewCorpus(): PreviewCorpus | null {
  return cachedCorpus;
}

/**
 * 从作者内嵌篇目反建去重且保持严格倒序的文章表，避免重复下载 1.49MB articles.json。
 */
export function reconstructArticlesFromAuthors(
  authors: Author[],
  articleOrder?: string[],
  multiAuthorIds?: Record<string, string[]>,
): { articles: ArticleRow[]; articleById: Record<string, ArticleRow> } {
  const articleById: Record<string, ArticleRow> = {};

  for (const author of authors) {
    for (const art of author.articles || []) {
      const existing = articleById[art.id];
      if (existing) {
        if (!existing.author_ids.includes(author.id)) {
          existing.author_ids.push(author.id);
        }
        continue;
      }
      const dilemmas = art.dilemmas || [];
      const primaryReason =
        dilemmas.find((d) => d.weight === "primary")?.reason ||
        dilemmas[0]?.reason ||
        "";
      articleById[art.id] = {
        id: art.id,
        title: art.title,
        author_ids: [author.id],
        year: art.year,
        published_at: art.published_at,
        date_precision: art.date_precision,
        date_status: art.date_status,
        date_note: art.date_note,
        char_count: art.char_count,
        est_minutes: art.est_minutes,
        topic: null,
        url: art.url,
        summary: art.summary || "",
        help: art.help,
        mental_models: art.mental_models || [],
        decision_scenarios: art.decision_scenarios || [],
        tags: art.tags || [],
        annotation: {
          dilemmas,
          help: art.help,
          summary: art.summary || "",
          mental_models: art.mental_models || [],
          decision_scenarios: art.decision_scenarios || [],
          tags: art.tags || [],
          reason: primaryReason,
        },
      };
    }
  }

  if (multiAuthorIds) {
    for (const [artId, orderedIds] of Object.entries(multiAuthorIds)) {
      const row = articleById[artId];
      if (!row || !Array.isArray(orderedIds) || orderedIds.length === 0) continue;
      const present = new Set(row.author_ids);
      const nextIds = orderedIds.filter((id) => present.has(id));
      for (const id of row.author_ids) {
        if (!nextIds.includes(id)) nextIds.push(id);
      }
      row.author_ids = nextIds;
    }
  }

  const articles: ArticleRow[] = [];
  if (articleOrder && articleOrder.length > 0) {
    const seen = new Set<string>();
    for (const id of articleOrder) {
      const row = articleById[id];
      if (row && !seen.has(id)) {
        seen.add(id);
        articles.push(row);
      }
    }
    for (const row of Object.values(articleById)) {
      if (!seen.has(row.id)) articles.push(row);
    }
  } else {
    articles.push(...Object.values(articleById));
  }

  return { articles, articleById };
}

function hydrateCorpus(
  authors: Author[],
  tags: TagDef[],
  groups: DilemmaGroup[],
  explicitArticles?: ArticleRow[],
  articleOrder?: string[],
  multiAuthorIds?: Record<string, string[]>,
): PreviewCorpus {
  const dilemmas: Record<
    string,
    Dilemma & { groupId: string; groupName: string }
  > = {};
  for (const g of groups) {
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

  let articles: ArticleRow[];
  let articleById: Record<string, ArticleRow>;
  if (explicitArticles) {
    articles = explicitArticles;
    articleById = {};
    for (const art of articles) {
      articleById[art.id] = art;
    }
  } else {
    ({ articles, articleById } = reconstructArticlesFromAuthors(
      authors,
      articleOrder,
      multiAuthorIds,
    ));
  }

  const tagById: Record<string, TagDef> = {};
  for (const t of tags) {
    tagById[t.id] = t;
  }

  return {
    authors,
    articles,
    tags,
    dilemmas,
    authorById,
    articleById,
    tagById,
    authorIdSet,
  };
}

async function fetchLegacyCorpus(): Promise<PreviewCorpus> {
  const [authorsJson, articlesJson, tagsJson, dilemmasJson] = await Promise.all(
    [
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
    ],
  );
  return hydrateCorpus(
    authorsJson.authors || [],
    tagsJson.tags || [],
    dilemmasJson.groups || [],
    articlesJson.articles || [],
  );
}

/**
 * 按需客户端懒加载全量静态档案：
 * 优先请求单文件压缩分包 `/data/client/preview-corpus.json`（免重复传输 articles.json，
 * 较原先 4 文件 3.35MB 缩减约 67%），不可用时自动回退至原始 4 文件接口。
 */
export function loadPreviewCorpus(): Promise<PreviewCorpus> {
  if (cachedCorpus) return Promise.resolve(cachedCorpus);
  if (!pendingPromise) {
    pendingPromise = fetch("/data/client/preview-corpus.json")
      .then((res) => {
        if (!res.ok) throw new Error(`preview-corpus HTTP ${res.status}`);
        return res.json() as Promise<CompactCorpusPayload>;
      })
      .then((payload) =>
        hydrateCorpus(
          payload.authors || [],
          payload.tags || [],
          payload.groups || [],
          undefined,
          payload.articleOrder,
          payload.multiAuthorIds,
        ),
      )
      .catch(() => fetchLegacyCorpus())
      .then((corpus) => {
        cachedCorpus = corpus;
        return corpus;
      })
      .catch((err) => {
        pendingPromise = null;
        throw err;
      });
  }
  return pendingPromise;
}
