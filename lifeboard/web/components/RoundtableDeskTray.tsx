"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Mark } from "@/components/Mark";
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
  OPEN_TRAY_EVENT,
  openBackupCenter,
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

export function RoundtableDeskTray() {
  const pathname = usePathname() || "/";
  const cache = useUserCache();
  const [expanded, setExpanded] = useState(false);
  const [corpus, setCorpus] = useState<PreviewCorpus | null>(() =>
    getCachedPreviewCorpus(),
  );
  const [quickQuery, setQuickQuery] = useState("");
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const seats = cache.data.roundtableSeats;

  // 当托盘展开或有席位需要显示姓名时加载轻量客户端语料索引
  useEffect(() => {
    if (!expanded && seats.length === 0) return;
    if (getCachedPreviewCorpus()) {
      const id = window.requestAnimationFrame(() =>
        setCorpus(getCachedPreviewCorpus()),
      );
      return () => window.cancelAnimationFrame(id);
    }
    let alive = true;
    loadPreviewCorpus()
      .then((c) => {
        if (alive) setCorpus(c);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [expanded, seats.length]);

  useEffect(() => {
    const onOpenTray = () => setExpanded(true);
    window.addEventListener(OPEN_TRAY_EVENT, onOpenTray);
    return () => window.removeEventListener(OPEN_TRAY_EVENT, onOpenTray);
  }, []);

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

  // 在 /board/ 圆桌主页面中隐藏底部托盘避免重复
  if (pathname.startsWith("/board")) {
    return null;
  }

  const isLoadingCorpusForSeats = seats.length > 0 && !corpus;

  async function handleCopyPrompt() {
    if (isLoadingCorpusForSeats || seatMembers.length === 0) {
      emitToast("正在载入委员文章档案，请稍候片刻再复制。", "info");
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
      emitToast("已复制圆桌辩论 Prompt（可直接粘贴给任意 AI Agent 开展动态阵营讨论）", "success");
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
    <aside
      aria-label="董事会圆桌席位托盘"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 shadow-[0_-8px_32px_rgba(0,0,0,0.16)] backdrop-blur-md"
    >
      <div className="mx-auto max-w-6xl px-4">
        {/* 折叠状态栏 */}
        <div className="flex min-h-12 items-center justify-between gap-2 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-text">
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  seats.length > 0 ? "bg-accent" : "border border-control"
                }`}
              />
              <span className="font-serif-display hidden sm:inline">董事会圆桌</span>
              <span className="font-serif-display sm:hidden">圆桌</span>
              <span className="font-mono-num shrink-0 rounded-[2px] border border-accent/50 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] text-accent-soft-text">
                <span className="hidden sm:inline">
                  {seats.length} / {MAX_ROUNDTABLE_SEATS} 席
                </span>
                <span className="sm:hidden">
                  {seats.length}/{MAX_ROUNDTABLE_SEATS}
                </span>
              </span>
            </span>

            {/* 已入席微缩徽章 */}
            <div className="hidden min-w-0 items-center gap-1.5 overflow-hidden md:flex">
              {seats.slice(0, 5).map((s, idx) => {
                const a = corpus?.authorById[s.id];
                return (
                  <span
                    key={s.id}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[2px] border border-border bg-bg px-1.5 py-0.5 text-[11px] text-text-2"
                  >
                    {a ? (
                      <Mark
                        mark={a.mark}
                        avatar={a.avatar}
                        variant="circle"
                        size={15}
                      />
                    ) : null}
                    <span className="max-w-[64px] truncate">
                      {a?.name || `席位 #${idx + 1}`}
                    </span>
                  </span>
                );
              })}
              {seats.length > 5 ? (
                <span className="font-mono-num shrink-0 rounded-[2px] border border-border bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-text-3">
                  +{seats.length - 5}
                </span>
              ) : null}
              {seats.length === 0 ? (
                <span className="truncate text-[11.5px] text-text-3">
                  最多 7 席 · 动态分阵营
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={openBackupCenter}
              className="hidden min-h-8 items-center rounded-[3px] border border-border bg-bg px-2.5 text-xs text-text-2 hover:border-control hover:text-text sm:inline-flex"
            >
              本地备份
            </button>
            <Link
              href="/board/"
              className="inline-flex min-h-8 items-center whitespace-nowrap rounded-[3px] border border-border bg-bg px-2 text-xs text-text-2 no-underline hover:border-control hover:text-text sm:px-2.5"
            >
              <span className="hidden sm:inline">圆桌议事厅 →</span>
              <span className="sm:hidden">议事厅 →</span>
            </Link>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
              className="btn-primary min-h-8 whitespace-nowrap px-2.5 py-1 text-xs sm:px-3"
            >
              <span className="hidden sm:inline">
                {expanded ? "收起圆桌 ▼" : "圆桌 Prompt ▲"}
              </span>
              <span className="sm:hidden">
                {expanded ? "收起 ▼" : "Prompt ▲"}
              </span>
            </button>
          </div>
        </div>

        {/* 展开抽屉面板 */}
        {expanded ? (
          <div className="max-h-[72vh] overflow-y-auto border-t border-border py-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              {/* 左栏：1–7 席管理 */}
              <div className="space-y-3 rounded-[3px] border border-border bg-bg p-3.5 lg:col-span-5">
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

                {/* 7 席槽位展示 */}
                <div className="flex flex-wrap gap-1.5">
                  {seats.map((s, idx) => {
                    const a = corpus?.authorById[s.id];
                    return (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-1.5 rounded-[2px] border border-accent/50 bg-surface px-2 py-1 text-xs text-text"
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

                {/* 快速搜索添加委员 */}
                <div className="relative">
                  <label htmlFor="tray-quick-search" className="sr-only">
                    搜索并邀请委员入席圆桌
                  </label>
                  <input
                    id="tray-quick-search"
                    type="search"
                    value={quickQuery}
                    onChange={(e) => setQuickQuery(e.target.value)}
                    placeholder="快速搜索 382 位委员加入圆桌（如 汉明 / 芒格 / 纳瓦尔）"
                    className="min-h-9 w-full rounded-[3px] border border-border bg-surface px-3 text-xs text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
                  />
                  {quickSearchMatches.length > 0 ? (
                    <ul className="mt-1 divide-y divide-border rounded-[3px] border border-border bg-surface">
                      {quickSearchMatches.map((a) => {
                        const already = seats.some((s) => s.id === a.id);
                        return (
                          <li
                            key={a.id}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-medium text-text">
                                {a.name}
                              </span>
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
                              className="shrink-0 rounded-[2px] border border-border px-2 py-0.5 text-[11px] text-accent hover:border-accent disabled:opacity-45"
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
              <div className="space-y-2.5 rounded-[3px] border border-border bg-bg p-3.5 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-serif-display text-sm font-bold text-text">
                    圆桌辩论 Prompt 生成（外部 Agent 自主划分 1–{Math.max(1, seats.length)} 个阵营）
                  </h3>
                  <div className="inline-flex rounded-[2px] border border-border bg-surface-2 p-0.5 text-[11px]">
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
                        className={`rounded-[2px] px-2 py-0.5 ${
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
                  className="min-h-9 w-full rounded-[3px] border border-control bg-surface px-3 text-xs text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
                />

                <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words rounded-[3px] border border-border bg-surface p-3 font-mono text-[11px] leading-relaxed text-text-2">
                  {isLoadingCorpusForSeats
                    ? "正在载入已入席委员的收录文章与思想棱镜……"
                    : promptPreview}
                </pre>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={seats.length === 0 || isLoadingCorpusForSeats}
                      onClick={handleCopyPrompt}
                      className="btn-primary min-h-8 px-3 py-1 text-xs"
                    >
                      {isLoadingCorpusForSeats
                        ? "载入文章档案中…"
                        : copiedPrompt
                          ? "已复制 ✓"
                          : "一键复制圆桌辩论 Prompt"}
                    </button>
                    <Link
                      href="/board/"
                      onClick={() => setExpanded(false)}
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
                    className="w-full rounded-[2px] border border-accent bg-surface p-2 font-mono text-[11px] text-text"
                  />
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
