"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { IconExternal } from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { ReadToggle } from "@/components/ReadToggle";
import { formatArticleDate, readingMinutes } from "@/lib/format";
import type { LandingStickyNote } from "@/lib/home-showcase";

type GroupTab = {
  id: string;
  name: string;
};

type Props = {
  notes: LandingStickyNote[];
  groups: GroupTab[];
  totalArticleCount: number;
};

const INITIAL_VISIBLE = 9;
const LOAD_STEP = 9;

function shortGroupLabel(name: string): string {
  return name.replace(/^关于/, "");
}

function TapeDecoration({
  style,
}: {
  style: LandingStickyNote["tapeStyle"];
}) {
  if (style === "pin") {
    return <span aria-hidden="true" className="sticky-pin" />;
  }
  const modifier =
    style === "washi-left"
      ? "sticky-tape--left"
      : style === "washi-right"
        ? "sticky-tape--right"
        : "sticky-tape--center";
  return <span aria-hidden="true" className={`sticky-tape ${modifier}`} />;
}

export function LandingStickyNotes({
  notes,
  groups,
  totalArticleCount,
}: Props) {
  const [activeGroup, setActiveGroup] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);

  const filtered = useMemo(() => {
    if (activeGroup === "all") return notes;
    return notes.filter((n) => n.group_id === activeGroup);
  }, [activeGroup, notes]);

  const shown = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - shown.length);

  return (
    <section
      id="latest-notes"
      className="reveal-on-scroll mx-auto max-w-[1200px] border-t border-border px-5 py-20 sm:px-10 sm:py-28"
    >
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h2 className="font-serif-display text-2xl font-semibold tracking-[0.06em] text-text sm:text-[2rem]">
            最新收录
          </h2>
          <p className="mt-2 text-sm text-text-2">
            把经得起时间检验的长文摘成书桌便签：悬停标题或思维模型可就地展开双层预览。
          </p>
        </div>
        <Link
          href="/articles/"
          className="border-b border-border pb-0.5 text-sm text-text-2 no-underline transition-colors hover:border-text hover:text-text"
        >
          全部 {totalArticleCount} 篇文章时间线 →
        </Link>
      </div>

      {/* 分类筛选胶囊 */}
      <div
        role="group"
        aria-label="按主题筛选最新收录便签"
        className="mb-10 flex flex-wrap gap-2"
      >
        <button
          type="button"
          aria-pressed={activeGroup === "all"}
          onClick={() => {
            setActiveGroup("all");
            setVisibleCount(INITIAL_VISIBLE);
          }}
          className={`min-h-9 rounded-[6px] border px-4 py-1.5 text-sm transition-colors ${
            activeGroup === "all"
              ? "border-text bg-text font-medium text-bg"
              : "border-border bg-surface/55 text-text-2 hover:border-control hover:text-text"
          }`}
        >
          全部
        </button>
        {groups.map((g) => {
          const active = activeGroup === g.id;
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setActiveGroup(g.id);
                setVisibleCount(INITIAL_VISIBLE);
              }}
              className={`min-h-9 rounded-[6px] border px-4 py-1.5 text-sm transition-colors ${
                active
                  ? "border-text bg-text font-medium text-bg"
                  : "border-border bg-surface/55 text-text-2 hover:border-control hover:text-text"
              }`}
            >
              {shortGroupLabel(g.name)}
            </button>
          );
        })}
      </div>

      {/* 仿真书桌便利贴瀑布流 */}
      <div className="sticky-wall-masonry pt-3">
        {shown.map((note, idx) => {
          const dateInfo = formatArticleDate(
            note.published_at,
            note.date_status,
          );
          const readMin = readingMinutes(note.est_minutes, note.char_count);

          return (
            <div key={note.id} className="sticky-note-slot">
              <article
                style={{ "--note-tilt": `${note.tiltDeg}deg` } as React.CSSProperties}
                className={`sticky-note sticky-note--${note.tone}`}
              >
              <TapeDecoration style={note.tapeStyle} />
              <span aria-hidden="true" className="sticky-note-curl" />

              <div className="px-6 pb-4 pt-6">
                <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-num tracking-[0.08em] text-text-3">
                    NOTE · {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {note.is_signature ? (
                      <span className="rounded-[3px] border border-accent/40 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10.5px] font-medium text-accent-soft-text">
                        代表篇
                      </span>
                    ) : null}
                    {note.url ? (
                      <a
                        href={note.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`打开《${note.title}》原文`}
                        className="inline-flex items-center gap-0.5 rounded-[3px] border border-border/80 bg-bg/60 px-1.5 py-0.5 text-[10.5px] text-text-2 no-underline transition-colors hover:border-accent hover:text-accent"
                      >
                        <span>原文</span>
                        <IconExternal size={10} />
                      </a>
                    ) : null}
                  </div>
                </div>

                <h3 className="font-serif-display text-[1.15rem] font-semibold leading-[1.52] text-text">
                  <PreviewTrigger
                    target={{ kind: "article", id: note.id }}
                    className="font-serif-display font-semibold text-text"
                  >
                    {note.title}
                  </PreviewTrigger>
                </h3>

                {note.summary ? (
                  <p className="mt-3 text-[13.5px] leading-[1.85] text-text-2">
                    {note.summary}
                  </p>
                ) : null}

                {note.mental_models.length > 0 ? (
                  <ul className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-accent">
                    {note.mental_models.map((model) => (
                      <li key={model} className="inline-flex items-center gap-1">
                        <span aria-hidden="true" className="text-[9px] opacity-80">
                          ✦
                        </span>
                        <PreviewTrigger
                          target={{
                            kind: "model",
                            id: model,
                            sourceArticleId: note.id,
                          }}
                          className="text-xs text-accent"
                        >
                          {model}
                        </PreviewTrigger>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              <footer className="flex items-center justify-between gap-2 border-t border-dashed border-border/90 px-6 pb-5 pt-3">
                <PreviewTrigger
                  target={{ kind: "author", id: note.author_id }}
                  className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-text no-underline hover:text-accent"
                >
                  <Mark
                    mark={note.author_mark}
                    avatar={note.author_avatar}
                    variant="circle"
                    size={26}
                  />
                  <span className="truncate">{note.author_name}</span>
                </PreviewTrigger>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono-num whitespace-nowrap text-[11.5px] text-text-2">
                    {dateInfo.text} · {readMin}
                  </span>
                  <ReadToggle articleId={note.id} title={note.title} compact />
                </div>
              </footer>
              </article>
            </div>
          );
        })}
      </div>

      {remaining > 0 ? (
        <div className="mt-8 flex justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + LOAD_STEP)}
            className="btn-ghost"
          >
            再贴 {Math.min(LOAD_STEP, remaining)} 张便签
          </button>
        </div>
      ) : null}
    </section>
  );
}
