"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { StarAtlasBackgroundLayer } from "@/components/atlas/StarAtlasBackgroundLayer";
import {
  StarAtlasQuickLockBar,
  StarAtlasToolbar,
} from "@/components/atlas/StarAtlasControls";
import {
  StarAtlasDynamicOverlay,
  type AtlasHoverTarget,
} from "@/components/atlas/StarAtlasDynamicOverlay";
import {
  StarAtlasListPane,
  type BriefingMeta,
} from "@/components/atlas/StarAtlasListPane";
import {
  CX,
  CY,
  DEFAULT_DESKTOP_VIEWPORT,
  DEFAULT_MOBILE_VIEWPORT,
  DESKTOP_ITEM_HEIGHT,
  getAtlasPalette,
  MOBILE_ITEM_HEIGHT,
  resolveArchivalAccent,
  VELOCITY_DEBOUNCE_THRESHOLD,
  VIEW_H,
  VIEW_W,
} from "@/components/atlas/palette";
import {
  buildAtlasTopology,
  buildFullStarfield,
  buildInnerNodes,
  computeGalaxyFrame,
  computeVirtualWindow,
  filterAndSortAtlasMembers,
  type AtlasFocus,
  type AtlasSortMode,
  type StarfieldPoint,
  type VirtualWindow,
  type ZoneRoleFilter,
} from "@/lib/atlas-graph";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import type {
  AtlasMemberNode,
  AtlasMode,
  AtlasTheme,
  DilemmaGroup,
  TagDef,
} from "@/lib/types";
import {
  ATLAS_MODE_PREF_EVENT,
  emitToast,
  openRoundtableTray,
  updateDebateTopic,
  updateUserPreferences,
  useUserCache,
} from "@/lib/user-cache";

type Props = {
  members: AtlasMemberNode[];
  groups: DilemmaGroup[];
  tags: TagDef[];
  /** 是否在独立全幅页面渲染（/atlas/） */
  immersive?: boolean;
  initialMode?: AtlasMode;
  initialFocusSectorId?: string;
  initialFocusTagId?: string;
  initialFocusZoneId?: string;
};

type MobileRadarMode = "compact" | "expanded" | "collapsed";

function sameWindow(a: VirtualWindow, b: VirtualWindow): boolean {
  if (
    a.visibleStart !== b.visibleStart ||
    a.visibleEnd !== b.visibleEnd ||
    a.renderStart !== b.renderStart ||
    a.renderEnd !== b.renderEnd ||
    a.primaryIndex !== b.primaryIndex ||
    a.prewarmIndices.length !== b.prewarmIndices.length
  ) {
    return false;
  }
  for (let i = 0; i < a.prewarmIndices.length; i++) {
    if (a.prewarmIndices[i] !== b.prewarmIndices[i]) return false;
  }
  return true;
}

function formatCameraTransform(zoom: number, x: number, y: number): string {
  return `translate(${CX} ${CY}) scale(${zoom}) translate(${x - CX} ${y - CY})`;
}

export function StarAtlasClient({
  members,
  groups,
  tags,
  immersive = false,
  initialMode,
  initialFocusSectorId,
  initialFocusTagId,
  initialFocusZoneId,
}: Props) {
  const cache = useUserCache();
  const [urlOverrideMode, setUrlOverrideMode] = useState<AtlasMode | null>(
    initialMode ??
      (initialFocusZoneId
        ? "zones"
        : initialFocusSectorId || initialFocusTagId
          ? "sectors"
          : null),
  );
  const mode: AtlasMode = urlOverrideMode ?? cache.preferences.atlasMode;
  const atlasTheme: AtlasTheme = cache.preferences.atlasTheme;
  const isCosmic = atlasTheme === "cosmic";

  const { sectors, zones, memberSectorMap } = useMemo(
    () => buildAtlasTopology(members, groups, tags),
    [members, groups, tags],
  );

  const tagById = useMemo(
    () => Object.fromEntries(tags.map((t) => [t.id, t])),
    [tags],
  );
  const memberById = useMemo(
    () => Object.fromEntries(members.map((m) => [m.id, m])),
    [members],
  );
  const sectorById = useMemo(
    () => Object.fromEntries(sectors.map((s) => [s.id, s])),
    [sectors],
  );
  const zoneById = useMemo(
    () => Object.fromEntries(zones.map((z) => [z.id, z])),
    [zones],
  );

  const initialFocus = useMemo<AtlasFocus>(() => {
    if (initialFocusZoneId && zoneById[initialFocusZoneId]) {
      return { type: "zone", id: initialFocusZoneId };
    }
    if (initialFocusSectorId && sectorById[initialFocusSectorId]) {
      return { type: "sector", id: initialFocusSectorId };
    }
    if (initialFocusTagId && tagById[initialFocusTagId]) {
      const targetTag = tagById[initialFocusTagId];
      const sec = sectors.find((s) => s.name === targetTag.category);
      if (sec) {
        return { type: "sector", id: sec.id, tagId: targetTag.id };
      }
    }
    return null;
  }, [
    initialFocusSectorId,
    initialFocusTagId,
    initialFocusZoneId,
    sectorById,
    sectors,
    tagById,
    zoneById,
  ]);

  const [focus, setFocus] = useState<AtlasFocus>(initialFocus);
  const [sortMode, setSortMode] = useState<AtlasSortMode>("relevance");
  const [zoneRoleFilter, setZoneRoleFilter] = useState<ZoneRoleFilter>("all");
  const [hoverTarget, setHoverTarget] = useState<AtlasHoverTarget | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [pinnedSpotlightId, setPinnedSpotlightId] = useState<string | null>(
    null,
  );
  const pinnedSpotlightIdRef = useRef<string | null>(null);
  useEffect(() => {
    pinnedSpotlightIdRef.current = pinnedSpotlightId;
  }, [pinnedSpotlightId]);
  const [mobileRadarMode, setMobileRadarMode] =
    useState<MobileRadarMode>("compact");
  const [isDesktop, setIsDesktop] = useState(true);
  const [zoom, setZoom] = useState(1);

  // 视口与标签页可见性追踪：离屏或隐藏时自动暂停星图持续 CSS 动效
  const viewportRef = useRef<HTMLDivElement>(null);
  const [isAtlasVisible, setIsAtlasVisible] = useState(true);

  useEffect(() => {
    const el = viewportRef.current;
    let inViewport = true;
    let docVisible =
      typeof document === "undefined" ? true : !document.hidden;

    const sync = () => setIsAtlasVisible(inViewport && docVisible);

    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          inViewport = entries.some((entry) => entry.isIntersecting);
          sync();
        },
        { rootMargin: "120px" },
      );
      io.observe(el);
    }

    const onVisChange = () => {
      docVisible = !document.hidden;
      sync();
    };
    document.addEventListener("visibilitychange", onVisChange);
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisChange);
    };
  }, []);

  const animationsPaused =
    !isAtlasVisible || (!isDesktop && mobileRadarMode === "collapsed");

  const seatedIds = useMemo(
    () => cache.data.roundtableSeats.map((s) => s.id),
    [cache.data.roundtableSeats],
  );
  const seatedSet = useMemo(() => new Set(seatedIds), [seatedIds]);

  const starfield = useMemo(
    () => buildFullStarfield(members, sectors, memberSectorMap, CX, CY),
    [members, sectors, memberSectorMap],
  );
  const starById = useMemo(
    () => new Map(starfield.map((st) => [st.id, st])),
    [starfield],
  );
  const innerNodes = useMemo(
    () => buildInnerNodes(mode, sectors, zones, CX, CY),
    [mode, sectors, zones],
  );
  const innerMap = useMemo(
    () => new Map(innerNodes.map((n) => [n.id, n])),
    [innerNodes],
  );
  const innerAccentById = useMemo(
    () =>
      Object.fromEntries(
        innerNodes.map((n) => [
          n.id,
          isCosmic ? n.accentHex : resolveArchivalAccent(n.archivalHex),
        ]),
      ),
    [innerNodes, isCosmic],
  );

  const sortedMembers = useMemo(
    () =>
      filterAndSortAtlasMembers({
        mode,
        focus,
        members,
        sectors,
        zones,
        memberSectorMap,
        seatedIds,
        sortMode,
        zoneRoleFilter,
      }),
    [
      mode,
      focus,
      members,
      sectors,
      zones,
      memberSectorMap,
      seatedIds,
      sortMode,
      zoneRoleFilter,
    ],
  );

  const matchedIdSet = useMemo(
    () => new Set(sortedMembers.map((m) => m.id)),
    [sortedMembers],
  );

  const primaryZoneMemberSet = useMemo(() => {
    const set = new Set<string>();
    if (focus?.type === "zone") {
      for (const m of sortedMembers) {
        if (m.primary_dilemmas.includes(focus.id)) {
          set.add(m.id);
        }
      }
    }
    return set;
  }, [focus, sortedMembers]);

  const itemHeight = isDesktop ? DESKTOP_ITEM_HEIGHT : MOBILE_ITEM_HEIGHT;
  const listScrollRef = useRef<HTMLDivElement>(null);
  const listWrapperRef = useRef<HTMLDivElement>(null);
  const radarWrapRef = useRef<HTMLDivElement>(null);

  const initialWindow = useMemo(
    () =>
      computeVirtualWindow({
        scrollTop: 0,
        viewportHeight: DEFAULT_DESKTOP_VIEWPORT,
        itemHeight: DESKTOP_ITEM_HEIGHT,
        totalCount: sortedMembers.length,
        overscan: 4,
        maxVisibleStars: 6,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [renderWindow, setRenderWindow] = useState<VirtualWindow>(initialWindow);
  const [starWindow, setStarWindow] = useState<VirtualWindow>(initialWindow);

  const rafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const lastSampleRef = useRef<{ t: number; scrollTop: number }>({
    t: 0,
    scrollTop: 0,
  });

  // 零 React 重渲染相机平移：拖拽中通过 rAF 直接更新 SVG <g> transform
  const svgRef = useRef<SVGSVGElement>(null);
  const cameraGroupRef = useRef<SVGGElement>(null);
  const panRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const panRafRef = useRef<number | null>(null);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const applyCameraTransformDom = useCallback(() => {
    const g = cameraGroupRef.current;
    if (!g) return;
    g.setAttribute(
      "transform",
      formatCameraTransform(zoomRef.current, panRef.current.x, panRef.current.y),
    );
  }, []);

  useLayoutEffect(() => {
    zoomRef.current = zoom;
    applyCameraTransformDom();
  }, [zoom, applyCameraTransformDom]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const onPrefMode = () => {
      setUrlOverrideMode(null);
      setFocus(null);
      setZoneRoleFilter("all");
      setPinnedSpotlightId(null);
    };
    window.addEventListener(ATLAS_MODE_PREF_EVENT, onPrefMode);
    return () => window.removeEventListener(ATLAS_MODE_PREF_EVENT, onPrefMode);
  }, []);

  const commitWindows = useCallback(
    (scrollTop: number, viewportHeight: number, forceImmediate = false) => {
      const next = computeVirtualWindow({
        scrollTop,
        viewportHeight,
        itemHeight,
        totalCount: sortedMembers.length,
        overscan: 4,
        maxVisibleStars: 6,
      });

      setRenderWindow((prev) => (sameWindow(prev, next) ? prev : next));

      const now = performance.now();
      const dt = Math.max(1, now - lastSampleRef.current.t);
      const velocity =
        Math.abs(scrollTop - lastSampleRef.current.scrollTop) / dt;
      lastSampleRef.current = { t: now, scrollTop };

      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }

      if (forceImmediate || velocity < VELOCITY_DEBOUNCE_THRESHOLD) {
        setStarWindow((prev) => (sameWindow(prev, next) ? prev : next));
      } else {
        settleTimerRef.current = window.setTimeout(() => {
          setStarWindow((prev) => (sameWindow(prev, next) ? prev : next));
          settleTimerRef.current = null;
        }, 75);
      }
    },
    [itemHeight, sortedMembers.length],
  );

  const measureDesktop = useCallback(
    (forceImmediate = false) => {
      const el = listScrollRef.current;
      if (!el) return;
      commitWindows(
        el.scrollTop,
        el.clientHeight || DEFAULT_DESKTOP_VIEWPORT,
        forceImmediate,
      );
    },
    [commitWindows],
  );

  const measureMobile = useCallback(
    (forceImmediate = false) => {
      const listEl = listWrapperRef.current;
      if (!listEl) return;
      const radarEl = radarWrapRef.current;
      const radarBottom = radarEl
        ? Math.max(0, radarEl.getBoundingClientRect().bottom)
        : 0;
      const listTop = listEl.getBoundingClientRect().top;
      const virtualScrollTop = Math.max(0, radarBottom - listTop);
      const virtualViewport = Math.max(
        220,
        window.innerHeight - radarBottom - 48 || DEFAULT_MOBILE_VIEWPORT,
      );
      commitWindows(virtualScrollTop, virtualViewport, forceImmediate);
    },
    [commitWindows],
  );

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      if (isDesktop) {
        measureDesktop(false);
      } else {
        measureMobile(false);
      }
    });
  }, [isDesktop, measureDesktop, measureMobile]);

  const handleDesktopScroll = useCallback(() => {
    if (isDesktop) scheduleMeasure();
  }, [isDesktop, scheduleMeasure]);

  useEffect(() => {
    const onScroll = () => {
      if (!isDesktop) scheduleMeasure();
    };
    const onResize = () => scheduleMeasure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [isDesktop, scheduleMeasure]);

  useEffect(() => {
    const onWinUp = () => {
      dragRef.current.active = false;
    };
    window.addEventListener("pointerup", onWinUp);
    return () => {
      window.removeEventListener("pointerup", onWinUp);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (panRafRef.current !== null)
        window.cancelAnimationFrame(panRafRef.current);
      if (settleTimerRef.current !== null)
        window.clearTimeout(settleTimerRef.current);
      if (highlightTimerRef.current !== null)
        window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const resetKey = `${mode}|${focus?.type ?? "all"}|${
    focus ? focus.id : ""
  }|${focus?.type === "sector" ? (focus.tagId ?? "") : ""}|${sortMode}|${zoneRoleFilter}`;
  const prevResetKeyRef = useRef(resetKey);

  useEffect(() => {
    const keyChanged = prevResetKeyRef.current !== resetKey;
    prevResetKeyRef.current = resetKey;

    if (keyChanged && isDesktop && listScrollRef.current) {
      listScrollRef.current.scrollTop = 0;
    }

    lastSampleRef.current = { t: performance.now(), scrollTop: 0 };
    if (isDesktop) {
      measureDesktop(true);
    } else {
      measureMobile(true);
    }
  }, [resetKey, isDesktop, mobileRadarMode, measureDesktop, measureMobile]);

  const spotlightMemberId = useMemo(() => {
    if (hoveredCardId && starById.has(hoveredCardId)) return hoveredCardId;
    if (
      hoverTarget &&
      (hoverTarget.type === "member" || hoverTarget.type === "star") &&
      starById.has(hoverTarget.id)
    ) {
      return hoverTarget.id;
    }
    if (pinnedSpotlightId && starById.has(pinnedSpotlightId)) {
      return pinnedSpotlightId;
    }
    return null;
  }, [hoveredCardId, hoverTarget, pinnedSpotlightId, starById]);

  const activeWindowForStars = useMemo(() => {
    if (sortedMembers.length === 0) return starWindow;
    if (starWindow.visibleEnd < sortedMembers.length) return starWindow;
    return computeVirtualWindow({
      scrollTop: 0,
      viewportHeight: DEFAULT_DESKTOP_VIEWPORT,
      itemHeight,
      totalCount: sortedMembers.length,
      overscan: 4,
      maxVisibleStars: 6,
    });
  }, [itemHeight, sortedMembers.length, starWindow]);

  const frame = useMemo(
    () =>
      computeGalaxyFrame({
        mode,
        focus,
        innerNodes,
        starById,
        matchedMembers: sortedMembers,
        window: activeWindowForStars,
        spotlightMemberId,
        memberSectorMap,
        seatedSet,
        cx: CX,
        cy: CY,
        precomputed: {
          innerMap,
          matchedIdSet,
          primaryZoneMemberSet,
        },
      }),
    [
      mode,
      focus,
      innerNodes,
      starById,
      sortedMembers,
      activeWindowForStars,
      spotlightMemberId,
      memberSectorMap,
      seatedSet,
      innerMap,
      matchedIdSet,
      primaryZoneMemberSet,
    ],
  );

  const hoveredInnerId =
    hoverTarget?.type === "sector" || hoverTarget?.type === "zone"
      ? hoverTarget.id
      : null;

  const activeStarIdSet = useMemo(
    () => new Set(frame.activeStars.map((s) => s.member.id)),
    [frame.activeStars],
  );

  const activeFilterAccent = useMemo(() => {
    if (focus?.type === "sector" || focus?.type === "zone") {
      return (
        innerAccentById[focus.id] ??
        (isCosmic ? "#D8A679" : "var(--atlas-edge-primary)")
      );
    }
    if (hoveredInnerId) {
      return (
        innerAccentById[hoveredInnerId] ??
        (isCosmic ? "#D8A679" : "var(--atlas-edge-primary)")
      );
    }
    return null;
  }, [focus, hoveredInnerId, innerAccentById, isCosmic]);

  const handleModeChange = useCallback(
    (next: AtlasMode) => {
      setUrlOverrideMode(null);
      updateUserPreferences({ atlasMode: next });
      setFocus(null);
      setZoneRoleFilter("all");
      setPinnedSpotlightId(null);
      setHoverTarget(null);
      panRef.current = { x: 0, y: 0 };
      zoomRef.current = 1;
      setZoom(1);
      applyCameraTransformDom();
    },
    [applyCameraTransformDom],
  );

  const handleThemeToggle = useCallback((next: AtlasTheme) => {
    updateUserPreferences({ atlasTheme: next });
  }, []);

  const handleZoomStep = useCallback((delta: number) => {
    setZoom((z) => Math.max(0.75, Math.min(2.0, +(z + delta).toFixed(2))));
  }, []);

  const toggleNodeFocus = useCallback((next: AtlasFocus) => {
    if (dragRef.current.moved) return;
    setHoverTarget(null);
    setPinnedSpotlightId(null);
    setZoneRoleFilter("all");
    setFocus((cur) => {
      if (!next) return null;
      if (
        cur &&
        cur.type === next.type &&
        cur.id === next.id &&
        (cur.type !== "sector" ||
          next.type !== "sector" ||
          cur.tagId === next.tagId)
      ) {
        return null;
      }
      return next;
    });
  }, []);

  const scrollToMemberIndex = useCallback(
    (idx: number, memberId: string) => {
      if (idx < 0 || idx >= sortedMembers.length) return;
      setPinnedSpotlightId(memberId);
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = window.setTimeout(() => {
        setPinnedSpotlightId((cur) => (cur === memberId ? null : cur));
      }, 3200);

      if (isDesktop && listScrollRef.current) {
        const container = listScrollRef.current;
        const targetTop = Math.max(
          0,
          idx * DESKTOP_ITEM_HEIGHT -
            container.clientHeight / 2 +
            DESKTOP_ITEM_HEIGHT / 2,
        );
        container.scrollTo({ top: targetTop, behavior: "smooth" });
      } else if (listWrapperRef.current) {
        const radarBottom = radarWrapRef.current
          ? radarWrapRef.current.getBoundingClientRect().bottom
          : 0;
        const listAbsTop =
          listWrapperRef.current.getBoundingClientRect().top + window.scrollY;
        const targetY = Math.max(
          0,
          listAbsTop + idx * MOBILE_ITEM_HEIGHT - radarBottom - 24,
        );
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
    },
    [isDesktop, sortedMembers.length],
  );

  const scrollListToTop = useCallback(() => {
    if (isDesktop && listScrollRef.current) {
      listScrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    } else if (listWrapperRef.current) {
      const radarBottom = radarWrapRef.current
        ? radarWrapRef.current.getBoundingClientRect().bottom
        : 60;
      const listAbsTop =
        listWrapperRef.current.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: Math.max(0, listAbsTop - radarBottom - 16),
        behavior: "smooth",
      });
    }
  }, [isDesktop]);

  const handleStarClick = useCallback(
    (memberId: string, isCurrentlyMatched: boolean) => {
      if (dragRef.current.moved) return;
      if (isCurrentlyMatched) {
        const idx = sortedMembers.findIndex((m) => m.id === memberId);
        if (idx >= 0) {
          if (pinnedSpotlightIdRef.current === memberId) {
            toggleNodeFocus({ type: "member", id: memberId });
            return;
          }
          scrollToMemberIndex(idx, memberId);
          return;
        }
      }
      toggleNodeFocus({ type: "member", id: memberId });
    },
    [scrollToMemberIndex, sortedMembers, toggleNodeFocus],
  );

  const handleBackgroundStarHover = useCallback(
    (st: StarfieldPoint | null, isMatched: boolean) => {
      if (!st) {
        setHoverTarget(null);
        return;
      }
      setHoverTarget({
        type: "star",
        id: st.id,
        label: st.name,
        sub: isMatched
          ? "点击滚动定位该委员"
          : "未命中当前筛选 · 点击独锁全链",
      });
    },
    [],
  );

  const handleSelectSearchMember = useCallback((id: string) => {
    setFocus({ type: "member", id });
    setPinnedSpotlightId(id);
  }, []);

  const resetCamera = useCallback(() => {
    panRef.current = { x: 0, y: 0 };
    zoomRef.current = 1;
    setZoom(1);
    applyCameraTransformDom();
    setFocus(null);
    setZoneRoleFilter("all");
    setHoverTarget(null);
    setPinnedSpotlightId(null);
    if (listScrollRef.current) listScrollRef.current.scrollTop = 0;
  }, [applyCameraTransformDom]);

  function onSvgPointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    if (
      !isDesktop &&
      mobileRadarMode === "compact" &&
      e.pointerType === "touch"
    ) {
      return;
    }
    const targetEl = e.target as Element | null;
    if (targetEl?.closest("[data-atlas-node='true']")) {
      dragRef.current.active = false;
      dragRef.current.moved = false;
      return;
    }
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: panRef.current.x,
      origY: panRef.current.y,
    };
  }

  function onSvgPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      dragRef.current.moved = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // 忽略合成事件异常
      }
    }
    if (dragRef.current.moved) {
      const scaleFactor = 1 / zoomRef.current;
      panRef.current = {
        x: Math.max(-260, Math.min(260, dragRef.current.origX + dx * scaleFactor)),
        y: Math.max(-200, Math.min(200, dragRef.current.origY + dy * scaleFactor)),
      };
      if (panRafRef.current === null) {
        panRafRef.current = window.requestAnimationFrame(() => {
          panRafRef.current = null;
          applyCameraTransformDom();
        });
      }
    }
  }

  function onSvgPointerUp(e: React.PointerEvent<SVGSVGElement>) {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // 安全忽略
    }
    dragRef.current.active = false;
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 0);
  }

  function onSvgLostPointerCapture() {
    dragRef.current.active = false;
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 0);
  }

  // 使用原生 non-passive wheel 监听阻止 Ctrl/Cmd+滚轮触发页面缩放，避免 Chromium passive 报错
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      setZoom((z) => Math.max(0.75, Math.min(2.0, +(z + delta).toFixed(2))));
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  const briefingMeta = useMemo<BriefingMeta>(() => {
    if (focus?.type === "sector") {
      const sec = sectorById[focus.id];
      const subTag = focus.tagId ? tagById[focus.tagId] : null;
      return {
        kicker: subTag
          ? `${sec?.code || "SECTOR"} · 子星标精准锁定`
          : `${sec?.code || "SECTOR"} · 星域全景锁定`,
        title: subTag
          ? `${sec?.shortName} / #${subTag.name}`
          : sec?.name || "星域",
        desc: subTag ? subTag.description : sec?.subtitle || "",
        sector: sec ?? null,
        zone: null,
        member: null,
      };
    }
    if (focus?.type === "zone") {
      const z = zoneById[focus.id];
      return {
        kicker: `${z?.code || "ZONE"} · 交战区 · ${z?.groupName || ""}`,
        title: z ? `交战区：${z.name}` : "交战区",
        desc: z ? `具体问题：${z.example}` : "",
        sector: null,
        zone: z ?? null,
        member: null,
      };
    }
    if (focus?.type === "member") {
      const m = memberById[focus.id];
      return {
        kicker: `STAR LOCK · ${
          typeof m?.catalog_no === "number"
            ? `NO.${String(m.catalog_no).padStart(3, "0")}`
            : m?.id
        }`,
        title: m ? `${m.name}` : "委员恒星",
        desc: m ? `${m.role} — ${m.when_to_consult}` : "",
        sector: null,
        zone: null,
        member: m ?? null,
      };
    }
    return {
      kicker:
        mode === "sectors"
          ? `STAR SECTORS · 6 大星域 × ${members.length} 位委员`
          : `CONTESTED ZONES · 15 项交战区 × ${members.length} 位委员`,
      title: mode === "sectors" ? "星域全览" : "交战区全览",
      desc:
        mode === "sectors"
          ? "滚览列表同步点亮对应恒星与航线。"
          : "点击交战区锁定主攻与侧翼破局委员。",
      sector: null,
      zone: null,
      member: null,
    };
  }, [focus, memberById, members.length, mode, sectorById, tagById, zoneById]);

  const handleLaunchZoneDebate = useCallback(() => {
    if (!briefingMeta.zone) return;
    const z = briefingMeta.zone;
    const topicText = `【交战区：${z.name}】${z.example}。请结合我召集的委员文章与框架，帮我拆解核心分歧并找回定位。`;
    updateDebateTopic(topicText);
    emitToast(`已将「${z.name}」设为圆桌讨论议题，正在展开圆桌托盘`, "success");
    openRoundtableTray();
  }, [briefingMeta.zone]);

  const totalCount = sortedMembers.length;
  const displayStart =
    totalCount === 0 ? 0 : activeWindowForStars.visibleStart + 1;
  const displayEnd = totalCount === 0 ? 0 : activeWindowForStars.visibleEnd + 1;
  const scanRangeLabel =
    totalCount === 0
      ? "0 / 0"
      : `#${String(displayStart).padStart(3, "0")}–${String(displayEnd).padStart(3, "0")} / ${totalCount}`;
  const progressPct =
    totalCount <= 1 ? 100 : Math.min(100, (displayEnd / totalCount) * 100);

  const telemetryLine = hoverTarget
    ? `TARGET // ${hoverTarget.label}${hoverTarget.sub ? ` · ${hoverTarget.sub}` : ""}`
    : focus?.type === "sector"
      ? `LOCKED // ${briefingMeta.title} · SCAN ${scanRangeLabel}`
      : focus?.type === "zone"
        ? `LOCKED // ${briefingMeta.title} · ${briefingMeta.zone?.primaryMemberIds.length ?? 0} PRIMARY / ${briefingMeta.zone?.secondaryMemberIds.length ?? 0} FLANK`
        : focus?.type === "member"
          ? `LOCKED // ${briefingMeta.title} · ${frame.edges.filter((e) => e.targetId === focus.id).length} CONDUITS`
          : `ORBITAL SCAN // ${scanRangeLabel} · ${members.length} STARS FIXED · ZOOM ${Math.round(zoom * 100)}%`;

  const palette = useMemo(
    () => getAtlasPalette(isCosmic, mode),
    [isCosmic, mode],
  );

  const safeRenderStart = Math.max(
    0,
    Math.min(renderWindow.renderStart, Math.max(0, totalCount - 1)),
  );
  const safeRenderEnd =
    totalCount === 0
      ? -1
      : Math.min(totalCount - 1, Math.max(safeRenderStart, renderWindow.renderEnd));
  const virtualSlice = useMemo(
    () =>
      safeRenderEnd >= safeRenderStart
        ? sortedMembers.slice(safeRenderStart, safeRenderEnd + 1)
        : [],
    [safeRenderEnd, safeRenderStart, sortedMembers],
  );
  const totalListHeight = totalCount * itemHeight;
  const offsetY = safeRenderStart * itemHeight;

  const offscreenSeatedStars = useMemo(() => {
    const list: Array<{ id: string; name: string; x: number; y: number }> = [];
    for (const id of seatedIds) {
      if (activeStarIdSet.has(id)) continue;
      const pt = starById.get(id);
      if (pt) list.push({ id: pt.id, name: pt.name, x: pt.x, y: pt.y });
    }
    return list;
  }, [activeStarIdSet, seatedIds, starById]);

  const svgHeightClass =
    mobileRadarMode === "compact"
      ? "h-[168px] w-full lg:h-auto lg:aspect-[1000/720]"
      : "aspect-[1000/720] w-full";

  const hasFilter = Boolean(focus || hoveredInnerId);
  const isZoneFocus = focus?.type === "zone";

  return (
    <div className="space-y-4">
      <StarAtlasToolbar
        mode={mode}
        isCosmic={isCosmic}
        sortMode={sortMode}
        zoom={zoom}
        immersive={immersive}
        members={members}
        onModeChange={handleModeChange}
        onThemeToggle={handleThemeToggle}
        onSortModeChange={setSortMode}
        onZoomStep={handleZoomStep}
        onResetCamera={resetCamera}
        onSelectSearchMember={handleSelectSearchMember}
      />

      <div className="relative lg:grid lg:grid-cols-12 lg:items-start lg:gap-4">
        <div
          ref={radarWrapRef}
          className="atlas-mobile-sticky lg:static lg:col-span-7 lg:space-y-3"
        >
          <div
            ref={viewportRef}
            data-atlas-theme={atlasTheme}
            data-atlas-paused={animationsPaused ? "true" : "false"}
            className="star-atlas-viewport rounded-[10px] shadow-[0_18px_42px_-26px_rgba(58,47,39,0.28)]"
          >
            {isCosmic ? (
              <div className="star-atlas-scanline" aria-hidden="true" />
            ) : null}

            {/* 顶部 HUD 状态条 + 移动端吸顶雷达切换按钮 */}
            <div
              className={`relative z-10 flex items-center justify-between gap-2 border-b px-3.5 py-2 font-mono text-[10.5px] ${
                isCosmic
                  ? "border-amber-200/20 bg-[#14110f]/90 text-amber-100/90"
                  : "border-border bg-surface/95 text-text-2"
              }`}
            >
              <span className="truncate">
                <span className="hidden lg:inline">
                  {mode === "sectors"
                    ? "PLANISPHERE // 6 大知识星域 · 古典星盘观测"
                    : "CONTESTED ZONES // 15 项现实困境前线"}
                </span>
                <span className="lg:hidden">
                  {focus?.type === "sector" || focus?.type === "zone"
                    ? `${briefingMeta.title} · `
                    : mode === "sectors"
                      ? "星域 · "
                      : "交战区 · "}
                  <strong className="font-mono-num">{scanRangeLabel}</strong>
                </span>
              </span>

              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`hidden lg:inline ${
                    isCosmic ? "text-amber-200" : "text-text-3"
                  }`}
                >
                  圆桌 {seatedIds.length}/{MAX_ROUNDTABLE_SEATS} · 点击微光直达 · 拖拽平移
                </span>

                <div className="inline-flex items-center gap-1.5 lg:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileRadarMode((m) =>
                        m === "expanded" ? "compact" : "expanded",
                      )
                    }
                    className={`inline-flex min-h-8 items-center rounded-[6px] border px-2.5 text-[11px] font-medium leading-none transition-colors ${
                      isCosmic
                        ? "border-amber-200/30 bg-[#201b17]/90 text-amber-100 hover:border-amber-200/50"
                        : "border-border bg-bg text-text-2 hover:border-control hover:text-text"
                    }`}
                  >
                    {mobileRadarMode === "expanded" ? "小窗" : "展开"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMobileRadarMode((m) =>
                        m === "collapsed" ? "compact" : "collapsed",
                      )
                    }
                    className={`inline-flex min-h-8 items-center rounded-[6px] border px-2.5 text-[11px] font-medium leading-none transition-colors ${
                      isCosmic
                        ? "border-amber-200/25 bg-[#1a1613]/90 text-[#c3b7a6] hover:border-amber-200/45 hover:text-amber-100"
                        : "border-border bg-bg text-text-3 hover:border-control hover:text-text"
                    }`}
                  >
                    {mobileRadarMode === "collapsed" ? "打开雷达" : "收起"}
                  </button>
                </div>
              </div>
            </div>

            {/* 银河 SVG 画布 */}
            <div
              className={
                mobileRadarMode === "collapsed" ? "hidden lg:block" : "block"
              }
            >
              <svg
                ref={svgRef}
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label={
                  mode === "sectors"
                    ? `思想星图固定银河视图：全库 ${members.length} 颗星原位呈现四级星等，右侧滚动所见 5 至 6 位委员实时点亮具名恒星与能量航线`
                    : `思想星图交战区视图：内环为 15 项现实困境交战区，外环 ${members.length} 颗星随滚动实时点亮破局航线`
                }
                onPointerDown={onSvgPointerDown}
                onPointerMove={onSvgPointerMove}
                onPointerUp={onSvgPointerUp}
                onPointerCancel={onSvgPointerUp}
                onLostPointerCapture={onSvgLostPointerCapture}
                onClick={() => {
                  if (!dragRef.current.moved && focus) {
                    setFocus(null);
                    setPinnedSpotlightId(null);
                  }
                }}
                className={`block cursor-grab select-none active:cursor-grabbing ${
                  mobileRadarMode === "compact"
                    ? "touch-pan-y lg:touch-auto"
                    : "touch-none lg:touch-auto"
                } ${svgHeightClass}`}
              >
                <defs>
                  <radialGradient id="atlas-core-halo" cx="50%" cy="50%" r="50%">
                    <stop
                      offset="0%"
                      stopColor={
                        mode === "sectors"
                          ? isCosmic
                            ? "#D8A679"
                            : "var(--atlas-core-halo-sectors)"
                          : isCosmic
                            ? "#E59866"
                            : "var(--atlas-core-halo-zones)"
                      }
                      stopOpacity={isCosmic ? "0.24" : "0.14"}
                    />
                    <stop
                      offset="100%"
                      stopColor={
                        mode === "sectors"
                          ? isCosmic
                            ? "#D8A679"
                            : "var(--atlas-core-halo-sectors)"
                          : isCosmic
                            ? "#E59866"
                            : "var(--atlas-core-halo-zones)"
                      }
                      stopOpacity="0"
                    />
                  </radialGradient>
                </defs>

                <g ref={cameraGroupRef}>
                  <StarAtlasBackgroundLayer
                    mode={mode}
                    isCosmic={isCosmic}
                    palette={palette}
                    starfield={starfield}
                    starById={starById}
                    matchedIdSet={matchedIdSet}
                    primaryZoneMemberSet={primaryZoneMemberSet}
                    hasFilter={hasFilter}
                    isZoneFocus={isZoneFocus}
                    activeFilterAccent={activeFilterAccent}
                    totalCount={totalCount}
                    totalMembers={members.length}
                    onStarHover={handleBackgroundStarHover}
                    onStarClick={handleStarClick}
                  />

                  <StarAtlasDynamicOverlay
                    isCosmic={isCosmic}
                    palette={palette}
                    focus={focus}
                    hoveredInnerId={hoveredInnerId}
                    innerNodes={innerNodes}
                    innerAccentById={innerAccentById}
                    activeFilterAccent={activeFilterAccent}
                    frame={frame}
                    offscreenSeatedStars={offscreenSeatedStars}
                    onHoverTarget={setHoverTarget}
                    onToggleNodeFocus={toggleNodeFocus}
                    onStarClick={handleStarClick}
                  />
                </g>
              </svg>

              {/* 底部遥测条 */}
              <div
                className={`${
                  mobileRadarMode === "compact" ? "hidden lg:flex" : "flex"
                } flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2 font-mono text-[11px] ${
                  isCosmic
                    ? "border-amber-200/20 bg-[#14110f]/92 text-amber-100/85"
                    : "border-border bg-surface/95 text-text-2"
                }`}
              >
                <span className="truncate">{telemetryLine}</span>
                <span className="inline-flex shrink-0 items-center gap-2.5 opacity-85">
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: palette.edgePrimary }}
                    />
                    匹配
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="h-2 w-2 rounded-full border"
                      style={{ borderColor: palette.edgePrimary }}
                    />
                    视窗
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="h-2 w-2 rounded-full border border-dashed"
                      style={{ borderColor: palette.seatedGold }}
                    />
                    圆桌
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="hidden lg:block">
            <StarAtlasQuickLockBar
              mode={mode}
              focus={focus}
              sectors={sectors}
              zones={zones}
              onToggleNodeFocus={toggleNodeFocus}
            />
          </div>
        </div>

        <div className="mt-3 lg:hidden">
          <StarAtlasQuickLockBar
            mode={mode}
            focus={focus}
            sectors={sectors}
            zones={zones}
            onToggleNodeFocus={toggleNodeFocus}
          />
        </div>

        <StarAtlasListPane
          immersive={immersive}
          briefingMeta={briefingMeta}
          focus={focus}
          tagById={tagById}
          sortMode={sortMode}
          zoneRoleFilter={zoneRoleFilter}
          scanRangeLabel={scanRangeLabel}
          progressPct={progressPct}
          canScrollTop={activeWindowForStars.visibleStart > 0}
          totalCount={totalCount}
          totalListHeight={totalListHeight}
          offsetY={offsetY}
          itemHeight={itemHeight}
          safeRenderStart={safeRenderStart}
          virtualSlice={virtualSlice}
          activeStarIdSet={activeStarIdSet}
          spotlightId={frame.spotlightId}
          pinnedSpotlightId={pinnedSpotlightId}
          seatedSet={seatedSet}
          listScrollRef={listScrollRef}
          listWrapperRef={listWrapperRef}
          onDesktopScroll={handleDesktopScroll}
          onSetFocus={setFocus}
          onToggleNodeFocus={toggleNodeFocus}
          onSetSortMode={setSortMode}
          onSetZoneRoleFilter={setZoneRoleFilter}
          onLaunchZoneDebate={handleLaunchZoneDebate}
          onScrollListToTop={scrollListToTop}
          onHoverCard={setHoveredCardId}
        />
      </div>
    </div>
  );
}
