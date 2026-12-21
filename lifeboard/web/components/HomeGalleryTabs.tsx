"use client";

import { useState } from "react";
import { MemberCard } from "@/components/MemberCard";
import type { MemberMiniCard } from "@/lib/types";

type Props = {
  featured: MemberMiniCard[];
  oneEssayGems: MemberMiniCard[];
  dilemmaNames: Record<string, string>;
  oneEssayCount: number;
  totalAuthors: number;
};

export function HomeGalleryTabs({
  featured,
  oneEssayGems,
  dilemmaNames,
  oneEssayCount,
  totalAuthors,
}: Props) {
  const [tab, setTab] = useState<"featured" | "gems">("featured");
  const items = tab === "featured" ? featured : oneEssayGems;
  const pct = totalAuthors > 0 ? Math.round((oneEssayCount / totalAuthors) * 100) : 0;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
            SELECTED THINKERS · 人物卷宗
          </p>
          <h2 className="font-serif-display mt-1 inline-flex items-baseline gap-2.5 text-2xl font-bold tracking-tight text-text sm:text-3xl">
            <span>{tab === "featured" ? "精选人物" : "一文封神"}</span>
            <span className="font-mono-num rounded-[2px] bg-surface-2 px-2 py-0.5 text-xs font-normal text-text-3">
              {tab === "featured" ? featured.length : `${oneEssayCount} · ${pct}%`}
            </span>
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="人物卷宗分类"
          className="inline-flex rounded-[3px] border border-border bg-surface-2 p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "featured"}
            onClick={() => setTab("featured")}
            className={`min-h-8 rounded-[2px] px-3 transition-colors ${
              tab === "featured"
                ? "bg-surface font-medium text-text"
                : "text-text-2 hover:text-text"
            }`}
          >
            精选代表
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "gems"}
            onClick={() => setTab("gems")}
            className={`min-h-8 rounded-[2px] px-3 transition-colors ${
              tab === "gems"
                ? "bg-surface font-medium text-text"
                : "text-text-2 hover:text-text"
            }`}
          >
            一文封神
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((member) => (
          <MemberCard
            key={member.id}
            member={member}
            dilemmaNames={dilemmaNames}
            badge={tab === "gems" ? "一文入选" : undefined}
          />
        ))}
      </div>
    </div>
  );
}
