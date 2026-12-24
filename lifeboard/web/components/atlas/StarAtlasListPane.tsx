"use client";

import { memo, type RefObject } from "react";
import { IconArrowRight, IconExternal } from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { RoundtableSeatButton } from "@/components/RoundtableSeatButton";
import { SmartLink } from "@/components/SmartLink";
import type {
  AtlasFocus,
  AtlasSortMode,
  ZoneRoleFilter,
} from "@/lib/atlas-graph";
import { formatArticleDate, readingMinutes } from "@/lib/format";
import type {
  AtlasMemberNode,
  AtlasSector,
  AtlasZone,
  TagDef,
} from "@/lib/types";

export type BriefingMeta = {
  kicker: string;
  title: string;
  desc: string;
  sector: AtlasSector | null;
  zone: AtlasZone | null;
  member: AtlasMemberNode | null;
};

type RowProps = {
  member: AtlasMemberNode;
  realIndex: number;
  itemHeight: number;
  isActiveStar: boolean;
  isL3: boolean;
  isPinned: boolean;
  isSeated: boolean;
  isPrimaryInZone: boolean;
  onHoverCard: (id: string | null) => void;
};

const StarAtlasListRow = memo(function StarAtlasListRow({
  member: m,
  realIndex,
  itemHeight,
  isActiveStar,
  isL3,
  isPinned,
  isSeated,
  isPrimaryInZone,
  onHoverCard,
}: RowProps) {
  const sigDate = m.sig_title
    ? formatArticleDate(m.sig_date, m.sig_status)
    : null;

  return (
    <article
      data-member-id={m.id}
      data-list-index={realIndex}
      onMouseEnter={() => onHoverCard(m.id)}
      onMouseLeave={() => onHoverCard(null)}
      style={{ height: `${itemHeight}px` }}
      className={`flex flex-col justify-between overflow-hidden border-b border-border/80 px-3.5 py-2 text-xs transition-colors ${
        isL3 || isPinned
          ? "bg-[var(--accent-soft)]/70 shadow-[inset_3px_0_0_var(--accent)]"
          : isActiveStar
            ? "bg-surface shadow-[inset_2px_0_0_color-mix(in_oklab,var(--accent)_45%,transparent)]"
            : "bg-surface"
      }`}
    >
      {/* Row 1: 印章 + 序号 + 姓名 + 徽章 + 简介 + 紧凑入席 */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Mark
            mark={m.mark}
            avatar={m.avatar}
            name={m.name}
            saved={isSeated}
            variant="square"
            size={30}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-mono-num shrink-0 text-[10px] text-text-3">
                #{String(realIndex + 1).padStart(3, "0")}
              </span>
              <PreviewTrigger
                target={{ kind: "author", id: m.id }}
                className="font-serif-display truncate text-[13.5px] font-bold text-text"
              >
                {m.name}
              </PreviewTrigger>
              {isPrimaryInZone ? (
                <span className="shrink-0 rounded-[4px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[9.5px] font-medium leading-none text-accent-soft-text">
                  主攻
                </span>
              ) : null}
            </div>
            <p className="truncate text-[11px] leading-tight text-text-3">
              {m.role}
            </p>
          </div>
        </div>

        <RoundtableSeatButton
          authorId={m.id}
          authorName={m.name}
          compact
          dense
        />
      </div>

      {/* Row 2: 2 个透镜标签 + 一句话咨询时机 */}
      <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
        {m.lens.slice(0, 2).map((l) => (
          <span
            key={l}
            className="shrink-0 rounded-[4px] bg-surface-2 px-1.5 py-0.5 text-[10px] leading-none text-text-2"
          >
            {l}
          </span>
        ))}
        <span className="truncate text-[11px] text-text-2">
          {m.when_to_consult}
        </span>
      </div>

      {/* Row 3: 代表作单行递归预览 + 原文 + 人物志 */}
      <div className="flex min-w-0 items-center justify-between gap-2 text-[10.5px]">
        {m.sig_id && m.sig_title ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
            <PreviewTrigger
              target={{ kind: "article", id: m.sig_id }}
              className="truncate font-medium text-text"
            >
              《{m.sig_title}》
            </PreviewTrigger>
            <span className="font-mono-num hidden shrink-0 text-[10px] text-text-3 sm:inline">
              {sigDate?.text} · {readingMinutes(m.sig_minutes)}
            </span>
            {m.sig_url ? (
              <a
                href={m.sig_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-0.5 text-text-3 no-underline hover:text-accent"
              >
                <span>原文</span>
                <IconExternal size={11} />
              </a>
            ) : null}
          </div>
        ) : (
          <span className="text-text-3">暂无代表作摘录</span>
        )}

        <div className="flex shrink-0 items-center gap-2">
          <SmartLink
            href={`/members/${m.id}/`}
            className="inline-flex items-center gap-0.5 font-medium text-text-2 no-underline hover:text-accent"
          >
            <span>人物志({m.article_count})</span>
            <IconArrowRight size={11} />
          </SmartLink>
        </div>
      </div>
    </article>
  );
});

type PaneProps = {
  immersive: boolean;
  briefingMeta: BriefingMeta;
  focus: AtlasFocus;
  tagById: Record<string, TagDef>;
  sortMode: AtlasSortMode;
  zoneRoleFilter: ZoneRoleFilter;
  scanRangeLabel: string;
  progressPct: number;
  canScrollTop: boolean;
  totalCount: number;
  totalListHeight: number;
  offsetY: number;
  itemHeight: number;
  safeRenderStart: number;
  virtualSlice: AtlasMemberNode[];
  activeStarIdSet: ReadonlySet<string>;
  spotlightId: string | null;
  pinnedSpotlightId: string | null;
  seatedSet: ReadonlySet<string>;
  listScrollRef: RefObject<HTMLDivElement | null>;
  listWrapperRef: RefObject<HTMLDivElement | null>;
  onDesktopScroll: () => void;
  onSetFocus: (next: AtlasFocus) => void;
  onToggleNodeFocus: (next: AtlasFocus) => void;
  onSetSortMode: (mode: AtlasSortMode) => void;
  onSetZoneRoleFilter: (role: ZoneRoleFilter) => void;
  onLaunchZoneDebate: () => void;
  onScrollListToTop: () => void;
  onHoverCard: (id: string | null) => void;
};

export const StarAtlasListPane = memo(function StarAtlasListPane({
  immersive,
  briefingMeta,
  focus,
  tagById,
  sortMode,
  zoneRoleFilter,
  scanRangeLabel,
  progressPct,
  canScrollTop,
  totalCount,
  totalListHeight,
  offsetY,
  itemHeight,
  safeRenderStart,
  virtualSlice,
  activeStarIdSet,
  spotlightId,
  pinnedSpotlightId,
  seatedSet,
  listScrollRef,
  listWrapperRef,
  onDesktopScroll,
  onSetFocus,
  onToggleNodeFocus,
  onSetSortMode,
  onSetZoneRoleFilter,
  onLaunchZoneDebate,
  onScrollListToTop,
  onHoverCard,
}: PaneProps) {
  return (
    <aside
      aria-label="星图档案简报舱"
      className={`mt-3 flex flex-col overflow-hidden rounded-[10px] border border-border bg-surface shadow-[0_8px_24px_-18px_rgba(58,47,39,0.2)] lg:col-span-5 lg:mt-0 ${
        immersive ? "lg:h-[796px]" : "lg:h-[756px]"
      }`}
    >
      <div className="border-b border-border px-3.5 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono-num text-[10.5px] tracking-[0.1em] text-accent">
              {briefingMeta.kicker}
            </p>
            <h3 className="font-serif-display mt-0.5 truncate text-base font-bold text-text">
              {briefingMeta.title}
            </h3>
          </div>
          {focus ? (
            <button
              type="button"
              onClick={() => onToggleNodeFocus(null)}
              className="shrink-0 text-[11px] text-accent underline underline-offset-4"
            >
              全部
            </button>
          ) : null}
        </div>
        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-text-2">
          {briefingMeta.desc}
        </p>

        {/* 星域子标签下钻胶囊 */}
        {briefingMeta.sector ? (
          <div className="mt-2 flex flex-wrap gap-1 border-t border-border/80 pt-2">
            <button
              type="button"
              aria-pressed={focus?.type === "sector" && !focus.tagId}
              onClick={() =>
                onSetFocus({
                  type: "sector",
                  id: briefingMeta.sector!.id,
                })
              }
              className={`rounded-[5px] border px-2 py-0.5 text-[10.5px] transition-colors ${
                focus?.type === "sector" && !focus.tagId
                  ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                  : "border-border bg-bg text-text-2 hover:border-control"
              }`}
            >
              全部
            </button>
            {briefingMeta.sector.tagIds.map((tid) => {
              const t = tagById[tid];
              if (!t) return null;
              const active = focus?.type === "sector" && focus.tagId === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onSetFocus({
                      type: "sector",
                      id: briefingMeta.sector!.id,
                      tagId: active ? undefined : tid,
                    })
                  }
                  className={`rounded-[5px] border px-2 py-0.5 text-[10.5px] transition-colors ${
                    active
                      ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "border-border bg-bg text-text-2 hover:border-control"
                  }`}
                >
                  #{t.name} ({t.author_count})
                </button>
              );
            })}
          </div>
        ) : null}

        {/* 交战区专属主攻/侧翼筛选与行动按钮 */}
        {briefingMeta.zone ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2">
            <div className="inline-flex rounded-[6px] border border-border bg-bg p-0.5 text-[10.5px]">
              {(
                [
                  ["all", `全部 ${briefingMeta.zone.allMemberIds.length}`],
                  [
                    "primary",
                    `主攻 ${briefingMeta.zone.primaryMemberIds.length}`,
                  ],
                  [
                    "secondary",
                    `侧翼 ${briefingMeta.zone.secondaryMemberIds.length}`,
                  ],
                ] as const
              ).map(([role, label]) => (
                <button
                  key={role}
                  type="button"
                  aria-pressed={zoneRoleFilter === role}
                  onClick={() => onSetZoneRoleFilter(role)}
                  className={`rounded-[4px] px-2 py-0.5 transition-colors ${
                    zoneRoleFilter === role
                      ? "bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "text-text-3 hover:text-text"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onLaunchZoneDebate}
                className="btn-primary min-h-7 px-2.5 py-0.5 text-[11px]"
              >
                发起圆桌 →
              </button>
              <SmartLink
                href={`/dilemmas/${briefingMeta.zone.id}/`}
                className="text-[11px] text-text-2 underline underline-offset-4 hover:text-accent"
              >
                专题馆
              </SmartLink>
            </div>
          </div>
        ) : null}

        {/* 移动端排序切换 + 扫描实时遥测 */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-text-3">
          <span className="font-mono-num">
            星窗 <strong className="text-text">{scanRangeLabel}</strong> · 连续滚览
          </span>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-[6px] border border-border bg-bg p-0.5 text-[10px] sm:hidden">
              {(
                [
                  ["relevance", "综合"],
                  ["latest", "最新"],
                  ["articles", "篇数"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={sortMode === k}
                  onClick={() => onSetSortMode(k)}
                  className={`rounded-[4px] px-1.5 py-0.5 ${
                    sortMode === k
                      ? "bg-surface-2 font-medium text-text"
                      : "text-text-3"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {canScrollTop ? (
              <button
                type="button"
                onClick={onScrollListToTop}
                className="text-accent hover:underline"
              >
                ↑ 回顶
              </button>
            ) : null}
          </div>
        </div>

        {/* 2px 扫描进度指示条 */}
        <div
          aria-hidden="true"
          className="mt-1.5 h-[2px] w-full overflow-hidden rounded-full bg-surface-2"
        >
          <div
            className="h-full bg-accent transition-[width] duration-150"
            style={{ width: `${progressPct.toFixed(1)}%` }}
          />
        </div>
      </div>

      {/* 无分页全量虚拟滚动列表 */}
      <div
        ref={listScrollRef}
        onScroll={onDesktopScroll}
        className="lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
      >
        {totalCount === 0 ? (
          <div className="p-8 text-center text-xs text-text-3">
            当前筛选条件下暂无匹配委员。
          </div>
        ) : (
          <div
            ref={listWrapperRef}
            className="relative w-full"
            style={{ height: `${totalListHeight}px` }}
          >
            <div
              className="absolute left-0 right-0 top-0"
              style={{ transform: `translateY(${offsetY}px)` }}
            >
              {virtualSlice.map((m, i) => {
                const realIndex = safeRenderStart + i;
                return (
                  <StarAtlasListRow
                    key={m.id}
                    member={m}
                    realIndex={realIndex}
                    itemHeight={itemHeight}
                    isActiveStar={activeStarIdSet.has(m.id)}
                    isL3={spotlightId === m.id}
                    isPinned={pinnedSpotlightId === m.id}
                    isSeated={seatedSet.has(m.id)}
                    isPrimaryInZone={Boolean(
                      briefingMeta.zone &&
                        m.primary_dilemmas.includes(briefingMeta.zone.id),
                    )}
                    onHoverCard={onHoverCard}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
});
