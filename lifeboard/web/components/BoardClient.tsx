"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BackupCenterPanel } from "@/components/BackupCenterDialog";
import {
  IconArrowRight,
  IconBackup,
  IconBookmark,
  IconCheck,
  IconCopy,
  IconDownload,
  IconExternal,
  IconPrint,
  IconSearch,
  IconShare,
  IconSpark,
  IconTimeline,
  IconTrash,
  IconX,
} from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { RoundtableStage } from "@/components/RoundtableStage";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import { formatArticleDate, readingMinutes } from "@/lib/format";
import {
  getCachedMembersIndex,
  loadMembersIndexClient,
} from "@/lib/client-catalog";
import {
  getCachedPreviewCorpus,
  loadPreviewCorpus,
  type PreviewCorpus,
} from "@/lib/preview-corpus";
import {
  buildRoundtableDebatePrompt,
  buildSkillLookupCommand,
  type PromptSeatMember,
} from "@/lib/roundtable-prompt";
import { decodeShareHash, encodeShareHash } from "@/lib/saved-storage";
import type { DebateStyle, MemberCardItem, SavedMemberEntry } from "@/lib/types";
import {
  addRoundtableSeatWithToast,
  addRoundtableSeatsBatch,
  applySharedRoundtableIds,
  clearRoundtableSeats,
  emitToast,
  removeRoundtableSeatEntry,
  removeSavedMemberEntry,
  reorderRoundtableSeat,
  restoreRoundtableSeatEntry,
  toggleReadArticleCached,
  toggleWantToRead,
  updateDebateTopic,
  updateNoteCached,
  updateUserPreferences,
  useUserCache,
} from "@/lib/user-cache";

type Props = {
  dilemmaNames: Record<string, string>;
  totalAuthorCount: number;
};

const SAMPLE_TOPICS = [
  "AI 写代码与生成内容越来越快，未来 3 年我该继续深耕专业技术，还是转型做独立产品与一人公司？",
  "在目前的大厂团队干了四年，能力进入平台期且看不懂晋升游戏，我该换赛道、内部转岗还是直接裸辞？",
  "我每天收藏很多高质量文章和信息，却依然在关键选择面前焦虑内耗、迟迟不敢下注，该如何重塑决策系统？",
];

const PRESET_CLASSIC_AI = [
  "richard-hamming",
  "charlie-munger",
  "ethan-mollick",
  "simon-willison",
  "naval-ravikant",
];

const emptySubscribe = () => () => {};
const hashSubscribe = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function BoardClient({ dilemmaNames, totalAuthorCount }: Props) {
  const cache = useUserCache();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const rawHash = useSyncExternalStore(
    hashSubscribe,
    () => window.location.hash,
    () => "",
  );

  const searchInputRef = useRef<HTMLInputElement>(null);
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);
  const [authorsById, setAuthorsById] = useState<Record<string, MemberCardItem>>(
    () => getCachedMembersIndex()?.byId ?? {},
  );
  const [indexLoaded, setIndexLoaded] = useState<boolean>(
    () => Boolean(getCachedMembersIndex()),
  );
  const [indexError, setIndexError] = useState<string | null>(null);
  const [corpus, setCorpus] = useState<PreviewCorpus | null>(() =>
    getCachedPreviewCorpus(),
  );
  const [corpusError, setCorpusError] = useState<string | null>(null);
  const [dismissedHash, setDismissedHash] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [confirmClearSeats, setConfirmClearSeats] = useState(false);
  const [copyFallback, setCopyFallback] = useState<string | null>(null);
  const [undoSeat, setUndoSeat] = useState<{
    entry: SavedMemberEntry;
    index: number;
    name: string;
  } | null>(null);

  const retryIndexLoad = useCallback(() => {
    setIndexError(null);
    loadMembersIndexClient()
      .then((bundle) => {
        if (!isMountedRef.current) return;
        setAuthorsById(bundle.byId);
        setIndexLoaded(true);
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setIndexError("委员索引未能载入，请检查网络连接后重试。");
      });
  }, []);

  // 共享加载精简委员索引（若已在首页/星图/图谱载入则零网络请求）
  useEffect(() => {
    if (indexLoaded) return;
    let alive = true;
    loadMembersIndexClient()
      .then((bundle) => {
        if (!alive) return;
        setAuthorsById(bundle.byId);
        setIndexLoaded(true);
        setIndexError(null);
      })
      .catch(() => {
        if (alive) setIndexError("委员索引未能载入，请检查网络连接后重试。");
      });
    return () => {
      alive = false;
    };
  }, [indexLoaded]);

  const needsFullCorpus =
    cache.data.roundtableSeats.length > 0 ||
    cache.data.wantToReadArticles.length > 0;

  const retryCorpusLoad = useCallback(() => {
    setCorpusError(null);
    loadPreviewCorpus()
      .then((c) => {
        if (!isMountedRef.current) return;
        setCorpus(c);
        setCorpusError(null);
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setCorpusError("完整文章语料未能载入，请稍后重试。");
      });
  }, []);

  // 仅当存在已入席委员或待读文章时，再按需加载单包压缩 preview-corpus.json（节省空桌场景 1.2MB）
  useEffect(() => {
    if (!needsFullCorpus || corpus) return;
    const cached = getCachedPreviewCorpus();
    if (cached) {
      const id = window.requestAnimationFrame(() => {
        setCorpus(cached);
        setCorpusError(null);
      });
      return () => window.cancelAnimationFrame(id);
    }
    let alive = true;
    loadPreviewCorpus()
      .then((c) => {
        if (!alive) return;
        setCorpus(c);
        setCorpusError(null);
      })
      .catch(() => {
        if (alive) setCorpusError("完整文章语料未能载入，当前仅使用基础档案。");
      });
    return () => {
      alive = false;
    };
  }, [needsFullCorpus, corpus]);

  useEffect(() => {
    if (!undoSeat) return;
    const timer = window.setTimeout(() => setUndoSeat(null), 5000);
    return () => window.clearTimeout(timer);
  }, [undoSeat]);

  const parsedIds =
    mounted && rawHash && rawHash !== dismissedHash
      ? decodeShareHash(rawHash)
      : null;
  const validShared = parsedIds
    ? parsedIds.filter((id) => Boolean(authorsById[id]))
    : [];
  const sharedIds = validShared.length ? validShared : null;
  const skippedSharedCount = parsedIds
    ? parsedIds.length - validShared.length
    : 0;

  const validSeats = useMemo(
    () =>
      cache.data.roundtableSeats
        .map((entry) => ({ entry, member: authorsById[entry.id] }))
        .filter((x): x is { entry: SavedMemberEntry; member: MemberCardItem } =>
          Boolean(x.member),
        ),
    [authorsById, cache.data.roundtableSeats],
  );

  const seatedIdSet = useMemo(
    () => new Set(validSeats.map((s) => s.member.id)),
    [validSeats],
  );

  const reserveSaved = useMemo(
    () =>
      cache.data.savedMembers
        .map((entry) => ({ entry, member: authorsById[entry.id] }))
        .filter(
          (x): x is { entry: SavedMemberEntry; member: MemberCardItem } =>
            Boolean(x.member) && !seatedIdSet.has(x.member.id),
        ),
    [authorsById, cache.data.savedMembers, seatedIdSet],
  );

  const promptSeatMembers = useMemo<PromptSeatMember[]>(() => {
    return validSeats.map(({ member }) => {
      const fullAuthor = corpus?.authorById[member.id];
      const articles = fullAuthor
        ? fullAuthor.articles.slice(0, 4).map((art) => ({
            title: art.title,
            published_at: art.published_at,
            date_status: art.date_status,
            mental_models: art.mental_models || [],
            summary: art.summary || "",
            url: art.url,
          }))
        : member.signature_article
          ? [
              {
                title: member.signature_article.title,
                published_at: member.signature_article.published_at,
                date_status: member.signature_article.date_status,
                mental_models: member.signature_article.mental_models || [],
                summary: member.signature_article.summary || "",
                url: member.signature_article.url,
              },
            ]
          : [];
      return {
        id: member.id,
        catalog_no: member.catalog_no,
        name: member.name,
        name_en: member.name_en,
        role: member.role,
        lens: member.lens,
        when_to_consult: member.when_to_consult,
        quote_hook: member.quote_hook,
        articles,
      };
    });
  }, [corpus, validSeats]);

  const debatePrompt = useMemo(
    () =>
      buildRoundtableDebatePrompt({
        topic: cache.data.debateTopic,
        seats: promptSeatMembers,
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
      promptSeatMembers,
    ],
  );

  const skillLookupCmd = useMemo(
    () => buildSkillLookupCommand(validSeats.map((s) => s.member.id)),
    [validSeats],
  );

  const searchResults = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return [];
    return Object.values(authorsById)
      .filter((a) =>
        `${a.name} ${a.name_en || ""} ${a.role} ${a.lens.join(" ")} ${a.catalog_no || ""}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 7);
  }, [authorsById, memberSearch]);

  const wantToReadItems = useMemo(() => {
    if (!corpus) return [];
    return cache.data.wantToReadArticles
      .map((id) => corpus.articleById[id])
      .filter((a): a is NonNullable<typeof a> => Boolean(a));
  }, [cache.data.wantToReadArticles, corpus]);

  function dismissShared() {
    setDismissedHash(rawHash);
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  function handleApplyShared(mode: "merge" | "replace") {
    if (!sharedIds) return;
    const res = applySharedRoundtableIds(sharedIds, mode);
    dismissShared();
    if (res.truncatedCount > 0) {
      emitToast(
        `圆桌保留前 ${MAX_ROUNDTABLE_SEATS} 席，其余 ${res.truncatedCount} 位存入候补`,
        "warn",
      );
    } else {
      emitToast(
        mode === "merge"
          ? `已合并入席（${res.seatCount}/${MAX_ROUNDTABLE_SEATS}）`
          : `已替换席位（${res.seatCount}/${MAX_ROUNDTABLE_SEATS}）`,
        "success",
      );
    }
  }

  async function handleCopyShare() {
    const ids = validSeats.map((s) => s.member.id);
    if (!ids.length) return;
    const hash = encodeShareHash(ids);
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    try {
      await navigator.clipboard.writeText(url);
      emitToast("已复制席位分享链接", "success");
    } catch {
      setCopyFallback(url);
      emitToast("剪贴板受限，请手动复制", "warn");
    }
  }

  const isLoadingCorpusForPrompt =
    validSeats.length > 0 &&
    cache.preferences.includeArticleBriefs &&
    !corpus &&
    !corpusError;

  async function handleCopyPrompt() {
    if (isLoadingCorpusForPrompt) {
      emitToast("正在载入委员完整文章档案，请稍候片刻再复制。", "info");
      return;
    }
    setCopyFallback(null);
    try {
      await navigator.clipboard.writeText(debatePrompt);
      emitToast("已复制圆桌辩论 Prompt", "success");
    } catch {
      setCopyFallback(debatePrompt);
      emitToast("剪贴板受限，请手动复制", "warn");
    }
  }

  function handleDownloadPromptMd() {
    if (isLoadingCorpusForPrompt) {
      emitToast("正在载入委员完整文章档案，请稍候片刻再导出。", "info");
      return;
    }
    const blob = new Blob([debatePrompt], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `life-committee-roundtable-${validSeats.length}seats.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1200);
    emitToast("已下载 .md 文件", "success");
  }

  function handleRemoveSeat(id: string) {
    const name = authorsById[id]?.name || id;
    const { removed, index } = removeRoundtableSeatEntry(id);
    if (removed) setUndoSeat({ entry: removed, index, name });
  }

  function handleLoadPreset() {
    const validPresetIds = PRESET_CLASSIC_AI.filter((id) =>
      Boolean(authorsById[id]),
    );
    addRoundtableSeatsBatch(validPresetIds, "经典 × AI 5 席");
  }

  function focusSeatSearch() {
    searchInputRef.current?.focus();
    searchInputRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }

  if (!mounted || !indexLoaded) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-20 text-center text-sm">
        {indexError ? (
          <div className="mx-auto max-w-md space-y-3 rounded-[10px] border border-border bg-surface p-6 shadow-[0_8px_24px_-18px_rgba(58,47,39,0.2)]">
            <p className="text-accent">{indexError}</p>
            <button
              type="button"
              onClick={retryIndexLoad}
              className="btn-ghost text-xs"
            >
              重新载入委员索引
            </button>
          </div>
        ) : (
          <p className="text-text-3">
            正在初始化圆桌席位与 {totalAuthorCount} 位委员索引……
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-20 pt-10">
      {/* 极简页头 */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
            ROUNDTABLE · 最多 {MAX_ROUNDTABLE_SEATS} 席动态阵营思辨
          </p>
          <div className="mt-1.5 flex items-baseline gap-3">
            <h1 className="font-serif-display text-3xl font-bold tracking-[0.04em] text-text sm:text-4xl">
              董事会圆桌
            </h1>
            <span className="font-mono-num rounded-[6px] border border-accent/45 bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-medium text-accent-soft-text">
              {validSeats.length} / {MAX_ROUNDTABLE_SEATS}
            </span>
          </div>
          <p className="mt-2 max-w-2xl text-sm text-text-2">
            自由排布最多 {MAX_ROUNDTABLE_SEATS} 位跨领域思想者围坐圆桌，一键生成注入真实文献与思维模型的圆桌辩论 Prompt。
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {validSeats.length > 0 ? (
            <>
              <button
                type="button"
                onClick={handleCopyShare}
                className="btn-ghost min-h-9 gap-1.5 px-3 text-xs"
              >
                <IconShare size={14} />
                <span>分享席位</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-ghost min-h-9 gap-1.5 px-3 text-xs"
              >
                <IconPrint size={14} />
                <span>打印</span>
              </button>
            </>
          ) : null}
          <a
            href="#backup-center"
            className="btn-primary min-h-9 gap-1.5 px-3 text-xs"
          >
            <IconBackup size={14} />
            <span>本地备份</span>
          </a>
        </div>
      </header>

      {/* 撤销移除提示 */}
      {undoSeat ? (
        <div
          role="status"
          aria-live="polite"
          className="no-print mt-4 flex items-center justify-between rounded-[8px] border border-border bg-surface-2 px-4 py-2.5 text-xs text-text"
        >
          <span>已移出「{undoSeat.name}」</span>
          <button
            type="button"
            onClick={() => {
              restoreRoundtableSeatEntry(undoSeat.entry, undoSeat.index);
              setUndoSeat(null);
            }}
            className="font-medium text-accent underline"
          >
            撤销
          </button>
        </div>
      ) : null}

      {/* #v2. 分享导入条 */}
      {sharedIds ? (
        <section className="no-print mt-5 rounded-[10px] border border-accent/50 bg-[var(--accent-soft)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-serif-display text-sm font-bold text-text">
              收到 {sharedIds.length} 位分享席位
              {skippedSharedCount > 0 ? `（跳过 ${skippedSharedCount} 个）` : ""}
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleApplyShared("merge")}
                className="btn-primary min-h-8 px-3 text-xs"
              >
                合并
              </button>
              <button
                type="button"
                onClick={() => handleApplyShared("replace")}
                className="btn-ghost min-h-8 bg-surface px-3 text-xs"
              >
                替换
              </button>
              <button
                type="button"
                onClick={dismissShared}
                className="px-2 py-1 text-text-2 hover:text-text"
              >
                关闭
              </button>
            </div>
          </div>
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {sharedIds.map((id) => {
              const m = authorsById[id];
              if (!m) return null;
              return (
                <li key={id}>
                  <PreviewTrigger
                    target={{ kind: "author", id }}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-surface px-2.5 py-1 text-xs text-text no-underline"
                  >
                    <Mark
                      mark={m.mark}
                      avatar={m.avatar}
                      variant="circle"
                      size={18}
                    />
                    <span>{m.name}</span>
                  </PreviewTrigger>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* 主工作区：左 5 列 7 人动态圆形议事桌 + 右 7 列 Prompt 工作台 */}
      <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <section
          aria-label="7 席圆桌舞台"
          className="space-y-4 rounded-[10px] border border-border bg-surface p-5 shadow-[0_8px_24px_-18px_rgba(58,47,39,0.22)] lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="font-serif-display text-base font-bold text-text">
              七席圆桌
            </h2>

            <div className="no-print flex items-center gap-2 text-xs">
              {validSeats.length < 3 ? (
                <button
                  type="button"
                  onClick={handleLoadPreset}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-accent/50 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-accent-soft-text hover:opacity-85"
                >
                  <IconSpark size={12} />
                  <span>载入 5 席</span>
                </button>
              ) : null}
              {validSeats.length > 0 && !confirmClearSeats ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearSeats(true)}
                  aria-label="清空圆桌"
                  className="inline-flex items-center gap-1 text-text-3 hover:text-accent"
                >
                  <IconTrash size={13} />
                  <span>清空</span>
                </button>
              ) : null}
              {confirmClearSeats ? (
                <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-accent px-2 py-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearRoundtableSeats();
                      setConfirmClearSeats(false);
                    }}
                    className="font-semibold text-accent underline"
                  >
                    确认
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearSeats(false)}
                    className="text-text-3"
                  >
                    取消
                  </button>
                </span>
              ) : null}
            </div>
          </div>

          <RoundtableStage
            seats={validSeats}
            onRemoveSeat={handleRemoveSeat}
            onReorderSeat={reorderRoundtableSeat}
            onEmptySlotClick={focusSeatSearch}
          />

          {/* 快捷搜委员补位 */}
          <div className="no-print border-t border-border pt-3.5">
            <div className="relative">
              <label htmlFor="board-add-member" className="sr-only">
                搜索并邀请委员入席圆桌
              </label>
              <IconSearch
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-3"
              />
              <input
                ref={searchInputRef}
                id="board-add-member"
                type="search"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder={
                  validSeats.length >= MAX_ROUNDTABLE_SEATS
                    ? "已满 7 席 · 先移出再补位"
                    : `搜委员入席（余 ${MAX_ROUNDTABLE_SEATS - validSeats.length} 席）`
                }
                className="min-h-9 w-full rounded-[6px] border border-control bg-bg pl-8 pr-3 text-xs text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
              />
            </div>

            {searchResults.length > 0 ? (
              <ul className="mt-1.5 divide-y divide-border overflow-hidden rounded-[8px] border border-border bg-bg">
                {searchResults.map((a) => {
                  const already = seatedIdSet.has(a.id);
                  return (
                    <li
                      key={a.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <Mark
                          mark={a.mark}
                          avatar={a.avatar}
                          variant="circle"
                          size={24}
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-text">
                            {a.name}
                          </p>
                          <p className="truncate text-[10.5px] text-text-3">
                            {a.role}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={already}
                        onClick={() => {
                          addRoundtableSeatWithToast(a.id, a.name);
                          setMemberSearch("");
                        }}
                        className="shrink-0 rounded-[5px] border border-accent/60 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-accent-soft-text disabled:opacity-45"
                      >
                        {already ? "在席" : "+ 入席"}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </div>
        </section>

        {/* 右栏：圆桌辩论 Prompt 生成器 */}
        <section
          aria-label="圆桌辩论 Prompt 生成器"
          className="space-y-4 rounded-[10px] border border-border bg-surface p-5 shadow-[0_8px_24px_-18px_rgba(58,47,39,0.22)] lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="font-serif-display text-lg font-bold text-text">
              圆桌辩论 Prompt
            </h2>
            <span className="font-mono-num rounded-[5px] bg-surface-2 px-2 py-0.5 text-[11px] text-text-2">
              1–{Math.max(1, validSeats.length)} 阵营
            </span>
          </div>

          {/* 话题输入 */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="roundtable-topic-input"
                className="text-xs font-medium text-text-2"
              >
                议题
              </label>
              <div className="flex items-center gap-1.5">
                {SAMPLE_TOPICS.map((sample, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => updateDebateTopic(sample)}
                    className="rounded-[5px] border border-border bg-bg px-2 py-0.5 text-[11px] text-text-3 transition-colors hover:border-accent hover:text-accent"
                  >
                    示例 {i + 1}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              id="roundtable-topic-input"
              rows={3}
              value={cache.data.debateTopic}
              onChange={(e) => updateDebateTopic(e.target.value)}
              placeholder="输入你的决策困境、选项与顾虑…"
              className="mt-1.5 w-full rounded-[6px] border border-control bg-bg p-3 text-sm leading-relaxed text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
            />
          </div>

          {/* 辩论参数 */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-bg px-3 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "sharp", label: "深度交锋" },
                  { id: "balanced", label: "平衡建构" },
                  { id: "socratic", label: "苏格拉底反问" },
                ] as Array<{ id: DebateStyle; label: string }>
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={cache.preferences.debateStyle === st.id}
                  onClick={() => updateUserPreferences({ debateStyle: st.id })}
                  className={`min-h-7 rounded-[6px] border px-2.5 transition-colors ${
                    cache.preferences.debateStyle === st.id
                      ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "border-border bg-surface text-text-2 hover:border-control"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3.5 text-text-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={cache.preferences.includeArticleBriefs}
                  onChange={(e) =>
                    updateUserPreferences({
                      includeArticleBriefs: e.target.checked,
                    })
                  }
                />
                <span>代表文章</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={cache.preferences.includeNotesInPrompt}
                  onChange={(e) =>
                    updateUserPreferences({
                      includeNotesInPrompt: e.target.checked,
                    })
                  }
                />
                <span>私密备忘</span>
              </label>
            </div>
          </div>

          {/* Prompt 预览 */}
          <div>
            <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-text-3">
              <span>{validSeats.length} 席档案已注入</span>
              <span>{debatePrompt.length} 字符</span>
            </div>
            <pre
              aria-label="实时生成的圆桌辩论 Prompt"
              className="max-h-[320px] overflow-y-auto whitespace-pre-wrap break-words rounded-[8px] border border-border bg-bg p-3.5 font-mono text-xs leading-relaxed text-text-2"
            >
              {debatePrompt}
            </pre>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={validSeats.length === 0 || isLoadingCorpusForPrompt}
              onClick={handleCopyPrompt}
              className="btn-primary gap-1.5 text-xs"
            >
              <IconCopy size={14} />
              <span>
                {isLoadingCorpusForPrompt ? "载入完整篇目中…" : "复制 Prompt"}
              </span>
            </button>
            <button
              type="button"
              disabled={validSeats.length === 0 || isLoadingCorpusForPrompt}
              onClick={handleDownloadPromptMd}
              className="btn-ghost gap-1.5 text-xs"
            >
              <IconDownload size={14} />
              <span>导出 .md</span>
            </button>
            {corpusError && validSeats.length > 0 ? (
              <button
                type="button"
                onClick={retryCorpusLoad}
                className="text-xs text-accent underline underline-offset-4"
              >
                重试载入完整文章摘要
              </button>
            ) : null}
          </div>

          {copyFallback ? (
            <textarea
              readOnly
              value={copyFallback}
              rows={4}
              className="w-full rounded-[6px] border border-dashed border-accent bg-surface p-2 font-mono text-xs text-text"
            />
          ) : null}

          <details className="no-print rounded-[8px] border border-border bg-bg px-3 py-2 text-xs">
            <summary className="cursor-pointer text-text-2 hover:text-text">
              Skill 校验命令
            </summary>
            <pre className="mt-2 overflow-x-auto rounded-[6px] bg-surface p-2 font-mono text-[11px] text-text-2">
              {skillLookupCmd}
            </pre>
          </details>
        </section>
      </div>

      {/* 候补席位 & 待读队列 */}
      <div className="mt-10 grid grid-cols-1 gap-8 border-t border-border pt-8 lg:grid-cols-12">
        <section className="space-y-3.5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-display inline-flex items-center gap-2 text-lg font-bold text-text">
              <IconBookmark size={16} className="text-accent" />
              <span>候补席位</span>
              <span className="font-mono-num text-xs font-normal text-text-3">
                {reserveSaved.length}
              </span>
            </h2>
            <Link
              href="/members/"
              className="inline-flex items-center gap-1 text-xs text-accent no-underline hover:underline"
            >
              <span>全部委员</span>
              <IconArrowRight size={12} />
            </Link>
          </div>

          {reserveSaved.length === 0 ? (
            <p className="rounded-[8px] border border-border bg-surface p-4 text-xs text-text-3">
              暂无候补收藏
            </p>
          ) : (
            <ul className="space-y-2">
              {reserveSaved.map(({ member }) => (
                <li
                  key={member.id}
                  className="flex items-center justify-between gap-3 rounded-[8px] border border-border bg-surface p-3 text-xs shadow-[0_6px_18px_-14px_rgba(58,47,39,0.16)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Mark
                      mark={member.mark}
                      avatar={member.avatar}
                      variant="square"
                      size={34}
                    />
                    <div className="min-w-0">
                      <PreviewTrigger
                        target={{ kind: "author", id: member.id }}
                        className="font-serif-display text-sm font-bold text-text"
                      >
                        {member.name}
                      </PreviewTrigger>
                      <p className="truncate text-[11px] text-text-3">
                        {member.role} ·{" "}
                        {member.primary_dilemmas
                          .slice(0, 2)
                          .map((d) => dilemmaNames[d] || d)
                          .join(" / ")}
                      </p>
                    </div>
                  </div>

                  <div className="no-print flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        addRoundtableSeatWithToast(member.id, member.name)
                      }
                      className="rounded-[6px] border border-accent/60 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-medium text-accent-soft-text"
                    >
                      入席
                    </button>
                    <button
                      type="button"
                      aria-label={`取消收藏 ${member.name}`}
                      onClick={() => removeSavedMemberEntry(member.id)}
                      className="p-1 text-text-3 hover:text-accent"
                    >
                      <IconX size={13} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-3.5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif-display inline-flex items-center gap-2 text-lg font-bold text-text">
              <IconTimeline size={16} className="text-accent" />
              <span>待读队列</span>
              <span className="font-mono-num text-xs font-normal text-text-3">
                {cache.data.wantToReadArticles.length}
              </span>
            </h2>
            <span className="font-mono-num inline-flex items-center gap-1 text-xs text-read-soft-text">
              <IconCheck size={13} />
              <span>已读 {cache.data.readArticles.length}</span>
            </span>
          </div>

          {cache.data.wantToReadArticles.length > 0 && !corpus ? (
            corpusError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-border bg-surface p-4 text-xs">
                <span className="text-accent">{corpusError}</span>
                <button
                  type="button"
                  onClick={retryCorpusLoad}
                  className="text-accent underline underline-offset-4"
                >
                  重试
                </button>
              </div>
            ) : (
              <p className="rounded-[8px] border border-border bg-surface p-4 text-xs text-text-3">
                正在载入待读篇目详情……
              </p>
            )
          ) : wantToReadItems.length === 0 ? (
            <p className="rounded-[8px] border border-border bg-surface p-4 text-xs text-text-3">
              待读为空
            </p>
          ) : (
            <ul className="space-y-2">
              {wantToReadItems.map((art) => {
                const dInfo = formatArticleDate(art.published_at, art.date_status);
                return (
                  <li
                    key={art.id}
                    className="rounded-[8px] border border-border bg-surface p-3 text-xs shadow-[0_6px_18px_-14px_rgba(58,47,39,0.16)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <PreviewTrigger
                          target={{ kind: "article", id: art.id }}
                          className="font-serif-display text-sm font-bold text-text"
                        >
                          《{art.title}》
                        </PreviewTrigger>
                        <p className="font-mono-num mt-0.5 text-[11px] text-text-3">
                          {dInfo.text} ·{" "}
                          {readingMinutes(art.est_minutes, art.char_count)}
                        </p>
                      </div>
                      <div className="no-print flex shrink-0 items-center gap-1.5">
                        {art.url ? (
                          <a
                            href={art.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-[5px] bg-accent px-2 py-1 text-[11px] font-medium text-accent-fg no-underline"
                          >
                            <span>原文</span>
                            <IconExternal size={11} />
                          </a>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => toggleReadArticleCached(art.id)}
                          className="inline-flex items-center gap-1 rounded-[5px] border border-read/50 bg-[var(--read-soft)] px-2 py-1 text-[11px] text-read-soft-text"
                        >
                          <IconCheck size={12} />
                          <span>已读</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWantToRead(art.id)}
                          aria-label={`移出待读《${art.title}》`}
                          className="p-1 text-text-3 hover:text-accent"
                        >
                          <IconX size={13} />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* 私密备忘 */}
      <section className="no-print mt-10 border-t border-border pt-7">
        <label
          htmlFor="private-note"
          className="font-serif-display block text-lg font-bold text-text"
        >
          思考备忘
        </label>
        <textarea
          id="private-note"
          rows={3}
          value={cache.data.note}
          onChange={(e) => updateNoteCached(e.target.value)}
          placeholder="记录思考或补充背景（仅存本地）…"
          className="mt-2.5 w-full rounded-[8px] border border-control bg-surface p-3 text-sm leading-relaxed text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
        />
      </section>

      {/* 本地数据备份 */}
      <section
        id="backup-center"
        className="no-print mt-10 border-t border-border pt-7"
      >
        <h2 className="font-serif-display mb-4 inline-flex items-center gap-2 text-lg font-bold text-text">
          <IconBackup size={17} className="text-accent" />
          <span>本地备份与偏好</span>
        </h2>

        <BackupCenterPanel embedded />
      </section>
    </div>
  );
}
