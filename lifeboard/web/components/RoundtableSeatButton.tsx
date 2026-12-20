"use client";

import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import {
  toggleRoundtableSeatWithToast,
  useUserCache,
} from "@/lib/user-cache";

type Props = {
  authorId: string;
  authorName: string;
  compact?: boolean;
  dense?: boolean;
  className?: string;
};

export function RoundtableSeatButton({
  authorId,
  authorName,
  compact = false,
  dense = false,
  className = "",
}: Props) {
  const cache = useUserCache();
  const seats = cache.data.roundtableSeats;
  const seatIdx = seats.findIndex((s) => s.id === authorId);
  const isSeated = seatIdx >= 0;
  const isFull = seats.length >= MAX_ROUNDTABLE_SEATS;

  const title = isSeated
    ? `当前第 ${seatIdx + 1} 号圆桌席位（点击移出）`
    : isFull
      ? `圆桌已满 ${MAX_ROUNDTABLE_SEATS} 席，点击查看提示`
      : `邀请 ${authorName} 入席董事会圆桌（当前 ${seats.length}/${MAX_ROUNDTABLE_SEATS}）`;

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => toggleRoundtableSeatWithToast(authorId, authorName)}
        aria-pressed={isSeated}
        aria-label={
          isSeated
            ? `将 ${authorName} 移出董事会圆桌`
            : `邀请 ${authorName} 入席董事会圆桌`
        }
        title={title}
        className={`inline-flex shrink-0 touch-manipulation items-center whitespace-nowrap rounded-[3px] border transition-colors ${
          dense
            ? "min-h-7 gap-1 px-2 text-[11px] max-lg:min-h-8"
            : "min-h-8 gap-1.5 px-2.5 text-xs"
        } ${
          isSeated
            ? "border-accent bg-accent font-medium text-accent-fg"
            : isFull
              ? "border-border bg-surface-2/60 text-text-3 hover:border-accent/60 hover:text-accent"
              : "border-border bg-surface text-text-2 hover:border-accent hover:text-accent"
        } ${className}`}
      >
        <span className="font-mono-num text-[11px]" aria-hidden="true">
          {isSeated ? `#${seatIdx + 1}` : "+"}
        </span>
        <span>
          {dense
            ? isSeated
              ? "在席"
              : "入席"
            : isSeated
              ? "已在圆桌"
              : "入席圆桌"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggleRoundtableSeatWithToast(authorId, authorName)}
      aria-pressed={isSeated}
      title={title}
      className={`${
        isSeated
          ? "btn-ghost border-accent bg-[var(--accent-soft)] text-accent-soft-text"
          : "btn-primary"
      } ${className}`}
    >
      <span className="font-mono-num text-xs" aria-hidden="true">
        {isSeated
          ? `席位 #${seatIdx + 1}`
          : `${seats.length}/${MAX_ROUNDTABLE_SEATS}`}
      </span>
      <span>{isSeated ? "已在董事会圆桌（点击移出）" : "邀入董事会圆桌"}</span>
    </button>
  );
}
