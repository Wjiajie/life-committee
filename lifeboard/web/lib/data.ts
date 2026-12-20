import { readFile } from "fs/promises";
import path from "path";
import type {
  ArticleRow,
  ArticleTimelineItem,
  AtlasMemberNode,
  Author,
  DateStatus,
  Dilemma,
  DilemmasData,
  MemberCardItem,
  MemberMiniCard,
  TagDef,
} from "./types";

const dataDir = path.join(process.cwd(), "public", "data");

let dilemmasPromise: Promise<DilemmasData> | null = null;
let tagsPromise: Promise<TagDef[]> | null = null;
let authorsPromise: Promise<Author[]> | null = null;
let articlesPromise: Promise<ArticleRow[]> | null = null;

async function readJson<T>(name: string): Promise<T> {
  const raw = await readFile(path.join(dataDir, name), "utf-8");
  return JSON.parse(raw) as T;
}

export function loadDilemmas(): Promise<DilemmasData> {
  if (!dilemmasPromise) {
    dilemmasPromise = readJson<DilemmasData>("dilemmas.json");
  }
  return dilemmasPromise;
}

export function loadTags(): Promise<TagDef[]> {
  if (!tagsPromise) {
    tagsPromise = readJson<{ tags: TagDef[] }>("tags.json").then((d) => d.tags);
  }
  return tagsPromise;
}

export function loadAuthors(): Promise<Author[]> {
  if (!authorsPromise) {
    authorsPromise = readJson<{ authors: Author[] }>("authors.json").then(
      (d) => d.authors,
    );
  }
  return authorsPromise;
}

export function loadArticles(): Promise<ArticleRow[]> {
  if (!articlesPromise) {
    articlesPromise = readJson<{ articles: ArticleRow[] }>("articles.json").then(
      (d) => d.articles,
    );
  }
  return articlesPromise;
}

export async function getAuthor(id: string): Promise<Author | undefined> {
  const authors = await loadAuthors();
  return authors.find((a) => a.id === id);
}

export async function loadDilemmaMap(): Promise<
  Record<string, Dilemma & { groupId: string; groupName: string }>
> {
  const { groups } = await loadDilemmas();
  const out: Record<string, Dilemma & { groupId: string; groupName: string }> =
    {};
  for (const g of groups) {
    for (const d of g.dilemmas) {
      out[d.id] = { ...d, groupId: g.id, groupName: g.name };
    }
  }
  return out;
}

export async function loadTagMap(): Promise<Record<string, TagDef>> {
  const tags = await loadTags();
  return Object.fromEntries(tags.map((t) => [t.id, t]));
}

export function toMemberMiniCard(a: Author): MemberMiniCard {
  return {
    id: a.id,
    catalog_no: a.catalog_no,
    name: a.name,
    name_en: a.name_en,
    kind: a.kind,
    article_count: a.article_count,
    avatar: a.avatar ?? null,
    mark: a.mark,
    role: a.role,
    quote_hook: a.quote_hook,
    primary_dilemmas: a.primary_dilemmas,
  };
}

export function toMemberCard(a: Author): MemberCardItem {
  const sig =
    a.articles.find((x) => x.id === a.signature_article_id) ??
    a.articles[0] ??
    null;

  const tagSet = new Set<string>();
  let latestPublishedAt: string | null = null;
  for (const art of a.articles) {
    for (const tid of art.tags || []) tagSet.add(tid);
    if (!latestPublishedAt && art.published_at && art.date_status !== "undated") {
      latestPublishedAt = art.published_at;
    }
  }

  return {
    id: a.id,
    catalog_no: a.catalog_no,
    name: a.name,
    name_en: a.name_en,
    kind: a.kind,
    article_count: a.article_count,
    avatar: a.avatar ?? null,
    mark: a.mark,
    role: a.role,
    lens: a.lens,
    when_to_consult: a.when_to_consult,
    quote_hook: a.quote_hook,
    primary_dilemmas: a.primary_dilemmas,
    tags: Array.from(tagSet),
    latest_published_at: latestPublishedAt,
    featured: a.featured,
    has_primary_site: Boolean(a.primary_site),
    signature_article: sig
      ? {
          id: sig.id,
          title: sig.title,
          url: sig.url,
          published_at: sig.published_at,
          date_status: sig.date_status,
          char_count: sig.char_count,
          est_minutes: sig.est_minutes,
          mental_models: sig.mental_models || [],
          summary: sig.summary,
        }
      : null,
  };
}

export async function loadArticleTimelineItems(): Promise<ArticleTimelineItem[]> {
  const [articles, authors] = await Promise.all([loadArticles(), loadAuthors()]);
  const signatureIds = new Set(
    authors.map((a) => a.signature_article_id).filter(Boolean) as string[],
  );

  return articles.map((art) => {
    const models = art.mental_models?.length
      ? art.mental_models
      : art.annotation?.mental_models || [];
    const scenarios = art.decision_scenarios?.length
      ? art.decision_scenarios
      : art.annotation?.decision_scenarios || [];
    const tags = art.tags?.length ? art.tags : art.annotation?.tags || [];
    const dilemmaIds = (art.annotation?.dilemmas || []).map((d) => d.id);

    return {
      id: art.id,
      title: art.title,
      author_ids: art.author_ids,
      published_at: art.published_at,
      date_status: art.date_status,
      date_note: art.date_note,
      est_minutes: art.est_minutes,
      char_count: art.char_count,
      url: art.url,
      summary: art.summary,
      help: art.help,
      mental_models: models,
      decision_scenarios: scenarios,
      tags,
      dilemma_ids: dilemmaIds,
      is_signature: signatureIds.has(art.id),
    };
  });
}

export function toAtlasMemberNode(a: Author): AtlasMemberNode {
  const sig =
    a.articles.find((x) => x.id === a.signature_article_id) ??
    a.articles[0] ??
    null;

  const tagSet = new Set<string>();
  const allDilemmaSet = new Set<string>(a.primary_dilemmas);
  for (const art of a.articles) {
    for (const tid of art.tags || []) tagSet.add(tid);
    for (const d of art.dilemmas || []) allDilemmaSet.add(d.id);
  }

  return {
    id: a.id,
    catalog_no: a.catalog_no,
    name: a.name,
    name_en: a.name_en,
    role: a.role,
    mark: a.mark,
    avatar: a.avatar ?? null,
    featured: a.featured,
    article_count: a.article_count,
    primary_dilemmas: a.primary_dilemmas,
    all_dilemmas: Array.from(allDilemmaSet),
    tags: Array.from(tagSet),
    lens: a.lens,
    when_to_consult: a.when_to_consult,
    quote_hook: a.quote_hook,
    sig_id: sig?.id ?? null,
    sig_title: sig?.title ?? null,
    sig_url: sig?.url ?? null,
    sig_date: sig?.published_at ?? null,
    sig_status: sig?.date_status ?? "undated",
    sig_minutes: sig?.est_minutes ?? null,
    sig_models: (sig?.mental_models || []).slice(0, 3),
  };
}

export async function loadAtlasMembers(): Promise<AtlasMemberNode[]> {
  const authors = await loadAuthors();
  return authors.map(toAtlasMemberNode);
}

export type DilemmaMemberEntry = {
  author: MemberCardItem;
  reason: string;
  articleId: string | null;
  articleTitle: string;
  articleUrl: string | null;
  publishedAt: string | null;
  dateStatus: DateStatus;
  estMinutes: number | null;
  charCount: number | null;
  help: string | null;
  mentalModels: string[];
  decisionScenarios: string[];
  tags: string[];
};

export async function loadDilemmaMembers(dilemmaId: string): Promise<{
  primary: DilemmaMemberEntry[];
  secondary: DilemmaMemberEntry[];
  topMentalModels: Array<{ model: string; count: number }>;
}> {
  const authors = await loadAuthors();
  const primary: DilemmaMemberEntry[] = [];
  const secondary: DilemmaMemberEntry[] = [];
  const modelCounts = new Map<string, number>();

  for (const a of authors) {
    let bestPrimary: Omit<DilemmaMemberEntry, "author"> | null = null;
    let bestSecondary: Omit<DilemmaMemberEntry, "author"> | null = null;

    for (const art of a.articles) {
      const matched = art.dilemmas.find((d) => d.id === dilemmaId);
      if (!matched) continue;

      for (const m of art.mental_models || []) {
        modelCounts.set(m, (modelCounts.get(m) ?? 0) + 1);
      }

      const payload: Omit<DilemmaMemberEntry, "author"> = {
        reason: matched.reason || art.summary,
        articleId: art.id,
        articleTitle: art.title,
        articleUrl: art.url,
        publishedAt: art.published_at,
        dateStatus: art.date_status,
        estMinutes: art.est_minutes,
        charCount: art.char_count,
        help: art.help,
        mentalModels: art.mental_models || [],
        decisionScenarios: art.decision_scenarios || [],
        tags: art.tags || [],
      };

      if (matched.weight === "primary" && !bestPrimary) {
        bestPrimary = payload;
      } else if (matched.weight !== "primary" && !bestSecondary) {
        bestSecondary = payload;
      }
    }

    if (bestPrimary) {
      primary.push({ author: toMemberCard(a), ...bestPrimary });
    } else if (bestSecondary || a.primary_dilemmas.includes(dilemmaId)) {
      const fallbackArt = a.articles[0];
      secondary.push({
        author: toMemberCard(a),
        reason: bestSecondary?.reason || a.when_to_consult,
        articleId: bestSecondary?.articleId ?? fallbackArt?.id ?? null,
        articleTitle: bestSecondary?.articleTitle || fallbackArt?.title || "",
        articleUrl: bestSecondary?.articleUrl ?? fallbackArt?.url ?? null,
        publishedAt: bestSecondary?.publishedAt ?? fallbackArt?.published_at ?? null,
        dateStatus: bestSecondary?.dateStatus ?? fallbackArt?.date_status ?? "undated",
        estMinutes: bestSecondary?.estMinutes ?? fallbackArt?.est_minutes ?? null,
        charCount: bestSecondary?.charCount ?? fallbackArt?.char_count ?? null,
        help: bestSecondary?.help ?? fallbackArt?.help ?? null,
        mentalModels: bestSecondary?.mentalModels ?? fallbackArt?.mental_models ?? [],
        decisionScenarios:
          bestSecondary?.decisionScenarios ?? fallbackArt?.decision_scenarios ?? [],
        tags: bestSecondary?.tags ?? fallbackArt?.tags ?? [],
      });
    }
  }

  const sortFn = (x: DilemmaMemberEntry, y: DilemmaMemberEntry) =>
    Number(y.author.featured) - Number(x.author.featured) ||
    Number(Boolean(y.author.avatar)) - Number(Boolean(x.author.avatar)) ||
    y.author.article_count - x.author.article_count ||
    x.author.name.localeCompare(y.author.name, "zh-Hans");

  primary.sort(sortFn);
  secondary.sort(sortFn);

  const topMentalModels = Array.from(modelCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hans"))
    .slice(0, 10)
    .map(([model, count]) => ({ model, count }));

  return { primary, secondary, topMentalModels };
}
