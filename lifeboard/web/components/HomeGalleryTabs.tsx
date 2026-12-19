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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
            02 / 精选人物卷宗
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            {tab === "featured" ? "先认识这几位思想者" : "一文封神的宝藏委员"}
          </h2>
          <p className="mt-1 text-sm text-ink-2">
            {tab === "featured"
              ? "横跨职场、决策、创业与心智的常驻代表，点击人物志直达原文。"
              : "委员会中 81% 的成员仅凭一篇经典长文入选，每一篇都值得反复重读。"}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="人物卷宗分类"
          className="inline-flex rounded-[2px] border border-rule bg-paper-2 p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "featured"}
            onClick={() => setTab("featured")}
            className={`rounded-[1px] px-3 py-1.5 transition-colors ${
              tab === "featured"
                ? "bg-paper font-medium text-ink"
                : "text-ink-2 hover:text-ink"
            }`}
          >
            精选代表
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "gems"}
            onClick={() => setTab("gems")}
            className={`rounded-[1px] px-3 py-1.5 transition-colors ${
              tab === "gems"
                ? "bg-paper font-medium text-ink"
                : "text-ink-2 hover:text-ink"
            }`}
          >
            一文封神
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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
