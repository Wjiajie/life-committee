import type { Metadata } from "next";
import { Suspense } from "react";
import { ArticlesTimelineClient } from "@/components/ArticlesTimelineClient";
import {
  loadArticleTimelineItems,
  loadAuthors,
  loadDilemmaMap,
  loadDilemmas,
  loadTags,
} from "@/lib/data";

const INITIAL_SSR_ARTICLES = 40;

export async function generateMetadata(): Promise<Metadata> {
  const articles = await loadArticleTimelineItems();
  return {
    title: "文章时间线",
    description: `按日期从新到旧浏览人生董事会全部 ${articles.length} 篇高半衰期经典与 AI 时代长文，支持按思维模型、受控标签与决策困境筛选。`,
  };
}

export default async function ArticlesPage() {
  const [articles, { groups }, tags, authors, dilemmaMap] = await Promise.all([
    loadArticleTimelineItems(),
    loadDilemmas(),
    loadTags(),
    loadAuthors(),
    loadDilemmaMap(),
  ]);

  const authorNames = Object.fromEntries(authors.map((a) => [a.id, a.name]));
  const authorAvatars = Object.fromEntries(
    authors.map((a) => [a.id, a.avatar ?? null]),
  );
  const dilemmaNames = Object.fromEntries(
    Object.entries(dilemmaMap).map(([id, d]) => [id, d.name]),
  );

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-5 py-16 text-sm text-text-3">
          正在载入文章时间线……
        </div>
      }
    >
      <ArticlesTimelineClient
        initialArticles={articles.slice(0, INITIAL_SSR_ARTICLES)}
        totalArticleCount={articles.length}
        groups={groups}
        tags={tags}
        authorNames={authorNames}
        authorAvatars={authorAvatars}
        dilemmaNames={dilemmaNames}
      />
    </Suspense>
  );
}
