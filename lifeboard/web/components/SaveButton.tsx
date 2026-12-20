"use client";

import { useEffect, useRef, useState } from "react";
import { toggleSavedMemberEntry, useUserCache } from "@/lib/user-cache";

type Props = {
  authorId: string;
  authorName: string;
  compact?: boolean;
  className?: string;
};

export function SaveButton({
  authorId,
  authorName,
  compact = false,
  className = "",
}: Props) {
  const cache = useUserCache();
  const isSeated = cache.data.roundtableSeats.some((s) => s.id === authorId);
  const isSaved =
    isSeated || cache.data.savedMembers.some((m) => m.id === authorId);
  const [confirmingUnseat, setConfirmingUnseat] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function clearConfirmTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function handleClick() {
    if (isSaved && isSeated && !confirmingUnseat) {
      setConfirmingUnseat(true);
      clearConfirmTimer();
      timerRef.current = window.setTimeout(() => {
        setConfirmingUnseat(false);
        timerRef.current = null;
      }, 3500);
      return;
    }
    clearConfirmTimer();
    setConfirmingUnseat(false);
    toggleSavedMemberEntry(authorId, authorName);
  }

  if (compact) {
    const showConfirm = isSaved && isSeated && confirmingUnseat;
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isSaved}
        aria-label={
          showConfirm
            ? `确认取消收藏并将 ${authorName} 移出圆桌`
            : isSaved
              ? `取消收藏 ${authorName}`
              : `收藏 ${authorName}`
        }
        title={
          showConfirm
            ? "再次点击将同步移出圆桌"
            : isSeated
              ? "已在圆桌 · 取消收藏将移出"
              : isSaved
                ? "已收藏（点击移出）"
                : "收入我的收藏"
        }
        className={`inline-flex min-h-8 items-center gap-1.5 rounded-[3px] px-2.5 text-xs ${
          showConfirm
            ? "border-2 border-dashed border-accent bg-surface font-semibold text-accent shadow-xs"
            : isSaved
              ? "border border-accent bg-accent font-medium text-accent-fg transition-colors"
              : "border border-border bg-transparent text-text-2 transition-colors hover:border-control hover:text-text"
        } ${className}`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            showConfirm
              ? "bg-accent"
              : isSaved
                ? "bg-accent-fg"
                : "border border-current"
          }`}
        />
        <span>{showConfirm ? "确认移出圆桌？" : isSaved ? "已藏" : "收藏"}</span>
      </button>
    );
  }

  const showConfirm = isSaved && isSeated && confirmingUnseat;
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isSaved}
      title={
        showConfirm
          ? "再次点击将取消收藏并移出圆桌"
          : isSeated
            ? "已在圆桌 · 取消收藏将移出"
            : undefined
      }
      className={`${
        showConfirm
          ? "btn-ghost !border-2 !border-dashed !border-accent !bg-surface font-semibold !text-accent !transition-none"
          : isSaved
            ? "btn-ghost border-accent bg-[var(--accent-soft)] text-accent-soft-text"
            : "btn-primary"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 rounded-full ${
          isSaved ? "bg-accent" : "border border-current"
        }`}
      />
      <span>
        {showConfirm
          ? "确认取消收藏并移出圆桌？"
          : isSaved
            ? "已收入收藏"
            : "收入我的收藏"}
      </span>
    </button>
  );
}
