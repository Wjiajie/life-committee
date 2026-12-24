"use client";

import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { RoundtableSeatButton } from "@/components/RoundtableSeatButton";
import { SmartLink } from "@/components/SmartLink";
import type { MemberMiniCard } from "@/lib/types";
import { useUserCache } from "@/lib/user-cache";

type Props = {
  member: MemberMiniCard;
  dilemmaNames?: Record<string, string>;
  badge?: string;
  showQuote?: boolean;
  /** 首屏前排卡片不应用 content-visibility: auto 并提前加载肖像 */
  aboveFold?: boolean;
};

export function MemberCard({
  member,
  dilemmaNames,
  badge,
  showQuote = true,
  aboveFold = false,
}: Props) {
  const cache = useUserCache();
  const isSeated = cache.data.roundtableSeats.some((s) => s.id === member.id);
  const isSaved =
    isSeated || cache.data.savedMembers.some((m) => m.id === member.id);

  return (
    <article
      className={`${aboveFold ? "" : "cv-card "}group relative flex flex-col overflow-hidden rounded-[10px] border bg-surface shadow-[0_6px_18px_-14px_rgba(58,47,39,0.22)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-22px_rgba(58,47,39,0.32)] ${
        isSeated
          ? "border-accent/65"
          : "border-border hover:border-control"
      }`}
    >
      <div className="relative">
        <SmartLink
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
            eager={aboveFold}
            className="rounded-none border-0 border-b border-border"
          />
        </SmartLink>
        {badge ? (
          <span className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded-[4px] border border-border bg-surface/92 px-2 py-0.5 text-xs leading-none text-text-2">
            {badge}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-serif-display text-[1rem] font-bold leading-snug text-text">
              <PreviewTrigger
                target={{ kind: "author", id: member.id }}
                className="font-serif-display font-bold text-text"
              >
                {member.name}
              </PreviewTrigger>
            </h3>
            {member.name_en && member.name_en !== member.name ? (
              <p className="truncate text-xs text-text-3" lang="en">
                {member.name_en}
              </p>
            ) : null}
          </div>
          <span className="font-mono-num shrink-0 text-xs text-text-3">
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

        <div className="mt-3 flex flex-wrap gap-1">
          {member.primary_dilemmas.slice(0, 2).map((did) => (
            <span
              key={did}
              className="rounded-[4px] bg-surface-2 px-2 py-0.5 text-[11px] text-text-3"
            >
              {dilemmaNames?.[did] || did}
            </span>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-1.5 border-t border-border/70 pt-3">
          <SmartLink
            href={`/members/${member.id}/`}
            className="text-xs font-medium text-text-2 no-underline hover:text-accent"
          >
            人物志 →
          </SmartLink>
          <RoundtableSeatButton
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
