import type { Metadata } from "next";
import { MembersClient } from "@/components/MembersClient";
import {
  loadAuthors,
  loadDilemmaMap,
  loadDilemmas,
  loadTags,
  toMemberCard,
} from "@/lib/data";

const INITIAL_SSR_COUNT = 48;

export async function generateMetadata(): Promise<Metadata> {
  const authors = await loadAuthors();
  return {
    title: "委员会图谱",
    description: `浏览与筛选人生董事会 ${authors.length} 位思想者及其代表长文。`,
  };
}

export default async function MembersPage() {
  const [authors, { groups }, dilemmaMap, tags] = await Promise.all([
    loadAuthors(),
    loadDilemmas(),
    loadDilemmaMap(),
    loadTags(),
  ]);
  const dilemmaNames = Object.fromEntries(
    Object.entries(dilemmaMap).map(([id, d]) => [id, d.name]),
  );

  // 服务端按默认「精选优先」排序，仅将首屏 48 位卡片（不含 signature_article 长摘要）打入静态 HTML/RSC，其余 334 位由共享客户端索引无缝水合
  const initialAuthors = authors
    .map((a) => {
      const card = toMemberCard(a);
      delete card.signature_article;
      return card;
    })
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        Number(Boolean(b.avatar)) - Number(Boolean(a.avatar)) ||
        b.article_count - a.article_count ||
        a.name.localeCompare(b.name, "zh-Hans"),
    )
    .slice(0, INITIAL_SSR_COUNT);

  return (
    <MembersClient
      initialAuthors={initialAuthors}
      totalAuthorCount={authors.length}
      groups={groups}
      tags={tags}
      dilemmaNames={dilemmaNames}
    />
  );
}
