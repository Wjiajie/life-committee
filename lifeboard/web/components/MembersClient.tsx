"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Mark } from "@/components/Mark";
import { MemberCard } from "@/components/MemberCard";
import { SaveButton } from "@/components/SaveButton";
import { useSavedStore } from "@/lib/saved-storage";
import type { DilemmaGroup, MemberCardItem } from "@/lib/types";

type Props = {
  authors: MemberCardItem[];
  groups: DilemmaGroup[];
  dilemmaNames: Record<string, string>;
};

type SortKey = "featured" | "articles" | "name" | "shuffle";
type ViewMode = "gallery" | "index";

const PAGE_SIZE = 48;

export function MembersClient({ authors, groups, dilemmaNames }: Props) {
  const saved = useSavedStore();
  const [query, setQuery] = useState("");
  const [dilemmaId, setDilemmaId] = useState<string>("all");
  const [onlyPortrait, setOnlyPortrait] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("featured");
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("gallery");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const savedSet = useMemo(
    () => new Set(saved.members.map((m) => m.id)),
    [saved.members],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = authors.filter((a) => {
      if (dilemmaId !== "all" && !a.primary_dilemmas.includes(dilemmaId)) {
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
  }, [authors, dilemmaId, onlyPortrait, onlySaved, query, savedSet, shuffleSeed, sortBy]);

  const visible = filtered.slice(0, visibleCount);
  const hasActiveFilters =
    query.trim() !== "" || dilemmaId !== "all" || onlyPortrait || onlySaved;

  function resetFilters() {
    setQuery("");
    setDilemmaId("all");
    setOnlyPortrait(false);
    setOnlySaved(false);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-10">
      <header className="border-b border-rule pb-6">
        <p className="font-mono-num text-[11px] tracking-[0.18em] text-ink-3">
          COMMITTEE DIRECTORY · 全部委员名录
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">
              委员会全景
            </h1>
            <p className="mt-2 text-sm text-ink-2">
              共 {authors.length} 位委员，当前匹配{" "}
              <span className="font-mono-num font-medium text-ink">
                {filtered.length}
              </span>{" "}
              位。按困境、关键词或视角自由探索。
            </p>
          </div>

          <div
            role="group"
            aria-label="视图切换"
            className="inline-flex rounded-[2px] border border-rule bg-paper-2 p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => setViewMode("gallery")}
              aria-pressed={viewMode === "gallery"}
              className={`rounded-[1px] px-3 py-1.5 transition-colors ${
                viewMode === "gallery"
                  ? "bg-paper font-medium text-ink"
                  : "text-ink-2 hover:text-ink"
              }`}
            >
              画廊卡片
            </button>
            <button
              type="button"
              onClick={() => setViewMode("index")}
              aria-pressed={viewMode === "index"}
              className={`rounded-[1px] px-3 py-1.5 transition-colors ${
                viewMode === "index"
                  ? "bg-paper font-medium text-ink"
                  : "text-ink-2 hover:text-ink"
              }`}
            >
              名录索引
            </button>
          </div>
        </div>
      </header>

      {/* 搜索与筛选控制栏 */}
      <div className="mt-6 space-y-4 border-b border-rule pb-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <label htmlFor="member-search" className="sr-only">
              搜索委员姓名、身份、视角或核心主张
            </label>
            <input
              id="member-search"
              type="search"
              placeholder="搜索中英文名、身份、视角或关键词（如：职场、决策、创业、Paul Graham）"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full rounded-[2px] border border-control bg-paper-2/70 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-3 focus:border-cinnabar focus:outline-none"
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
              className="rounded-[2px] border border-rule bg-paper px-3 py-2 text-xs text-ink"
            >
              <option value="all">全部 14 项困境</option>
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
              className="rounded-[2px] border border-rule bg-paper px-3 py-2 text-xs text-ink"
            >
              <option value="featured">精选优先</option>
              <option value="articles">按收录篇数</option>
              <option value="name">按姓名排序</option>
              <option value="shuffle">随机打乱</option>
            </select>

            {sortBy === "shuffle" ? (
              <button
                type="button"
                onClick={() => setShuffleSeed((s) => s + 1)}
                className="rounded-[2px] border border-rule px-2.5 py-2 text-xs text-ink-2 hover:border-control hover:text-ink"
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
            className={`rounded-[2px] border px-2.5 py-1 transition-colors ${
              onlyPortrait
                ? "border-ink bg-ink text-paper"
                : "border-rule text-ink-2 hover:border-control"
            }`}
          >
            仅看水墨肖像
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlySaved((v) => !v);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-pressed={onlySaved}
            className={`rounded-[2px] border px-2.5 py-1 transition-colors ${
              onlySaved
                ? "border-cinnabar bg-cinnabar text-paper"
                : "border-rule text-ink-2 hover:border-control"
            }`}
          >
            仅看已收藏 ({saved.members.length})
          </button>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="ml-auto text-xs text-ink-3 underline hover:text-cinnabar"
            >
              重置筛选
            </button>
          ) : null}
        </div>
      </div>

      {/* 结果区 */}
      {!filtered.length ? (
        <div className="py-16 text-center">
          <p className="font-serif text-xl text-ink">没有找到符合条件的委员</p>
          <p className="mt-2 text-sm text-ink-2">
            试试换一个关键词、英文名，或放宽困境与收藏筛选。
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
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((member) => (
            <MemberCard
              key={member.id}
              member={member}
              dilemmaNames={dilemmaNames}
            />
          ))}
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-rule border-b border-rule">
          {visible.map((member) => {
            const isSaved = savedSet.has(member.id);
            return (
              <li
                key={member.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3.5">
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
                      size={48}
                    />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <Link
                        href={`/members/${member.id}/`}
                        className="font-serif text-base font-semibold text-ink no-underline hover:underline"
                      >
                        {member.name}
                      </Link>
                      {member.name_en && member.name_en !== member.name ? (
                        <span className="text-xs text-ink-3" lang="en">
                          {member.name_en}
                        </span>
                      ) : null}
                      <span className="font-mono-num text-[11px] text-ink-3">
                        · {member.article_count} 篇
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-2">{member.role}</p>
                    {member.quote_hook ? (
                      <p className="mt-1 line-clamp-1 text-xs text-ink-3">
                        {member.quote_hook}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                  <div className="flex flex-wrap gap-1">
                    {member.primary_dilemmas.slice(0, 2).map((did) => (
                      <Link
                        key={did}
                        href={`/dilemmas/${did}/`}
                        className="rounded-[1px] bg-paper-2 px-1.5 py-0.5 text-[11px] text-ink-3 no-underline hover:text-ink"
                      >
                        {dilemmaNames[did] || did}
                      </Link>
                    ))}
                  </div>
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
            className="text-xs text-ink-3 underline hover:text-ink"
          >
            展开全部
          </button>
        </div>
      ) : null}
    </div>
  );
}
