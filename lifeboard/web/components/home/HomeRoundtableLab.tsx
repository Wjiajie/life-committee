"use client";

import Link from "next/link";
import { useState } from "react";
import {
  IconArrowRight,
  IconPlus,
  IconRoundtable,
} from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { SmartLink } from "@/components/SmartLink";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import type { HomeScenarioPreset } from "@/lib/home-showcase";
import {
  addRoundtableSeatsBatch,
  openRoundtableTray,
  updateDebateTopic,
} from "@/lib/user-cache";

type Props = {
  scenarios: HomeScenarioPreset[];
};

const CX = 50;
const CY = 50;
const SEAT_R = 37.5;
const TABLE_R = 21.5;
const ARC_R = 24;
const ARC_CIRC = 2 * Math.PI * ARC_R;

const SLOT_COORDS = Array.from({ length: MAX_ROUNDTABLE_SEATS }, (_, idx) => {
  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / MAX_ROUNDTABLE_SEATS;
  return {
    idx,
    x: Math.round((CX + SEAT_R * Math.cos(angle)) * 10) / 10,
    y: Math.round((CY + SEAT_R * Math.sin(angle)) * 10) / 10,
  };
});

export function HomeRoundtableLab({ scenarios }: Props) {
  const [activeId, setActiveId] = useState(scenarios[0]?.id ?? "");
  const [focusedSeatIdx, setFocusedSeatIdx] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const scenario =
    scenarios.find((s) => s.id === activeId) ?? scenarios[0] ?? null;

  if (!scenario) return null;

  const activeSeatIdx =
    hoverIdx !== null && scenario.seats[hoverIdx]
      ? hoverIdx
      : scenario.seats[focusedSeatIdx]
        ? focusedSeatIdx
        : 0;
  const activeSeat = scenario.seats[activeSeatIdx] ?? scenario.seats[0];
  const progressLen = (scenario.seats.length / MAX_ROUNDTABLE_SEATS) * ARC_CIRC;

  function selectScenario(nextId: string) {
    if (nextId === activeId) return;
    setActiveId(nextId);
    setFocusedSeatIdx(0);
    setHoverIdx(null);
  }

  function handleConvene() {
    if (!scenario) return;
    updateDebateTopic(scenario.topic);
    addRoundtableSeatsBatch(
      scenario.seats.map((s) => s.id),
      scenario.label,
    );
    openRoundtableTray();
  }

  const tensionChords: Array<{
    key: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    active: boolean;
    crossCamp: boolean;
  }> = [];
  for (let i = 0; i < scenario.seats.length; i++) {
    for (let j = i + 1; j < scenario.seats.length; j++) {
      const a = SLOT_COORDS[i];
      const b = SLOT_COORDS[j];
      const idA = scenario.seats[i].id;
      const idB = scenario.seats[j].id;
      const crossCamp =
        (idA === scenario.campA.member.id && idB === scenario.campB.member.id) ||
        (idA === scenario.campB.member.id && idB === scenario.campA.member.id);
      tensionChords.push({
        key: `${scenario.id}-${idA}-${idB}`,
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        active: activeSeatIdx === i || activeSeatIdx === j || crossCamp,
        crossCamp,
      });
    }
  }

  return (
    <section
      id="roundtable-lab"
      className="reveal-on-scroll border-b border-border py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-5">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-3.5">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
              ROUNDTABLE PREVIEW · 圆桌议题预演
            </p>
            <h2 className="font-serif-display mt-1 text-2xl font-bold tracking-tight text-text sm:text-3xl">
              选定一个现实议题，聆听多元立场的思想碰撞。
            </h2>
          </div>
          <Link
            href="/board/"
            className="inline-flex items-center gap-1 text-xs font-medium text-accent no-underline hover:underline underline-offset-4"
          >
            <span>前往完整 7 席圆桌工作台</span>
            <IconArrowRight size={13} />
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* 左侧：毛玻璃手风琴胶囊栈（对标 Apple Product Viewer 控制台） */}
          <div className="space-y-2 lg:col-span-5">
            {scenarios.map((s, idx) => {
              const isOpen = s.id === scenario.id;
              return (
                <div
                  key={s.id}
                  className={`rounded-[10px] border transition-colors ${
                    isOpen
                      ? "border-accent/65 bg-surface shadow-[0_14px_34px_-22px_rgba(0,0,0,0.3)]"
                      : "border-border bg-surface/85 hover:border-control"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => selectScenario(s.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`font-mono-num inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                          isOpen
                            ? "bg-accent text-accent-fg"
                            : "bg-surface-2 text-text-3"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-serif-display truncate text-[15px] font-bold text-text">
                        {s.label}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-text-2 transition-transform duration-200 ${
                        isOpen ? "rotate-45 border-accent text-accent" : ""
                      }`}
                    >
                      <IconPlus size={13} />
                    </span>
                  </button>

                  <div
                    className="lab-accordion-body"
                    data-open={isOpen ? "true" : "false"}
                  >
                    <div className="lab-accordion-inner">
                      <div className="space-y-2.5 border-t border-border/70 px-4 pb-3.5 pt-3 text-xs">
                        <p className="font-medium leading-relaxed text-text">
                          {s.question}
                        </p>

                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
                          <div className="rounded-[6px] border border-border bg-bg p-2.5">
                            <p className="font-mono-num text-[11px] font-medium tracking-[0.04em] text-accent">
                              阵营 A · {s.campA.label}
                            </p>
                            <p className="mt-1 leading-relaxed text-text-2">
                              <span className="font-medium text-text">
                                {s.campA.member.name}：
                              </span>
                              {s.campA.member.quote_hook}
                            </p>
                          </div>
                          <div className="rounded-[6px] border border-border bg-bg p-2.5">
                            <p className="font-mono-num text-[11px] font-medium tracking-[0.04em] text-read-soft-text">
                              阵营 B · {s.campB.label}
                            </p>
                            <p className="mt-1 leading-relaxed text-text-2">
                              <span className="font-medium text-text">
                                {s.campB.member.name}：
                              </span>
                              {s.campB.member.quote_hook}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 右侧：动态圆桌互动舞台 */}
          <div className="rounded-[12px] border border-border bg-surface p-4 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-2.5">
              <span className="font-mono-num text-[11px] tracking-[0.12em] text-accent">
                {scenario.kicker}
              </span>
              <span className="font-mono-num rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] text-text-2">
                参考席位 {scenario.seats.length} / {MAX_ROUNDTABLE_SEATS} · 点选委员聆听观点
              </span>
            </div>

            <div className="relative mx-auto mt-7 mb-5 aspect-square w-full max-w-[340px] select-none">
              <svg
                viewBox="0 0 100 100"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <circle
                  cx={CX}
                  cy={CY}
                  r={SEAT_R}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="0.35"
                  strokeDasharray="1.4 1.8"
                />

                {tensionChords.map((line) => (
                  <line
                    key={line.key}
                    x1={line.x1}
                    y1={line.y1}
                    x2={line.x2}
                    y2={line.y2}
                    stroke={line.active ? "var(--accent)" : "var(--border)"}
                    strokeWidth={line.crossCamp ? 0.72 : line.active ? 0.55 : 0.24}
                    strokeDasharray={line.crossCamp ? "1.6 1.2" : undefined}
                    opacity={line.crossCamp ? 0.85 : line.active ? 0.65 : 0.35}
                    className="roundtable-chord-line"
                  />
                ))}

                {scenario.seats.map((member, idx) => {
                  const p = SLOT_COORDS[idx];
                  const isFocus = activeSeatIdx === idx;
                  return (
                    <line
                      key={`spoke-${scenario.id}-${member.id}`}
                      x1={p.x}
                      y1={p.y}
                      x2={CX}
                      y2={CY}
                      stroke={isFocus ? "var(--accent)" : "var(--control)"}
                      strokeWidth={isFocus ? 0.65 : 0.28}
                      opacity={isFocus ? 0.9 : 0.35}
                      className="roundtable-chord-line"
                    />
                  );
                })}

                <circle
                  cx={CX}
                  cy={CY}
                  r={TABLE_R}
                  fill="var(--surface-2)"
                  stroke="var(--border)"
                  strokeWidth="0.55"
                />
                <circle
                  cx={CX}
                  cy={CY}
                  r={TABLE_R - 2.6}
                  fill="var(--surface)"
                  stroke="var(--border)"
                  strokeWidth="0.25"
                />
                <circle
                  cx={CX}
                  cy={CY}
                  r={ARC_R}
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="0.7"
                  opacity="0.55"
                />
                <circle
                  cx={CX}
                  cy={CY}
                  r={ARC_R}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="0.95"
                  strokeLinecap="round"
                  strokeDasharray={`${progressLen.toFixed(2)} ${ARC_CIRC.toFixed(2)}`}
                  transform={`rotate(-90 ${CX} ${CY})`}
                  className="roundtable-arc-progress"
                />
              </svg>

              {/* 圆桌中央议事核 */}
              {activeSeat ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="flex h-[42%] w-[42%] flex-col items-center justify-center rounded-full px-3 text-center">
                    <span className="font-mono-num text-[10px] tracking-[0.12em] text-accent">
                      #{activeSeatIdx + 1}
                    </span>
                    <p className="font-serif-display mt-0.5 line-clamp-1 max-w-full text-[13px] font-bold leading-tight text-text sm:text-sm">
                      {activeSeat.name}
                    </p>
                    <p className="mt-0.5 line-clamp-2 max-w-full text-[10px] leading-snug text-text-3">
                      {activeSeat.role}
                    </p>
                    {activeSeat.lens[0] ? (
                      <span className="mt-1.5 inline-block max-w-full truncate rounded-[2px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9.5px] font-medium text-accent-soft-text">
                        {activeSeat.lens[0]}
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* 7 席轨道（前 5 席为当前议题推荐阵容 + 后 2 席虚线留白席） */}
              {SLOT_COORDS.map((slot, idx) => {
                const member = scenario.seats[idx];
                const posStyle = { left: `${slot.x}%`, top: `${slot.y}%` };

                if (!member) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      style={posStyle}
                      aria-hidden="true"
                      className="absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-dashed border-control/55 bg-bg/80 text-text-3 sm:h-14 sm:w-14"
                    >
                      <span className="font-mono-num text-[9.5px]">0{idx + 1}</span>
                      <span className="text-[8.5px] opacity-75">留白席</span>
                    </div>
                  );
                }

                const isSelected = activeSeatIdx === idx;
                return (
                  <div
                    key={`${scenario.id}-${member.id}`}
                    style={posStyle}
                    onMouseEnter={() => setHoverIdx(idx)}
                    onMouseLeave={() => setHoverIdx((cur) => (cur === idx ? null : cur))}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                  >
                    <div
                      style={{ animationDelay: `${idx * 45}ms` }}
                      className="spring-swap"
                    >
                      <button
                        type="button"
                        aria-pressed={focusedSeatIdx === idx}
                        aria-label={`席位 #${idx + 1} ${member.name}，查看核心观点`}
                        onClick={() => setFocusedSeatIdx(idx)}
                        className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 bg-surface p-0.5 shadow-sm transition-transform duration-150 sm:h-16 sm:w-16 ${
                          isSelected
                            ? "scale-110 border-accent ring-4 ring-[var(--accent-soft)]"
                            : "border-border hover:scale-105 hover:border-accent/80"
                        }`}
                      >
                        <Mark
                          mark={member.mark}
                          avatar={member.avatar}
                          variant="circle"
                          size={56}
                          className="!h-full !w-full !border-0"
                        />
                        <span className="font-mono-num pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-surface bg-accent px-1.5 py-[1px] text-[9.5px] font-bold leading-none text-accent-fg">
                          {idx + 1}
                        </span>
                      </button>
                      <span
                        className={`pointer-events-none absolute left-1/2 max-w-[78px] -translate-x-1/2 truncate rounded-[2px] border border-border/60 bg-surface px-1 py-0.5 text-center text-[10px] font-medium leading-none sm:max-w-[88px] sm:text-[10.5px] ${
                          idx === 0 ? "bottom-full mb-1.5" : "top-full mt-1.5"
                        } ${isSelected ? "text-accent" : "text-text"}`}
                      >
                        {member.name}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 当前聚焦委员发言条 */}
            {activeSeat ? (
              <div className="rounded-[6px] border border-border bg-bg p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num rounded-[2px] bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-fg">
                      席位 #{activeSeatIdx + 1}
                    </span>
                    <PreviewTrigger
                      target={{ kind: "author", id: activeSeat.id }}
                      className="font-serif-display text-sm font-bold text-text"
                    >
                      {activeSeat.name}
                    </PreviewTrigger>
                    <span className="hidden text-text-3 sm:inline">
                      · 收录 {activeSeat.article_count} 篇
                    </span>
                  </div>
                  <SmartLink
                    href={`/members/${activeSeat.id}/`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-accent no-underline hover:underline underline-offset-4"
                  >
                    <span>人物志</span>
                    <IconArrowRight size={12} />
                  </SmartLink>
                </div>
                <p className="mt-2 text-[13px] leading-relaxed text-text-2">
                  “{activeSeat.quote_hook}”
                </p>
              </div>
            ) : null}

            {/* 转化行动条 */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/80 pt-4">
              <button
                type="button"
                onClick={handleConvene}
                className="btn-primary gap-1.5 text-xs sm:text-sm"
              >
                <IconRoundtable size={15} />
                <span>邀这 {scenario.seats.length} 位入席对谈</span>
              </button>
              <Link
                href="/board/"
                className="btn-ghost gap-1.5 text-xs sm:text-sm"
              >
                <span>前往完整 7 席圆桌</span>
                <IconArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
