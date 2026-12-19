import type { Metadata } from "next";
import { MembersClient } from "@/components/MembersClient";
import {
  loadAuthors,
  loadDilemmaMap,
  loadDilemmas,
  loadTags,
  toMemberCard,
} from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  const authors = await loadAuthors();
  return {
    title: "委员会全景",
    description: `自由浏览与筛选人生董事会全部 ${authors.length} 位思想者、思维透镜与代表长文。`,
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

  return (
    <MembersClient
      authors={authors.map(toMemberCard)}
      groups={groups}
      tags={tags}
      dilemmaNames={dilemmaNames}
    />
  );
}
