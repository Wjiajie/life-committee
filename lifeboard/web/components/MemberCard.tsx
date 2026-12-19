"use client";

import Link from "next/link";
import { Mark } from "@/components/Mark";
import { SaveButton } from "@/components/SaveButton";
import { useSavedStore } from "@/lib/saved-storage";
import type { MemberCardItem } from "@/lib/types";

type Props = {
  member: MemberCardItem;
  dilemmaNames?: Record<string, string>;
  badge?: string;
  showQuote?: boolean;
};

export function MemberCard({
  member,
  dilemmaNames,
  badge,
  showQuote = true,
}: Props) {
  const saved = useSavedStore();
  const isSaved = saved.members.some((m) => m.id === member.id);

  return (
    <article className="group relative flex flex-col border border-rule bg-paper transition-colors hover:border-control">
      <div className="relative">
        <Link
          href={`/members/${member.id}/`}
          className="block no-underline"
          aria-label={`查看委员 ${member.name}`}
        >
          <Mark
            mark={member.mark}
            avatar={member.avatar}
            name={member.name}
            articleCount={member.article_count}
            saved={isSaved}
            variant="plate"
            className="border-0 border-b border-rule"
          />
        </Link>
        {badge ? (
          <span className="pointer-events-none absolute left-2.5 top-2.5 z-20 rounded-[1px] border border-rule bg-paper/92 px-1.5 py-0.5 text-[10px] tracking-wide text-ink-2">
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-serif text-base font-semibold leading-snug text-ink">
              <Link
                href={`/members/${member.id}/`}
                className="no-underline hover:underline"
              >
                {member.name}
              </Link>
            </h3>
            {member.name_en && member.name_en !== member.name ? (
              <p className="truncate text-xs text-ink-3" lang="en">
                {member.name_en}
              </p>
            ) : null}
          </div>
          <span className="font-mono-num shrink-0 text-[11px] text-ink-3">
            {member.article_count} 篇
          </span>
        </div>

        {member.role ? (
          <p className="mt-1.5 line-clamp-1 text-xs text-ink-2">{member.role}</p>
        ) : null}

        {showQuote && member.quote_hook ? (
          <p className="mt-2.5 line-clamp-2 border-l-2 border-rule pl-2.5 text-xs leading-relaxed text-ink-2">
            {member.quote_hook}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3.5">
          <div className="flex flex-wrap gap-1">
            {member.primary_dilemmas.slice(0, 2).map((did) => (
              <span
                key={did}
                className="rounded-[1px] bg-paper-2 px-1.5 py-0.5 text-[11px] text-ink-3"
              >
                {dilemmaNames?.[did] || did}
              </span>
            ))}
          </div>
          <SaveButton
            authorId={member.id}
            authorName={member.name}
            compact
            className="shrink-0"
          />
        </div>
      </div>
    </article>
  );
}
