"use client";

import { useState } from "react";
import { MemberCard } from "@/components/MemberCard";
import type { MemberCardItem } from "@/lib/types";

type Props = {
  featured: MemberCardItem[];
  oneEssayGems: MemberCardItem[];
  dilemmaNames: Record<string, string>;
};

export function HomeGalleryTabs({
  featured,
  oneEssayGems,
  dilemmaNames,
}: Props) {
  const [tab, setTab] = useState<"featured" | "gems">("featured");
  const items = tab === "featured" ? featured : oneEssayGems;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <p className="font-mono-num text-[11px] tracking-[0.14em] text-text-3">
            02 / SELECTED THINKERS
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
            {tab === "featured" ? "精选人物卷宗" : "一文封神的宝藏委员"}
          </h2>
          <p className="mt-1 text-sm text-text-2">
            {tab === "featured"
              ? "横跨职场、决策、创业与心智的代表思想者，点击直达原文。"
              : "委员会中约八成成员仅凭一篇长文入选，篇篇值得反复重读。"}
          </p>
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
