"use client";

import Link from "next/link";
import { Mark } from "@/components/Mark";
import { SaveButton } from "@/components/SaveButton";
import { useSavedStore } from "@/lib/saved-storage";
import type { MemberMiniCard } from "@/lib/types";

type Props = {
  member: MemberMiniCard;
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
    <article className="cv-card group relative flex flex-col rounded-[3px] border border-border bg-surface transition-colors hover:border-control">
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
            catalogNo={member.catalog_no}
            articleCount={member.article_count}
            saved={isSaved}
            variant="plate"
            className="rounded-b-none border-0 border-b border-border"
          />
        </Link>
        {badge ? (
          <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-[2px] border border-border bg-surface/92 px-1.5 py-0.5 text-[11px] leading-none text-text-2">
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-[0.98rem] font-semibold leading-snug text-text">
              <Link
                href={`/members/${member.id}/`}
                className="no-underline hover:underline"
              >
                {member.name}
              </Link>
            </h3>
            {member.name_en && member.name_en !== member.name ? (
              <p className="truncate text-xs text-text-3" lang="en">
                {member.name_en}
              </p>
            ) : null}
          </div>
          <span className="font-mono-num shrink-0 text-[11px] text-text-3">
            {typeof member.catalog_no === "number"
              ? `NO.${String(member.catalog_no).padStart(3, "0")}`
              : `${member.article_count} 篇`}
          </span>
        </div>

        {member.role ? (
          <p className="mt-1.5 line-clamp-1 text-xs text-text-2">{member.role}</p>
        ) : null}

        {showQuote && member.quote_hook ? (
          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-text-2">
            {member.quote_hook}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3.5">
          <div className="flex flex-wrap gap-1">
            {member.primary_dilemmas.slice(0, 2).map((did) => (
              <span
                key={did}
                className="rounded-[2px] bg-surface-2 px-1.5 py-0.5 text-[11px] text-text-3"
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
