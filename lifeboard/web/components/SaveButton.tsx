"use client";

import { toggleMemberSaved, useSavedStore } from "@/lib/saved-storage";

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
  const savedState = useSavedStore();
  const isSaved = savedState.members.some((m) => m.id === authorId);

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => toggleMemberSaved(authorId)}
        aria-pressed={isSaved}
        aria-label={isSaved ? `取消收藏 ${authorName}` : `收藏 ${authorName}`}
        title={isSaved ? "已收藏（点击移出）" : "收入我的收藏"}
        className={`inline-flex h-8 items-center gap-1 rounded-[2px] border px-2 text-xs transition-colors ${
          isSaved
            ? "border-cinnabar bg-cinnabar text-paper"
            : "border-rule bg-paper/90 text-ink-2 hover:border-control hover:text-ink"
        } ${className}`}
      >
        <span className="font-serif text-[11px] leading-none">藏</span>
        <span>{isSaved ? "已藏" : "收藏"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggleMemberSaved(authorId)}
      aria-pressed={isSaved}
      className={`${isSaved ? "btn-ghost border-cinnabar text-cinnabar" : "btn-primary"} ${className}`}
    >
      <span
        className={`inline-flex h-4 w-4 items-center justify-center rounded-[1px] font-serif text-[11px] leading-none ${
          isSaved ? "bg-cinnabar text-paper" : "bg-paper/20 text-paper"
        }`}
      >
        藏
      </span>
      <span>{isSaved ? "已收入收藏" : "收入我的收藏"}</span>
    </button>
  );
}
