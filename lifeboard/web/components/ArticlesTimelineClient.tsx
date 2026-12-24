"use client";

import { useSearchParams } from "next/navigation";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { IconList, IconMembers } from "@/components/Icons";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { ReadToggle } from "@/components/ReadToggle";
import { SmartLink } from "@/components/SmartLink";
import { resolveAvatarWebp } from "@/lib/avatar-sources";
import {
  getCachedArticlesTimeline,
  loadArticlesTimelineClient,
} from "@/lib/client-catalog";
import { formatArticleDate, helpLabel, readingMinutes } from "@/lib/format";
import { toggleWantToRead, useUserCache } from "@/lib/user-cache";
import type { ArticleTimelineItem, DilemmaGroup, TagDef } from "@/lib/types";

type Props = {
  initialArticles: ArticleTimelineItem[];
  totalArticleCount: number;
  groups: DilemmaGroup[];
  tags: TagDef[];
  authorNames: Record<string, string>;
  authorAvatars?: Record<string, string | null>;
  dilemmaNames: Record<string, string>;
};

const STICKY_TONES = ["cream", "apricot", "sage", "rose", "butter"] as const;
const STICKY_TAPES = ["washi-center", "washi-left", "washi-right", "pin"] as const;

function hashArticleStyle(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const u = h >>> 0;
  return {
    tone: STICKY_TONES[u % STICKY_TONES.length],
    tape: STICKY_TAPES[(u >>> 4) % STICKY_TAPES.length],
    tilt: Math.round((((u >>> 8) % 19) - 9) * 0.12 * 100) / 100,
  };
}

const HELP_FILTERS = [
  { id: "all", label: "全部" },
  { id: "method", label: "方法论" },
  { id: "perspective", label: "换个视角" },
  { id: "solace", label: "安慰共鸣" },
  { id: "exemplar", label: "他山榜样" },
];

const PAGE_SIZE = 40;

export function ArticlesTimelineClient(props: Props) {
  const searchParams = useSearchParams();
  const paramsKey = searchParams.toString();
  const initialQuery = searchParams.get("q") ?? "";
  const initialTag = searchParams.get("tag") || "all";
  const initialDilemma = searchParams.get("dilemma") || "all";
  const initialHelp = searchParams.get("help") || "all";

  return (
    <ArticlesTimelineInner
      key={paramsKey}
      {...props}
      initialQuery={initialQuery}
      initialTag={initialTag}
      initialDilemma={initialDilemma}
      initialHelp={initialHelp}
    />
  );
}

type InnerProps = Props & {
  initialQuery: string;
  initialTag: string;
  initialDilemma: string;
  initialHelp: string;
};

function ArticlesTimelineInner({
  initialArticles,
  totalArticleCount,
  groups,
  tags,
  authorNames,
  authorAvatars = {},
  dilemmaNames,
  initialQuery,
  initialTag,
  initialDilemma,
  initialHelp,
}: InnerProps) {
  const cache = useUserCache();
  const [viewMode, setViewMode] = useState<"timeline" | "notes">("timeline");
  const [fullArticles, setFullArticles] = useState<ArticleTimelineItem[] | null>(
    () => getCachedArticlesTimeline(),
  );
  const [fullLoadError, setFullLoadError] = useState<string | null>(null);
  const articles = fullArticles ?? initialArticles;

  const [query, setQuery] = useState(initialQuery);
  const deferredQuery = useDeferredValue(query);
  const [dilemmaId, setDilemmaId] = useState(initialDilemma);
  const [helpType, setHelpType] = useState(initialHelp);
  const [tagId, setTagId] = useState(initialTag);
  const [readFilter, setReadFilter] = useState<
    "all" | "unread" | "want" | "read"
  >("all");
  const [showAllTags, setShowAllTags] = useState(initialTag !== "all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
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
    helpType !== "all" ||
    tagId !== "all" ||
    readFilter !== "all";
  const needsFullNow = hasActiveFilters || visibleCount > PAGE_SIZE;

  const ensureFullArticles = useCallback(() => {
    if (fullArticles) return;
    setFullLoadError(null);
    loadArticlesTimelineClient()
      .then((list) => {
        if (!isMountedRef.current) return;
        setFullArticles(list);
        setFullLoadError(null);
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setFullLoadError("完整文章时间线索引未能载入，当前仅显示最新 40 篇。");
      });
  }, [fullArticles]);

  useEffect(() => {
    if (fullArticles) return;
    let alive = true;
    const load = () => {
      queueMicrotask(() => {
        if (alive) setFullLoadError(null);
      });
      loadArticlesTimelineClient()
        .then((list) => {
          if (!alive) return;
          setFullArticles(list);
          setFullLoadError(null);
        })
        .catch(() => {
          if (alive) {
            setFullLoadError("完整文章时间线索引未能载入，当前仅显示最新 40 篇。");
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
  }, [fullArticles, needsFullNow]);

  const tagMap = useMemo(
    () => Object.fromEntries(tags.map((t) => [t.id, t])),
    [tags],
  );

  const searchHaystackMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const art of articles) {
      const authorsText = art.author_ids
        .map((aid) => authorNames[aid] || aid)
        .join(" ");
      const tagsText = art.tags
        .map((tid) => tagMap[tid]?.name || tid)
        .join(" ");
      map.set(
        art.id,
        `${art.title} ${art.summary} ${authorsText} ${art.mental_models.join(" ")} ${art.decision_scenarios.join(" ")} ${tagsText}`.toLowerCase(),
      );
    }
    return map;
  }, [articles, authorNames, tagMap]);

  const readSet = useMemo(
    () => new Set(cache.data.readArticles),
    [cache.data.readArticles],
  );
  const wantSet = useMemo(
    () => new Set(cache.data.wantToReadArticles),
    [cache.data.wantToReadArticles],
  );

  const dilemmaCount = useMemo(
    () => groups.reduce((acc, g) => acc + g.dilemmas.length, 0),
    [groups],
  );

  // articles 已在构建期按 published_at 严格倒序排列（undated 在末尾），此处仅做筛选绝不打乱顺序
  const filtered = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase();
    return articles.filter((art) => {
      if (dilemmaId !== "all" && !art.dilemma_ids.includes(dilemmaId)) {
        return false;
      }
      if (helpType !== "all" && art.help !== helpType) {
        return false;
      }
      if (tagId !== "all" && !art.tags.includes(tagId)) {
        return false;
      }
      if (readFilter === "read" && !readSet.has(art.id)) {
        return false;
      }
      if (readFilter === "unread" && readSet.has(art.id)) {
        return false;
      }
      if (readFilter === "want" && !wantSet.has(art.id)) {
        return false;
      }
      if (!needle) return true;
      return (searchHaystackMap.get(art.id) ?? "").includes(needle);
    });
  }, [
    articles,
    deferredQuery,
    dilemmaId,
    helpType,
    readFilter,
    readSet,
    searchHaystackMap,
    tagId,
    wantSet,
  ]);

  const visible = filtered.slice(0, visibleCount);
  const firstUndatedIdx = visible.findIndex(
    (a) => !a.published_at || a.date_status === "undated",
  );
  const totalReadInArchive = useMemo(() => {
    if (!fullArticles) {
      return Math.min(totalArticleCount, cache.data.readArticles.length);
    }
    return fullArticles.filter((a) => readSet.has(a.id)).length;
  }, [cache.data.readArticles.length, fullArticles, readSet, totalArticleCount]);

  const displayedTags = showAllTags ? tags : tags.slice(0, 10);
  const isHydratingFull = !fullArticles && !fullLoadError;

  function resetFilters() {
    setQuery("");
    setDilemmaId("all");
    setHelpType("all");
    setTagId("all");
    setReadFilter("all");
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-10">
      <header className="border-b border-border pb-6">
        <p className="font-mono-num text-xs tracking-[0.14em] text-text-3">
          ARTICLES TIMELINE · REVERSE CHRONOLOGICAL
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-serif-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
            文章时间线
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div
              role="group"
              aria-label="文章展示视图切换"
              className="inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5 text-xs"
            >
              <button
                type="button"
                aria-pressed={viewMode === "timeline"}
                onClick={() => setViewMode("timeline")}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-[5px] px-3 transition-colors ${
                  viewMode === "timeline"
                    ? "bg-surface font-medium text-text"
                    : "text-text-2 hover:text-text"
                }`}
              >
                <IconList size={13} />
                <span>时间线</span>
              </button>
              <button
                type="button"
                aria-pressed={viewMode === "notes"}
                onClick={() => setViewMode("notes")}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-[5px] px-3 transition-colors ${
                  viewMode === "notes"
                    ? "bg-surface font-medium text-text"
                    : "text-text-2 hover:text-text"
                }`}
              >
                <IconMembers size={13} />
                <span>便利贴墙</span>
              </button>
            </div>
            <span className="font-mono-num rounded-[6px] border border-read/30 bg-[var(--read-soft)] px-2.5 py-1 text-read-soft-text">
              已读 {totalReadInArchive} / {totalArticleCount} 篇
            </span>
            <span className="font-mono-num rounded-[6px] border border-border bg-surface px-2.5 py-1 text-text-2">
              {hasActiveFilters && isHydratingFull
                ? `检索全库 ${totalArticleCount} 篇中…`
                : `当前匹配 ${hasActiveFilters || fullArticles ? filtered.length : totalArticleCount} 篇`}
            </span>
          </div>
        </div>

        {/* 多维筛选控制网格 */}
        <div className="mt-6 space-y-3">
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            {/* 关键词 / 思维模型 / 适用场景搜索 */}
            <div className="relative lg:col-span-5">
              <label htmlFor="articles-search" className="sr-only">
                搜索文章标题、思维模型、作者或决策场景
              </label>
              <input
                id="articles-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="搜索标题、思维模型（如：第一性原理）、作者或场景…"
                className="min-h-10 w-full rounded-[3px] border border-control bg-surface px-3.5 py-2 text-sm text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
              />
            </div>

            {/* 困境下拉 */}
            <div className="lg:col-span-3">
              <label htmlFor="articles-dilemma" className="sr-only">
                按困境筛选
              </label>
              <select
                id="articles-dilemma"
                value={dilemmaId}
                onChange={(e) => {
                  setDilemmaId(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="min-h-10 w-full rounded-[3px] border border-border bg-surface px-3 py-2 text-xs text-text focus:border-accent focus:outline-none"
              >
                <option value="all">全部 {dilemmaCount} 项困境</option>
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
            </div>

            {/* 帮助类型分段按钮 */}
            <div
              role="group"
              aria-label="按帮助类型筛选"
              className="flex flex-wrap items-center gap-1 rounded-[3px] border border-border bg-surface-2 p-1 lg:col-span-4"
            >
              {HELP_FILTERS.map((hf) => {
                const active = helpType === hf.id;
                return (
                  <button
                    key={hf.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setHelpType(hf.id);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className={`min-h-8 flex-1 rounded-[2px] px-2 text-xs whitespace-nowrap transition-colors ${
                      active
                        ? "bg-surface font-medium text-text shadow-none"
                        : "text-text-2 hover:text-text"
                    }`}
                  >
                    {hf.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 受控标签胶囊栏 */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="font-mono-num text-xs text-text-3">
              受控标签（{tags.length}）：
            </span>
            <button
              type="button"
              aria-pressed={tagId === "all"}
              onClick={() => {
                setTagId("all");
                setVisibleCount(PAGE_SIZE);
              }}
              className={`min-h-7 rounded-[2px] border px-2.5 text-xs transition-colors ${
                tagId === "all"
                  ? "border-accent/40 bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                  : "border-border bg-surface text-text-2 hover:border-control hover:text-text"
              }`}
            >
              全部标签
            </button>
            {displayedTags.map((t) => {
              const active = tagId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setTagId(active ? "all" : t.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  title={t.description}
                  className={`min-h-7 rounded-[2px] border px-2.5 text-xs transition-colors ${
                    active
                      ? "border-accent/40 bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "border-border bg-surface-2 text-text-2 hover:border-control hover:text-text"
                  }`}
                >
                  {t.name}
                </button>
              );
            })}
            {tags.length > 10 ? (
              <button
                type="button"
                onClick={() => setShowAllTags((v) => !v)}
                className="min-h-7 px-2 text-xs text-accent underline underline-offset-4 hover:opacity-80"
              >
                {showAllTags ? "收起部分标签" : `展开全部 ${tags.length} 个标签`}
              </button>
            ) : null}
          </div>

          {/* 阅读状态过滤 + 重置 */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-text-3">阅读状态：</span>
              {(
                [
                  { id: "all", label: "全部" },
                  { id: "unread", label: "未读" },
                  { id: "want", label: `待读队列 (${cache.data.wantToReadArticles.length})` },
                  { id: "read", label: "已读" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={readFilter === opt.id}
                  onClick={() => {
                    setReadFilter(opt.id);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  className={`min-h-7 rounded-[2px] border px-2.5 transition-colors ${
                    readFilter === opt.id
                      ? "border-text bg-text font-medium text-bg"
                      : "border-border bg-surface text-text-2 hover:border-control"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-text-3 underline underline-offset-4 hover:text-accent"
              >
                重置全部筛选
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* 全库索引加载失败提示（带重试） */}
      {fullLoadError ? (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[3px] border border-accent/45 bg-[var(--accent-soft)] px-4 py-2.5 text-xs"
        >
          <span className="text-text">{fullLoadError}</span>
          <button
            type="button"
            onClick={ensureFullArticles}
            className="font-medium text-accent underline underline-offset-4"
          >
            重新载入全库 ({totalArticleCount} 篇)
          </button>
        </div>
      ) : null}

      {/* 时间线列表 */}
      {!filtered.length ? (
        hasActiveFilters && isHydratingFull ? (
          <div className="py-20 text-center" aria-busy="true">
            <p className="text-base font-medium text-text">
              正在载入全部 {totalArticleCount} 篇文章索引以完成筛选……
            </p>
            <p className="mt-2 text-xs text-text-3">
              首次载入后将在会话内复用，后续筛选即时响应。
            </p>
          </div>
        ) : (
          <div className="py-20 text-center">
            <p className="text-xl font-semibold text-text">
              没有找到符合条件的文章
            </p>
            <p className="mt-2 text-sm text-text-2">
              试试切换受控标签、清空关键词，或放宽困境与帮助类型筛选。
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="btn-ghost mt-6"
            >
              查看全部 {totalArticleCount} 篇文章
            </button>
          </div>
        )
      ) : viewMode === "notes" ? (
        <div className="sticky-wall-masonry mt-10 pt-3">
          {visible.map((art, idx) => {
            const dateInfo = formatArticleDate(art.published_at, art.date_status);
            const styleMeta = hashArticleStyle(art.id);
            const firstAuthorId = art.author_ids[0] ?? "";
            const firstAvatar = authorAvatars[firstAuthorId] ?? null;
            const firstWebp = resolveAvatarWebp(firstAvatar);
            const firstAuthorName = authorNames[firstAuthorId] || firstAuthorId;

            return (
              <div key={art.id} className="sticky-note-slot">
                <article
                  style={{ "--note-tilt": `${styleMeta.tilt}deg` } as React.CSSProperties}
                  className={`sticky-note sticky-note--${styleMeta.tone}`}
                >
                {styleMeta.tape === "pin" ? (
                  <span aria-hidden="true" className="sticky-pin" />
                ) : (
                  <span
                    aria-hidden="true"
                    className={`sticky-tape ${
                      styleMeta.tape === "washi-left"
                        ? "sticky-tape--left"
                        : styleMeta.tape === "washi-right"
                          ? "sticky-tape--right"
                          : "sticky-tape--center"
                    }`}
                  />
                )}
                <span aria-hidden="true" className="sticky-note-curl" />

                <div className="px-6 pb-4 pt-6">
                  <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono-num text-text-3">
                      #{String(idx + 1).padStart(3, "0")}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {art.is_signature ? (
                        <span className="rounded-[3px] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10.5px] font-medium text-accent-soft-text">
                          代表篇
                        </span>
                      ) : null}
                      {art.url ? (
                        <a
                          href={art.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-[3px] border border-border bg-bg/70 px-1.5 py-0.5 text-[10.5px] text-text-2 no-underline hover:border-accent hover:text-accent"
                        >
                          原文 ↗
                        </a>
                      ) : null}
                    </div>
                  </div>

                  <h2 className="font-serif-display text-[1.1rem] font-semibold leading-snug text-text">
                    <PreviewTrigger
                      target={{ kind: "article", id: art.id }}
                      className="font-serif-display font-semibold text-text"
                    >
                      {art.title}
                    </PreviewTrigger>
                  </h2>

                  {art.summary ? (
                    <p className="mt-2.5 text-[13.5px] leading-[1.82] text-text-2">
                      {art.summary}
                    </p>
                  ) : null}

                  {art.mental_models.length ? (
                    <ul className="mt-3.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-accent">
                      {art.mental_models.slice(0, 3).map((m) => (
                        <li key={m} className="inline-flex items-center gap-1">
                          <span aria-hidden="true" className="text-[9px]">✦</span>
                          <PreviewTrigger
                            target={{ kind: "model", id: m, sourceArticleId: art.id }}
                            className="text-xs text-accent"
                          >
                            {m}
                          </PreviewTrigger>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <footer className="flex items-center justify-between gap-2 border-t border-dashed border-border/90 px-6 pb-5 pt-3">
                  <PreviewTrigger
                    target={{ kind: "author", id: firstAuthorId }}
                    className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-text no-underline hover:text-accent"
                  >
                    {firstAvatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={firstWebp?.src128 ?? firstAvatar}
                        alt=""
                        width={24}
                        height={24}
                        loading="lazy"
                        className="h-6 w-6 shrink-0 rounded-full object-cover object-top grayscale"
                      />
                    ) : (
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-semibold text-text">
                        {firstAuthorName.slice(0, 1)}
                      </span>
                    )}
                    <span className="truncate">{firstAuthorName}</span>
                  </PreviewTrigger>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono-num whitespace-nowrap text-[11px] text-text-2">
                      {dateInfo.text} · {readingMinutes(art.est_minutes, art.char_count)}
                    </span>
                    <ReadToggle articleId={art.id} title={art.title} compact />
                  </div>
                </footer>
                </article>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {visible.map((art, idx) => {
            const dateInfo = formatArticleDate(art.published_at, art.date_status);
            const hLabel = helpLabel(art.help);
            const showUndatedBanner = idx === firstUndatedIdx;

            return (
              <div key={art.id}>
                {showUndatedBanner ? (
                  <div className="mb-4 mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-6">
                    <span className="font-mono-num rounded-[4px] border border-dashed border-control px-2.5 py-1 text-xs text-text-2">
                      源站未标日期
                    </span>
                    <span className="text-xs text-text-3">
                      以下经典高半衰期文献在源站未标注明确发表日期，按核查记录诚实置底收录。
                    </span>
                  </div>
                ) : null}

                <article className="cv-row grid grid-cols-1 gap-4 rounded-[10px] border border-border bg-surface p-5 shadow-[0_6px_18px_-14px_rgba(58,47,39,0.18)] transition-colors hover:border-control md:grid-cols-12 md:p-6">
                  {/* 左侧日期与作者元信息列 */}
                  <div className="flex flex-col gap-2 md:col-span-3">
                    <div className="flex flex-wrap items-center gap-2">
                      {dateInfo.isUndated ? (
                        <span
                          title={art.date_note || "源站未标注明确日期"}
                          className="font-mono-num inline-flex w-fit rounded-[2px] border border-dashed border-control px-2 py-0.5 text-xs text-text-3"
                        >
                          {dateInfo.text}
                        </span>
                      ) : (
                        <time
                          dateTime={dateInfo.text}
                          className="font-mono-num text-sm font-medium text-text"
                        >
                          {dateInfo.text}
                        </time>
                      )}
                      {art.is_signature ? (
                        <span className="rounded-[2px] bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-accent-soft-text">
                          代表篇
                        </span>
                      ) : null}
                    </div>

                    <span className="font-mono-num text-xs text-text-3">
                      {readingMinutes(art.est_minutes, art.char_count)}
                    </span>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-xs">
                      {art.author_ids.map((aid) => (
                        <PreviewTrigger
                          key={aid}
                          target={{ kind: "author", id: aid }}
                          className="font-medium text-text-2"
                        >
                          {authorNames[aid] || aid}
                        </PreviewTrigger>
                      ))}
                    </div>
                  </div>

                  {/* 右侧文章标题、摘要、思维模型与决策场景 */}
                  <div className="flex min-w-0 flex-col gap-3 md:col-span-9">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <h2 className="min-w-0 flex-1 text-lg font-semibold leading-snug text-text">
                        <PreviewTrigger
                          target={{ kind: "article", id: art.id }}
                          className="font-serif-display text-lg font-bold text-text"
                        >
                          {art.title}
                        </PreviewTrigger>
                        {art.url ? (
                          <a
                            href={art.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-2 inline-flex items-center rounded-[2px] border border-border bg-bg px-2 py-0.5 align-middle text-xs font-normal text-text-2 no-underline transition-colors hover:border-accent hover:text-accent"
                          >
                            <span>原文</span>
                            <span aria-hidden="true" className="ml-1">
                              ↗
                            </span>
                            <span className="sr-only">（外部链接）</span>
                          </a>
                        ) : null}
                      </h2>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {hLabel ? (
                          <span className="rounded-[2px] bg-surface-2 px-2 py-1 text-xs text-text-2">
                            {hLabel}
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => toggleWantToRead(art.id, art.title)}
                          aria-pressed={wantSet.has(art.id)}
                          className={`inline-flex min-h-8 items-center rounded-[3px] border px-2 text-xs transition-colors ${
                            wantSet.has(art.id)
                              ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                              : "border-border bg-bg text-text-2 hover:border-control hover:text-text"
                          }`}
                        >
                          {wantSet.has(art.id) ? "★ 待读" : "+ 待读"}
                        </button>
                        <ReadToggle articleId={art.id} title={art.title} />
                      </div>
                    </div>

                    {art.summary ? (
                      <p className="prose-copy text-sm text-text-2">
                        {art.summary}
                      </p>
                    ) : null}

                    {/* 思维模型胶囊 */}
                    {art.mental_models.length ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono-num text-xs text-text-3">
                          思维模型：
                        </span>
                        {art.mental_models.map((m) => (
                          <PreviewTrigger
                            key={m}
                            target={{
                              kind: "model",
                              id: m,
                              sourceArticleId: art.id,
                            }}
                            asChip
                          >
                            {m}
                          </PreviewTrigger>
                        ))}
                      </div>
                    ) : null}

                    {/* 决策适用场景 */}
                    {art.decision_scenarios.length ? (
                      <div className="rounded-[3px] border-l-2 border-control bg-surface-2 px-3.5 py-2.5 text-xs leading-relaxed text-text-2">
                        <span className="font-medium text-text">适用场景：</span>
                        {art.decision_scenarios.join("；")}
                      </div>
                    ) : null}

                    {/* 受控标签与所属困境 */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {art.tags.map((tid) => (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => {
                            setTagId(tagId === tid ? "all" : tid);
                            setVisibleCount(PAGE_SIZE);
                          }}
                          className={`font-mono-num rounded-[2px] border px-2 py-0.5 text-xs transition-colors ${
                            tagId === tid
                              ? "border-accent/40 bg-[var(--accent-soft)] text-accent-soft-text"
                              : "border-border text-text-3 hover:border-control hover:text-text"
                          }`}
                        >
                          #{tagMap[tid]?.name || tid}
                        </button>
                      ))}
                      {art.dilemma_ids.map((did) => (
                        <SmartLink
                          key={did}
                          href={`/dilemmas/${did}/`}
                          className="rounded-[2px] bg-surface-2 px-2 py-0.5 text-xs text-text-2 no-underline hover:text-accent"
                        >
                          {dilemmaNames[did] || did}
                        </SmartLink>
                      ))}
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}

      {visible.length < (hasActiveFilters || fullArticles ? filtered.length : totalArticleCount) ? (
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!fullArticles) {
                ensureFullArticles();
              }
              setVisibleCount((n) => n + PAGE_SIZE);
            }}
            className="btn-ghost"
          >
            加载更多（已显示 {visible.length} / {hasActiveFilters || fullArticles ? filtered.length : totalArticleCount}）
          </button>
          <button
            type="button"
            onClick={() => {
              if (!fullArticles) {
                setFullLoadError(null);
                loadArticlesTimelineClient()
                  .then((list) => {
                    if (!isMountedRef.current) return;
                    setFullArticles(list);
                    setVisibleCount(list.length);
                  })
                  .catch(() => {
                    if (!isMountedRef.current) return;
                    setFullLoadError("完整文章时间线索引未能载入，当前仅显示最新 40 篇。");
                  });
              } else {
                setVisibleCount(filtered.length);
              }
            }}
            className="min-h-10 px-3 text-xs text-text-3 underline underline-offset-4 hover:text-text"
          >
            展开全部
          </button>
        </div>
      ) : null}
    </div>
  );
}
