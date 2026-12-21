"use client";

import { useMemo, useState } from "react";
import { IconArrowRight, IconEye, IconShuffle } from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { RoundtableSeatButton } from "@/components/RoundtableSeatButton";
import { SmartLink } from "@/components/SmartLink";
import {
  getCachedMembersIndex,
  loadMembersIndexClient,
} from "@/lib/client-catalog";
import type { AtlasMemberNode } from "@/lib/types";
import { useUserCache } from "@/lib/user-cache";

type Props = {
  initialPool: AtlasMemberNode[];
  dilemmaNames: Record<string, string>;
  /** 仅当组件位于首屏 LCP 区域时设为 true */
  priority?: boolean;
};

export function SerendipityCard({
  initialPool,
  dilemmaNames,
  priority = false,
}: Props) {
  const [fullPool, setFullPool] = useState<AtlasMemberNode[] | null>(
    () => getCachedMembersIndex()?.atlasMembers ?? null,
  );
  const pool = fullPool ?? initialPool;

  const orderedPool = useMemo(() => {
    const spotlight = pool.filter((a) => a.featured && a.avatar);
    const rest = pool.filter((a) => !(a.featured && a.avatar));
    return [...spotlight, ...rest];
  }, [pool]);
  const [index, setIndex] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const cache = useUserCache();

  const current = orderedPool[index] ?? orderedPool[0];
  if (!current) return null;

  const isSeated = cache.data.roundtableSeats.some((s) => s.id === current.id);
  const isSaved =
    isSeated || cache.data.savedMembers.some((m) => m.id === current.id);
  const noLabel =
    typeof current.catalog_no === "number"
      ? `NO.${String(current.catalog_no).padStart(3, "0")}`
      : `${current.article_count} 篇`;

  function shuffle() {
    let activeOrdered = orderedPool;
    if (!fullPool) {
      const cached = getCachedMembersIndex()?.atlasMembers;
      if (cached && cached.length > 0) {
        setFullPool(cached);
        const spotlight = cached.filter((a) => a.featured && a.avatar);
        const rest = cached.filter((a) => !(a.featured && a.avatar));
        activeOrdered = [...spotlight, ...rest];
      } else {
        loadMembersIndexClient()
          .then((bundle) => setFullPool(bundle.atlasMembers))
          .catch(() => {});
      }
    }
    if (activeOrdered.length <= 1) return;
    let next = Math.floor(Math.random() * activeOrdered.length);
    if (next === index) next = (index + 1) % activeOrdered.length;
    setIndex(next);
    setPulseKey((k) => k + 1);
  }

  return (
    <div className="rounded-[3px] border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="font-mono-num text-xs tracking-[0.1em] text-text-3">
          思想偶遇 · {noLabel}
        </span>
        <button
          type="button"
          onClick={shuffle}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-[3px] border border-border bg-bg px-2.5 text-xs font-medium text-text transition-colors hover:border-control hover:bg-surface-2"
        >
          <span>换一位</span>
          <IconShuffle size={13} />
        </button>
      </div>

      <div key={pulseKey} className="spring-swap mt-5">
        <div className="flex items-start gap-4">
          <SmartLink
            href={`/members/${current.id}/`}
            className="w-24 shrink-0 no-underline sm:w-28"
          >
            <Mark
              mark={current.mark}
              avatar={current.avatar}
              name={current.name}
              catalogNo={current.catalog_no}
              articleCount={current.article_count}
              saved={isSaved}
              variant="plate"
              sizes="(max-width: 640px) 96px, 112px"
              priority={priority}
            />
          </SmartLink>
          <div className="min-w-0 flex-1">
            <p className="font-mono-num text-xs text-text-3">
              收录 {current.article_count} 篇
            </p>
            <h2 className="font-serif-display mt-1 text-xl font-bold leading-snug tracking-tight text-text">
              <PreviewTrigger
                target={{ kind: "author", id: current.id }}
                className="font-serif-display font-bold text-text"
              >
                {current.name}
              </PreviewTrigger>
            </h2>
            {current.name_en && current.name_en !== current.name ? (
              <p className="truncate text-xs text-text-3" lang="en">
                {current.name_en}
              </p>
            ) : null}
            <p className="mt-2 text-xs leading-relaxed text-text-2">
              {current.role}
            </p>
          </div>
        </div>

        {/* 思维模型 / 透镜标签 */}
        {current.lens.length ? (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {current.lens.slice(0, 3).map((item) => (
              <span
                key={item}
                className="rounded-[2px] border border-border bg-surface-2 px-2 py-0.5 text-xs text-text-2"
              >
                {item}
              </span>
            ))}
          </div>
        ) : null}

        {current.quote_hook ? (
          <blockquote className="mt-4 rounded-[3px] border-l-2 border-accent bg-surface-2 p-3.5 text-sm leading-relaxed text-text">
            {current.quote_hook}
          </blockquote>
        ) : null}

        {current.sig_id && current.sig_title ? (
          <div className="mt-3 rounded-[2px] border border-border bg-bg px-3 py-2 text-xs">
            <span className="font-mono-num inline-flex items-center gap-1 text-[11px] text-text-3">
              <IconEye size={12} />
              <span>代表作</span>
            </span>
            <PreviewTrigger
              target={{ kind: "article", id: current.sig_id }}
              className="mt-0.5 block font-medium text-text"
            >
              《{current.sig_title}》
            </PreviewTrigger>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {current.primary_dilemmas.map((did) => (
            <SmartLink
              key={did}
              href={`/dilemmas/${did}/`}
              className="rounded-[2px] bg-[var(--accent-soft)] px-2 py-0.5 text-xs text-accent-soft-text no-underline transition-opacity hover:opacity-85"
            >
              {dilemmaNames[did] || did}
            </SmartLink>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <SmartLink
            href={`/members/${current.id}/`}
            className="inline-flex items-center gap-1 text-xs font-medium text-text no-underline hover:text-accent"
          >
            <span>人物志</span>
            <IconArrowRight size={13} />
          </SmartLink>
          <RoundtableSeatButton
            authorId={current.id}
            authorName={current.name}
            compact
          />
        </div>
      </div>
    </div>
  );
}
