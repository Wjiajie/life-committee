"use client";

import { toggleArticleRead, useSavedStore } from "@/lib/saved-storage";

type Props = {
  articleId: string;
  title: string;
};

export function ReadToggle({ articleId, title }: Props) {
  const saved = useSavedStore();
  const isRead = saved.readArticles.includes(articleId);

  return (
    <button
      type="button"
      onClick={() => toggleArticleRead(articleId)}
      aria-pressed={isRead}
      aria-label={isRead ? `取消《${title}》已读标记` : `标记《${title}》为已读`}
      className={`inline-flex min-h-8 shrink-0 items-center gap-1 rounded-[3px] border px-2.5 text-xs transition-colors ${
        isRead
          ? "border-read/45 bg-[var(--read-soft)] font-medium text-read-soft-text"
          : "border-border bg-surface text-text-2 hover:border-control hover:text-text"
      }`}
    >
      <span>{isRead ? "已读 ✓" : "标为已读"}</span>
    </button>
  );
}
