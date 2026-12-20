import type { Metadata } from "next";
import { Suspense } from "react";
import { AtlasPageBridge } from "@/components/AtlasPageBridge";
import { AtlasLoadingSkeleton } from "@/components/HomeStarAtlasSection";
import {
  loadArticles,
  loadAuthors,
  loadDilemmas,
  loadTags,
} from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  const [authors, articles] = await Promise.all([
    loadAuthors(),
    loadArticles(),
  ]);
  return {
    title: "思想星图 · 星域与交战区",
    description: `以科幻星图交互浏览全部 ${authors.length} 位思想委员与 ${articles.length} 篇长文：在【星域】追踪 6 大标签域联结，在【交战区】锁定 15 项具体现实困境的破局成员。`,
  };
}

export default async function AtlasPage() {
  const [authors, { groups }, tags] = await Promise.all([
    loadAuthors(),
    loadDilemmas(),
    loadTags(),
  ]);
  const dilemmaTotal = groups.reduce((s, g) => s + g.dilemmas.length, 0);

  return (
    <div className="mx-auto max-w-[1360px] px-4 pb-16 pt-8 sm:px-6">
      <header className="mb-6 border-b border-border pb-4">
        <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
          STAR ATLAS · {authors.length} · {dilemmaTotal} ZONES
        </p>
        <h1 className="font-serif-display mt-1.5 text-3xl font-bold tracking-tight text-text sm:text-4xl">
          思想星图
        </h1>
      </header>

      <Suspense
        fallback={
          <AtlasLoadingSkeleton immersive totalMembers={authors.length} />
        }
      >
        <AtlasPageBridge
          groups={groups}
          tags={tags}
          totalMembers={authors.length}
        />
      </Suspense>
    </div>
  );
}
