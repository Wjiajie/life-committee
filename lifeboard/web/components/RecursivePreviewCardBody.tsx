"use client";

import { Mark } from "@/components/Mark";
import { SmartLink } from "@/components/SmartLink";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import { formatArticleDate, helpLabel, readingMinutes } from "@/lib/format";
import type { PreviewCorpus } from "@/lib/preview-corpus";
import type { UserCacheState } from "@/lib/types";
import {
  toggleReadArticleCached,
  toggleRoundtableSeatWithToast,
  toggleWantToRead,
} from "@/lib/user-cache";
import type { PreviewTarget } from "./RecursivePreviewProvider";

type HeaderProps = {
  depth: 1 | 2;
  pinned: boolean;
  canStepBack: boolean;
  onTogglePin?: () => void;
  onStepBack?: () => void;
  onClose: () => void;
};

export function PreviewCardHeader({
  depth,
  pinned,
  canStepBack,
  onTogglePin,
  onStepBack,
  onClose,
}: HeaderProps) {
  return (
    <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-surface px-3.5 py-2">
      <div className="flex items-center gap-2">
        <span className="font-mono-num text-[10.5px] font-semibold tracking-[0.08em] text-accent">
          L{depth} · {depth === 1 ? "原地预判" : "嵌套穿透"}
        </span>
        {depth === 1 && onTogglePin ? (
          <button
            type="button"
            onClick={onTogglePin}
            className={`font-mono-num rounded-[5px] border px-1.5 py-0.5 text-[10px] transition-colors ${
              pinned
                ? "border-accent bg-[var(--accent-soft)] text-accent-soft-text"
                : "border-border text-text-3 hover:text-text"
            }`}
          >
            {pinned ? "已固定 PIN" : "悬停态 · 点击固定"}
          </button>
        ) : null}
        {depth === 1 && canStepBack && onStepBack ? (
          <button
            type="button"
            onClick={onStepBack}
            className="rounded-[5px] border border-border px-1.5 py-0.5 text-[10.5px] text-text-2 transition-colors hover:border-accent hover:text-accent"
          >
            ← 返回上层
          </button>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={`关闭第 ${depth} 层预览`}
        className="rounded-[5px] border border-border px-2 py-0.5 font-mono text-[11px] text-text-3 transition-colors hover:border-control hover:text-text"
      >
        ✕
      </button>
    </div>
  );
}

type BodyProps = {
  target: PreviewTarget;
  depth: 1 | 2;
  corpus: PreviewCorpus | null;
  loadingCorpus: boolean;
  corpusError: string | null;
  onRetryCorpus?: () => void;
  cache: UserCacheState;
  onDrill: (next: PreviewTarget) => void;
  onNavigateClose: () => void;
};

export function RecursivePreviewCardPanel({
  header,
  body,
}: {
  header: HeaderProps;
  body: BodyProps;
}) {
  return (
    <>
      <PreviewCardHeader {...header} />
      <RecursivePreviewCardBody {...body} />
    </>
  );
}

export function RecursivePreviewCardBody({
  target,
  depth,
  corpus,
  loadingCorpus,
  corpusError,
  onRetryCorpus,
  cache,
  onDrill,
  onNavigateClose,
}: BodyProps) {
  if (corpusError && !corpus) {
    return (
      <div role="alert" className="space-y-2.5 p-4 text-xs">
        <p className="text-accent">{corpusError}</p>
        {onRetryCorpus ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onRetryCorpus();
            }}
            className="btn-ghost min-h-8 px-2.5 py-1 text-xs"
          >
            重新载入档案
          </button>
        ) : null}
      </div>
    );
  }
  if (loadingCorpus || !corpus) {
    return (
      <p className="p-5 text-center text-xs text-text-3">
        正在展开递归档案卡……
      </p>
    );
  }

  if (target.kind === "article") {
    const art = corpus.articleById[target.id];
    if (!art) {
      return <p className="p-4 text-xs text-text-3">未找到该篇文章记录。</p>;
    }
    const dateInfo = formatArticleDate(art.published_at, art.date_status);
    const hLabel = helpLabel(art.help);
    const isRead = cache.data.readArticles.includes(art.id);
    const isWant = cache.data.wantToReadArticles.includes(art.id);
    const models = art.mental_models?.length
      ? art.mental_models
      : art.annotation?.mental_models || [];
    const scenarios = art.decision_scenarios?.length
      ? art.decision_scenarios
      : art.annotation?.decision_scenarios || [];
    const tagIds = art.tags?.length ? art.tags : art.annotation?.tags || [];
    const dilemmaIds = (art.annotation?.dilemmas || []).map((d) => d.id);

    return (
      <div className="space-y-3.5 p-4 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {dateInfo.isUndated ? (
            <span className="font-mono-num rounded-[5px] border border-dashed border-accent/60 bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] text-accent-soft-text">
              {dateInfo.text}
            </span>
          ) : (
            <span className="font-mono-num rounded-[5px] border border-border bg-surface-2 px-2 py-0.5 text-[11px] text-text">
              {dateInfo.text}
            </span>
          )}
          <span className="font-mono-num rounded-[5px] border border-border bg-surface-2 px-2 py-0.5 text-[11px] text-text-2">
            {readingMinutes(art.est_minutes, art.char_count)}
          </span>
          {hLabel ? (
            <span className="rounded-[5px] bg-[var(--read-soft)] px-2 py-0.5 text-[11px] font-medium text-read-soft-text">
              {hLabel}
            </span>
          ) : null}
        </div>

        <h3 className="font-serif-display text-base font-bold leading-snug text-text">
          《{art.title}》
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-text-3">作者：</span>
          {art.author_ids.map((aid) => {
            const a = corpus.authorById[aid];
            if (!a) return null;
            return (
              <button
                key={aid}
                type="button"
                data-preview-drill="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onDrill({ kind: "author", id: aid });
                }}
                className="gwern-trigger inline-flex items-center gap-1.5 font-medium text-text"
              >
                <Mark
                  mark={a.mark}
                  avatar={a.avatar}
                  variant="circle"
                  size={20}
                />
                <span>{a.name}（穿透看委员 →）</span>
              </button>
            );
          })}
        </div>

        {art.summary ? (
          <div>
            <p className="font-mono-num mb-1 text-[10.5px] tracking-[0.08em] text-text-3">
              SUMMARY · 学习价值预判
            </p>
            <p className="leading-relaxed text-text-2">{art.summary}</p>
          </div>
        ) : null}

        {models.length ? (
          <div>
            <p className="font-mono-num mb-1.5 text-[10.5px] tracking-[0.08em] text-text-3">
              MENTAL MODELS · 点击穿透跨篇关联
            </p>
            <div className="flex flex-wrap gap-1.5">
              {models.map((m) => (
                <button
                  key={m}
                  type="button"
                  data-preview-drill="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDrill({
                      kind: "model",
                      id: m,
                      sourceArticleId: art.id,
                    });
                  }}
                  className="rounded-[5px] border border-border bg-surface-2 px-2 py-0.5 text-[11.5px] text-text transition-colors hover:border-accent hover:text-accent"
                >
                  {m} ↗
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {scenarios.length ? (
          <div className="rounded-[6px] border-l-2 border-accent bg-surface-2/80 px-3 py-2">
            <p className="font-mono-num mb-1 text-[10.5px] tracking-[0.06em] text-text-3">
              何时值得花时间读这篇
            </p>
            <ul className="list-disc space-y-1 pl-4 text-text-2">
              {scenarios.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {tagIds.length > 0 || dilemmaIds.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {tagIds.map((tid) => (
              <button
                key={tid}
                type="button"
                data-preview-drill="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onDrill({ kind: "tag", id: tid });
                }}
                className="font-mono-num rounded-[5px] border border-border px-2 py-0.5 text-[11px] text-text-3 transition-colors hover:border-accent hover:text-accent"
              >
                #{corpus.tagById[tid]?.name || tid}
              </button>
            ))}
            {dilemmaIds.map((did) => (
              <SmartLink
                key={did}
                href={`/dilemmas/${did}/`}
                onClick={onNavigateClose}
                className="rounded-[5px] bg-surface-2 px-2 py-0.5 text-[11px] text-text-2 no-underline hover:text-accent"
              >
                {corpus.dilemmas[did]?.name || did}
              </SmartLink>
            ))}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => toggleWantToRead(art.id, art.title)}
              aria-pressed={isWant}
              className={`min-h-8 rounded-[6px] border px-2.5 text-xs transition-colors ${
                isWant
                  ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                  : "border-border bg-bg text-text-2 hover:border-control hover:text-text"
              }`}
            >
              {isWant ? "★ 已在待读" : "+ 加入待读"}
            </button>
            <button
              type="button"
              onClick={() => toggleReadArticleCached(art.id)}
              aria-pressed={isRead}
              className={`min-h-8 rounded-[6px] border px-2.5 text-xs transition-colors ${
                isRead
                  ? "border-read/50 bg-[var(--read-soft)] font-medium text-read-soft-text"
                  : "border-border bg-bg text-text-2 hover:border-control hover:text-text"
              }`}
            >
              {isRead ? "已学完 ✓" : "标为已读"}
            </button>
          </div>

          {art.url ? (
            <a
              href={art.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-8 items-center gap-1 rounded-[6px] bg-accent px-3 py-1 text-xs font-medium text-accent-fg no-underline hover:opacity-90"
            >
              <span>前往原文学习 ↗</span>
            </a>
          ) : (
            <span className="text-[11px] text-text-3">原文链接未收录</span>
          )}
        </div>
      </div>
    );
  }

  if (target.kind === "author") {
    const a = corpus.authorById[target.id];
    if (!a) {
      return <p className="p-4 text-xs text-text-3">未找到该委员档案。</p>;
    }
    const seatIdx = cache.data.roundtableSeats.findIndex((s) => s.id === a.id);
    const isSeated = seatIdx >= 0;

    return (
      <div className="space-y-3.5 p-4 text-xs">
        <div className="flex items-start gap-3">
          <Mark
            mark={a.mark}
            avatar={a.avatar}
            name={a.name}
            variant="square"
            size={54}
          />
          <div className="min-w-0 flex-1">
            <p className="font-mono-num text-[11px] text-text-3">
              {typeof a.catalog_no === "number"
                ? `NO.${String(a.catalog_no).padStart(3, "0")} · `
                : ""}
              收录 {a.article_count} 篇
            </p>
            <h3 className="font-serif-display text-base font-bold text-text">
              {a.name}
              {a.name_en && a.name_en !== a.name ? (
                <span className="ml-1.5 font-sans text-xs font-normal text-text-3">
                  {a.name_en}
                </span>
              ) : null}
            </h3>
            <p className="mt-0.5 text-text-2">{a.role}</p>
          </div>
        </div>

        {a.lens.length ? (
          <div>
            <p className="font-mono-num mb-1 text-[10.5px] tracking-[0.08em] text-text-3">
              LENS · 三维思想透镜
            </p>
            <div className="flex flex-wrap gap-1.5">
              {a.lens.map((l) => (
                <span
                  key={l}
                  className="rounded-[5px] border border-border bg-surface-2 px-2 py-0.5 text-[11.5px] text-text"
                >
                  {l}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {a.quote_hook ? (
          <blockquote className="rounded-[6px] border-l-2 border-accent bg-surface-2/80 px-3 py-2 text-text">
            “{a.quote_hook}”
          </blockquote>
        ) : null}

        {a.when_to_consult ? (
          <div>
            <p className="font-mono-num mb-0.5 text-[10.5px] tracking-[0.08em] text-text-3">
              WHEN TO CONSULT · 何时请教
            </p>
            <p className="leading-relaxed text-text-2">{a.when_to_consult}</p>
          </div>
        ) : null}

        {a.articles.length > 0 ? (
          <div>
            <p className="font-mono-num mb-1.5 text-[10.5px] tracking-[0.08em] text-text-3">
              ESSAYS · 点击文章原地预判（共 {a.articles.length} 篇）
            </p>
            <div className="space-y-1.5">
              {a.articles.slice(0, 4).map((art) => {
                const dInfo = formatArticleDate(
                  art.published_at,
                  art.date_status,
                );
                return (
                  <button
                    key={art.id}
                    type="button"
                    data-preview-drill="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDrill({ kind: "article", id: art.id });
                    }}
                    className="flex w-full items-baseline justify-between gap-2 rounded-[6px] border border-border bg-bg px-2.5 py-2 text-left transition-colors hover:border-accent"
                  >
                    <span className="gwern-trigger font-medium text-text">
                      《{art.title}》
                    </span>
                    <span className="font-mono-num shrink-0 text-[10.5px] text-text-3">
                      {dInfo.isUndated ? "未标日期" : dInfo.text}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => toggleRoundtableSeatWithToast(a.id, a.name)}
            className={`min-h-8 rounded-[6px] border px-2.5 text-xs transition-colors ${
              isSeated
                ? "border-accent bg-accent font-medium text-accent-fg"
                : "border-accent/60 bg-[var(--accent-soft)] font-medium text-accent-soft-text hover:bg-accent hover:text-accent-fg"
            }`}
          >
            {isSeated
              ? `✓ 圆桌席 #${seatIdx + 1}`
              : `+ 入席圆桌 (${cache.data.roundtableSeats.length}/${MAX_ROUNDTABLE_SEATS})`}
          </button>
          <SmartLink
            href={`/members/${a.id}/`}
            onClick={onNavigateClose}
            className="font-medium text-accent no-underline hover:underline"
          >
            完整人物志 →
          </SmartLink>
        </div>
      </div>
    );
  }

  if (target.kind === "model") {
    const modelName = target.id;
    const sourceArt = target.sourceArticleId
      ? corpus.articleById[target.sourceArticleId]
      : null;
    const sourceTags = new Set(sourceArt?.tags || []);
    const exactMatches = corpus.articles.filter((a) =>
      (a.mental_models || []).some(
        (m) => m.toLowerCase() === modelName.toLowerCase(),
      ),
    );
    const fuzzyMatches = corpus.articles.filter(
      (a) =>
        !exactMatches.includes(a) &&
        ((a.mental_models || []).some((m) =>
          m.toLowerCase().includes(modelName.toLowerCase()),
        ) ||
          (sourceTags.size > 0 && a.tags.some((t) => sourceTags.has(t)))),
    );
    const exactIdSet = new Set(exactMatches.map((a) => a.id));
    const related = [...exactMatches, ...fuzzyMatches].slice(0, 6);

    return (
      <div className="space-y-3.5 p-4 text-xs">
        <div>
          <p className="font-mono-num text-[10.5px] tracking-[0.08em] text-text-3">
            MENTAL MODEL · 思维模型跨篇索引
          </p>
          <h3 className="font-serif-display mt-0.5 text-base font-bold text-text">
            {modelName}
          </h3>
          <p className="mt-1 text-text-2">
            跨时代印证该思维模型的代表文章（点击任意篇目继续递归预览）：
          </p>
        </div>

        <div className="space-y-2">
          {related.map((art) => {
            const auth = corpus.authorById[art.author_ids[0]];
            const dInfo = formatArticleDate(art.published_at, art.date_status);
            const isExact = exactIdSet.has(art.id);
            return (
              <div
                key={art.id}
                className="rounded-[6px] border border-border bg-bg p-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    data-preview-drill="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDrill({ kind: "article", id: art.id });
                    }}
                    className="gwern-trigger text-left font-serif-display text-[13.5px] font-semibold text-text"
                  >
                    《{art.title}》
                  </button>
                  <span
                    className={`shrink-0 rounded-[4px] px-1.5 py-0.5 text-[10px] ${
                      isExact
                        ? "bg-[var(--accent-soft)] text-accent-soft-text"
                        : "bg-surface-2 text-text-3"
                    }`}
                  >
                    {isExact ? "直接命中" : "同主题延伸"}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-text-3">
                  {auth ? (
                    <button
                      type="button"
                      data-preview-drill="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDrill({ kind: "author", id: auth.id });
                      }}
                      className="text-text-2 underline decoration-dotted hover:text-accent"
                    >
                      {auth.name}
                    </button>
                  ) : null}
                  <span className="font-mono-num">
                    {dInfo.isUndated ? "源站未标日期" : dInfo.text}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-2.5">
          <span className="text-[11px] text-text-3">
            第 {depth} 层穿透 · 共找到 {exactMatches.length} 篇直接命中
          </span>
          <SmartLink
            href={`/articles/?q=${encodeURIComponent(modelName)}`}
            onClick={onNavigateClose}
            className="font-medium text-accent no-underline hover:underline"
          >
            在时间线筛选 →
          </SmartLink>
        </div>
      </div>
    );
  }

  const tag = corpus.tagById[target.id];
  if (!tag) {
    return <p className="p-4 text-xs text-text-3">未找到该受控标签。</p>;
  }
  const tagArticles = corpus.articles
    .filter((a) => a.tags.includes(tag.id))
    .slice(0, 5);

  return (
    <div className="space-y-3.5 p-4 text-xs">
      <div>
        <p className="font-mono-num text-[10.5px] tracking-[0.08em] text-text-3">
          STAR SECTOR TAG · 所属星域：{tag.category}
        </p>
        <h3 className="font-serif-display mt-0.5 text-base font-bold text-text">
          #{tag.name}
        </h3>
        <p className="mt-1 leading-relaxed text-text-2">{tag.description}</p>
        <p className="font-mono-num mt-1 text-[11px] text-text-3">
          全库链接 {tag.author_count} 位委员 · {tag.article_count} 篇长文
        </p>
      </div>

      <div className="space-y-1.5">
        {tagArticles.map((art) => {
          const auth = corpus.authorById[art.author_ids[0]];
          const dInfo = formatArticleDate(art.published_at, art.date_status);
          return (
            <div
              key={art.id}
              className="rounded-[6px] border border-border bg-bg p-2.5"
            >
              <button
                type="button"
                data-preview-drill="true"
                onClick={(e) => {
                  e.stopPropagation();
                  onDrill({ kind: "article", id: art.id });
                }}
                className="gwern-trigger text-left font-medium text-text"
              >
                《{art.title}》
              </button>
              <div className="mt-0.5 text-[11px] text-text-3">
                {auth?.name || ""} · {dInfo.isUndated ? "源站未标日期" : dInfo.text}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between border-t border-border pt-2.5">
        <SmartLink
          href={`/atlas/?tag=${encodeURIComponent(tag.id)}`}
          onClick={onNavigateClose}
          className="text-text-2 no-underline hover:text-accent"
        >
          在思想星图点亮 →
        </SmartLink>
        <SmartLink
          href={`/articles/?tag=${encodeURIComponent(tag.id)}`}
          onClick={onNavigateClose}
          className="font-medium text-accent no-underline hover:underline"
        >
          浏览全部 {tag.article_count} 篇 →
        </SmartLink>
      </div>
    </div>
  );
}
