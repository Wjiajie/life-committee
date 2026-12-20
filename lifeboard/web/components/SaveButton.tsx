"use client";

import { useSavedStore } from "@/lib/saved-storage";
import { toggleSavedMemberEntry } from "@/lib/user-cache";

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
        onClick={() => toggleSavedMemberEntry(authorId, authorName)}
        aria-pressed={isSaved}
        aria-label={isSaved ? `取消收藏 ${authorName}` : `收藏 ${authorName}`}
        title={isSaved ? "已收藏（点击移出）" : "收入我的收藏"}
        className={`inline-flex min-h-8 items-center gap-1.5 rounded-[3px] border px-2.5 text-xs transition-colors ${
          isSaved
            ? "border-accent bg-accent font-medium text-accent-fg"
            : "border-border bg-transparent text-text-2 hover:border-control hover:text-text"
        } ${className}`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            isSaved ? "bg-accent-fg" : "border border-current"
          }`}
        />
        <span>{isSaved ? "已藏" : "收藏"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggleSavedMemberEntry(authorId, authorName)}
      aria-pressed={isSaved}
      className={`${
        isSaved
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
      <span>{isSaved ? "已收入收藏" : "收入我的收藏"}</span>
    </button>
  );
}
