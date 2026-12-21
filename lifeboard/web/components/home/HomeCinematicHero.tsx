"use client";

import Link from "next/link";
import { useState } from "react";
import {
  IconArrowRight,
  IconAtlas,
  IconRoundtable,
  IconZone,
} from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { SmartLink } from "@/components/SmartLink";
import type {
  HomeScenarioPreset,
  HomeShowcaseData,
  ShowcaseMemberChip,
} from "@/lib/home-showcase";
import {
  addRoundtableSeatsBatch,
  openRoundtableTray,
  updateDebateTopic,
} from "@/lib/user-cache";

type Props = {
  scenarios: HomeScenarioPreset[];
  backdropMembers: ShowcaseMemberChip[];
  stats: HomeShowcaseData["stats"];
};

const BACKDROP_SLOTS = [
  "left-[2%] top-[8%] h-14 w-14 sm:h-16 sm:w-16",
  "left-[9%] top-[34%] h-12 w-12 sm:h-14 sm:w-14",
  "left-[3%] top-[62%] h-16 w-16 sm:h-[72px] sm:w-[72px]",
  "left-[14%] top-[82%] hidden h-12 w-12 md:block",
  "left-[19%] top-[14%] hidden h-11 w-11 lg:block",
  "right-[2%] top-[10%] h-16 w-16 sm:h-[72px] sm:w-[72px]",
  "right-[10%] top-[36%] h-12 w-12 sm:h-14 sm:w-14",
  "right-[4%] top-[64%] h-14 w-14 sm:h-16 sm:w-16",
  "right-[15%] top-[80%] hidden h-12 w-12 md:block",
  "right-[20%] top-[16%] hidden h-11 w-11 lg:block",
] as const;

function runViewTransition(update: () => void) {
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

export function HomeCinematicHero({
  scenarios,
  backdropMembers,
  stats,
}: Props) {
  const [activeId, setActiveId] = useState(scenarios[0]?.id ?? "");
  const active =
    scenarios.find((s) => s.id === activeId) ?? scenarios[0] ?? null;

  function selectScenario(nextId: string) {
    if (nextId === activeId) return;
    runViewTransition(() => setActiveId(nextId));
  }

  function handleConvene() {
    if (!active) return;
    updateDebateTopic(active.topic);
    addRoundtableSeatsBatch(
      active.seats.map((s) => s.id),
      active.label,
    );
    openRoundtableTray();
  }

  const featuredVoice = active?.campA.member ?? active?.seats[0] ?? null;

  return (
    <section className="relative overflow-hidden border-b border-border">
      {/* 极克制背景肖像星幕（随滚动微视差上移淡出，不干扰中央文案对比度） */}
      <div
        aria-hidden="true"
        className="hero-parallax-backdrop pointer-events-none absolute inset-0 overflow-hidden"
      >
        {backdropMembers.slice(0, BACKDROP_SLOTS.length).map((m, idx) => (
          <div
            key={m.id}
            className={`absolute overflow-hidden rounded-full border border-border/50 opacity-[0.14] dark:opacity-[0.18] ${BACKDROP_SLOTS[idx]}`}
          >
            <Mark
              mark={m.mark}
              avatar={m.avatar}
              variant="circle"
              size={72}
              className="!h-full !w-full !border-0"
            />
          </div>
        ))}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 64% 68% at 50% 42%, var(--bg) 38%, color-mix(in oklab, var(--bg) 72%, transparent) 72%, transparent 100%)",
          }}
        />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 pb-12 pt-10 sm:pb-14 sm:pt-14 lg:pb-16 lg:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <p className="font-mono-num inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-border bg-surface/90 px-3.5 py-1 text-[10.5px] tracking-[0.12em] text-accent sm:text-[11px] sm:tracking-[0.14em]">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            <span className="hidden sm:inline">LIFE COMMITTEE ·</span>
            <span>
              {stats.authorCount} THINKERS · {stats.articleCount} ESSAYS · {stats.dilemmaCount} ZONES
            </span>
          </p>

          <h1 className="hero-title mt-6 font-bold text-text">
            在思想星海中校准坐标，
            <br />
            召集你的 7 席<span className="whitespace-nowrap">人生董事会。</span>
          </h1>

          <p className="prose-copy mx-auto mt-5 text-[1rem] text-text-2">
            精选跨越时代与 AI 浪潮的深度长文，在思想星图中厘清坐标，邀约不同领域的智者围坐圆桌，陪你独立思辨。
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a href="#roundtable-lab" className="btn-primary gap-1.5">
              <IconRoundtable size={15} />
              <span>进入圆桌预演</span>
            </a>
            <a href="#star-atlas" className="btn-ghost gap-1.5">
              <IconAtlas size={15} />
              <span>进入思想星图</span>
            </a>
            <Link
              href="/board/"
              className="inline-flex min-h-10 items-center gap-1 px-2.5 text-sm text-text-2 underline decoration-border underline-offset-4 hover:text-accent hover:decoration-accent"
            >
              <span>7 席圆桌工作台</span>
              <IconArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* 一秒入戏：困境情景切换胶囊条 + 即时预览条 */}
        {active ? (
          <div className="mx-auto mt-10 max-w-4xl">
            <div
              role="group"
              aria-label="选择你此刻的处境"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              {scenarios.map((s) => {
                const isSelected = s.id === active.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => selectScenario(s.id)}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium transition-all ${
                      isSelected
                        ? "border-accent bg-accent text-accent-fg shadow-sm"
                        : "border-border bg-surface/90 text-text-2 backdrop-blur-sm hover:border-control hover:text-text"
                    }`}
                  >
                    <IconZone
                      size={12}
                      className={isSelected ? "text-accent-fg" : "text-accent"}
                    />
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              key={active.id}
              className="spring-swap mt-4 rounded-[6px] border border-border bg-surface/92 p-5 shadow-[0_18px_48px_-28px_rgba(0,0,0,0.28)] backdrop-blur-md sm:p-6"
            >
              <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 flex-1 space-y-2.5">
                  <p className="font-mono-num text-[11px] tracking-[0.12em] text-accent">
                    {active.kicker}
                  </p>
                  <p className="font-serif-display text-lg font-bold leading-snug text-text sm:text-xl">
                    “{active.question}”
                  </p>
                  {featuredVoice?.quote_hook ? (
                    <p className="text-xs leading-relaxed text-text-2 sm:text-[13px]">
                      <span className="font-medium text-text">
                        {featuredVoice.name}：
                      </span>
                      {featuredVoice.quote_hook}
                    </p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-col items-start gap-3.5 md:items-end">
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-2.5">
                      {active.seats.map((member, idx) => (
                        <PreviewTrigger
                          key={member.id}
                          target={{ kind: "author", id: member.id }}
                          className="rounded-full no-underline transition-transform hover:z-10 hover:-translate-y-0.5 focus-visible:z-10"
                          ariaLabel={`预览委员 ${member.name}`}
                          title={`预览委员 ${member.name}`}
                        >
                          <Mark
                            mark={member.mark}
                            avatar={member.avatar}
                            variant="circle"
                            size={44}
                            priority={idx < 2}
                            eager={idx < 5}
                            className="ring-2 ring-surface"
                          />
                        </PreviewTrigger>
                      ))}
                    </div>
                    <span className="font-mono-num text-[11px] text-text-3">
                      推荐 {active.seats.length} 位同行
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConvene}
                      className="btn-primary min-h-9 px-3.5 py-1.5 text-xs"
                    >
                      <IconRoundtable size={13} />
                      <span>邀这 {active.seats.length} 位入席对谈</span>
                    </button>
                    <SmartLink
                      href={`/dilemmas/${active.dilemmaId}/`}
                      className="btn-ghost min-h-9 px-3 py-1.5 text-xs"
                    >
                      <span>进入该交战区</span>
                      <IconArrowRight size={13} />
                    </SmartLink>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
