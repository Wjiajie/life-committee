"use client";

import Link from "next/link";
import { memo, useMemo, useState } from "react";
import { IconAtlas, IconSearch, IconZone } from "@/components/Icons";
import type { AtlasFocus, AtlasSortMode } from "@/lib/atlas-graph";
import type {
  AtlasMemberNode,
  AtlasMode,
  AtlasSector,
  AtlasTheme,
  AtlasZone,
} from "@/lib/types";

type ToolbarProps = {
  mode: AtlasMode;
  isCosmic: boolean;
  sortMode: AtlasSortMode;
  zoom: number;
  immersive: boolean;
  members: AtlasMemberNode[];
  onModeChange: (next: AtlasMode) => void;
  onThemeToggle: (next: AtlasTheme) => void;
  onSortModeChange: (next: AtlasSortMode) => void;
  onZoomStep: (delta: number) => void;
  onResetCamera: () => void;
  onSelectSearchMember: (id: string) => void;
};

export const StarAtlasToolbar = memo(function StarAtlasToolbar({
  mode,
  isCosmic,
  sortMode,
  zoom,
  immersive,
  members,
  onModeChange,
  onThemeToggle,
  onSortModeChange,
  onZoomStep,
  onResetCamera,
  onSelectSearchMember,
}: ToolbarProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const searchIndex = useMemo(
    () =>
      members.map((m) => ({
        member: m,
        hay: `${m.name} ${m.name_en || ""} ${m.role} ${m.catalog_no || ""} ${m.lens.join(" ")}`.toLowerCase(),
      })),
    [members],
  );

  const searchHits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    const out: AtlasMemberNode[] = [];
    for (let i = 0; i < searchIndex.length; i++) {
      if (searchIndex[i].hay.includes(q)) {
        out.push(searchIndex[i].member);
        if (out.length >= 7) break;
      }
    }
    return out;
  }, [searchIndex, searchTerm]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[10px] border border-border bg-surface p-3 shadow-[0_6px_18px_-14px_rgba(58,47,39,0.18)]">
      <div
        role="group"
        aria-label="星图模式切换：星域与交战区"
        className="inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5 text-xs"
      >
        <button
          type="button"
          aria-pressed={mode === "sectors"}
          onClick={() => onModeChange("sectors")}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-[5px] px-3 font-medium transition-colors ${
            mode === "sectors"
              ? "bg-text text-bg shadow-xs"
              : "text-text-2 hover:text-text"
          }`}
        >
          <IconAtlas size={13} />
          <span>星域</span>
          <span className="font-mono-num opacity-75">6×30</span>
        </button>
        <button
          type="button"
          aria-pressed={mode === "zones"}
          onClick={() => onModeChange("zones")}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-[5px] px-3 font-medium transition-colors ${
            mode === "zones"
              ? "bg-accent text-accent-fg shadow-xs"
              : "text-text-2 hover:text-text"
          }`}
        >
          <IconZone size={13} />
          <span>交战区</span>
          <span className="font-mono-num opacity-75">15</span>
        </button>
      </div>

      {/* 星海快速锁星搜索 */}
      <div className="relative min-w-[200px] max-w-sm flex-1">
        <label htmlFor="atlas-star-search" className="sr-only">
          在 {members.length} 颗恒星中搜索并锁定委员
        </label>
        <IconSearch
          size={14}
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-3"
        />
        <input
          id="atlas-star-search"
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={`搜 ${members.length} 位委员`}
          className="min-h-9 w-full rounded-[6px] border border-border bg-bg py-1.5 pl-8 pr-3 text-xs text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
        />
        {searchHits.length > 0 ? (
          <ul
            role="listbox"
            aria-label="星海检索命中"
            className="absolute left-0 right-0 top-full z-40 mt-1 max-h-60 overflow-y-auto rounded-[8px] border border-border bg-surface p-1 shadow-xl"
          >
            {searchHits.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSearchMember(m.id);
                    setSearchTerm("");
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-[5px] px-2.5 py-1.5 text-left text-xs hover:bg-surface-2"
                >
                  <span className="truncate font-medium text-text">
                    {m.name}
                  </span>
                  <span className="font-mono-num shrink-0 text-[10.5px] text-text-3">
                    {typeof m.catalog_no === "number"
                      ? `NO.${String(m.catalog_no).padStart(3, "0")}`
                      : `${m.article_count}篇`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/* 视口控制按钮组 */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <div className="inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5">
          <button
            type="button"
            aria-pressed={!isCosmic}
            onClick={() => onThemeToggle("archival")}
            className={`min-h-7 rounded-[5px] px-2.5 text-[11.5px] transition-colors ${
              !isCosmic
                ? "bg-surface font-medium text-text"
                : "text-text-3 hover:text-text"
            }`}
          >
            宣纸星盘
          </button>
          <button
            type="button"
            aria-pressed={isCosmic}
            onClick={() => onThemeToggle("cosmic")}
            className={`min-h-7 rounded-[5px] px-2.5 text-[11.5px] transition-colors ${
              isCosmic
                ? "bg-surface font-medium text-text"
                : "text-text-3 hover:text-text"
            }`}
          >
            深空夜盘
          </button>
        </div>

        <div
          role="group"
          aria-label="右侧列表与星海扫描排序"
          className="hidden items-center rounded-[6px] border border-border bg-bg p-0.5 sm:inline-flex"
        >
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
              onClick={() => onSortModeChange(k)}
              className={`min-h-7 rounded-[4px] px-2 text-[11px] transition-colors ${
                sortMode === k
                  ? "bg-surface-2 font-medium text-text"
                  : "text-text-3 hover:text-text"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="hidden items-center rounded-[6px] border border-border bg-bg sm:inline-flex">
          <button
            type="button"
            aria-label="缩小星图"
            onClick={() => onZoomStep(-0.15)}
            className="min-h-8 px-2 font-mono text-text-2 hover:text-text"
          >
            −
          </button>
          <span className="font-mono-num border-x border-border px-2 text-[11px] text-text-3">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="放大星图"
            onClick={() => onZoomStep(0.15)}
            className="min-h-8 px-2 font-mono text-text-2 hover:text-text"
          >
            +
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setSearchTerm("");
            onResetCamera();
          }}
          className="min-h-8 rounded-[6px] border border-border bg-bg px-2.5 text-[11.5px] text-text-2 transition-colors hover:border-accent hover:text-accent"
        >
          重置坐标
        </button>

        {!immersive ? (
          <Link
            href="/atlas/"
            className="inline-flex min-h-8 items-center rounded-[6px] border border-accent/50 bg-[var(--accent-soft)] px-2.5 text-[11.5px] font-medium text-accent-soft-text no-underline hover:opacity-85"
          >
            全幅指挥舱 →
          </Link>
        ) : null}
      </div>
    </div>
  );
});

type QuickLockProps = {
  mode: AtlasMode;
  focus: AtlasFocus;
  sectors: AtlasSector[];
  zones: AtlasZone[];
  onToggleNodeFocus: (next: AtlasFocus) => void;
};

export const StarAtlasQuickLockBar = memo(function StarAtlasQuickLockBar({
  mode,
  focus,
  sectors,
  zones,
  onToggleNodeFocus,
}: QuickLockProps) {
  return (
    <div className="rounded-[10px] border border-border bg-surface p-3.5 shadow-[0_6px_18px_-14px_rgba(58,47,39,0.18)]">
      <div className="mb-2 flex items-center justify-between gap-2 text-[11.5px]">
        <span className="font-mono-num text-text-3">
          {mode === "sectors"
            ? "QUICK LOCK · 6 大星域快捷点亮"
            : "QUICK LOCK · 15 项交战区快捷点亮"}
        </span>
        {focus ? (
          <button
            type="button"
            onClick={() => onToggleNodeFocus(null)}
            className="text-accent underline underline-offset-4"
          >
            返回全览
          </button>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {mode === "sectors"
          ? sectors.map((sec) => {
              const active = focus?.type === "sector" && focus.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onToggleNodeFocus({ type: "sector", id: sec.id })
                  }
                  className={`min-h-8 rounded-[6px] border px-2.5 text-xs transition-colors ${
                    active
                      ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "border-border bg-bg text-text-2 hover:border-control hover:text-text"
                  }`}
                >
                  {sec.shortName}{" "}
                  <span className="font-mono-num text-[10.5px] opacity-70">
                    ({sec.memberIds.length})
                  </span>
                </button>
              );
            })
          : zones.map((z) => {
              const active = focus?.type === "zone" && focus.id === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onToggleNodeFocus({ type: "zone", id: z.id })
                  }
                  className={`min-h-8 rounded-[6px] border px-2.5 text-xs transition-colors ${
                    active
                      ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "border-border bg-bg text-text-2 hover:border-control hover:text-text"
                  }`}
                >
                  {z.name}{" "}
                  <span className="font-mono-num text-[10.5px] opacity-70">
                    {z.primaryMemberIds.length}
                  </span>
                </button>
              );
            })}
      </div>
    </div>
  );
});
