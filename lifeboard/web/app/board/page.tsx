import type { Metadata } from "next";
import { BoardClient } from "@/components/BoardClient";
import { loadAuthors, loadDilemmaMap, toMemberCard } from "@/lib/data";

export const metadata: Metadata = {
  title: "我的收藏",
  description: "仅保存在当前浏览器本地的个人委员收藏夹与阅读进度。",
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
