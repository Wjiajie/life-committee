import type { Metadata } from "next";
import { MembersClient } from "@/components/MembersClient";
import {
  loadAuthors,
  loadDilemmaMap,
  loadDilemmas,
  toMemberCard,
} from "@/lib/data";

export const metadata: Metadata = {
  title: "委员会全景",
  description: "自由浏览与筛选人生董事会全部 438 位思想者、身份简介与代表长文。",
};

export default async function MembersPage() {
  const [authors, { groups }, dilemmaMap] = await Promise.all([
    loadAuthors(),
    loadDilemmas(),
    loadDilemmaMap(),
  ]);
  const dilemmaNames = Object.fromEntries(
    Object.entries(dilemmaMap).map(([id, d]) => [id, d.name]),
  );

  return (
    <MembersClient
      authors={authors.map(toMemberCard)}
      groups={groups}
      dilemmaNames={dilemmaNames}
    />
  );
}
