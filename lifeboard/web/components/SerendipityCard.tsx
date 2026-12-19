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
  const noLabel =
    typeof current.catalog_no === "number"
      ? `NO.${String(current.catalog_no).padStart(3, "0")}`
      : `${current.article_count} 篇`;

  function shuffle() {
    if (pool.length <= 1) return;
    let next = Math.floor(Math.random() * pool.length);
    if (next === index) next = (index + 1) % pool.length;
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
              catalogNo={current.catalog_no}
              articleCount={current.article_count}
              saved={isSaved}
              variant="plate"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="font-mono-num text-xs text-text-3">
              收录 {current.article_count} 篇
            </p>
            <h2 className="mt-1 text-xl font-semibold leading-snug tracking-tight text-text">
              <Link
                href={`/members/${current.id}/`}
                className="no-underline hover:underline"
              >
                {current.name}
              </Link>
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

        {current.when_to_consult ? (
          <p className="mt-3 text-xs leading-relaxed text-text-2">
            <span className="font-medium text-text">何时请教：</span>
            {current.when_to_consult}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {current.primary_dilemmas.map((did) => (
            <Link
              key={did}
              href={`/dilemmas/${did}/`}
              className="rounded-[2px] bg-[var(--accent-soft)] px-2 py-0.5 text-xs text-accent-soft-text no-underline transition-opacity hover:opacity-85"
            >
              {dilemmaNames[did] || did}
            </Link>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <Link
            href={`/members/${current.id}/`}
            className="text-xs font-medium text-text no-underline hover:text-accent"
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
