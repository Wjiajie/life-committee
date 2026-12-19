import { readFile } from "fs/promises";
import path from "path";
import type {
  ArticleRow,
  Author,
  Dilemma,
  DilemmaGroup,
  MemberCardItem,
} from "./types";

const dataDir = path.join(process.cwd(), "public", "data");

let dilemmasPromise: Promise<{ groups: DilemmaGroup[] }> | null = null;
let authorsPromise: Promise<Author[]> | null = null;
let articlesPromise: Promise<ArticleRow[]> | null = null;

async function readJson<T>(name: string): Promise<T> {
  const raw = await readFile(path.join(dataDir, name), "utf-8");
  return JSON.parse(raw) as T;
}

export function loadDilemmas(): Promise<{ groups: DilemmaGroup[] }> {
  if (!dilemmasPromise) {
    dilemmasPromise = readJson<{ groups: DilemmaGroup[] }>("dilemmas.json");
  }
  return dilemmasPromise;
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

export function toMemberCard(a: Author): MemberCardItem {
  const sig =
    a.articles.find((x) => x.id === a.signature_article_id) ??
    a.articles[0] ??
    null;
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
    featured: a.featured,
    has_primary_site: Boolean(a.primary_site),
    signature_article: sig
      ? {
          id: sig.id,
          title: sig.title,
          url: sig.url,
          char_count: sig.char_count,
          summary: sig.summary,
        }
      : null,
  };
}

export async function loadDilemmaMembers(dilemmaId: string): Promise<{
  primary: Array<{ author: MemberCardItem; reason: string; articleTitle: string; articleUrl: string | null; charCount: number | null; help: string | null }>;
  secondary: Array<{ author: MemberCardItem; reason: string; articleTitle: string; articleUrl: string | null; charCount: number | null; help: string | null }>;
}> {
  const authors = await loadAuthors();
  const primary: Array<{ author: MemberCardItem; reason: string; articleTitle: string; articleUrl: string | null; charCount: number | null; help: string | null }> = [];
  const secondary: Array<{ author: MemberCardItem; reason: string; articleTitle: string; articleUrl: string | null; charCount: number | null; help: string | null }> = [];

  for (const a of authors) {
    let bestPrimary: { reason: string; title: string; url: string | null; cc: number | null; help: string | null } | null = null;
    let bestSecondary: { reason: string; title: string; url: string | null; cc: number | null; help: string | null } | null = null;

    for (const art of a.articles) {
      for (const d of art.dilemmas) {
        if (d.id !== dilemmaId) continue;
        if (d.weight === "primary" && !bestPrimary) {
          bestPrimary = {
            reason: d.reason || art.summary,
            title: art.title,
            url: art.url,
            cc: art.char_count,
            help: art.help,
          };
        } else if (d.weight !== "primary" && !bestSecondary) {
          bestSecondary = {
            reason: d.reason || art.summary,
            title: art.title,
            url: art.url,
            cc: art.char_count,
            help: art.help,
          };
        }
      }
    }

    if (bestPrimary) {
      primary.push({
        author: toMemberCard(a),
        reason: bestPrimary.reason,
        articleTitle: bestPrimary.title,
        articleUrl: bestPrimary.url,
        charCount: bestPrimary.cc,
        help: bestPrimary.help,
      });
    } else if (bestSecondary || a.primary_dilemmas.includes(dilemmaId)) {
      const fallbackArt = a.articles[0];
      secondary.push({
        author: toMemberCard(a),
        reason: bestSecondary?.reason || a.when_to_consult,
        articleTitle: bestSecondary?.title || fallbackArt?.title || "",
        articleUrl: bestSecondary?.url ?? fallbackArt?.url ?? null,
        charCount: bestSecondary?.cc ?? fallbackArt?.char_count ?? null,
        help: bestSecondary?.help ?? fallbackArt?.help ?? null,
      });
    }
  }

  const sortFn = (
    x: { author: MemberCardItem },
    y: { author: MemberCardItem },
  ) =>
    Number(y.author.featured) - Number(x.author.featured) ||
    Number(Boolean(y.author.avatar)) - Number(Boolean(x.author.avatar)) ||
    y.author.article_count - x.author.article_count ||
    x.author.name.localeCompare(y.author.name, "zh-Hans");

  primary.sort(sortFn);
  secondary.sort(sortFn);
  return { primary, secondary };
}
