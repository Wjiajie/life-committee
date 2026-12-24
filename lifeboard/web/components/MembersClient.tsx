"use client";

import Link from "next/link";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  IconAtlas,
  IconBookmark,
  IconList,
  IconMembers,
  IconRoundtable,
  IconSearch,
  IconShuffle,
  IconUser,
} from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { MemberCard } from "@/components/MemberCard";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { RoundtableSeatButton } from "@/components/RoundtableSeatButton";
import { SmartLink } from "@/components/SmartLink";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import {
  getCachedMembersIndex,
  loadMembersIndexClient,
} from "@/lib/client-catalog";
import { useUserCache } from "@/lib/user-cache";
import type { DilemmaGroup, MemberCardItem, TagDef } from "@/lib/types";

type Props = {
  initialAuthors: MemberCardItem[];
  totalAuthorCount: number;
  groups: DilemmaGroup[];
  tags: TagDef[];
  dilemmaNames: Record<string, string>;
};

type SortKey = "featured" | "latest" | "articles" | "name" | "shuffle";
type ViewMode = "gallery" | "index";

const PAGE_SIZE = 48;

export function MembersClient({
  initialAuthors,
  totalAuthorCount,
  groups,
  tags,
  dilemmaNames,
}: Props) {
  const cache = useUserCache();
  const [fullAuthors, setFullAuthors] = useState<MemberCardItem[] | null>(
    () => getCachedMembersIndex()?.memberCards ?? null,
  );
  const [fullLoadError, setFullLoadError] = useState<string | null>(null);
  const authors = fullAuthors ?? initialAuthors;
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [dilemmaId, setDilemmaId] = useState<string>("all");
  const [tagId, setTagId] = useState<string>("all");
  const [onlyPortrait, setOnlyPortrait] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [onlySeated, setOnlySeated] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("featured");
  const [shuffleSeed, setShuffleSeed] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>("gallery");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const hasActiveFilters =
    query.trim() !== "" ||
    dilemmaId !== "all" ||
    tagId !== "all" ||
    onlyPortrait ||
    onlySaved ||
    onlySeated;
  const needsFullNow =
    hasActiveFilters || sortBy !== "featured" || visibleCount > PAGE_SIZE;

  const ensureFullAuthors = useCallback(() => {
    if (fullAuthors) return;
    setFullLoadError(null);
    loadMembersIndexClient()
      .then((bundle) => {
        if (!isMountedRef.current) return;
        setFullAuthors(bundle.memberCards);
        setFullLoadError(null);
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setFullLoadError("完整委员索引未能载入，当前仅显示首屏 48 位。");
      });
  }, [fullAuthors]);

  // 有筛选/排序/翻页交互时立即加载全库；常态空闲时静默预载完整 382 位卡片索引
  useEffect(() => {
    if (fullAuthors) return;
    let alive = true;
    const load = () => {
      queueMicrotask(() => {
        if (alive) setFullLoadError(null);
      });
      loadMembersIndexClient()
        .then((bundle) => {
          if (!alive) return;
          setFullAuthors(bundle.memberCards);
          setFullLoadError(null);
        })
        .catch(() => {
          if (alive) {
            setFullLoadError("完整委员索引未能载入，当前仅显示首屏 48 位。");
          }
        });
    };
    if (needsFullNow) {
      load();
      return () => {
        alive = false;
      };
    }
    if (
      typeof window !== "undefined" &&
      typeof window.requestIdleCallback === "function"
    ) {
      const idleId = window.requestIdleCallback(load, { timeout: 600 });
      return () => {
        alive = false;
        window.cancelIdleCallback(idleId);
      };
    }
    const timer = globalThis.setTimeout(load, 80);
    return () => {
      alive = false;
      globalThis.clearTimeout(timer);
    };
  }, [fullAuthors, needsFullNow]);

  const searchHaystackMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of authors) {
      map.set(
        a.id,
        `${a.name} ${a.name_en || ""} ${a.id} ${a.role} ${a.quote_hook} ${a.when_to_consult} ${a.lens.join(" ")} ${a.catalog_no || ""}`.toLowerCase(),
      );
    }
    return map;
  }, [authors]);

  const savedSet = useMemo(
    () => new Set(cache.data.savedMembers.map((m) => m.id)),
    [cache.data.savedMembers],
  );
  const seatedSet = useMemo(
    () => new Set(cache.data.roundtableSeats.map((s) => s.id)),
    [cache.data.roundtableSeats],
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
    const needle = deferredQuery.trim().toLowerCase();
    const list = authors.filter((a) => {
      if (dilemmaId !== "all" && !a.primary_dilemmas.includes(dilemmaId)) {
        return false;
      }
      if (tagId !== "all" && !a.tags.includes(tagId)) {
        return false;
      }
      if (onlyPortrait && !a.avatar) return false;
      if (onlySaved && !savedSet.has(a.id)) return false;
      if (onlySeated && !seatedSet.has(a.id)) return false;
      if (!needle) return true;
      return (searchHaystackMap.get(a.id) ?? "").includes(needle);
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
    deferredQuery,
    dilemmaId,
    onlyPortrait,
    onlySaved,
    onlySeated,
    savedSet,
    searchHaystackMap,
    seatedSet,
    shuffleSeed,
    sortBy,
    tagId,
  ]);

  const visible = filtered.slice(0, visibleCount);
  const previewMember =
    (hoveredId ? visible.find((m) => m.id === hoveredId) : null) ??
    visible[0] ??
    null;

  const isHydratingFull = !fullAuthors && !fullLoadError;

  function resetFilters() {
    setQuery("");
    setDilemmaId("all");
    setTagId("all");
    setOnlyPortrait(false);
    setOnlySaved(false);
    setOnlySeated(false);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
          COMMITTEE ATLAS · {totalAuthorCount} 位跨领域思想者
        </p>
        <div className="mt-1.5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-serif-display text-3xl font-bold tracking-[0.04em] text-text sm:text-4xl">
                委员会图谱
              </h1>
              <span className="font-mono-num rounded-[6px] border border-border bg-surface px-2.5 py-0.5 text-xs text-text-2">
                {hasActiveFilters && isHydratingFull
                  ? `检索全库中… / ${totalAuthorCount}`
                  : `${hasActiveFilters || fullAuthors ? filtered.length : totalAuthorCount} / ${totalAuthorCount}`}
              </span>
            </div>
            <p className="mt-2 max-w-2xl text-sm text-text-2">
              按困境、受控思维标签与最新收录检索全部跨领域智者，悬停姓名可原地展开双层档案卡。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/atlas/"
              className="btn-ghost min-h-9 gap-1.5 px-3 py-1 text-xs"
            >
              <IconAtlas size={14} />
              <span>思想星图</span>
            </Link>
            <div
              role="group"
              aria-label="视图切换"
              className="inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5 text-xs"
            >
              <button
                type="button"
                onClick={() => setViewMode("gallery")}
                aria-pressed={viewMode === "gallery"}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-[5px] px-3 transition-colors ${
                  viewMode === "gallery"
                    ? "bg-surface font-medium text-text"
                    : "text-text-2 hover:text-text"
                }`}
              >
                <IconMembers size={13} />
                <span>图谱</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("index")}
                aria-pressed={viewMode === "index"}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-[5px] px-3 transition-colors ${
                  viewMode === "index"
                    ? "bg-surface font-medium text-text"
                    : "text-text-2 hover:text-text"
                }`}
              >
                <IconList size={13} />
                <span>名录</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* 筛选控制栏 */}
      <div className="mt-6 space-y-4 border-b border-border pb-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <label htmlFor="member-search" className="sr-only">
              搜索委员
            </label>
            <IconSearch
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-3"
            />
            <input
              id="member-search"
              type="search"
              placeholder="搜索委员、身份或视角…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="min-h-10 w-full rounded-[6px] border border-control bg-surface py-2 pl-9 pr-3.5 text-sm text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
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
              className="min-h-10 rounded-[6px] border border-border bg-surface px-3 py-2 text-xs text-text focus:border-accent focus:outline-none"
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
              className="min-h-10 rounded-[6px] border border-border bg-surface px-3 py-2 text-xs text-text focus:border-accent focus:outline-none"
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
              className="min-h-10 rounded-[6px] border border-border bg-surface px-3 py-2 text-xs text-text focus:border-accent focus:outline-none"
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
                className="inline-flex min-h-10 items-center gap-1 rounded-[6px] border border-border bg-surface px-2.5 text-xs text-text-2 transition-colors hover:border-control hover:text-text"
              >
                <IconShuffle size={13} />
                <span>重排</span>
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
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-[6px] border px-3 transition-colors ${
              onlyPortrait
                ? "border-text bg-text font-medium text-bg"
                : "border-border bg-surface/65 text-text-2 hover:border-control hover:text-text"
            }`}
          >
            <IconUser size={13} />
            <span>仅看肖像</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlySeated((v) => !v);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-pressed={onlySeated}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-[6px] border px-3 transition-colors ${
              onlySeated
                ? "border-accent bg-accent font-medium text-accent-fg"
                : "border-border bg-surface/65 text-text-2 hover:border-control hover:text-text"
            }`}
          >
            <IconRoundtable size={13} />
            <span>
              圆桌在席 ({cache.data.roundtableSeats.length}/{MAX_ROUNDTABLE_SEATS})
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlySaved((v) => !v);
              setVisibleCount(PAGE_SIZE);
            }}
            aria-pressed={onlySaved}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-[6px] border px-3 transition-colors ${
              onlySaved
                ? "border-text bg-text font-medium text-bg"
                : "border-border bg-surface/65 text-text-2 hover:border-control hover:text-text"
            }`}
          >
            <IconBookmark size={13} />
            <span>已收藏 ({cache.data.savedMembers.length})</span>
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

      {/* 全库索引加载失败提示（带一键重试） */}
      {fullLoadError ? (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-accent/45 bg-[var(--accent-soft)] px-4 py-2.5 text-xs"
        >
          <span className="text-text">{fullLoadError}</span>
          <button
            type="button"
            onClick={ensureFullAuthors}
            className="font-medium text-accent underline underline-offset-4"
          >
            重新载入全库 ({totalAuthorCount} 位)
          </button>
        </div>
      ) : null}

      {/* 结果区 */}
      {!filtered.length ? (
        hasActiveFilters && isHydratingFull ? (
          <div className="py-16 text-center" aria-busy="true">
            <p className="text-base font-medium text-text">
              正在载入全部 {totalAuthorCount} 位委员索引以完成筛选……
            </p>
            <p className="mt-2 text-xs text-text-3">
              首次打开后将缓存在浏览器内存中，后续站内切换即时响应。
            </p>
          </div>
        ) : (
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
              查看全部 {totalAuthorCount} 位委员
            </button>
          </div>
        )
      ) : viewMode === "gallery" ? (
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((member, idx) => (
            <MemberCard
              key={member.id}
              member={member}
              dilemmaNames={dilemmaNames}
              aboveFold={idx < 4}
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
                    <SmartLink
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
                    </SmartLink>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <PreviewTrigger
                          target={{ kind: "author", id: member.id }}
                          className="font-serif-display text-sm font-bold text-text"
                        >
                          {member.name}
                        </PreviewTrigger>
                        {member.name_en && member.name_en !== member.name ? (
                          <span className="truncate text-xs text-text-3" lang="en">
                            {member.name_en}
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-text-2">{member.role}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
                    <span className="font-mono-num text-xs text-text-3">
                      {member.article_count} 篇
                    </span>
                    <RoundtableSeatButton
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
              className="hidden rounded-[10px] border border-border bg-surface p-5 shadow-[0_8px_24px_-18px_rgba(58,47,39,0.2)] lg:sticky lg:top-20 lg:block"
            >
              <SmartLink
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
              </SmartLink>
              <h2 className="font-serif-display mt-4 text-lg font-semibold leading-snug text-text">
                {previewMember.name}
              </h2>
              <p className="mt-1 text-xs text-text-2">{previewMember.role}</p>
              {previewMember.lens.length ? (
                <div className="mt-3 flex flex-wrap gap-1">
                  {previewMember.lens.slice(0, 3).map((l) => (
                    <span
                      key={l}
                      className="rounded-[4px] border border-border bg-surface-2 px-2 py-0.5 text-xs text-text-2"
                    >
                      {l}
                    </span>
                  ))}
                </div>
              ) : null}
              {previewMember.quote_hook ? (
                <blockquote className="mt-3 rounded-[6px] border-l-2 border-accent bg-surface-2 p-3 text-xs leading-relaxed text-text">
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
                    className="rounded-[4px] bg-surface-2 px-2 py-0.5 text-xs text-text-3"
                  >
                    {dilemmaNames[did] || did}
                  </span>
                ))}
              </div>
              <SmartLink
                href={`/members/${previewMember.id}/`}
                className="mt-4 inline-block text-xs font-medium text-accent no-underline hover:underline"
              >
                翻开完整人物志 →
              </SmartLink>
            </aside>
          ) : null}
        </div>
      )}

      {visible.length < (hasActiveFilters || fullAuthors ? filtered.length : totalAuthorCount) ? (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!fullAuthors) {
                ensureFullAuthors();
              }
              setVisibleCount((n) => n + PAGE_SIZE);
            }}
            className="btn-ghost"
          >
            加载更多（已显示 {visible.length} / {hasActiveFilters || fullAuthors ? filtered.length : totalAuthorCount}）
          </button>
          <button
            type="button"
            onClick={() => {
              if (!fullAuthors) {
                setFullLoadError(null);
                loadMembersIndexClient()
                  .then((bundle) => {
                    if (!isMountedRef.current) return;
                    setFullAuthors(bundle.memberCards);
                    setVisibleCount(bundle.memberCards.length);
                  })
                  .catch(() => {
                    if (!isMountedRef.current) return;
                    setFullLoadError("完整委员索引未能载入，当前仅显示首屏 48 位。");
                  });
              } else {
                setVisibleCount(filtered.length);
              }
            }}
            className="min-h-10 px-3 text-xs text-text-3 underline hover:text-text"
          >
            展开全部
          </button>
        </div>
      ) : null}
    </div>
  );
}
