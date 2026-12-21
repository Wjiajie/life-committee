"use client";

import Link from "next/link";
import { useState } from "react";
import { IconArrowRight, IconAtlas, IconDilemmaGroup } from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { SmartLink } from "@/components/SmartLink";
import type { HomeDilemmaGroupShowcase } from "@/lib/home-showcase";

type Props = {
  groups: HomeDilemmaGroupShowcase[];
};

function runTransition(update: () => void) {
  if (
    typeof document !== "undefined" &&
    "startViewTransition" in document &&
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: no-preference)").matches
  ) {
    document.startViewTransition(update);
  } else {
    update();
  }
}

export function HomeDilemmasShowcase({ groups }: Props) {
  const [activeGroupId, setActiveGroupId] = useState(groups[0]?.id ?? "");
  const activeGroup =
    groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null;

  if (!activeGroup) return null;
  const totalDilemmas = groups.reduce((sum, g) => sum + g.dilemmas.length, 0);

  return (
    <section
      id="dilemmas"
      className="reveal-on-scroll border-b border-border py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
              CONTESTED ZONES · 交战区困境馆
            </p>
            <h2 className="font-serif-display mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
              {totalDilemmas} 座交战区专题馆
            </h2>
          </div>
          <Link
            href="/dilemmas/"
            className="inline-flex items-center gap-1 text-xs font-medium text-accent no-underline hover:underline underline-offset-4"
          >
            <span>查看全部 {totalDilemmas} 座困境馆</span>
            <IconArrowRight size={13} />
          </Link>
        </div>

        {/* 4 大组切换胶囊 */}
        <div
          role="tablist"
          aria-label="交战区困境大类"
          className="mt-6 flex flex-wrap gap-2"
        >
          {groups.map((group) => {
            const isSelected = group.id === activeGroup.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  if (group.id === activeGroupId) return;
                  runTransition(() => setActiveGroupId(group.id));
                }}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? "border-accent bg-accent text-accent-fg"
                    : "border-border bg-surface text-text-2 hover:border-control hover:text-text"
                }`}
              >
                <IconDilemmaGroup
                  groupId={group.id}
                  size={14}
                  className={isSelected ? "text-accent-fg" : "text-accent"}
                />
                <span>{group.name}</span>
                <span
                  className={`font-mono-num text-[10.5px] ${
                    isSelected ? "text-accent-fg/80" : "text-text-3"
                  }`}
                >
                  {group.dilemmas.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* 非对称 Bento 布局：首张主卡跨 2 列，其余紧凑排列 */}
        <div
          key={activeGroup.id}
          role="tabpanel"
          className="spring-swap mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4"
        >
          {activeGroup.dilemmas.map((d, idx) => {
            const isHeroCard = idx === 0;
            return (
              <article
                key={d.id}
                className={`group flex flex-col justify-between rounded-[6px] border border-border bg-surface transition-colors hover:border-accent ${
                  isHeroCard
                    ? "p-6 md:col-span-2 lg:col-span-2"
                    : "p-5"
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3
                      className={`font-serif-display font-bold text-text transition-colors group-hover:text-accent ${
                        isHeroCard ? "text-2xl" : "text-lg"
                      }`}
                    >
                      {d.name}
                    </h3>
                    <span className="font-mono-num shrink-0 rounded-[2px] bg-surface-2 px-2 py-0.5 text-[11px] text-text-3">
                      {d.count} 位委员
                    </span>
                  </div>
                  <p
                    className={`mt-2.5 leading-relaxed text-text-2 ${
                      isHeroCard ? "text-sm" : "text-xs"
                    }`}
                  >
                    {d.example}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-3.5">
                  <div className="flex -space-x-2">
                    {d.samples.slice(0, isHeroCard ? 4 : 3).map((s) => (
                      <Mark
                        key={s.id}
                        mark={s.mark}
                        avatar={s.avatar}
                        variant="circle"
                        size={isHeroCard ? 32 : 26}
                        className="ring-2 ring-surface"
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <SmartLink
                      href={`/atlas/?zone=${encodeURIComponent(d.id)}`}
                      className="inline-flex items-center gap-1 text-text-3 no-underline hover:text-accent"
                    >
                      <IconAtlas size={12} />
                      <span>星图点亮</span>
                    </SmartLink>
                    <SmartLink
                      href={`/dilemmas/${d.id}/`}
                      className="inline-flex items-center gap-1 font-medium text-accent no-underline hover:underline underline-offset-4"
                    >
                      <span>进入专题</span>
                      <IconArrowRight size={12} />
                    </SmartLink>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
