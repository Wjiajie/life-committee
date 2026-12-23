"use client";

import type {
  ArticleTimelineItem,
  AtlasMemberNode,
  MemberCardItem,
} from "./types";

export type UnifiedMemberIndexItem = MemberCardItem & {
  all_dilemmas: string[];
};

export type MembersIndexBundle = {
  items: UnifiedMemberIndexItem[];
  atlasMembers: AtlasMemberNode[];
  memberCards: MemberCardItem[];
  byId: Record<string, MemberCardItem>;
  atlasById: Record<string, AtlasMemberNode>;
};

let cachedMembersBundle: MembersIndexBundle | null = null;
let pendingMembersPromise: Promise<MembersIndexBundle> | null = null;

let cachedArticlesTimeline: ArticleTimelineItem[] | null = null;
let pendingArticlesPromise: Promise<ArticleTimelineItem[]> | null = null;

function toAtlasNode(item: UnifiedMemberIndexItem): AtlasMemberNode {
  const sig = item.signature_article ?? null;
  return {
    id: item.id,
    catalog_no: item.catalog_no,
    name: item.name,
    name_en: item.name_en,
    role: item.role,
    mark: item.mark,
    avatar: item.avatar ?? null,
    featured: item.featured,
    article_count: item.article_count,
    primary_dilemmas: item.primary_dilemmas,
    all_dilemmas: item.all_dilemmas,
    tags: item.tags,
    lens: item.lens,
    when_to_consult: item.when_to_consult,
    quote_hook: item.quote_hook,
    sig_id: sig?.id ?? null,
    sig_title: sig?.title ?? null,
    sig_url: sig?.url ?? null,
    sig_date: sig?.published_at ?? null,
    sig_status: sig?.date_status ?? "undated",
    sig_minutes: sig?.est_minutes ?? null,
    sig_models: (sig?.mental_models || []).slice(0, 3),
  };
}

function buildMembersBundle(items: UnifiedMemberIndexItem[]): MembersIndexBundle {
  const atlasMembers: AtlasMemberNode[] = new Array(items.length);
  const memberCards: MemberCardItem[] = new Array(items.length);
  const byId: Record<string, MemberCardItem> = {};
  const atlasById: Record<string, AtlasMemberNode> = {};

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const atlas = toAtlasNode(item);
    atlasMembers[i] = atlas;
    memberCards[i] = item;
    byId[item.id] = item;
    atlasById[item.id] = atlas;
  }

  return { items, atlasMembers, memberCards, byId, atlasById };
}

export function getCachedMembersIndex(): MembersIndexBundle | null {
  return cachedMembersBundle;
}

/**
 * 全站共享精简委员索引（~140KB gzip），一次加载后由首页偶遇、思想星图、
 * 委员会图谱、董事会圆桌及底部托盘复用，避免在多个页面的 RSC 载荷中重复序列化。
 */
export function loadMembersIndexClient(): Promise<MembersIndexBundle> {
  if (cachedMembersBundle) return Promise.resolve(cachedMembersBundle);
  if (!pendingMembersPromise) {
    pendingMembersPromise = fetch("/data/client/members-index.json")
      .then((res) => {
        if (!res.ok) throw new Error(`members-index HTTP ${res.status}`);
        return res.json() as Promise<UnifiedMemberIndexItem[]>;
      })
      .then((items) => {
        cachedMembersBundle = buildMembersBundle(items);
        return cachedMembersBundle;
      })
      .catch((err) => {
        pendingMembersPromise = null;
        throw err;
      });
  }
  return pendingMembersPromise;
}

export function getCachedArticlesTimeline(): ArticleTimelineItem[] | null {
  return cachedArticlesTimeline;
}

/**
 * 文章时间线 632 篇精简索引，配合首屏 40 篇 SSR 渐进水合全库筛选能力。
 */
export function loadArticlesTimelineClient(): Promise<ArticleTimelineItem[]> {
  if (cachedArticlesTimeline) return Promise.resolve(cachedArticlesTimeline);
  if (!pendingArticlesPromise) {
    pendingArticlesPromise = fetch("/data/client/articles-timeline.json")
      .then((res) => {
        if (!res.ok) throw new Error(`articles-timeline HTTP ${res.status}`);
        return res.json() as Promise<ArticleTimelineItem[]>;
      })
      .then((items) => {
        cachedArticlesTimeline = items;
        return items;
      })
      .catch((err) => {
        pendingArticlesPromise = null;
        throw err;
      });
  }
  return pendingArticlesPromise;
}
