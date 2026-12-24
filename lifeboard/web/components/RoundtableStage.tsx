"use client";

import { useState } from "react";
import {
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
  IconRoundtable,
  IconX,
} from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { SmartLink } from "@/components/SmartLink";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import type { MemberCardItem } from "@/lib/types";

type SeatEntry = {
  member: MemberCardItem;
};

type Props = {
  seats: SeatEntry[];
  onRemoveSeat: (id: string) => void;
  onReorderSeat: (id: string, dir: "up" | "down") => void;
  onEmptySlotClick: () => void;
};

const CX = 50;
const CY = 50;
const SEAT_R = 37.5;
const TABLE_R = 21.5;
const ARC_R = 24;
const ARC_CIRC = 2 * Math.PI * ARC_R;

const round1 = (v: number) => Math.round(v * 10) / 10;

const SLOT_COORDS = Array.from({ length: MAX_ROUNDTABLE_SEATS }, (_, idx) => {
  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / MAX_ROUNDTABLE_SEATS;
  return {
    idx,
    x: round1(CX + SEAT_R * Math.cos(angle)),
    y: round1(CY + SEAT_R * Math.sin(angle)),
  };
});

export function RoundtableStage({
  seats,
  onRemoveSeat,
  onReorderSeat,
  onEmptySlotClick,
}: Props) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const activeIdx =
    hoverIdx !== null && seats[hoverIdx]
      ? hoverIdx
      : selectedIdx !== null && seats[selectedIdx]
        ? selectedIdx
        : null;
  const activeSeat = activeIdx !== null ? seats[activeIdx] : null;
  const selectedSeat =
    selectedIdx !== null && seats[selectedIdx] ? seats[selectedIdx] : null;

  const progressLen = (seats.length / MAX_ROUNDTABLE_SEATS) * ARC_CIRC;

  // 计算已入席委员间的对角张力弦线
  const tensionChords: Array<{
    key: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    active: boolean;
  }> = [];
  for (let i = 0; i < seats.length; i++) {
    for (let j = i + 1; j < seats.length; j++) {
      const a = SLOT_COORDS[i];
      const b = SLOT_COORDS[j];
      tensionChords.push({
        key: `${seats[i].member.id}__${seats[j].member.id}`,
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        active: activeIdx === i || activeIdx === j,
      });
    }
  }

  return (
    <div className="space-y-3">
      {/* 7 席动态圆形议事桌舞台 */}
      <div className="pt-4 pb-2">
        <div className="relative mx-auto mt-3 mb-2 aspect-square w-full max-w-[390px] select-none">
        {/* SVG 桌面、古典星盘刻度轨道环、进度弧与思维张力连线 */}
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {/* 古典星盘外圈双框与 36 格细刻度 */}
          <circle
            cx={CX}
            cy={CY}
            r={46.5}
            fill="none"
            stroke="var(--border)"
            strokeWidth="0.35"
            opacity="0.7"
          />
          {Array.from({ length: 36 }, (_, i) => {
            const rad = ((i * 10 - 90) * Math.PI) / 180;
            const r1 = 44.6;
            const r2 = i % 3 === 0 ? 46.5 : 45.6;
            return (
              <line
                key={`rt-tick-${i}`}
                x1={(CX + r1 * Math.cos(rad)).toFixed(2)}
                y1={(CY + r1 * Math.sin(rad)).toFixed(2)}
                x2={(CX + r2 * Math.cos(rad)).toFixed(2)}
                y2={(CY + r2 * Math.sin(rad)).toFixed(2)}
                stroke="var(--text-3)"
                strokeWidth={i % 3 === 0 ? "0.35" : "0.2"}
                opacity="0.55"
              />
            );
          })}
          {/* 外圈座次轨道环 */}
          <circle
            cx={CX}
            cy={CY}
            r={SEAT_R}
            fill="none"
            stroke="var(--border)"
            strokeWidth="0.35"
            strokeDasharray="1.4 1.8"
          />

          {/* 入席委员间的张力连线 */}
          {tensionChords.map((line) => (
            <line
              key={line.key}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={line.active ? "var(--accent)" : "var(--border)"}
              strokeWidth={line.active ? 0.55 : 0.25}
              opacity={line.active ? 0.72 : 0.45}
              className="roundtable-chord-line"
            />
          ))}

          {/* 每个已入席位指向桌面圆心的径向连接线 */}
          {seats.map(({ member }, idx) => {
            const p = SLOT_COORDS[idx];
            const isFocus = activeIdx === idx;
            return (
              <line
                key={`spoke-${member.id}`}
                x1={p.x}
                y1={p.y}
                x2={CX}
                y2={CY}
                stroke={isFocus ? "var(--accent)" : "var(--control)"}
                strokeWidth={isFocus ? 0.65 : 0.3}
                opacity={isFocus ? 0.9 : 0.42}
                className="roundtable-chord-line"
              />
            );
          })}

          {/* 实感圆桌桌面 */}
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

          {/* 7 席入席进度环 */}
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

        {/* 圆桌中央议事核（默认人数徽章 / 悬停或选中时显示委员简卡） */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex h-[42%] w-[42%] flex-col items-center justify-center rounded-full px-3 text-center">
            {activeSeat ? (
              <>
                <span className="font-mono-num text-[10px] tracking-[0.12em] text-accent">
                  #{(activeIdx ?? 0) + 1}
                </span>
                <p className="font-serif-display mt-0.5 line-clamp-1 max-w-full text-[13px] font-bold leading-tight text-text sm:text-sm">
                  {activeSeat.member.name}
                </p>
                <p className="mt-0.5 line-clamp-2 max-w-full text-[10px] leading-snug text-text-3">
                  {activeSeat.member.role}
                </p>
                {activeSeat.member.lens.length > 0 ? (
                  <span className="mt-1.5 inline-block max-w-full truncate rounded-[4px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9.5px] font-medium text-accent-soft-text">
                    {activeSeat.member.lens[0]}
                  </span>
                ) : null}
              </>
            ) : (
              <>
                <IconRoundtable size={20} className="text-accent" />
                <p className="font-mono-num mt-1 text-xl font-bold leading-none text-text sm:text-2xl">
                  {seats.length}
                  <span className="text-xs font-normal text-text-3">
                    /{MAX_ROUNDTABLE_SEATS}
                  </span>
                </p>
                <p className="mt-1.5 text-[10px] font-medium tracking-[0.12em] text-text-3">
                  {seats.length === 0 ? "点击席位入座" : "圆桌在席"}
                </p>
              </>
            )}
          </div>
        </div>

        {/* 围绕圆桌均匀落座的 7 个交互席位 */}
        {SLOT_COORDS.map((slot, idx) => {
          const entry = seats[idx];
          const isSelected = selectedIdx === idx && Boolean(entry);
          const posStyle = {
            left: `${slot.x}%`,
            top: `${slot.y}%`,
          };

          if (!entry) {
            return (
              <button
                key={`empty-${idx}`}
                type="button"
                onClick={onEmptySlotClick}
                style={posStyle}
                aria-label={`空席 #${idx + 1}，点击搜索并邀请委员入座`}
                title={`空席 0${idx + 1}`}
                className="group absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-dashed border-control/70 bg-surface/95 text-text-3 transition-all hover:scale-105 hover:border-accent hover:text-accent sm:h-16 sm:w-16"
              >
                <IconPlus size={16} />
                <span className="font-mono-num mt-0.5 text-[9.5px] leading-none">
                  0{idx + 1}
                </span>
              </button>
            );
          }

          const { member } = entry;
          return (
            <div
              key={member.id}
              style={posStyle}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx((cur) => (cur === idx ? null : cur))}
              className="roundtable-seat-enter group absolute -translate-x-1/2 -translate-y-1/2"
            >
              <button
                type="button"
                aria-pressed={isSelected}
                aria-label={`席位 #${idx + 1} ${member.name}，点击查看与调整席位`}
                onClick={() =>
                  setSelectedIdx((cur) => (cur === idx ? null : idx))
                }
                className={`relative flex h-14 w-14 items-center justify-center rounded-full border-2 bg-surface p-0.5 shadow-sm transition-transform duration-150 sm:h-16 sm:w-16 ${
                  isSelected
                    ? "scale-110 border-accent ring-4 ring-[var(--accent-soft)]"
                    : "border-border hover:scale-105 hover:border-accent/80"
                }`}
              >
                <Mark
                  mark={member.mark}
                  avatar={member.avatar}
                  name={member.name}
                  variant="circle"
                  size={56}
                  eager
                  className="!h-full !w-full !border-0"
                />
                <span className="font-mono-num pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-surface bg-accent px-1.5 py-[1px] text-[9.5px] font-bold leading-none text-accent-fg shadow-xs">
                  {idx + 1}
                </span>
              </button>

              {/* 桌面端悬停快速移出角标 */}
              <button
                type="button"
                aria-label={`移出 ${member.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveSeat(member.id);
                  setSelectedIdx((cur) => (cur === idx ? null : cur));
                }}
                className="no-print absolute -right-1 -top-1 hidden h-5 w-5 items-center justify-center rounded-full border border-border bg-surface text-text-3 shadow-sm transition-colors hover:border-accent hover:bg-accent hover:text-accent-fg group-hover:flex"
              >
                <IconX size={11} />
              </button>

              {/* 精简姓名标签（正上方席位 #1 外置到头像顶部，避开进度弧） */}
              <span
                className={`pointer-events-none absolute left-1/2 max-w-[76px] -translate-x-1/2 truncate rounded-[4px] border border-border/60 bg-surface px-1.5 py-0.5 text-center text-[10px] font-medium leading-none shadow-2xs sm:max-w-[84px] sm:text-[10.5px] ${
                  idx === 0 ? "bottom-full mb-1.5" : "top-full mt-1.5"
                } ${isSelected ? "text-accent" : "text-text"}`}
              >
                {member.name}
              </span>
            </div>
          );
        })}
        </div>
      </div>

      {/* 选中席位紧凑控制条（仅在点选某个已入席头像后显现） */}
      {selectedSeat && selectedIdx !== null ? (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-accent/45 bg-bg px-3 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="font-mono-num shrink-0 rounded-[4px] bg-accent px-1.5 py-0.5 text-[10.5px] font-bold text-accent-fg">
              #{selectedIdx + 1}
            </span>
            <PreviewTrigger
              target={{ kind: "author", id: selectedSeat.member.id }}
              className="font-serif-display truncate font-bold text-text"
            >
              {selectedSeat.member.name}
            </PreviewTrigger>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={selectedIdx === 0}
              aria-label={`前移 ${selectedSeat.member.name}`}
              onClick={() => {
                onReorderSeat(selectedSeat.member.id, "up");
                setSelectedIdx(Math.max(0, selectedIdx - 1));
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-border bg-surface text-text-2 transition-colors hover:border-control hover:text-text disabled:opacity-30"
            >
              <IconChevronLeft size={13} />
            </button>
            <button
              type="button"
              disabled={selectedIdx === seats.length - 1}
              aria-label={`后移 ${selectedSeat.member.name}`}
              onClick={() => {
                onReorderSeat(selectedSeat.member.id, "down");
                setSelectedIdx(Math.min(seats.length - 1, selectedIdx + 1));
              }}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-border bg-surface text-text-2 transition-colors hover:border-control hover:text-text disabled:opacity-30"
            >
              <IconChevronRight size={13} />
            </button>
            <SmartLink
              href={`/members/${selectedSeat.member.id}/`}
              className="inline-flex h-7 items-center gap-1 rounded-[5px] border border-border bg-surface px-2 text-[11px] text-text-2 no-underline transition-colors hover:border-accent hover:text-accent"
            >
              <span>人物志</span>
              <IconArrowRight size={11} />
            </SmartLink>
            <button
              type="button"
              onClick={() => {
                onRemoveSeat(selectedSeat.member.id);
                setSelectedIdx(null);
              }}
              aria-label={`移出 ${selectedSeat.member.name}`}
              className="inline-flex h-7 items-center gap-1 rounded-[5px] border border-border bg-surface px-2 text-[11px] text-text-3 transition-colors hover:border-accent hover:text-accent"
            >
              <IconX size={12} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
