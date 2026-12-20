import type { Metadata } from "next";
import { BoardClient } from "@/components/BoardClient";
import { loadAuthors, loadDilemmaMap, toMemberCard } from "@/lib/data";

export const metadata: Metadata = {
  title: "董事会圆桌",
  description: "召集最多 7 位思想委员入席圆桌，生成动态阵营辩论 Prompt。",
};

export default async function BoardPage() {
  const [authors, dilemmaMap] = await Promise.all([
    loadAuthors(),
    loadDilemmaMap(),
  ]);
  const authorsById = Object.fromEntries(
    authors.map((a) => [a.id, toMemberCard(a)]),
  );
  const dilemmaNames = Object.fromEntries(
    Object.entries(dilemmaMap).map(([id, d]) => [id, d.name]),
  );

  return <BoardClient authorsById={authorsById} dilemmaNames={dilemmaNames} />;
}
