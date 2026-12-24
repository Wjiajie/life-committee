"use client";

import Link from "next/link";
import { useState } from "react";
import { IconArrowRight, IconRoundtable } from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { SmartLink } from "@/components/SmartLink";
import type { HomeScenarioPreset } from "@/lib/home-showcase";
import {
  addRoundtableSeatsBatch,
  openRoundtableTray,
  updateDebateTopic,
} from "@/lib/user-cache";

type Props = {
  scenarios: HomeScenarioPreset[];
};

export function LandingRoundtable({ scenarios }: Props) {
  const [activeId, setActiveId] = useState(scenarios[0]?.id ?? "");
  const scenario =
    scenarios.find((s) => s.id === activeId) ?? scenarios[0] ?? null;

  if (!scenario) return null;

  function handleConvene() {
    if (!scenario) return;
    updateDebateTopic(scenario.topic);
    addRoundtableSeatsBatch(
      scenario.seats.map((s) => s.id),
      scenario.label,
    );
    openRoundtableTray();
  }

  return (
    <section
      id="roundtable"
      className="reveal-on-scroll mx-auto max-w-[1200px] border-t border-border px-5 py-20 sm:px-10 sm:py-28"
    >
      <h2 className="font-serif-display text-2xl font-semibold tracking-[0.06em] text-text sm:text-[2rem]">
        选定一个现实议题，聆听多元立场的思想碰撞
      </h2>

      {/* 编号议题胶囊标签 */}
      <div
        role="tablist"
        aria-label="选择现实议题"
        className="mt-9 mb-12 flex flex-wrap gap-2.5"
      >
        {scenarios.map((s, idx) => {
          const selected = s.id === scenario.id;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveId(s.id)}
              className={`inline-flex min-h-10 items-baseline gap-2.5 rounded-[6px] border px-4 py-2 text-sm transition-colors ${
                selected
                  ? "border-text bg-text font-medium text-bg"
                  : "border-border bg-surface/50 text-text-2 hover:border-control hover:text-text"
              }`}
            >
              <span className="font-mono-num text-xs opacity-65">
                {idx + 1}
              </span>
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* 议题对话内容面板 */}
      <div key={scenario.id} role="tabpanel" className="spring-swap">
        <p className="font-serif-display mb-10 max-w-[26em] text-xl leading-[1.6] text-text sm:text-[1.75rem]">
          “{scenario.question}”
        </p>

        <div className="grid gap-6 md:grid-cols-2">
          {[
            { tag: "阵营 A", camp: scenario.campA },
            { tag: "阵营 B", camp: scenario.campB },
          ].map(({ tag, camp }) => (
            <article
              key={camp.member.id}
              className="rounded-[10px] border border-border bg-surface/75 p-6 sm:p-8"
            >
              <p className="mb-5 text-xs tracking-[0.12em] text-accent">
                {tag} · {camp.label}
              </p>
              <div className="flex items-start gap-5">
                <PreviewTrigger
                  target={{ kind: "author", id: camp.member.id }}
                  ariaLabel={`预览委员 ${camp.member.name}`}
                  className="group block h-[88px] w-[72px] shrink-0 overflow-hidden rounded-[5px] bg-[var(--rose)] no-underline"
                >
                  <Mark
                    mark={camp.member.mark}
                    avatar={camp.member.avatar}
                    name={camp.member.name}
                    variant="plate"
                    sizes="72px"
                    className="!aspect-auto !h-full !w-full !rounded-none !border-0 !bg-transparent"
                  />
                </PreviewTrigger>
                <div className="min-w-0 flex-1">
                  <h3 className="font-serif-display text-lg font-semibold text-text">
                    <PreviewTrigger
                      target={{ kind: "author", id: camp.member.id }}
                      className="font-serif-display font-semibold text-text"
                    >
                      {camp.member.name}
                    </PreviewTrigger>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-text-2">
                    {camp.member.quote_hook}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* 推荐同行席位头像条 + 行动按钮 */}
        <div className="mt-9 flex flex-wrap items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleConvene}
              className="btn-primary gap-2"
            >
              <IconRoundtable size={15} />
              <span>邀这 {scenario.seats.length} 位入席对谈</span>
            </button>
            <Link href="/board/" className="btn-ghost">
              前往完整 7 席圆桌工作台
            </Link>
            <SmartLink
              href={`/dilemmas/${scenario.dilemmaId}/`}
              className="inline-flex items-center gap-1 border-b border-border pb-0.5 text-sm text-text-2 no-underline transition-colors hover:border-text hover:text-text"
            >
              <span>进入该交战区</span>
              <IconArrowRight size={14} />
            </SmartLink>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex -space-x-2">
              {scenario.seats.map((m) => (
                <PreviewTrigger
                  key={m.id}
                  target={{ kind: "author", id: m.id }}
                  ariaLabel={`预览委员 ${m.name}`}
                  className="rounded-full no-underline transition-transform hover:z-10 hover:-translate-y-0.5"
                >
                  <Mark
                    mark={m.mark}
                    avatar={m.avatar}
                    variant="circle"
                    size={36}
                    className="ring-2 ring-bg"
                  />
                </PreviewTrigger>
              ))}
            </div>
            <span className="font-mono-num text-xs text-text-3">
              预设 {scenario.seats.length} 席
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
