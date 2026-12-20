"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  getCachedSearchIndex,
  loadSearchIndex,
  type SearchIndex,
} from "@/lib/search-index";
import {
  OPEN_SEARCH_EVENT,
  openCommandSearch,
} from "@/lib/user-cache";

export { OPEN_SEARCH_EVENT, openCommandSearch };

type ResultItem = {
  kind: "dilemma" | "tag" | "member" | "article";
  id: string;
  href: string;
  title: string;
  subtitle: string;
  badge: string;
};

type Props = {
  memberCount: number;
  articleCount: number;
  dilemmaCount: number;
  tagCount: number;
  openOnMount?: boolean;
  onReady?: () => void;
};

export function CommandSearch({
  memberCount,
  articleCount,
  dilemmaCount,
  tagCount,
  openOnMount = false,
  onReady,
}: Props) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const prefetchedHrefsRef = useRef<Set<string>>(new Set());
  const [index, setIndex] = useState<SearchIndex | null>(() =>
    getCachedSearchIndex(),
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchIndex = useCallback(() => {
    setLoadError(null);
    const cached = getCachedSearchIndex();
    if (cached) {
      setIndex(cached);
      return;
    }
    loadSearchIndex()
      .then((data) => {
        if (!isMountedRef.current) return;
        setIndex(data);
        setLoadError(null);
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setLoadError("索引未能载入，请检查网络连接后重试。");
      });
  }, []);

  const openModal = useCallback(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (!dlg.open) {
      dlg.showModal();
    }
    setQuery("");
    setActiveIdx(0);
    fetchIndex();
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }, [fetchIndex]);

  useEffect(() => {
    onReady?.();
  }, [onReady]);

  useEffect(() => {
    if (!openOnMount) return;
    const id = window.requestAnimationFrame(() => openModal());
    return () => window.cancelAnimationFrame(id);
  }, [openOnMount, openModal]);

  const closeModal = useCallback(() => {
    const dlg = dialogRef.current;
    if (dlg?.open) dlg.close();
  }, []);

  useEffect(() => {
    const onOpenEvent = () => openModal();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dialogRef.current?.open) {
        e.preventDefault();
        closeModal();
        return;
      }

      const target = e.target as HTMLElement | null;
      const inEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialogRef.current?.open) {
          closeModal();
        } else {
          openModal();
        }
        return;
      }
      if (!inEditable && e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        openModal();
      }
    };

    window.addEventListener(OPEN_SEARCH_EVENT, onOpenEvent);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpenEvent);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [closeModal, openModal]);

  // Safari 等暂不支持 <dialog closedby="any"> 的点击遮罩轻关闭兜底（双端校验，防止框选文本拖出弹窗误关）
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || "closedBy" in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dlg.close();
    };
    dlg.addEventListener("pointerdown", onDown);
    dlg.addEventListener("pointerup", onUp);
    return () => {
      dlg.removeEventListener("pointerdown", onDown);
      dlg.removeEventListener("pointerup", onUp);
    };
  }, []);

  const memberNameMap = useMemo(() => {
    const map = new Map<string, string>();
    if (index?.members) {
      for (const m of index.members) map.set(m.id, m.name);
    }
    return map;
  }, [index]);

  const results = useMemo<ResultItem[]>(() => {
    if (!index) return [];
    const q = query.trim().toLowerCase();
    const out: ResultItem[] = [];
    const tags = index.tags || [];
    const articles = index.articles || [];

    if (!q) {
      for (const d of index.dilemmas.slice(0, 4)) {
        out.push({
          kind: "dilemma",
          id: d.id,
          href: `/dilemmas/${d.id}/`,
          title: d.name,
          subtitle: d.example,
          badge: "困境馆",
        });
      }
      for (const t of tags.slice(0, 3)) {
        out.push({
          kind: "tag",
          id: t.id,
          href: `/articles/?tag=${encodeURIComponent(t.id)}`,
          title: `#${t.name}`,
          subtitle: `${t.category} · ${t.n} 篇文献`,
          badge: "受控标签",
        });
      }
      for (const m of index.members.slice(0, 5)) {
        out.push({
          kind: "member",
          id: m.id,
          href: `/members/${m.id}/`,
          title: m.name,
          subtitle: m.role,
          badge: `NO.${String(m.no).padStart(3, "0")}`,
        });
      }
      for (const a of articles.slice(0, 3)) {
        const authorLabel = a.author_ids
          .map((aid) => memberNameMap.get(aid) || aid)
          .join(" / ");
        out.push({
          kind: "article",
          id: a.id,
          href: `/articles/?q=${encodeURIComponent(a.title)}`,
          title: a.title,
          subtitle: `${authorLabel} · ${a.mental_models.slice(0, 2).join(" / ")}`,
          badge: a.published_at || "未标日期",
        });
      }
      return out;
    }

    const matchedDilemmas = index.dilemmas
      .filter((d) =>
        `${d.name} ${d.example} ${d.group} ${d.id}`.toLowerCase().includes(q),
      )
      .slice(0, 4);

    for (const d of matchedDilemmas) {
      out.push({
        kind: "dilemma",
        id: d.id,
        href: `/dilemmas/${d.id}/`,
        title: d.name,
        subtitle: d.example,
        badge: d.group,
      });
    }

    const matchedTags = tags
      .filter((t) => `${t.name} ${t.category} ${t.id}`.toLowerCase().includes(q))
      .slice(0, 4);

    for (const t of matchedTags) {
      out.push({
        kind: "tag",
        id: t.id,
        href: `/articles/?tag=${encodeURIComponent(t.id)}`,
        title: `#${t.name}`,
        subtitle: `${t.category} · 收录 ${t.n} 篇`,
        badge: "标签",
      });
    }

    const matchedMembers = index.members
      .filter((m) =>
        `${m.name} ${m.name_en} ${m.id} ${m.role} ${m.lens.join(" ")} ${(m.tags || []).join(" ")} ${m.no}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 6);

    for (const m of matchedMembers) {
      out.push({
        kind: "member",
        id: m.id,
        href: `/members/${m.id}/`,
        title:
          m.name_en && m.name_en !== m.name ? `${m.name} · ${m.name_en}` : m.name,
        subtitle: m.role,
        badge: `NO.${String(m.no).padStart(3, "0")}`,
      });
    }

    const matchedArticles = articles
      .filter((a) => {
        const authorsStr = a.author_ids
          .map((aid) => memberNameMap.get(aid) || aid)
          .join(" ");
        return `${a.title} ${a.mental_models.join(" ")} ${a.tags.join(" ")} ${authorsStr}`
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 6);

    for (const a of matchedArticles) {
      const authorLabel = a.author_ids
        .map((aid) => memberNameMap.get(aid) || aid)
        .join(" / ");
      const modelsStr = a.mental_models.slice(0, 2).join(" / ");
      out.push({
        kind: "article",
        id: a.id,
        href: `/articles/?q=${encodeURIComponent(a.title)}`,
        title: a.title,
        subtitle: modelsStr ? `${authorLabel} · ${modelsStr}` : authorLabel,
        badge: a.published_at || "未标日期",
      });
    }

    return out;
  }, [index, memberNameMap, query]);

  const safeActive = results.length ? Math.min(activeIdx, results.length - 1) : 0;

  // 对当前高亮候选结果主动预取目标路由，按 Enter 或点击时瞬时切换
  useEffect(() => {
    const activeItem = results[safeActive];
    if (!activeItem) return;
    const baseHref = activeItem.href.split("?")[0];
    if (prefetchedHrefsRef.current.has(baseHref)) return;
    prefetchedHrefsRef.current.add(baseHref);
    router.prefetch(activeItem.href);
  }, [results, router, safeActive]);

  function navigateTo(href: string) {
    closeModal();
    router.push(href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (results.length) setActiveIdx((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length) setActiveIdx((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === "Enter" && results[safeActive]) {
      e.preventDefault();
      navigateTo(results[safeActive].href);
    }
  }

  const liveMemberCount = index?.members.length ?? memberCount;
  const liveArticleCount = index?.articles?.length ?? articleCount;
  const liveDilemmaCount = index?.dilemmas.length ?? dilemmaCount;
  const liveTagCount = index?.tags?.length ?? tagCount;

  return (
    <dialog
      ref={dialogRef}
      className="cmd-dialog"
      aria-labelledby="cmd-search-label"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <span id="cmd-search-label" className="sr-only">
        快捷检索委员、文章、思维模型、受控标签与困境馆
      </span>
      <div className="flex items-center gap-3 border-b border-border px-4 py-3 focus-within:border-accent">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-text-3"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <label htmlFor="cmd-search-input" className="sr-only">
          搜索关键词
        </label>
        <input
          id="cmd-search-input"
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder={`搜索 ${liveMemberCount} 位委员、${liveArticleCount} 篇文章、思维模型或 ${liveDilemmaCount} 项困境……`}
          className="cmd-input min-w-0 flex-1 bg-transparent text-sm text-text placeholder:text-text-3 focus:outline-none"
        />
        <button
          type="button"
          onClick={closeModal}
          className="shrink-0 rounded-[3px] border border-border px-2.5 py-1 font-mono text-xs text-text-3 transition-colors hover:border-control hover:text-text"
        >
          Esc
        </button>
      </div>

      <div className="max-h-[58vh] overflow-y-auto p-2">
        {loadError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center gap-3 px-3 py-8 text-center"
          >
            <p className="text-sm text-accent">{loadError}</p>
            <button
              type="button"
              onClick={() => {
                fetchIndex();
                window.requestAnimationFrame(() => inputRef.current?.focus());
              }}
              className="btn-ghost min-h-8 px-3 py-1 text-xs"
            >
              重新载入索引
            </button>
          </div>
        ) : !index ? (
          <p className="px-3 py-8 text-center text-sm text-text-3">
            正在载入馆藏索引……
          </p>
        ) : !results.length ? (
          <p className="px-3 py-8 text-center text-sm text-text-3">
            未找到与「{query}」匹配的委员、文章、标签或困境。
          </p>
        ) : (
          <ul role="listbox" aria-label="检索结果" className="space-y-0.5">
            {results.map((item, i) => {
              const active = i === safeActive;
              return (
                <li key={`${item.kind}-${item.id}`} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(i)}
                    onClick={() => navigateTo(item.href)}
                    className={`flex w-full items-center justify-between gap-3 rounded-[3px] px-3 py-2.5 text-left transition-colors ${
                      active ? "bg-surface-2 text-text" : "text-text-2 hover:bg-surface-2/60"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-text-3">
                        {item.subtitle}
                      </p>
                    </div>
                    <span
                      className={`font-mono-num shrink-0 rounded-[2px] border px-2 py-0.5 text-xs ${
                        item.kind === "dilemma"
                          ? "border-accent/40 bg-[var(--accent-soft)] text-accent-soft-text"
                          : item.kind === "tag"
                            ? "border-control/40 bg-surface-2 text-text-2"
                            : "border-border text-text-3"
                      }`}
                    >
                      {item.badge}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-2/50 px-4 py-2 text-xs text-text-3">
        <span>↑ ↓ 选择 · Enter 跳转</span>
        <span className="font-mono-num">
          {liveMemberCount} 委员 · {liveArticleCount} 篇 · {liveDilemmaCount} 困境 ·{" "}
          {liveTagCount} 标签
        </span>
      </div>
    </dialog>
  );
}
