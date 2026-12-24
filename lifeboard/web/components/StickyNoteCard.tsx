"use client";

import type { CSSProperties } from "react";
import { IconExternal } from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { ReadToggle } from "@/components/ReadToggle";
import { formatArticleDate, readingMinutes } from "@/lib/format";
import type { DateStatus, MarkDef } from "@/lib/types";

export type StickyNoteTone = "cream" | "apricot" | "sage" | "rose" | "butter";
export type StickyNoteTapeStyle =
  | "washi-left"
  | "washi-center"
  | "washi-right"
  | "pin";

export type StickyNoteCardProps = {
  id: string;
  indexLabel: string;
  title: string;
  summary: string;
  publishedAt: string | null;
  dateStatus: DateStatus;
  estMinutes: number | null;
  charCount: number | null;
  url: string | null;
  mentalModels: string[];
  isSignature: boolean;
  authorId: string;
  authorName: string;
  authorAvatar: string | null;
  authorMark?: MarkDef;
  tone: StickyNoteTone;
  tiltDeg: number;
  tapeStyle: StickyNoteTapeStyle;
  /** 微小竖直错落（px），在严格行优先网格下保留手工贴墙的呼吸感 */
  verticalOffsetPx?: number;
  headingLevel?: "h2" | "h3";
};

function compactReadLabel(
  estMinutes: number | null | undefined,
  charCount?: number | null | undefined,
): string {
  const full = readingMinutes(estMinutes, charCount);
  const m = full.match(/(\d+)/);
  return m ? `${m[1]}分` : full;
}

function compactDateLabel(
  publishedAt: string | null | undefined,
  dateStatus?: DateStatus | null,
): string {
  const info = formatArticleDate(publishedAt, dateStatus);
  if (info.isUndated) return "未标日期";
  return info.text.replace(/-/g, ".");
}

function TapeDecoration({ style }: { style: StickyNoteTapeStyle }) {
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

/**
 * 全站共用的仿真书桌便利贴卡片（首页「最新收录」与文章页「便利贴墙」单一归属组件）。
 */
export function StickyNoteCard({
  id,
  indexLabel,
  title,
  summary,
  publishedAt,
  dateStatus,
  estMinutes,
  charCount,
  url,
  mentalModels,
  isSignature,
  authorId,
  authorName,
  authorAvatar,
  authorMark,
  tone,
  tiltDeg,
  tapeStyle,
  verticalOffsetPx = 0,
  headingLevel = "h3",
}: StickyNoteCardProps) {
  const dateText = compactDateLabel(publishedAt, dateStatus);
  const readText = compactReadLabel(estMinutes, charCount);
  const fallbackMark: MarkDef = authorMark ?? {
    glyph: (authorName || authorId || "?").slice(0, 1),
    kind: "person",
    size: "md",
    gap_deg: 90,
    start_deg: 0,
    stroke_scale: 1,
    rotate_deg: 0,
  };
  const Heading = headingLevel;

  return (
    <div
      className="sticky-note-slot"
      style={{ "--note-offset-y": `${verticalOffsetPx}px` } as CSSProperties}
    >
      <article
        style={{ "--note-tilt": `${tiltDeg}deg` } as CSSProperties}
        className={`sticky-note sticky-note--${tone}`}
      >
        <TapeDecoration style={tapeStyle} />
        <span aria-hidden="true" className="sticky-note-curl" />

        <div className="px-5 pb-4 pt-6">
          <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-mono-num tracking-[0.08em] text-text-3">
              {indexLabel}
            </span>
            <div className="flex items-center gap-1.5">
              {isSignature ? (
                <span className="rounded-[4px] border border-accent/40 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10.5px] font-medium text-accent-soft-text">
                  代表篇
                </span>
              ) : null}
              {url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`打开《${title}》原文`}
                  className="inline-flex items-center gap-0.5 rounded-[4px] border border-border/85 bg-bg/65 px-1.5 py-0.5 text-[10.5px] text-text-2 no-underline transition-colors hover:border-accent hover:text-accent"
                >
                  <span>原文</span>
                  <IconExternal size={10} />
                </a>
              ) : null}
            </div>
          </div>

          <Heading className="font-serif-display text-[1.12rem] font-semibold leading-[1.5] text-text">
            <PreviewTrigger
              target={{ kind: "article", id }}
              className="font-serif-display font-semibold text-text"
            >
              {title}
            </PreviewTrigger>
          </Heading>

          {summary ? (
            <p className="mt-2.5 text-[13.5px] leading-[1.82] text-text-2">
              {summary}
            </p>
          ) : null}

          {mentalModels.length > 0 ? (
            <ul className="mt-3.5 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-accent">
              {mentalModels.slice(0, 3).map((model) => (
                <li key={model} className="inline-flex items-center gap-1">
                  <span aria-hidden="true" className="text-[9px] opacity-80">
                    ✦
                  </span>
                  <PreviewTrigger
                    target={{
                      kind: "model",
                      id: model,
                      sourceArticleId: id,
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

        <footer className="flex items-center justify-between gap-2 border-t border-dashed border-border/90 px-5 pb-5 pt-3">
          <PreviewTrigger
            target={{ kind: "author", id: authorId }}
            className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-text no-underline hover:text-accent"
          >
            <Mark
              mark={fallbackMark}
              avatar={authorAvatar}
              variant="circle"
              size={24}
            />
            <span className="truncate">{authorName}</span>
          </PreviewTrigger>

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="font-mono-num whitespace-nowrap text-[11px] text-text-2">
              {dateText} · {readText}
            </span>
            <ReadToggle articleId={id} title={title} compact />
          </div>
        </footer>
      </article>
    </div>
  );
}
