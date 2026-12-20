"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getCachedPreviewCorpus,
  loadPreviewCorpus,
  type PreviewCorpus,
} from "@/lib/preview-corpus";
import { useUserCache } from "@/lib/user-cache";

const LazyRecursivePreviewCardPanel = dynamic(
  () =>
    import("@/components/RecursivePreviewCardBody").then(
      (m) => m.RecursivePreviewCardPanel,
    ),
  {
    ssr: false,
    loading: () => (
      <p className="p-5 text-center text-xs text-text-3">
        正在展开递归档案卡……
      </p>
    ),
  },
);

export type PreviewTarget =
  | { kind: "article"; id: string }
  | { kind: "author"; id: string }
  | { kind: "model"; id: string; sourceArticleId?: string }
  | { kind: "tag"; id: string };

type Layer1State = {
  target: PreviewTarget;
  pinned: boolean;
  anchorRect: DOMRect | null;
};

type RecursivePreviewContextValue = {
  openPreview: (
    target: PreviewTarget,
    anchorEl?: HTMLElement | null,
    pin?: boolean,
  ) => void;
  scheduleHoverPreview: (
    target: PreviewTarget,
    anchorEl?: HTMLElement | null,
  ) => void;
  cancelHoverPreview: () => void;
  closeAll: () => void;
};

const RecursivePreviewContext =
  createContext<RecursivePreviewContextValue | null>(null);

export function useRecursivePreview(): RecursivePreviewContextValue {
  const ctx = useContext(RecursivePreviewContext);
  if (!ctx) {
    return {
      openPreview: () => {},
      scheduleHoverPreview: () => {},
      cancelHoverPreview: () => {},
      closeAll: () => {},
    };
  }
  return ctx;
}

function isMobileViewport(): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth < 768;
}

function supportsHoverPointer(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.innerWidth >= 768 &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

function computeCardPos(
  cardEl: HTMLDivElement | null,
  anchorRect: DOMRect | null,
  avoidRect: DOMRect | null,
): { left: number; top: number; maxHeight: number } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 12;
  const topSafe = 68; // 56px sticky SiteHeader + 12px 呼吸间距
  const bottomSafe = 76; // 为底部常驻圆桌托盘留出安全间距
  const usableVh = vh - bottomSafe;
  const availH = Math.max(220, usableVh - topSafe);
  const cardW = cardEl?.offsetWidth || (avoidRect ? 410 : 440);
  const rawH = cardEl?.offsetHeight || 420;
  let maxHeight = Math.min(Math.round(availH * 0.88), 580, availH);
  let cardH = Math.min(rawH, maxHeight);
  let left = margin;
  let top = topSafe;

  if (avoidRect) {
    const rightSpace = vw - avoidRect.right - margin;
    const leftSpace = avoidRect.left - margin;
    if (rightSpace >= cardW + 10) {
      left = avoidRect.right + 10;
      top = Math.min(
        Math.max(topSafe, avoidRect.top),
        Math.max(topSafe, usableVh - cardH),
      );
    } else if (leftSpace >= cardW + 10) {
      left = avoidRect.left - cardW - 10;
      top = Math.min(
        Math.max(topSafe, avoidRect.top),
        Math.max(topSafe, usableVh - cardH),
      );
    } else {
      // 中屏阶梯错位：确保 L1 与 L2 顶栏标题同时可见且可点击
      const preferRight = rightSpace >= leftSpace;
      const rawLeft = preferRight
        ? avoidRect.left + 44
        : avoidRect.left - 44;
      left = Math.min(
        Math.max(margin, rawLeft),
        Math.max(margin, vw - cardW - margin),
      );
      const staggeredTop = avoidRect.top + 32;
      top = Math.min(
        Math.max(topSafe, staggeredTop),
        Math.max(topSafe, usableVh - cardH),
      );
    }
    if (cardH > availH) {
      maxHeight = availH;
      cardH = availH;
    }
  } else if (anchorRect) {
    left = Math.min(
      Math.max(margin, anchorRect.left),
      Math.max(margin, vw - cardW - margin),
    );
    const belowSpace = usableVh - anchorRect.bottom - 8;
    const aboveSpace = anchorRect.top - topSafe - 8;
    if (belowSpace >= cardH || (belowSpace >= 250 && belowSpace >= aboveSpace)) {
      maxHeight = Math.min(maxHeight, Math.max(220, belowSpace));
      cardH = Math.min(rawH, maxHeight);
      top = Math.min(
        Math.max(topSafe, anchorRect.bottom + 8),
        Math.max(topSafe, usableVh - cardH),
      );
    } else {
      maxHeight = Math.min(maxHeight, Math.max(220, aboveSpace));
      cardH = Math.min(rawH, maxHeight);
      top = Math.max(topSafe, anchorRect.top - cardH - 8);
    }
  } else {
    left = Math.max(margin, Math.round((vw - cardW) / 2));
    top = Math.max(topSafe, Math.round(topSafe + (availH - cardH) / 4));
  }

  return {
    left: Math.round(left),
    top: Math.round(top),
    maxHeight: Math.round(maxHeight),
  };
}

export function RecursivePreviewProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const cache = useUserCache();
  const [corpus, setCorpus] = useState<PreviewCorpus | null>(() =>
    getCachedPreviewCorpus(),
  );
  const [loadingCorpus, setLoadingCorpus] = useState(false);
  const [corpusError, setCorpusError] = useState<string | null>(null);

  const [layer1, setLayer1] = useState<Layer1State | null>(null);
  const [layer2, setLayer2] = useState<PreviewTarget | null>(null);
  const [history, setHistory] = useState<PreviewTarget[]>([]);
  const [isMobile, setIsMobile] = useState(false);

  const card1Ref = useRef<HTMLDivElement>(null);
  const card2Ref = useRef<HTMLDivElement>(null);
  const [pos1, setPos1] = useState<{
    left: number;
    top: number;
    maxHeight: number;
  } | null>(null);
  const [pos2, setPos2] = useState<{
    left: number;
    top: number;
    maxHeight: number;
  } | null>(null);

  const hoverOpenTimerRef = useRef<number | null>(null);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const ensureCorpus = useCallback(() => {
    const cached = getCachedPreviewCorpus();
    if (cached) {
      setCorpus(cached);
      setCorpusError(null);
      setLoadingCorpus(false);
      return;
    }
    setLoadingCorpus(true);
    setCorpusError(null);
    loadPreviewCorpus()
      .then((c) => {
        if (!isMountedRef.current) return;
        setCorpus(c);
        setCorpusError(null);
        setLoadingCorpus(false);
      })
      .catch(() => {
        if (!isMountedRef.current) return;
        setCorpusError("档案索引未能加载，请稍后重试。");
        setLoadingCorpus(false);
      });
  }, []);

  const clearTimers = useCallback(() => {
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const closeAll = useCallback(() => {
    clearTimers();
    setLayer2(null);
    setLayer1(null);
    setPos1(null);
    setPos2(null);
    setHistory([]);
  }, [clearTimers]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      closeAll();
    });
    return () => window.cancelAnimationFrame(id);
  }, [pathname, closeAll]);

  useEffect(() => {
    const syncViewport = () => setIsMobile(isMobileViewport());
    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  const openPreview = useCallback(
    (target: PreviewTarget, anchorEl?: HTMLElement | null, pin = true) => {
      clearTimers();
      ensureCorpus();
      const rect = anchorEl ? anchorEl.getBoundingClientRect() : null;
      setLayer1({
        target,
        pinned: pin || isMobileViewport(),
        anchorRect: rect,
      });
      setLayer2(null);
      setHistory([]);
    },
    [clearTimers, ensureCorpus],
  );

  const scheduleHoverPreview = useCallback(
    (target: PreviewTarget, anchorEl?: HTMLElement | null) => {
      if (!cache.preferences.hoverPreview || !supportsHoverPointer()) return;
      if (layer1?.pinned) return;
      if (hoverCloseTimerRef.current !== null) {
        window.clearTimeout(hoverCloseTimerRef.current);
        hoverCloseTimerRef.current = null;
      }
      if (hoverOpenTimerRef.current !== null) {
        window.clearTimeout(hoverOpenTimerRef.current);
      }
      hoverOpenTimerRef.current = window.setTimeout(() => {
        if (anchorEl && !anchorEl.isConnected) return;
        const liveRect = anchorEl ? anchorEl.getBoundingClientRect() : null;
        ensureCorpus();
        setLayer1((cur) => {
          if (cur?.pinned) return cur;
          return { target, pinned: false, anchorRect: liveRect };
        });
        setLayer2(null);
      }, 240);
    },
    [cache.preferences.hoverPreview, ensureCorpus, layer1?.pinned],
  );

  const cancelHoverPreview = useCallback(() => {
    if (hoverOpenTimerRef.current !== null) {
      window.clearTimeout(hoverOpenTimerRef.current);
      hoverOpenTimerRef.current = null;
    }
    if (layer1 && !layer1.pinned) {
      hoverCloseTimerRef.current = window.setTimeout(() => {
        setLayer1((cur) => (cur && !cur.pinned ? null : cur));
      }, 240);
    }
  }, [layer1]);

  const keepHoverAlive = useCallback(() => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const openLayer2 = useCallback(
    (target: PreviewTarget) => {
      clearTimers();
      ensureCorpus();
      setLayer1((cur) => (cur ? { ...cur, pinned: true } : cur));
      setLayer2(target);
    },
    [clearTimers, ensureCorpus],
  );

  const drillFromLayer2 = useCallback(
    (nextTarget: PreviewTarget) => {
      clearTimers();
      ensureCorpus();
      if (layer1 && layer2) {
        setHistory((prev) => [...prev.slice(-6), layer1.target]);
        setLayer1({
          target: layer2,
          pinned: true,
          anchorRect: layer1.anchorRect,
        });
        setLayer2(nextTarget);
      } else {
        openLayer2(nextTarget);
      }
    },
    [clearTimers, ensureCorpus, layer1, layer2, openLayer2],
  );

  const stepBackHistory = useCallback(() => {
    if (!history.length || !layer1) return;
    const prevTarget = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setLayer2(layer1.target);
    setLayer1({
      target: prevTarget,
      pinned: true,
      anchorRect: layer1.anchorRect,
    });
  }, [history, layer1]);

  useEffect(() => {
    if (!layer1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // 若当前打开了原生模态 <dialog>（如 ⌘K 搜索或本地备份弹窗），优先交给模态框关闭，不抢夺 Esc
        if (document.querySelector("dialog[open]")) return;
        e.preventDefault();
        if (layer2) {
          setLayer2(null);
        } else {
          closeAll();
        }
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (card1Ref.current?.contains(target)) return;
      if (card2Ref.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest(
          "[data-preview-trigger='true'], [data-preview-control='true']",
        )
      ) {
        return;
      }
      closeAll();
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [layer1, layer2, closeAll]);

  useLayoutEffect(() => {
    if (!layer1 || isMobile) return;
    const recalc = () => {
      const next1 = computeCardPos(card1Ref.current, layer1.anchorRect, null);
      setPos1(next1);
      if (layer2 && card1Ref.current) {
        const fakeRect1 = new DOMRect(
          next1.left,
          next1.top,
          card1Ref.current.offsetWidth || 440,
          Math.min(card1Ref.current.offsetHeight || 420, next1.maxHeight),
        );
        setPos2(computeCardPos(card2Ref.current, null, fakeRect1));
      } else {
        setPos2(null);
      }
    };
    recalc();
    const frame = window.requestAnimationFrame(recalc);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        recalc();
      });
      if (card1Ref.current) ro.observe(card1Ref.current);
      if (card2Ref.current) ro.observe(card2Ref.current);
    }
    window.addEventListener("resize", recalc);
    return () => {
      window.cancelAnimationFrame(frame);
      if (ro) ro.disconnect();
      window.removeEventListener("resize", recalc);
    };
  }, [layer1, layer2, corpus, isMobile]);

  const ctxValue = useMemo<RecursivePreviewContextValue>(
    () => ({
      openPreview,
      scheduleHoverPreview,
      cancelHoverPreview,
      closeAll,
    }),
    [openPreview, scheduleHoverPreview, cancelHoverPreview, closeAll],
  );

  const layer1Label = useMemo(() => {
    if (!layer1) return "";
    const t = layer1.target;
    if (t.kind === "article") {
      const art = corpus?.articleById[t.id];
      return art ? `《${art.title}》` : "上层文章";
    }
    if (t.kind === "author") {
      const a = corpus?.authorById[t.id];
      return a ? a.name : "上层委员";
    }
    if (t.kind === "tag") {
      const tag = corpus?.tagById[t.id];
      return tag ? `#${tag.name}` : "上层标签";
    }
    return t.id;
  }, [corpus, layer1]);

  const cardsMarkup = layer1 ? (
    isMobile ? (
      layer2 ? (
        <>
          <button
            type="button"
            data-preview-control="true"
            onClick={() => setLayer2(null)}
            className="flex w-full shrink-0 items-center justify-between gap-2 rounded-[4px] border border-border bg-surface px-3.5 py-2.5 text-left text-xs font-medium text-text shadow-md"
          >
            <span className="truncate">← 返回 L1 预判：{layer1Label}</span>
            <span className="font-mono-num shrink-0 text-[10.5px] text-accent">
              切回上层
            </span>
          </button>
          <div
            ref={card2Ref}
            role="region"
            aria-label="第 2 层递归预览"
            className="gwern-popover-card is-layer-2 no-print"
          >
            <LazyRecursivePreviewCardPanel
              header={{
                depth: 2,
                pinned: true,
                canStepBack: false,
                onClose: () => setLayer2(null),
              }}
              body={{
                target: layer2,
                depth: 2,
                corpus,
                loadingCorpus,
                corpusError,
                onRetryCorpus: ensureCorpus,
                cache,
                onDrill: drillFromLayer2,
                onNavigateClose: closeAll,
              }}
            />
          </div>
        </>
      ) : (
        <div
          ref={card1Ref}
          role="region"
          aria-label="第 1 层递归预览"
          className="gwern-popover-card no-print"
        >
          <LazyRecursivePreviewCardPanel
            header={{
              depth: 1,
              pinned: layer1.pinned,
              canStepBack: history.length > 0,
              onStepBack: stepBackHistory,
              onClose: closeAll,
            }}
            body={{
              target: layer1.target,
              depth: 1,
              corpus,
              loadingCorpus,
              corpusError,
              onRetryCorpus: ensureCorpus,
              cache,
              onDrill: openLayer2,
              onNavigateClose: closeAll,
            }}
          />
        </div>
      )
    ) : (
      <>
        <div
          ref={card1Ref}
          role="region"
          aria-label="第 1 层递归预览"
          onMouseEnter={keepHoverAlive}
          onMouseLeave={cancelHoverPreview}
          style={
            pos1
              ? {
                  left: `${pos1.left}px`,
                  top: `${pos1.top}px`,
                  maxHeight: `${pos1.maxHeight}px`,
                }
              : undefined
          }
          className="gwern-popover-card no-print"
        >
          <LazyRecursivePreviewCardPanel
            header={{
              depth: 1,
              pinned: layer1.pinned,
              canStepBack: history.length > 0,
              onTogglePin: () =>
                setLayer1((cur) =>
                  cur ? { ...cur, pinned: !cur.pinned } : cur,
                ),
              onStepBack: stepBackHistory,
              onClose: closeAll,
            }}
            body={{
              target: layer1.target,
              depth: 1,
              corpus,
              loadingCorpus,
              corpusError,
              onRetryCorpus: ensureCorpus,
              cache,
              onDrill: openLayer2,
              onNavigateClose: closeAll,
            }}
          />
        </div>

        {layer2 ? (
          <div
            ref={card2Ref}
            role="region"
            aria-label="第 2 层递归预览"
            onMouseEnter={keepHoverAlive}
            style={
              pos2
                ? {
                    left: `${pos2.left}px`,
                    top: `${pos2.top}px`,
                    maxHeight: `${pos2.maxHeight}px`,
                  }
                : undefined
            }
            className="gwern-popover-card is-layer-2 no-print"
          >
            <LazyRecursivePreviewCardPanel
              header={{
                depth: 2,
                pinned: true,
                canStepBack: false,
                onClose: () => setLayer2(null),
              }}
              body={{
                target: layer2,
                depth: 2,
                corpus,
                loadingCorpus,
                corpusError,
                onRetryCorpus: ensureCorpus,
                cache,
                onDrill: drillFromLayer2,
                onNavigateClose: closeAll,
              }}
            />
          </div>
        ) : null}
      </>
    )
  ) : null;

  return (
    <RecursivePreviewContext.Provider value={ctxValue}>
      {children}
      {layer1 ? (
        isMobile ? (
          <div
            className="gwern-mobile-backdrop no-print"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeAll();
            }}
          >
            {cardsMarkup}
          </div>
        ) : (
          cardsMarkup
        )
      ) : null}
    </RecursivePreviewContext.Provider>
  );
}
