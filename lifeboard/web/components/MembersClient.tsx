"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Mark } from "@/components/Mark";
import { MemberCard } from "@/components/MemberCard";
import { SaveButton } from "@/components/SaveButton";
import { useSavedStore } from "@/lib/saved-storage";
import type { DilemmaGroup, MemberCardItem, TagDef } from "@/lib/types";

type Props = {
  authors: MemberCardItem[];
  groups: DilemmaGroup[];
  tags: TagDef[];
  dilemmaNames: Record<string, string>;
};

type SortKey = "featured" | "latest" | "articles" | "name" | "shuffle";
type ViewMode = "gallery" | "index";

const PAGE_SIZE = 48;

export function MembersClient({ authors, groups, tags, dilemmaNames }: Props) {
  const saved = useSavedStore();
  const [query, setQuery] = useState("");
  const [dilemmaId, setDilemmaId] = useState<string>("all");
  const [tagId, setTagId] = useState<string>("all");
  const [onlyPortrait, setOnlyPortrait] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("featured");
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("gallery");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const savedSet = useMemo(
    () => new Set(saved.members.map((m) => m.id)),
    [saved.members],
  );

  const dilemmaTotal = useMemo(
    () => groups.reduce((sum, g) => sum + g.dilemmas.length, 0),
    [groups],
  );

  const tagsByCategory = useMemo(() => {
    const map = new Map<string, TagDef[]>();
    for (const t of tags) {
      const list = map.get(t.category) ?? [];
      list.push(t);
      map.set(t.category, list);
    }
    return Array.from(map.entries());
  }, [tags]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = authors.filter((a) => {
      if (dilemmaId !== "all" && !a.primary_dilemmas.includes(dilemmaId)) {
        return false;
      }
      if (tagId !== "all" && !a.tags.includes(tagId)) {
        return false;
      }
      if (onlyPortrait && !a.avatar) return false;
      if (onlySaved && !savedSet.has(a.id)) return false;
      if (!needle) return true;
      const hay = [
        a.name,
        a.name_en || "",
        a.id,
        a.role,
        a.quote_hook,
        a.when_to_consult,
        a.lens.join(" "),
        String(a.catalog_no || ""),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(needle);
    });

    const sorted = [...list];
    if (sortBy === "featured") {
      sorted.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          Number(Boolean(b.avatar)) - Number(Boolean(a.avatar)) ||
          b.article_count - a.article_count ||
          a.name.localeCompare(b.name, "zh-Hans"),
      );
    } else if (sortBy === "latest") {
      sorted.sort((a, b) => {
        const da = a.latest_published_at || "";
        const db = b.latest_published_at || "";
        if (da !== db) return db.localeCompare(da);
        return (
          b.article_count - a.article_count ||
          a.name.localeCompare(b.name, "zh-Hans")
        );
      });
    } else if (sortBy === "articles") {
      sorted.sort(
        (a, b) =>
          b.article_count - a.article_count ||
          a.name.localeCompare(b.name, "zh-Hans"),
      );
    } else if (sortBy === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name, "zh-Hans"));
    } else if (sortBy === "shuffle") {
      const hash = (id: string) => {
        let h = shuffleSeed * 2654435761;
        for (let i = 0; i < id.length; i++) {
          h = ((h << 5) - h + id.charCodeAt(i)) | 0;
        }
        return h >>> 0;
      };
      sorted.sort((a, b) => hash(a.id) - hash(b.id));
    }
    return sorted;
  }, [
    authors,
    dilemmaId,
    onlyPortrait,
    onlySaved,
    query,
    savedSet,
    shuffleSeed,
    sortBy,
    tagId,
  ]);

  const visible = filtered.slice(0, visibleCount);
  const previewMember =
    (hoveredId ? visible.find((m) => m.id === hoveredId) : null) ??
    visible[0] ??
    null;

  const hasActiveFilters =
    query.trim() !== "" ||
    dilemmaId !== "all" ||
    tagId !== "all" ||
    onlyPortrait ||
    onlySaved;

  function resetFilters() {
    setQuery("");
    setDilemmaId("all");
    setTagId("all");
    setOnlyPortrait(false);
    setOnlySaved(false);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
          DIRECTORY · 全部委员名录
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">
              委员会全景
            </h1>
            <p className="mt-2 text-sm text-text-2">
              共 {authors.length} 位委员，当前匹配{" "}
              <span className="font-mono-num font-medium text-text">
                {filtered.length}
              </span>{" "}
              位。支持画廊卡片与年鉴名录悬停预览。
            </p>
          </div>

          <div
            role="group"
            aria-label="视图切换"
            className="inline-flex rounded-[3px] border border-border bg-surface-2 p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setViewMode("gallery")}
              aria-pressed={viewMode === "gallery"}
              className={`min-h-8 rounded-[2px] px-3 transition-colors ${
                viewMode === "gallery"
                  ? "bg-surface font-medium text-text"
                  : "text-text-2 hover:text-text"
              }`}
            >
              画廊卡片
            </button>
            <button
              type="button"
              onClick={() => setViewMode("index")}
              aria-pressed={viewMode === "index"}
              className={`min-h-8 rounded-[2px] px-3 transition-colors ${
                viewMode === "index"
                  ? "bg-surface font-medium text-text"
                  : "text-text-2 hover:text-text"
              }`}
            >
              名录索引
            </button>
          </div>
        </div>
      </header>

      {/* 筛选控制栏 */}
      <div className="mt-6 space-y-4 border-b border-border pb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <label htmlFor="member-search" className="sr-only">
              搜索委员姓名、编号、身份、视角或核心主张
            </label>
            <input
              id="member-search"
              type="search"
              placeholder="搜索中英文名、编号、身份或视角（如：AI、决策、Paul Graham）"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="min-h-10 w-full rounded-[3px] border border-control bg-surface px-3.5 py-2 text-sm text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label htmlFor="dilemma-select" className="sr-only">
              按困境筛选
            </label>
            <select
              id="dilemma-select"
              value={dilemmaId}
              onChange={(e) => {
                setDilemmaId(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="min-h-10 rounded-[3px] border border-border bg-surface px-3 py-2 text-xs text-text"
            >
              <option value="all">全部 {dilemmaTotal} 项困境</option>
              {groups.map((g) => (
                <optgroup key={g.id} label={g.name}>
                  {g.dilemmas.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <label htmlFor="tag-select" className="sr-only">
              按受控标签筛选
            </label>
            <select
              id="tag-select"
              value={tagId}
              onChange={(e) => {
                setTagId(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="min-h-10 rounded-[3px] border border-border bg-surface px-3 py-2 text-xs text-text"
            >
              <option value="all">全部 {tags.length} 个标签</option>
              {tagsByCategory.map(([cat, list]) => (
                <optgroup key={cat} label={cat}>
                  {list.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.author_count})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <label htmlFor="sort-select" className="sr-only">
              排序方式
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => {
                const v = e.target.value as SortKey;
                setSortBy(v);
                if (v === "shuffle") setShuffleSeed((s) => s + 1);
              }}
              className="min-h-10 rounded-[3px] border border-border bg-surface px-3 py-2 text-xs text-text"
            >
              <option value="featured">精选优先</option>
              <option value="latest">按最新收录文章</option>
              <option value="articles">按收录篇数</option>
              <option value="name">按姓名排序</option>
              <option value="shuffle">随机打乱</option>
            </select>

            {sortBy === "shuffle" ? (
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="min-h-10 rounded-[3px] border border-border px-2.5 text-xs text-text-2 hover:border-control hover:text-text"
              >
                再打乱 ↻
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setOnlyPortrait((v) => !v);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-pressed={onlyPortrait}
            className={`min-h-8 rounded-[3px] border px-3 transition-colors ${
              onlyPortrait
                ? "border-text bg-text font-medium text-bg"
                : "border-border text-text-2 hover:border-control hover:text-text"
            }`}
          >
            仅看黑白肖像
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlySaved((v) => !v);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-pressed={onlySaved}
            className={`min-h-8 rounded-[3px] border px-3 transition-colors ${
              onlySaved
                ? "border-accent bg-accent font-medium text-accent-fg"
                : "border-border text-text-2 hover:border-control hover:text-text"
            }`}
          >
            仅看已收藏 ({saved.members.length})
          </button>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-xs text-text-3 underline hover:text-accent"
            >
              重置筛选
            </button>
          ) : null}
        </div>
      </div>

      {/* 结果区 */}
      {!filtered.length ? (
        <div className="py-16 text-center">
          <p className="text-xl font-semibold text-text">
            没有找到符合条件的委员
          </p>
          <p className="mt-2 text-sm text-text-2">
            试试换一个关键词、英文名，或放宽困境、标签与收藏筛选。
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn-ghost mt-6"
          >
            查看全部 {authors.length} 位委员
          </button>
        </div>
      ) : viewMode === "gallery" ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              dilemmaNames={dilemmaNames}
            />
          ))}
        </div>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
          <ul className="divide-y divide-border border-b border-border">
            {visible.map((member) => {
              const isSaved = savedSet.has(member.id);
              const isPreviewed = previewMember?.id === member.id;
              return (
                <li
                  key={member.id}
                  onMouseEnter={() => setHoveredId(member.id)}
                  onFocus={() => setHoveredId(member.id)}
                  className={`cv-row flex flex-col gap-3 px-2 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    isPreviewed ? "bg-surface-2/70" : "hover:bg-surface-2/40"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="font-mono-num hidden w-16 shrink-0 text-xs text-text-3 sm:inline">
                      {typeof member.catalog_no === "number"
                        ? `NO.${String(member.catalog_no).padStart(3, "0")}`
                        : "—"}
                    </span>
                    <Link
                      href={`/members/${member.id}/`}
                      className="shrink-0 no-underline"
                    >
                      <Mark
                        mark={member.mark}
                        avatar={member.avatar}
                        name={member.name}
                        saved={isSaved}
                        variant="square"
                        size={40}
                      />
                    </Link>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <Link
                          href={`/members/${member.id}/`}
                          className="text-sm font-semibold text-text no-underline hover:underline"
                        >
                          {member.name}
                        </Link>
                        {member.name_en && member.name_en !== member.name ? (
                          <span className="truncate text-xs text-text-3" lang="en">
                            {member.name_en}
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-text-2">{member.role}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <span className="font-mono-num text-xs text-text-3">
                      {member.article_count} 篇
                    </span>
                    <SaveButton
                      authorId={member.id}
                      authorName={member.name}
                      compact
                    />
                  </div>
                </li>
              );
            })}
          </ul>

          {/* 桌面端固定策展预览侧栏 */}
          {previewMember ? (
            <aside
              aria-label="委员速览"
              className="hidden rounded-[3px] border border-border bg-surface p-5 lg:sticky lg:top-20 lg:block"
            >
              <Link
                href={`/members/${previewMember.id}/`}
                className="block no-underline"
              >
                <Mark
                  mark={previewMember.mark}
                  avatar={previewMember.avatar}
                  name={previewMember.name}
                  catalogNo={previewMember.catalog_no}
                  articleCount={previewMember.article_count}
                  saved={savedSet.has(previewMember.id)}
                  variant="plate"
                />
              </Link>
              <h2 className="mt-4 text-lg font-semibold leading-snug text-text">
                {previewMember.name}
              </h2>
              <p className="mt-1 text-xs text-text-2">{previewMember.role}</p>
              {previewMember.lens.length ? (
                <div className="mt-3 flex flex-wrap gap-1">
                  {previewMember.lens.slice(0, 3).map((l) => (
                    <span
                      key={l}
                      className="rounded-[2px] border border-border bg-surface-2 px-2 py-0.5 text-xs text-text-2"
                    >
                      {l}
                    </span>
                  ))}
                </div>
              ) : null}
              {previewMember.quote_hook ? (
                <blockquote className="mt-3 rounded-[2px] border-l-2 border-accent bg-surface-2 p-3 text-xs leading-relaxed text-text">
                  {previewMember.quote_hook}
                </blockquote>
              ) : null}
              {previewMember.when_to_consult ? (
                <p className="mt-3 text-xs leading-relaxed text-text-2">
                  {previewMember.when_to_consult}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-1">
                {previewMember.primary_dilemmas.map((did) => (
                  <span
                    key={did}
                    className="rounded-[2px] bg-surface-2 px-2 py-0.5 text-xs text-text-3"
                  >
                    {dilemmaNames[did] || did}
                  </span>
                ))}
              </div>
              <Link
                href={`/members/${previewMember.id}/`}
                className="mt-4 inline-block text-xs font-medium text-accent no-underline hover:underline"
              >
                翻开完整人物志 →
              </Link>
            </aside>
          ) : null}
        </div>
      )}

      {visible.length < filtered.length ? (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}
            className="btn-ghost"
          >
            加载更多（已显示 {visible.length} / {filtered.length}）
          </button>
          <button
            type="button"
            onClick={() => setVisibleCount(filtered.length)}
            className="min-h-10 px-3 text-xs text-text-3 underline hover:text-text"
          >
            展开全部
          </button>
        </div>
      ) : null}
    </div>
  );
}
