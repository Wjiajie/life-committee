"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import {
  getCachedPreviewCorpus,
  loadPreviewCorpus,
  type PreviewCorpus,
} from "@/lib/preview-corpus";
import {
  buildRoundtableDebatePrompt,
  type PromptSeatMember,
} from "@/lib/roundtable-prompt";
import type { DebateStyle } from "@/lib/types";
import {
  addRoundtableSeatWithToast,
  addRoundtableSeatsBatch,
  clearRoundtableSeats,
  emitToast,
  removeRoundtableSeatEntry,
  updateDebateTopic,
  updateUserPreferences,
  useUserCache,
} from "@/lib/user-cache";

const PRESET_CLASSIC_AI = [
  "richard-hamming",
  "charlie-munger",
  "ethan-mollick",
  "simon-willison",
  "naval-ravikant",
];

type Props = {
  onCloseDrawer: () => void;
};

/**
 * 底部圆桌抽屉展开面板（仅在用户展开托盘时按需代码分割加载，并按需拉取完整多篇文章语料）。
 */
export function RoundtableDeskDrawer({ onCloseDrawer }: Props) {
  const cache = useUserCache();
  const [corpus, setCorpus] = useState<PreviewCorpus | null>(() =>
    getCachedPreviewCorpus(),
  );
  const [corpusError, setCorpusError] = useState<string | null>(null);
  const [isRetryingCorpus, setIsRetryingCorpus] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const retryCorpusLoad = useCallback(() => {
    if (isRetryingCorpus) return;
    setIsRetryingCorpus(true);
    setCorpusError(null);
    loadPreviewCorpus()
      .then((c) => {
        if (!isMountedRef.current) return;
        setCorpus(c);
        setCorpusError(null);
        setIsRetryingCorpus(false);
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setCorpusError("委员文章档案未能载入，请检查网络连接后重试。");
        setIsRetryingCorpus(false);
      });
  }, [isRetryingCorpus]);

  useEffect(() => {
    const cached = getCachedPreviewCorpus();
    if (cached) {
      if (!corpus) {
        const id = window.requestAnimationFrame(() => {
          setCorpus(cached);
          setCorpusError(null);
        });
        return () => window.cancelAnimationFrame(id);
      }
      return;
    }
    let alive = true;
    loadPreviewCorpus()
      .then((c) => {
        if (!alive) return;
        setCorpus(c);
        setCorpusError(null);
      })
      .catch(() => {
        if (alive) {
          setCorpusError("委员文章档案未能载入，请检查网络连接后重试。");
        }
      });
    return () => {
      alive = false;
    };
  }, [corpus]);

  const seats = cache.data.roundtableSeats;

  const seatMembers = useMemo<PromptSeatMember[]>(() => {
    if (!corpus) return [];
    return seats
      .map((entry) => corpus.authorById[entry.id])
      .filter((a): a is NonNullable<typeof a> => Boolean(a))
      .map((a) => ({
        id: a.id,
        catalog_no: a.catalog_no,
        name: a.name,
        name_en: a.name_en,
        role: a.role,
        lens: a.lens,
        when_to_consult: a.when_to_consult,
        quote_hook: a.quote_hook,
        articles: a.articles.slice(0, 4).map((art) => ({
          title: art.title,
          published_at: art.published_at,
          date_status: art.date_status,
          mental_models: art.mental_models || [],
          summary: art.summary || "",
          url: art.url,
        })),
      }));
  }, [corpus, seats]);

  const promptPreview = useMemo(
    () =>
      buildRoundtableDebatePrompt({
        topic: cache.data.debateTopic,
        seats: seatMembers,
        style: cache.preferences.debateStyle,
        includeArticleBriefs: cache.preferences.includeArticleBriefs,
        includeNote: cache.preferences.includeNotesInPrompt,
        userNote: cache.data.note,
      }),
    [
      cache.data.debateTopic,
      cache.data.note,
      cache.preferences.debateStyle,
      cache.preferences.includeArticleBriefs,
      cache.preferences.includeNotesInPrompt,
      seatMembers,
    ],
  );

  const quickSearchMatches = useMemo(() => {
    if (!corpus || !quickQuery.trim()) return [];
    const q = quickQuery.trim().toLowerCase();
    return corpus.authors
      .filter((a) =>
        `${a.name} ${a.name_en || ""} ${a.role} ${a.catalog_no || ""}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 6);
  }, [corpus, quickQuery]);

  const isLoadingCorpus = !corpus && (!corpusError || isRetryingCorpus);
  const isLoadingCorpusForSeats = seats.length > 0 && isLoadingCorpus;
  const hasCorpusError = Boolean(corpusError) && !corpus && !isRetryingCorpus;
  const hasOnlyStaleSeats =
    Boolean(corpus) && seats.length > 0 && seatMembers.length === 0;

  async function handleCopyPrompt() {
    if (hasCorpusError) {
      emitToast("委员文章档案未能载入，请点击「重新载入文章档案」重试。", "warn");
      return;
    }
    if (isLoadingCorpusForSeats) {
      emitToast("正在载入委员文章档案，请稍候片刻再复制。", "info");
      return;
    }
    if (seatMembers.length === 0) {
      emitToast("当前席位中暂无已收录的有效委员，请重新添加或清空席位。", "warn");
      return;
    }
    setCopyFallback(null);
    try {
      await navigator.clipboard.writeText(promptPreview);
      setCopiedPrompt(true);
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
      copiedTimerRef.current = window.setTimeout(() => {
        setCopiedPrompt(false);
        copiedTimerRef.current = null;
      }, 2000);
      emitToast(
        "已复制圆桌辩论 Prompt（可直接粘贴给任意 AI Agent 开展动态阵营讨论）",
        "success",
      );
    } catch {
      setCopiedPrompt(false);
      setCopyFallback(promptPreview);
      emitToast("剪贴板受限，已在下方展开可全选复制的 Prompt 框", "warn");
    }
  }

  function handleLoadPreset() {
    addRoundtableSeatsBatch(PRESET_CLASSIC_AI, "经典 × AI 5 席");
  }

  return (
    <div className="max-h-[72vh] overflow-y-auto border-t border-border py-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 左栏：1–7 席管理 */}
        <div className="space-y-3 rounded-[10px] border border-border bg-bg p-3.5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h3 className="font-serif-display text-sm font-bold text-text">
              当前圆桌席位（最多 {MAX_ROUNDTABLE_SEATS} 席）
            </h3>
            <div className="flex items-center gap-2 text-[11px]">
              {seats.length === 0 ? (
                <button
                  type="button"
                  onClick={handleLoadPreset}
                  className="text-accent underline"
                >
                  载入经典×AI 5 席
                </button>
              ) : (
                <button
                  type="button"
                  onClick={clearRoundtableSeats}
                  className="text-text-3 hover:text-accent"
                >
                  清空席位
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {seats.map((s, idx) => {
              const a = corpus?.authorById[s.id];
              return (
                <span
                  key={s.id}
                  className="inline-flex items-center gap-1.5 rounded-[5px] border border-accent/50 bg-surface px-2 py-1 text-xs text-text"
                >
                  <span className="font-mono-num text-[10.5px] text-accent">
                    #{idx + 1}
                  </span>
                  <span>{a?.name || s.id}</span>
                  <button
                    type="button"
                    aria-label={`移出 ${a?.name || s.id}`}
                    onClick={() => removeRoundtableSeatEntry(s.id)}
                    className="ml-0.5 text-text-3 hover:text-accent"
                  >
                    ×
                  </button>
                </span>
              );
            })}
            {seats.length === 0 ? (
              <p className="text-xs text-text-3">
                暂未入席，请在下方搜索添加。
              </p>
            ) : null}
          </div>

          <div className="relative">
            <label htmlFor="tray-quick-search" className="sr-only">
              搜索并邀请委员入席圆桌
            </label>
            <input
              id="tray-quick-search"
              type="search"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="快速搜索委员加入圆桌（如 汉明 / 芒格 / 纳瓦尔）"
              className="min-h-9 w-full rounded-[6px] border border-border bg-surface px-3 text-xs text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
            />
            {hasCorpusError ? (
              <div
                role="alert"
                className="mt-1.5 flex items-center justify-between gap-2 rounded-[6px] border border-accent/40 bg-surface px-2.5 py-1.5 text-[11px]"
              >
                <span className="text-accent">档案未能载入，暂无法检索委员</span>
                <button
                  type="button"
                  onClick={retryCorpusLoad}
                  className="shrink-0 font-medium text-accent underline underline-offset-4 hover:opacity-80"
                >
                  重试载入
                </button>
              </div>
            ) : isLoadingCorpus &&
              (isRetryingCorpus || quickQuery.trim().length > 0) ? (
              <p role="status" className="mt-1.5 text-[11px] text-text-3">
                正在载入委员档案……
              </p>
            ) : null}
            {quickSearchMatches.length > 0 ? (
              <ul className="mt-1 divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-surface">
                {quickSearchMatches.map((a) => {
                  const already = seats.some((s) => s.id === a.id);
                  return (
                    <li
                      key={a.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-medium text-text">{a.name}</span>
                        <span className="ml-1.5 text-[11px] text-text-3">
                          {a.role}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={already}
                        onClick={() => {
                          addRoundtableSeatWithToast(a.id, a.name);
                          setQuickQuery("");
                        }}
                        className="shrink-0 rounded-[5px] border border-border px-2 py-0.5 text-[11px] text-accent transition-colors hover:border-accent disabled:opacity-45"
                      >
                        {already ? "已在席" : "+ 入席"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </div>

        {/* 右栏：议题输入 + 动态阵营辩论 Prompt 预览 */}
        <div className="space-y-2.5 rounded-[10px] border border-border bg-bg p-3.5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-display text-sm font-bold text-text">
              圆桌辩论 Prompt 生成（外部 Agent 自主划分 1–
              {Math.max(1, seats.length)} 个阵营）
            </h3>
            <div className="inline-flex rounded-[6px] border border-border bg-surface-2 p-0.5 text-[11px]">
              {(
                [
                  { id: "sharp", label: "深度交锋" },
                  { id: "balanced", label: "平衡建构" },
                  { id: "socratic", label: "苏格拉底反问" },
                ] as Array<{ id: DebateStyle; label: string }>
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={cache.preferences.debateStyle === s.id}
                  onClick={() =>
                    updateUserPreferences({ debateStyle: s.id })
                  }
                  className={`rounded-[4px] px-2 py-0.5 transition-colors ${
                    cache.preferences.debateStyle === s.id
                      ? "bg-surface font-medium text-text"
                      : "text-text-3 hover:text-text"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <label htmlFor="tray-topic" className="sr-only">
            输入你的讨论话题或现实困境
          </label>
          <input
            id="tray-topic"
            type="text"
            value={cache.data.debateTopic}
            onChange={(e) => updateDebateTopic(e.target.value)}
            placeholder="输入你想提交给董事会讨论的具体问题（自动缓存到本地）…"
            className="min-h-9 w-full rounded-[6px] border border-control bg-surface px-3 text-xs text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
          />

          <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-[8px] border border-border bg-surface p-3 font-mono text-[11px] leading-relaxed text-text-2">
            {isLoadingCorpusForSeats
              ? "正在载入已入席委员的收录文章与思想棱镜……"
              : hasCorpusError && seats.length > 0
                ? corpusError
                : promptPreview}
          </pre>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={
                  seats.length === 0 ||
                  isLoadingCorpusForSeats ||
                  hasCorpusError ||
                  hasOnlyStaleSeats
                }
                onClick={handleCopyPrompt}
                className="btn-primary min-h-8 px-3 py-1 text-xs"
              >
                {isLoadingCorpusForSeats
                  ? "载入文章档案中…"
                  : hasCorpusError && seats.length > 0
                    ? "文章档案未载入"
                    : hasOnlyStaleSeats
                      ? "暂无有效席位"
                      : copiedPrompt
                        ? "已复制 ✓"
                        : "一键复制圆桌辩论 Prompt"}
              </button>
              {hasCorpusError && seats.length > 0 ? (
                <button
                  type="button"
                  onClick={retryCorpusLoad}
                  className="btn-ghost min-h-8 px-3 py-1 text-xs text-accent"
                >
                  重新载入文章档案
                </button>
              ) : null}
              <Link
                href="/board/"
                onClick={onCloseDrawer}
                className="btn-ghost min-h-8 px-3 py-1 text-xs"
              >
                打开完整圆桌工作台 →
              </Link>
            </div>
            <span className="font-mono-num text-[10.5px] text-text-3">
              自动附带各委员代表文章与原文链接
            </span>
          </div>

          {copyFallback ? (
            <textarea
              readOnly
              value={copyFallback}
              rows={4}
              className="w-full rounded-[6px] border border-accent bg-surface p-2 font-mono text-[11px] text-text"
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
