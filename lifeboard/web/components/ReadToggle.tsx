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
      className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-xs transition-colors ${
        isRead
          ? "border-moss/50 bg-[var(--moss-soft)] text-moss"
          : "border-rule text-ink-3 hover:border-control hover:text-ink"
      }`}
    >
      <span>{isRead ? "已读 ✓" : "标为已读"}</span>
    </button>
  );
}
