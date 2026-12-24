"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StickyNoteCard } from "@/components/StickyNoteCard";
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
const ROW_STAGGER_PX = [0, 8, 3, 6, 0, 9] as const;

function shortGroupLabel(name: string): string {
  return name.replace(/^关于/, "");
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
            把经得起时间检验的长文摘成书桌便签：按发布日期严格倒序排布，悬停标题或思维模型可就地展开双层预览。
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

      {/* 仿真书桌便利贴墙（行优先时间倒序，胶带/折角永不跨列裁切） */}
      <div className="sticky-wall-grid pt-2">
        {shown.map((note, idx) => (
          <StickyNoteCard
            key={note.id}
            id={note.id}
            indexLabel={`NOTE · ${String(idx + 1).padStart(2, "0")}`}
            title={note.title}
            summary={note.summary}
            publishedAt={note.published_at}
            dateStatus={note.date_status}
            estMinutes={note.est_minutes}
            charCount={note.char_count}
            url={note.url}
            mentalModels={note.mental_models}
            isSignature={note.is_signature}
            authorId={note.author_id}
            authorName={note.author_name}
            authorAvatar={note.author_avatar}
            authorMark={note.author_mark}
            tone={note.tone}
            tiltDeg={note.tiltDeg}
            tapeStyle={note.tapeStyle}
            verticalOffsetPx={ROW_STAGGER_PX[idx % ROW_STAGGER_PX.length]}
          />
        ))}
      </div>

      {remaining > 0 ? (
        <div className="mt-12 flex justify-center">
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
