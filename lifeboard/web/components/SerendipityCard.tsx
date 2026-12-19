"use client";

import Link from "next/link";
import { useState } from "react";
import { Mark } from "@/components/Mark";
import { SaveButton } from "@/components/SaveButton";
import { useSavedStore } from "@/lib/saved-storage";
import type { MemberCardItem } from "@/lib/types";

type Props = {
  pool: MemberCardItem[];
  dilemmaNames: Record<string, string>;
};

export function SerendipityCard({ pool, dilemmaNames }: Props) {
  const [index, setIndex] = useState(0);
  const [pulseKey, setPulseKey] = useState(0);
  const saved = useSavedStore();

  const current = pool[index] ?? pool[0];
  if (!current) return null;

  const isSaved = saved.members.some((m) => m.id === current.id);

  function shuffle() {
    if (pool.length <= 1) return;
    let next = Math.floor(Math.random() * pool.length);
    if (next === index) next = (index + 1) % pool.length;
    setIndex(next);
    setPulseKey((k) => k + 1);
  }

  return (
    <div className="border border-rule bg-paper-2/70 p-5 sm:p-6">
      <div className="flex items-center justify-between border-b border-rule pb-3">
        <span className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
          随机翻阅 · SERENDIPITY
        </span>
        <button
          type="button"
          onClick={shuffle}
          className="inline-flex items-center gap-1 text-xs text-ink-2 transition-colors hover:text-cinnabar"
        >
          <span>换一位</span>
          <span aria-hidden="true">↻</span>
        </button>
      </div>

      <div key={pulseKey} className="animate-plate mt-5">
        <div className="flex items-start gap-4">
          <Link
            href={`/members/${current.id}/`}
            className="w-24 shrink-0 no-underline sm:w-28"
          >
            <Mark
              mark={current.mark}
              avatar={current.avatar}
              name={current.name}
              articleCount={current.article_count}
              saved={isSaved}
              variant="plate"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="font-mono-num text-[11px] text-ink-3">
              收录 {current.article_count} 篇
            </p>
            <h2 className="mt-1 font-serif text-xl font-semibold leading-snug text-ink">
              <Link
                href={`/members/${current.id}/`}
                className="no-underline hover:underline"
              >
                {current.name}
              </Link>
            </h2>
            {current.name_en && current.name_en !== current.name ? (
              <p className="truncate text-xs text-ink-3" lang="en">
                {current.name_en}
              </p>
            ) : null}
            <p className="mt-2 text-xs leading-relaxed text-ink-2">
              {current.role}
            </p>
          </div>
        </div>

        {current.quote_hook ? (
          <p className="mt-4 border-l-2 border-cinnabar/70 pl-3 font-serif text-sm leading-relaxed text-ink">
            {current.quote_hook}
          </p>
        ) : null}

        {current.when_to_consult ? (
          <p className="mt-3 text-xs leading-relaxed text-ink-2">
            <span className="text-ink-3">何时请教：</span>
            {current.when_to_consult}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {current.primary_dilemmas.map((did) => (
            <Link
              key={did}
              href={`/dilemmas/${did}/`}
              className="rounded-[1px] border border-rule bg-paper px-2 py-0.5 text-[11px] text-ink-2 no-underline transition-colors hover:border-control hover:text-ink"
            >
              {dilemmaNames[did] || did}
            </Link>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-rule pt-4">
          <Link
            href={`/members/${current.id}/`}
            className="text-xs font-medium text-ink no-underline hover:text-cinnabar"
          >
            翻开人物志 →
          </Link>
          <SaveButton
            authorId={current.id}
            authorName={current.name}
            compact
          />
        </div>
      </div>
    </div>
  );
}
