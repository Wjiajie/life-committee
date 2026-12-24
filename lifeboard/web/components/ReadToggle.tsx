"use client";

import { toggleArticleRead, useSavedStore } from "@/lib/saved-storage";

type Props = {
  articleId: string;
  title: string;
  compact?: boolean;
};

export function ReadToggle({ articleId, title, compact = false }: Props) {
  const saved = useSavedStore();
  const isRead = saved.readArticles.includes(articleId);

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => toggleArticleRead(articleId)}
        aria-pressed={isRead}
        aria-label={isRead ? `取消《${title}》已读标记` : `标记《${title}》为已读`}
        title={isRead ? "已读（点击取消）" : "标记为已读"}
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] transition-colors ${
          isRead
            ? "border-read/55 bg-[var(--read-soft)] font-semibold text-read-soft-text"
            : "border-border bg-bg/70 text-text-3 hover:border-control hover:text-text"
        }`}
      >
        {isRead ? "✓" : "○"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => toggleArticleRead(articleId)}
      aria-pressed={isRead}
      aria-label={isRead ? `取消《${title}》已读标记` : `标记《${title}》为已读`}
      className={`inline-flex min-h-8 shrink-0 items-center gap-1 rounded-[6px] border px-2.5 text-xs transition-colors ${
        isRead
          ? "border-read/45 bg-[var(--read-soft)] font-medium text-read-soft-text"
          : "border-border bg-surface text-text-2 hover:border-control hover:text-text"
      }`}
    >
      <span>{isRead ? "已读 ✓" : "标为已读"}</span>
    </button>
  );
}
