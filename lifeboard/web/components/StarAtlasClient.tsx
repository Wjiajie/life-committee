"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  IconArrowRight,
  IconAtlas,
  IconExternal,
  IconSearch,
  IconZone,
} from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import { RoundtableSeatButton } from "@/components/RoundtableSeatButton";
import {
  buildAtlasTopology,
  buildFullStarfield,
  buildInnerNodes,
  computeGalaxyFrame,
  computeVirtualWindow,
  filterAndSortAtlasMembers,
  type AtlasFocus,
  type AtlasSortMode,
  type VirtualWindow,
  type ZoneRoleFilter,
} from "@/lib/atlas-graph";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import { formatArticleDate, readingMinutes } from "@/lib/format";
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
  initialFocusTagId?: string;
  initialFocusZoneId?: string;
};

type MobileRadarMode = "compact" | "expanded" | "collapsed";

const VIEW_W = 1000;
const VIEW_H = 720;
const CX = 500;
const CY = 360;
const DESKTOP_ITEM_HEIGHT = 112;
const MOBILE_ITEM_HEIGHT = 136;
const DEFAULT_DESKTOP_VIEWPORT = 580;
const DEFAULT_MOBILE_VIEWPORT = 560;
const VELOCITY_DEBOUNCE_THRESHOLD = 2.2; // px/ms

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

export function StarAtlasClient({
  members,
  groups,
  tags,
  immersive = false,
  initialMode,
  initialFocusTagId,
  initialFocusZoneId,
}: Props) {
  const cache = useUserCache();
  const [urlOverrideMode, setUrlOverrideMode] = useState<AtlasMode | null>(
    initialMode ??
      (initialFocusZoneId ? "zones" : initialFocusTagId ? "sectors" : null),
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
    if (initialFocusTagId && tagById[initialFocusTagId]) {
      const targetTag = tagById[initialFocusTagId];
      const sec = sectors.find((s) => s.name === targetTag.category);
      if (sec) {
        return { type: "sector", id: sec.id, tagId: targetTag.id };
      }
    }
    return null;
  }, [initialFocusTagId, initialFocusZoneId, sectors, tagById, zoneById]);

  const [focus, setFocus] = useState<AtlasFocus>(initialFocus);
  const [sortMode, setSortMode] = useState<AtlasSortMode>("relevance");
  const [zoneRoleFilter, setZoneRoleFilter] = useState<ZoneRoleFilter>("all");
  const [hoverTarget, setHoverTarget] = useState<{
    type: "sector" | "zone" | "member" | "star";
    id: string;
    label: string;
    sub?: string;
  } | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [pinnedSpotlightId, setPinnedSpotlightId] = useState<string | null>(
    null,
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [mobileRadarMode, setMobileRadarMode] =
    useState<MobileRadarMode>("compact");
  // SSR 与首次 Hydration 保持 desktop 布局一致，挂在后按真实视口切换
  const [isDesktop, setIsDesktop] = useState(true);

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
  const innerAccentById = useMemo(
    () =>
      Object.fromEntries(
        innerNodes.map((n) => [n.id, isCosmic ? n.accentHex : n.archivalHex]),
      ),
    [innerNodes, isCosmic],
  );

  // 无分页：保留当前过滤条件下的全部匹配委员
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
    // 仅用于初值，变化时由同步 effect 更新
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

  // 监测桌面 vs 移动端断点
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // 监听偏好变更事件（如恢复备份或切换星图默认视角）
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
        // 快速甩动滚动条时暂缓标签提交 75ms，避免高频闪烁
        settleTimerRef.current = window.setTimeout(() => {
          setStarWindow((prev) => (sameWindow(prev, next) ? prev : next));
          settleTimerRef.current = null;
        }, 75);
      }
    },
    [itemHeight, sortedMembers.length],
  );

  // 桌面端：内层容器 scrollTop 实时同步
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

  // 移动端：窗口滚动 driving 虚拟切片 + 顶部吸顶雷达同步点亮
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

  // 绑定窗口滚动与尺寸变化监听（移动端主通道 + 桌面端 resize 兜底）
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

  // 组件卸载清理定时器与 rAF
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (settleTimerRef.current !== null)
        window.clearTimeout(settleTimerRef.current);
      if (highlightTimerRef.current !== null)
        window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // 过滤/模式/排序/断点变更后立即归位并重算窗口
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

  // 科幻星图缩放与拖拽平移状态
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  useEffect(() => {
    const onWinUp = () => {
      dragRef.current.active = false;
    };
    window.addEventListener("pointerup", onWinUp);
    return () => window.removeEventListener("pointerup", onWinUp);
  }, []);

  // 当前唯一聚焦焦点：悬停卡片 > 悬停星标 > 点击定位卡片 > 当前窗口主焦点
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
    ],
  );

  // 悬停内环星域或交战区时临时高亮该内环核
  const hoveredInnerId =
    hoverTarget?.type === "sector" || hoverTarget?.type === "zone"
      ? hoverTarget.id
      : null;

  const activeStarIdSet = useMemo(
    () => new Set(frame.activeStars.map((s) => s.member.id)),
    [frame.activeStars],
  );
  const prewarmIdSet = useMemo(
    () => new Set(frame.prewarmStars.map((s) => s.id)),
    [frame.prewarmStars],
  );

  // 当前锁定强调色（用于 L1 匹配星云微光）
  const activeFilterAccent = useMemo(() => {
    if (focus?.type === "sector" || focus?.type === "zone") {
      return innerAccentById[focus.id] ?? (isCosmic ? "#38BDF8" : "#9A2B22");
    }
    if (hoveredInnerId) {
      return innerAccentById[hoveredInnerId] ?? (isCosmic ? "#38BDF8" : "#9A2B22");
    }
    return null;
  }, [focus, hoveredInnerId, innerAccentById, isCosmic]);

  // 搜索全库 382 位委员
  const searchHits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return members
      .filter((m) =>
        `${m.name} ${m.name_en || ""} ${m.role} ${m.catalog_no || ""} ${m.lens.join(" ")}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 7);
  }, [members, searchTerm]);

  function handleModeChange(next: AtlasMode) {
    setUrlOverrideMode(null);
    updateUserPreferences({ atlasMode: next });
    setFocus(null);
    setZoneRoleFilter("all");
    setPinnedSpotlightId(null);
    setHoverTarget(null);
    setPan({ x: 0, y: 0 });
    setZoom(1);
  }

  function handleThemeToggle(next: AtlasTheme) {
    updateUserPreferences({ atlasTheme: next });
  }

  function toggleNodeFocus(next: AtlasFocus) {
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
  }

  function scrollToMemberIndex(idx: number, memberId: string) {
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
  }

  function scrollListToTop() {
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
  }

  // 点击星图任意恒星：已匹配则平滑滚至右侧对应卡片；未匹配或二次点击聚焦星则切换单星全链视角
  function handleStarClick(memberId: string, isCurrentlyMatched: boolean) {
    if (dragRef.current.moved) return;
    if (isCurrentlyMatched) {
      const idx = sortedMembers.findIndex((m) => m.id === memberId);
      if (idx >= 0) {
        if (pinnedSpotlightId === memberId) {
          toggleNodeFocus({ type: "member", id: memberId });
          return;
        }
        scrollToMemberIndex(idx, memberId);
        return;
      }
    }
    toggleNodeFocus({ type: "member", id: memberId });
  }

  function resetCamera() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFocus(null);
    setZoneRoleFilter("all");
    setHoverTarget(null);
    setPinnedSpotlightId(null);
    setSearchTerm("");
    if (listScrollRef.current) listScrollRef.current.scrollTop = 0;
  }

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
      origX: pan.x,
      origY: pan.y,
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
      const scaleFactor = 1 / zoom;
      const clampedX = Math.max(
        -260,
        Math.min(260, dragRef.current.origX + dx * scaleFactor),
      );
      const clampedY = Math.max(
        -200,
        Math.min(200, dragRef.current.origY + dy * scaleFactor),
      );
      setPan({ x: clampedX, y: clampedY });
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

  function onSvgWheel(e: React.WheelEvent<SVGSVGElement>) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((z) => Math.max(0.75, Math.min(2.0, +(z + delta).toFixed(2))));
  }

  // 右侧简报舱标题与元信息
  const briefingMeta = useMemo(() => {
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
          ? "STAR SECTORS · 6 大星域 × 382 位委员"
          : "CONTESTED ZONES · 15 项交战区 × 382 位委员",
      title:
        mode === "sectors"
          ? "星域全览"
          : "交战区全览",
      desc:
        mode === "sectors"
          ? "滚览列表同步点亮对应恒星与航线。"
          : "点击交战区锁定主攻与侧翼破局委员。",
      sector: null,
      zone: null,
      member: null,
    };
  }, [focus, memberById, mode, sectorById, tagById, zoneById]);

  const totalCount = sortedMembers.length;
  const displayStart = totalCount === 0 ? 0 : activeWindowForStars.visibleStart + 1;
  const displayEnd = totalCount === 0 ? 0 : activeWindowForStars.visibleEnd + 1;
  const scanRangeLabel =
    totalCount === 0
      ? "0 / 0"
      : `#${String(displayStart).padStart(3, "0")}–${String(displayEnd).padStart(3, "0")} / ${totalCount}`;
  const progressPct =
    totalCount <= 1 ? 100 : Math.min(100, (displayEnd / totalCount) * 100);

  // HUD 遥测文本
  const telemetryLine = hoverTarget
    ? `TARGET // ${hoverTarget.label}${hoverTarget.sub ? ` · ${hoverTarget.sub}` : ""}`
    : focus?.type === "sector"
      ? `LOCKED // ${briefingMeta.title} · SCAN ${scanRangeLabel}`
      : focus?.type === "zone"
        ? `LOCKED // ${briefingMeta.title} · ${briefingMeta.zone?.primaryMemberIds.length ?? 0} PRIMARY / ${briefingMeta.zone?.secondaryMemberIds.length ?? 0} FLANK`
        : focus?.type === "member"
          ? `LOCKED // ${briefingMeta.title} · ${frame.edges.filter((e) => e.targetId === focus.id).length} CONDUITS`
          : `ORBITAL SCAN // ${scanRangeLabel} · ${members.length} STARS FIXED · ZOOM ${Math.round(zoom * 100)}%`;

  // SVG 坐标配色（深空科幻 vs 亚麻星盘）
  const palette = isCosmic
    ? {
        grid: "rgba(148, 163, 184, 0.14)",
        gridStrong: "rgba(56, 189, 248, 0.28)",
        edgeBase: "rgba(148, 163, 184, 0.34)",
        edgePrimary: mode === "sectors" ? "#38BDF8" : "#F59E0B",
        edgeSecondary: mode === "sectors" ? "#A78BFA" : "#FB7185",
        flowLine: "#FFFFFF",
        flowOpacity: 0.78,
        nodeBg: "#0B1120",
        nodeText: "#E8EDF7",
        nodeMuted: "#94A3B8",
        textHalo: "#060913",
        starDust: "#94A3B8",
        seatedGold: "#E2B86B",
      }
    : {
        grid: "rgba(21, 20, 18, 0.12)",
        gridStrong: "rgba(154, 43, 34, 0.22)",
        edgeBase: "rgba(42, 92, 77, 0.3)",
        edgePrimary: "#9A2B22",
        edgeSecondary: "#2A5C4D",
        flowLine: "#151412",
        flowOpacity: 0.28,
        nodeBg: "#FCFBF7",
        nodeText: "#151412",
        nodeMuted: "#656056",
        textHalo: "#F3EFE5",
        starDust: "#9A9385",
        seatedGold: "#9A2B22",
      };

  function handleLaunchZoneDebate() {
    if (!briefingMeta.zone) return;
    const z = briefingMeta.zone;
    const topicText = `【交战区：${z.name}】${z.example}。请结合我召集的委员文章与框架，帮我拆解核心分歧并找回定位。`;
    updateDebateTopic(topicText);
    emitToast(`已将「${z.name}」设为圆桌讨论议题，正在展开圆桌托盘`, "success");
    openRoundtableTray();
  }

  // 虚拟列表可见切片
  const safeRenderStart = Math.max(0, Math.min(renderWindow.renderStart, Math.max(0, totalCount - 1)));
  const safeRenderEnd =
    totalCount === 0 ? -1 : Math.min(totalCount - 1, Math.max(safeRenderStart, renderWindow.renderEnd));
  const virtualSlice =
    safeRenderEnd >= safeRenderStart
      ? sortedMembers.slice(safeRenderStart, safeRenderEnd + 1)
      : [];
  const totalListHeight = totalCount * itemHeight;
  const offsetY = safeRenderStart * itemHeight;

  // 快捷点亮条复用渲染
  const quickLockBar = (
    <div className="rounded-[3px] border border-border bg-surface p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2 text-[11.5px]">
        <span className="font-mono-num text-text-3">
          {mode === "sectors"
            ? "QUICK LOCK · 6 大星域快捷点亮"
            : "QUICK LOCK · 15 项交战区快捷点亮"}
        </span>
        {focus ? (
          <button
            type="button"
            onClick={() => toggleNodeFocus(null)}
            className="text-accent underline underline-offset-4"
          >
            返回全览
          </button>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {mode === "sectors"
          ? sectors.map((sec) => {
              const active = focus?.type === "sector" && focus.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    toggleNodeFocus({ type: "sector", id: sec.id })
                  }
                  className={`min-h-8 rounded-[2px] border px-2.5 text-xs transition-colors ${
                    active
                      ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "border-border bg-bg text-text-2 hover:border-control hover:text-text"
                  }`}
                >
                  {sec.shortName}{" "}
                  <span className="font-mono-num text-[10.5px] opacity-70">
                    ({sec.memberIds.length})
                  </span>
                </button>
              );
            })
          : zones.map((z) => {
              const active = focus?.type === "zone" && focus.id === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleNodeFocus({ type: "zone", id: z.id })}
                  className={`min-h-8 rounded-[2px] border px-2.5 text-xs transition-colors ${
                    active
                      ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "border-border bg-bg text-text-2 hover:border-control hover:text-text"
                  }`}
                >
                  {z.name}{" "}
                  <span className="font-mono-num text-[10.5px] opacity-70">
                    {z.primaryMemberIds.length}
                  </span>
                </button>
              );
            })}
      </div>
    </div>
  );

  // 未出现在当前 L2/L3 的圆桌在席委员，仍常驻金色虚环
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

  return (
    <div className="space-y-4">
      {/* 顶部科幻控制条：星域 vs 交战区 + 锁星检索 + 排序与视角 */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[3px] border border-border bg-surface p-3">
        <div
          role="group"
          aria-label="星图模式切换：星域与交战区"
          className="inline-flex rounded-[3px] border border-border bg-surface-2 p-0.5 text-xs"
        >
          <button
            type="button"
            aria-pressed={mode === "sectors"}
            onClick={() => handleModeChange("sectors")}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-[2px] px-3 font-medium transition-colors ${
              mode === "sectors"
                ? "bg-text text-bg shadow-xs"
                : "text-text-2 hover:text-text"
            }`}
          >
            <IconAtlas size={13} />
            <span>星域</span>
            <span className="font-mono-num opacity-75">6×30</span>
          </button>
          <button
            type="button"
            aria-pressed={mode === "zones"}
            onClick={() => handleModeChange("zones")}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-[2px] px-3 font-medium transition-colors ${
              mode === "zones"
                ? "bg-accent text-accent-fg shadow-xs"
                : "text-text-2 hover:text-text"
            }`}
          >
            <IconZone size={13} />
            <span>交战区</span>
            <span className="font-mono-num opacity-75">15</span>
          </button>
        </div>

        {/* 星海快速锁星搜索（全库 382 位） */}
        <div className="relative min-w-[200px] flex-1 max-w-sm">
          <label htmlFor="atlas-star-search" className="sr-only">
            在 382 颗恒星中搜索并锁定委员
          </label>
          <IconSearch
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-3"
          />
          <input
            id="atlas-star-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="搜 382 位委员"
            className="min-h-9 w-full rounded-[3px] border border-border bg-bg py-1.5 pl-8 pr-3 text-xs text-text placeholder:text-text-3 focus:border-accent focus:outline-none"
          />
          {searchHits.length > 0 ? (
            <ul
              role="listbox"
              aria-label="星海检索命中"
              className="absolute left-0 right-0 top-full z-40 mt-1 max-h-60 overflow-y-auto rounded-[3px] border border-border bg-surface p-1 shadow-xl"
            >
              {searchHits.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setFocus({ type: "member", id: m.id });
                      setPinnedSpotlightId(m.id);
                      setSearchTerm("");
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-[2px] px-2.5 py-1.5 text-left text-xs hover:bg-surface-2"
                  >
                    <span className="truncate font-medium text-text">
                      {m.name}
                    </span>
                    <span className="font-mono-num shrink-0 text-[10.5px] text-text-3">
                      {typeof m.catalog_no === "number"
                        ? `NO.${String(m.catalog_no).padStart(3, "0")}`
                        : `${m.article_count}篇`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        {/* 视口控制按钮组 */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <div className="inline-flex rounded-[3px] border border-border bg-surface-2 p-0.5">
            <button
              type="button"
              aria-pressed={isCosmic}
              onClick={() => handleThemeToggle("cosmic")}
              className={`min-h-7 rounded-[2px] px-2.5 text-[11.5px] ${
                isCosmic
                  ? "bg-surface font-medium text-text"
                  : "text-text-3 hover:text-text"
              }`}
            >
              深空星图
            </button>
            <button
              type="button"
              aria-pressed={!isCosmic}
              onClick={() => handleThemeToggle("archival")}
              className={`min-h-7 rounded-[2px] px-2.5 text-[11.5px] ${
                !isCosmic
                  ? "bg-surface font-medium text-text"
                  : "text-text-3 hover:text-text"
              }`}
            >
              亚麻星盘
            </button>
          </div>

          <div
            role="group"
            aria-label="右侧列表与星海扫描排序"
            className="hidden items-center rounded-[3px] border border-border bg-bg p-0.5 sm:inline-flex"
          >
            {(
              [
                ["relevance", "综合"],
                ["latest", "最新"],
                ["articles", "篇数"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={sortMode === k}
                onClick={() => setSortMode(k)}
                className={`min-h-7 rounded-[2px] px-2 text-[11px] transition-colors ${
                  sortMode === k
                    ? "bg-surface-2 font-medium text-text"
                    : "text-text-3 hover:text-text"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="hidden items-center rounded-[3px] border border-border bg-bg sm:inline-flex">
            <button
              type="button"
              aria-label="缩小星图"
              onClick={() =>
                setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))
              }
              className="min-h-8 px-2 font-mono text-text-2 hover:text-text"
            >
              −
            </button>
            <span className="font-mono-num border-x border-border px-2 text-[11px] text-text-3">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              aria-label="放大星图"
              onClick={() =>
                setZoom((z) => Math.min(2.0, +(z + 0.15).toFixed(2)))
              }
              className="min-h-8 px-2 font-mono text-text-2 hover:text-text"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={resetCamera}
            className="min-h-8 rounded-[3px] border border-border bg-bg px-2.5 text-[11.5px] text-text-2 hover:border-accent hover:text-accent"
          >
            重置坐标
          </button>

          {!immersive ? (
            <Link
              href="/atlas/"
              className="inline-flex min-h-8 items-center rounded-[3px] border border-accent/50 bg-[var(--accent-soft)] px-2.5 text-[11.5px] font-medium text-accent-soft-text no-underline hover:opacity-85"
            >
              全幅指挥舱 →
            </Link>
          ) : null}
        </div>
      </div>

      {/*
        主体容器：
        - 移动端（< lg）：普通块流，确保左侧吸顶雷达贯穿整个右侧长列表全程固定！
        - 桌面端（>= lg）：12 栏网格，左 7 列固定银河 + 右 5 列无分页虚拟滚动列表。
      */}
      <div className="relative lg:grid lg:grid-cols-12 lg:items-start lg:gap-4">
        {/* 左侧星图（移动端吸顶紧凑雷达，桌面端静态 7 列） */}
        <div
          ref={radarWrapRef}
          className="atlas-mobile-sticky lg:static lg:col-span-7 lg:space-y-3"
        >
          <div
            data-atlas-theme={atlasTheme}
            className="star-atlas-viewport rounded-[4px] shadow-lg"
          >
            {isCosmic ? (
              <div className="star-atlas-scanline" aria-hidden="true" />
            ) : null}

            {/* 顶部 HUD 状态条 + 移动端吸顶雷达切换按钮 */}
            <div
              className={`relative z-10 flex items-center justify-between gap-2 border-b px-3 py-1.5 font-mono text-[10.5px] ${
                isCosmic
                  ? "border-slate-700/60 bg-slate-950/85 text-sky-200"
                  : "border-border bg-surface/95 text-text-2"
              }`}
            >
              <span className="truncate">
                <span className="hidden lg:inline">
                  {mode === "sectors"
                    ? "MODE // STAR SECTORS · 固定银河星域拓扑"
                    : "MODE // CONTESTED ZONES · 困境交战前线"}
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

                {/* 移动端雷达尺寸控制（仅 < lg 可见） */}
                <div className="inline-flex items-center gap-1.5 lg:hidden">
                  <button
                    type="button"
                    onClick={() =>
                      setMobileRadarMode((m) =>
                        m === "expanded" ? "compact" : "expanded",
                      )
                    }
                    className={`inline-flex min-h-8 items-center rounded-[2px] border px-2.5 text-[11px] font-medium leading-none ${
                      isCosmic
                        ? "border-slate-600/80 bg-slate-900/90 text-sky-200"
                        : "border-border bg-bg text-text-2"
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
                    className={`inline-flex min-h-8 items-center rounded-[2px] border px-2.5 text-[11px] font-medium leading-none ${
                      isCosmic
                        ? "border-slate-600/80 bg-slate-900/90 text-slate-300"
                        : "border-border bg-bg text-text-3"
                    }`}
                  >
                    {mobileRadarMode === "collapsed" ? "打开雷达" : "收起"}
                  </button>
                </div>
              </div>
            </div>

            {/* 银河 SVG 画布（移动端 collapsed 时收起仅留顶部条） */}
            <div
              className={
                mobileRadarMode === "collapsed" ? "hidden lg:block" : "block"
              }
            >
              <svg
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label={
                  mode === "sectors"
                    ? "思想星图固定银河视图：全库 382 颗星原位呈现四级星等，右侧滚动所见 5 至 6 位委员实时点亮具名恒星与能量航线"
                    : "思想星图交战区视图：内环为 15 项现实困境交战区，外环 382 颗星随滚动实时点亮破局航线"
                }
                onPointerDown={onSvgPointerDown}
                onPointerMove={onSvgPointerMove}
                onPointerUp={onSvgPointerUp}
                onPointerCancel={onSvgPointerUp}
                onLostPointerCapture={onSvgLostPointerCapture}
                onWheel={onSvgWheel}
                onClick={() => {
                  if (!dragRef.current.moved && focus) {
                    setFocus(null);
                    setPinnedSpotlightId(null);
                  }
                }}
                className={`block cursor-grab select-none active:cursor-grabbing ${
                  mobileRadarMode === "compact" ? "touch-pan-y lg:touch-auto" : ""
                } ${svgHeightClass}`}
              >
                <defs>
                  <filter
                    id="atlas-glow-strong"
                    x="-60%"
                    y="-60%"
                    width="220%"
                    height="220%"
                  >
                    <feGaussianBlur stdDeviation="4.2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter
                    id="atlas-glow-soft"
                    x="-40%"
                    y="-40%"
                    width="180%"
                    height="180%"
                  >
                    <feGaussianBlur stdDeviation="2.1" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <radialGradient id="atlas-core-halo" cx="50%" cy="50%" r="50%">
                    <stop
                      offset="0%"
                      stopColor={
                        mode === "sectors"
                          ? isCosmic
                            ? "#38BDF8"
                            : "#2A5C4D"
                          : isCosmic
                            ? "#F59E0B"
                            : "#9A2B22"
                      }
                      stopOpacity={isCosmic ? "0.26" : "0.13"}
                    />
                    <stop offset="100%" stopColor="transparent" stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* 可缩放与平移的宇宙摄像机层 */}
                <g
                  transform={`translate(${CX} ${CY}) scale(${zoom}) translate(${pan.x - CX} ${pan.y - CY})`}
                >
                  {/* Layer 0: 天文经纬参考环与慢旋刻度 */}
                  <g aria-hidden="true">
                    <circle
                      cx={CX}
                      cy={CY}
                      r="225"
                      fill="url(#atlas-core-halo)"
                    />
                    <circle
                      cx={CX}
                      cy={CY}
                      r="62"
                      fill="none"
                      stroke={palette.gridStrong}
                      strokeWidth="1"
                      strokeDasharray="3 4"
                    />
                    <ellipse
                      cx={CX}
                      cy={CY}
                      rx={mode === "sectors" ? 148 : 185}
                      ry={mode === "sectors" ? 127 : 152}
                      fill="none"
                      stroke={palette.gridStrong}
                      strokeWidth="1.1"
                    />
                    {/* 内禁区与外银河参考轨道 */}
                    <ellipse
                      cx={CX}
                      cy={CY}
                      rx="224"
                      ry="190"
                      fill="none"
                      stroke={palette.grid}
                      strokeWidth="0.9"
                      strokeDasharray="3 6"
                    />
                    <ellipse
                      cx={CX}
                      cy={CY}
                      rx="332"
                      ry="252"
                      fill="none"
                      stroke={palette.grid}
                      strokeWidth="0.9"
                      strokeDasharray="4 6"
                    />
                    <ellipse
                      cx={CX}
                      cy={CY}
                      rx="442"
                      ry="312"
                      fill="none"
                      stroke={palette.grid}
                      strokeWidth="1"
                      strokeDasharray="6 5"
                    />
                    <line
                      x1={CX - 460}
                      y1={CY}
                      x2={CX + 460}
                      y2={CY}
                      stroke={palette.grid}
                      strokeWidth="0.7"
                    />
                    <line
                      x1={CX}
                      y1={CY - 332}
                      x2={CX}
                      y2={CY + 332}
                      stroke={palette.grid}
                      strokeWidth="0.7"
                    />

                    <g className="atlas-orbit-slow">
                      {Array.from({ length: 36 }).map((_, i) => {
                        const deg = i * 10;
                        const rad = (deg * Math.PI) / 180;
                        const r1 = 368;
                        const r2 = deg % 30 === 0 ? 380 : 374;
                        return (
                          <line
                            key={deg}
                            x1={(CX + r1 * Math.cos(rad) * 1.18).toFixed(1)}
                            y1={(CY + r1 * Math.sin(rad) * 0.84).toFixed(1)}
                            x2={(CX + r2 * Math.cos(rad) * 1.18).toFixed(1)}
                            y2={(CY + r2 * Math.sin(rad) * 0.84).toFixed(1)}
                            stroke={palette.gridStrong}
                            strokeWidth={deg % 90 === 0 ? "1.5" : "0.8"}
                          />
                        );
                      })}
                    </g>

                    <g className="atlas-orbit-rev">
                      <circle
                        cx={CX}
                        cy={CY}
                        r="44"
                        fill="none"
                        stroke={palette.gridStrong}
                        strokeWidth="1"
                        strokeDasharray="16 8 4 8"
                      />
                    </g>
                    <text
                      x={CX}
                      y={CY - 5}
                      textAnchor="middle"
                      fontFamily="var(--font-mono-stack)"
                      fontSize="9.5"
                      letterSpacing="0.16em"
                      fill={palette.nodeMuted}
                    >
                      {mode === "sectors" ? "GALAXY" : "ZONES"}
                    </text>
                    <text
                      x={CX}
                      y={CY + 10}
                      textAnchor="middle"
                      fontFamily="var(--font-mono-stack)"
                      fontSize="11"
                      fontWeight="700"
                      fill={palette.edgePrimary}
                    >
                      {totalCount}/{members.length}
                    </text>
                  </g>

                  {/* Layer 1: 固定 382 星银河底座（L0 暗尘 / L1 匹配星云微光） */}
                  <g aria-label="全库 382 颗固定坐标恒星背景层">
                    {starfield.map((st, idx) => {
                      // 正在以 L2/L3 具名恒星渲染的成员不在底座层重复绘制
                      if (activeStarIdSet.has(st.id)) return null;
                      const isMatched = frame.matchedIdSet.has(st.id);
                      const isPrewarm = prewarmIdSet.has(st.id);
                      const isPrimaryInZone =
                        focus?.type === "zone" &&
                        frame.primaryZoneMemberSet.has(st.id);
                      const hasFilter = Boolean(focus || hoveredInnerId);

                      const dotFill = isMatched
                        ? activeFilterAccent ??
                          (isCosmic ? st.accentHex : st.archivalHex)
                        : palette.starDust;

                      const dotR = isPrewarm
                        ? 3.8
                        : isMatched
                          ? isPrimaryInZone || st.featured
                            ? 3.4
                            : hasFilter
                              ? 2.65
                              : st.r + 0.55
                          : 1.25;

                      const dotOpacity = isPrewarm
                        ? 0.9
                        : isMatched
                          ? hasFilter
                            ? isPrimaryInZone || st.featured
                              ? isCosmic
                                ? 0.88
                                : 0.78
                              : isCosmic
                                ? 0.56
                                : 0.48
                            : isCosmic
                              ? st.brightness * 0.68
                              : 0.52
                          : isCosmic
                            ? 0.16
                            : 0.24;

                      const twinkleClass =
                        isMatched && !hasFilter && idx % 11 === 0
                          ? "atlas-twinkle-a"
                          : isMatched && hasFilter && idx % 13 === 0
                            ? "atlas-twinkle-b"
                            : "";

                      return (
                        <g
                          key={st.id}
                          data-atlas-node="true"
                          data-atlas-star-id={st.id}
                          className="cursor-pointer"
                          onMouseEnter={() =>
                            setHoverTarget({
                              type: "star",
                              id: st.id,
                              label: st.name,
                              sub: isMatched
                                ? "点击滚动定位该委员"
                                : "未命中当前筛选 · 点击独锁全链",
                            })
                          }
                          onMouseLeave={() => setHoverTarget(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStarClick(st.id, isMatched);
                          }}
                        >
                          {/* 放大透明点击热区，便于点击远处微光星 */}
                          <circle cx={st.x} cy={st.y} r="7.5" fill="transparent" />
                          <circle
                            cx={st.x}
                            cy={st.y}
                            r={dotR}
                            fill={dotFill}
                            opacity={dotOpacity}
                            className={`atlas-star-dot ${twinkleClass}`}
                          />
                        </g>
                      );
                    })}
                  </g>

                  {/* Layer 2: 当前视窗 5–6 颗激活恒星的能量航线 + L1.5 预热引导丝 */}
                  <g aria-hidden="true">
                    {frame.edges.map((edge) => {
                      const pathD = `M ${edge.x1} ${edge.y1} Q ${edge.cx} ${edge.cy} ${edge.x2} ${edge.y2}`;
                      const sourceAccent =
                        innerAccentById[edge.sourceId] ?? palette.edgePrimary;

                      if (edge.tier === "prewarm") {
                        return (
                          <path
                            key={edge.id}
                            d={pathD}
                            fill="none"
                            stroke={sourceAccent}
                            strokeWidth="0.9"
                            strokeDasharray="2 5"
                            opacity={isCosmic ? 0.24 : 0.22}
                            className="atlas-beam-fade"
                          />
                        );
                      }

                      const isL3 = edge.tier === "l3";
                      return (
                        <g key={edge.id}>
                          <path
                            d={pathD}
                            pathLength={edge.isPrimary ? 100 : undefined}
                            fill="none"
                            stroke={
                              edge.isPrimary
                                ? sourceAccent
                                : isCosmic
                                  ? palette.edgeSecondary
                                  : palette.edgeBase
                            }
                            strokeWidth={
                              isL3
                                ? edge.isPrimary
                                  ? 2.6
                                  : 1.7
                                : edge.isPrimary
                                  ? 1.9
                                  : 1.15
                            }
                            strokeDasharray={edge.isPrimary ? undefined : "4 5"}
                            opacity={isL3 ? 0.96 : edge.isPrimary ? 0.85 : 0.56}
                            filter={
                              isL3 && isCosmic
                                ? "url(#atlas-glow-soft)"
                                : undefined
                            }
                            className={
                              edge.isPrimary
                                ? "atlas-beam-draw"
                                : "atlas-beam-fade"
                            }
                          />
                          {isL3 ? (
                            <path
                              d={pathD}
                              fill="none"
                              stroke={palette.flowLine}
                              strokeWidth="1.1"
                              opacity={palette.flowOpacity}
                              className="atlas-edge-flow"
                            />
                          ) : null}
                        </g>
                      );
                    })}
                  </g>

                  {/* Layer 3: 内环核心节点（6 星域 / 15 交战区） */}
                  {innerNodes.map((node) => {
                    const isLocked =
                      focus &&
                      ((focus.type === "sector" && focus.id === node.id) ||
                        (focus.type === "zone" && focus.id === node.id));
                    const isActive =
                      isLocked ||
                      hoveredInnerId === node.id ||
                      frame.litInnerIds.has(node.id);
                    const hasInnerFocus =
                      focus?.type === "sector" ||
                      focus?.type === "zone" ||
                      Boolean(hoveredInnerId);
                    const isDim = hasInnerFocus && !isActive;
                    const nodeAccent = isCosmic
                      ? node.accentHex
                      : node.archivalHex;

                    return (
                      <g
                        key={node.id}
                        data-atlas-node="true"
                        data-atlas-node-type={node.type}
                        data-atlas-node-id={node.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${node.type === "sector" ? "星域" : "交战区"} ${node.label}，关联 ${node.memberCount} 位委员`}
                        className="atlas-node-interactive"
                        opacity={isDim ? 0.28 : 1}
                        onMouseEnter={() =>
                          setHoverTarget({
                            type: node.type,
                            id: node.id,
                            label: `${node.code} ${node.label}`,
                            sub: node.sublabel,
                          })
                        }
                        onMouseLeave={() => setHoverTarget(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleNodeFocus(
                            node.type === "sector"
                              ? { type: "sector", id: node.id }
                              : { type: "zone", id: node.id },
                          );
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleNodeFocus(
                              node.type === "sector"
                                ? { type: "sector", id: node.id }
                                : { type: "zone", id: node.id },
                            );
                          }
                        }}
                      >
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.type === "sector" ? 41 : 25}
                          fill="none"
                          stroke={nodeAccent}
                          strokeWidth="2"
                          className="atlas-focus-ring"
                        />

                        {isLocked || hoveredInnerId === node.id ? (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={node.type === "sector" ? 38 : 22}
                            fill="none"
                            stroke={nodeAccent}
                            strokeWidth="1.6"
                            strokeDasharray="6 4"
                            filter={
                              isCosmic ? "url(#atlas-glow-strong)" : undefined
                            }
                          />
                        ) : null}

                        {node.type === "sector" ? (
                          <>
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r="31"
                              fill={palette.nodeBg}
                              stroke={nodeAccent}
                              strokeWidth={isActive ? 2.5 : 1.6}
                              filter={
                                isActive && isCosmic
                                  ? "url(#atlas-glow-soft)"
                                  : undefined
                              }
                            />
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r="25"
                              fill={nodeAccent}
                              opacity={
                                isActive
                                  ? isCosmic
                                    ? 0.22
                                    : 0.14
                                  : isCosmic
                                    ? 0.1
                                    : 0.08
                              }
                            />
                            <text
                              x={node.x}
                              y={node.y - 2}
                              textAnchor="middle"
                              fontFamily="var(--font-serif-stack)"
                              fontWeight="700"
                              fontSize="12"
                              fill={isActive ? nodeAccent : palette.nodeText}
                            >
                              {node.label}
                            </text>
                            <text
                              x={node.x}
                              y={node.y + 13}
                              textAnchor="middle"
                              fontFamily="var(--font-mono-stack)"
                              fontSize="8.5"
                              fill={palette.nodeMuted}
                            >
                              {node.sublabel}
                            </text>
                          </>
                        ) : (
                          <>
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r="22"
                              fill="transparent"
                            />
                            <polygon
                              points={`${node.x},${node.y - 16} ${node.x + 16},${node.y} ${node.x},${node.y + 16} ${node.x - 16},${node.y}`}
                              fill={palette.nodeBg}
                              stroke={nodeAccent}
                              strokeWidth={isActive ? 2.4 : 1.5}
                              filter={
                                isActive && isCosmic
                                  ? "url(#atlas-glow-soft)"
                                  : undefined
                              }
                            />
                            <circle
                              cx={node.x}
                              cy={node.y}
                              r="4"
                              fill={nodeAccent}
                              opacity={isActive ? 1 : 0.78}
                            />
                            <text
                              x={node.x}
                              y={node.y + 27}
                              textAnchor="middle"
                              fontFamily="var(--font-ui)"
                              fontWeight={isActive ? "700" : "500"}
                              fontSize="10.5"
                              fill={isActive ? nodeAccent : palette.nodeText}
                              stroke={palette.textHalo}
                              strokeWidth="3.5"
                              strokeLinejoin="round"
                              paintOrder="stroke"
                            >
                              {node.label}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}

                  {/* Layer 4a: 滚出视窗的圆桌在席委员持久金色虚环 */}
                  <g aria-hidden="true">
                    {offscreenSeatedStars.map((st) => (
                      <g key={`seat-${st.id}`}>
                        <circle
                          cx={st.x}
                          cy={st.y}
                          r="8"
                          fill="none"
                          stroke={palette.seatedGold}
                          strokeWidth="1.5"
                          strokeDasharray="3 2.5"
                        />
                        <circle
                          cx={st.x}
                          cy={st.y}
                          r="3.6"
                          fill={palette.seatedGold}
                        />
                      </g>
                    ))}
                  </g>

                  {/* Layer 4b: L1.5 预热光环（视窗上下缓冲各 2 颗） */}
                  <g aria-hidden="true">
                    {frame.prewarmStars.map((pw) => (
                      <circle
                        key={`pw-${pw.id}`}
                        cx={pw.x}
                        cy={pw.y}
                        r="6.2"
                        fill="none"
                        stroke={
                          activeFilterAccent ??
                          (isCosmic ? pw.accentHex : pw.archivalHex)
                        }
                        strokeWidth="1"
                        opacity={isCosmic ? 0.55 : 0.42}
                        className="atlas-beam-fade"
                      />
                    ))}
                  </g>

                  {/* Layer 4c: L2 / L3 当前视窗激活具名恒星（固定 5–6 颗，标签防重叠） */}
                  {frame.activeStars.map((st) => {
                    const m = st.member;
                    const isL3 = st.tier === "l3";
                    const markR = isL3 ? 16 : 13.5;
                    const circ = 2 * Math.PI * markR;
                    const arcDeg = Math.max(45, 360 - (m.mark.gap_deg || 95));
                    const dash = (circ * (arcDeg / 360)).toFixed(1);
                    const gap = (circ - Number(dash)).toFixed(1);
                    const rot = (
                      (m.mark.start_deg || 0) + (m.mark.rotate_deg || 0)
                    ).toFixed(1);
                    const accent =
                      activeFilterAccent ??
                      (isCosmic ? st.accentHex : st.archivalHex);
                    const strokeMain = isL3
                      ? accent
                      : st.isSeated
                        ? palette.seatedGold
                        : accent;

                    return (
                      <g
                        key={m.id}
                        data-atlas-node="true"
                        data-atlas-node-type="member"
                        data-atlas-node-id={m.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`激活恒星 ${m.name}，${m.role}`}
                        className="atlas-node-interactive atlas-star-ignite"
                        onMouseEnter={() =>
                          setHoverTarget({
                            type: "member",
                            id: m.id,
                            label: m.name,
                            sub: m.lens.slice(0, 2).join(" · "),
                          })
                        }
                        onMouseLeave={() => setHoverTarget(null)}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStarClick(m.id, true);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleStarClick(m.id, true);
                          }
                        }}
                      >
                        {/* 热区 + 星到标签桥接线 */}
                        <circle
                          cx={st.x}
                          cy={st.y}
                          r={markR + 8}
                          fill="transparent"
                        />
                        <line
                          x1={st.x}
                          y1={st.y}
                          x2={st.lx}
                          y2={st.ly}
                          stroke="transparent"
                          strokeWidth="18"
                          strokeLinecap="round"
                        />
                        <circle
                          cx={st.x}
                          cy={st.y}
                          r={markR + 10}
                          fill="none"
                          stroke={accent}
                          strokeWidth="2"
                          className="atlas-focus-ring"
                        />

                        {/* 圆桌在席金环 */}
                        {st.isSeated ? (
                          <circle
                            cx={st.x}
                            cy={st.y}
                            r={markR + 6}
                            fill="none"
                            stroke={palette.seatedGold}
                            strokeWidth="1.5"
                            strokeDasharray="3 3"
                          />
                        ) : null}

                        {/* L3 旋转靶标准星 */}
                        {isL3 ? (
                          <g className="atlas-reticle-spin">
                            <circle
                              cx={st.x}
                              cy={st.y}
                              r={markR + 9.5}
                              fill="none"
                              stroke={accent}
                              strokeWidth="1.4"
                              strokeDasharray="6 4 2 4"
                              opacity="0.9"
                              filter={
                                isCosmic ? "url(#atlas-glow-strong)" : undefined
                              }
                            />
                          </g>
                        ) : null}

                        <circle
                          cx={st.x}
                          cy={st.y}
                          r={markR + 1.5}
                          fill={palette.nodeBg}
                          opacity="0.96"
                        />
                        <circle
                          cx={st.x}
                          cy={st.y}
                          r={markR}
                          fill="none"
                          stroke={strokeMain}
                          strokeWidth={isL3 ? 2.4 : 1.9}
                          strokeDasharray={`${dash} ${gap}`}
                          strokeLinecap="round"
                          transform={`rotate(${rot} ${st.x} ${st.y})`}
                          filter={
                            isCosmic ? "url(#atlas-glow-soft)" : undefined
                          }
                        />
                        <text
                          x={st.x}
                          y={st.y + 4}
                          textAnchor="middle"
                          fontFamily="var(--font-serif-stack)"
                          fontWeight="700"
                          fontSize={m.mark.glyph.length > 1 ? "9.5" : "11.5"}
                          fill={isL3 ? accent : palette.nodeText}
                        >
                          {m.mark.glyph}
                        </text>
                        <text
                          x={st.lx}
                          y={Math.round((st.ly + 3.5) * 10) / 10}
                          textAnchor={st.anchor}
                          fontFamily="var(--font-ui)"
                          fontWeight={isL3 || st.isSeated ? "700" : "600"}
                          fontSize={isL3 ? "12" : "11"}
                          fill={
                            isL3
                              ? accent
                              : st.isSeated
                                ? palette.seatedGold
                                : palette.nodeText
                          }
                          stroke={palette.textHalo}
                          strokeWidth="3.6"
                          strokeLinejoin="round"
                          paintOrder="stroke"
                        >
                          {st.label}
                        </text>
                      </g>
                    );
                  })}
                </g>
              </svg>

              {/* 底部遥测条（移动端 compact 下隐藏以省出更多卡片阅读视野） */}
              <div
                className={`${
                  mobileRadarMode === "compact" ? "hidden lg:flex" : "flex"
                } flex-wrap items-center justify-between gap-2 border-t px-3.5 py-2 font-mono text-[11px] ${
                  isCosmic
                    ? "border-slate-700/60 bg-slate-950/85 text-sky-200/90"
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

          {/* 桌面端 Quick Lock 紧跟星图下方 */}
          <div className="hidden lg:block">{quickLockBar}</div>
        </div>

        {/* 移动端 Quick Lock 独立在吸顶容器外，随页面自然滚走 */}
        <div className="mt-3 lg:hidden">{quickLockBar}</div>

        {/* 右侧：无分页全量虚拟滚动简报舱（一屏紧凑呈现 5–6 张） */}
        <aside
          aria-label="星图档案简报舱"
          className={`mt-3 flex flex-col rounded-[4px] border border-border bg-surface lg:col-span-5 lg:mt-0 ${
            immersive ? "lg:h-[796px]" : "lg:h-[756px]"
          }`}
        >
          <div className="border-b border-border px-3.5 py-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono-num text-[10.5px] tracking-[0.1em] text-accent">
                  {briefingMeta.kicker}
                </p>
                <h3 className="font-serif-display mt-0.5 truncate text-base font-bold text-text">
                  {briefingMeta.title}
                </h3>
              </div>
              {focus ? (
                <button
                  type="button"
                  onClick={() => toggleNodeFocus(null)}
                  className="shrink-0 text-[11px] text-accent underline underline-offset-4"
                >
                  全部
                </button>
              ) : null}
            </div>
            <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-text-2">
              {briefingMeta.desc}
            </p>

            {/* 星域子标签下钻胶囊 */}
            {briefingMeta.sector ? (
              <div className="mt-2 flex flex-wrap gap-1 border-t border-border/80 pt-2">
                <button
                  type="button"
                  aria-pressed={focus?.type === "sector" && !focus.tagId}
                  onClick={() =>
                    setFocus({
                      type: "sector",
                      id: briefingMeta.sector!.id,
                    })
                  }
                  className={`rounded-[2px] border px-1.5 py-0.5 text-[10.5px] ${
                    focus?.type === "sector" && !focus.tagId
                      ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                      : "border-border bg-bg text-text-2 hover:border-control"
                  }`}
                >
                  全部
                </button>
                {briefingMeta.sector.tagIds.map((tid) => {
                  const t = tagById[tid];
                  if (!t) return null;
                  const active =
                    focus?.type === "sector" && focus.tagId === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setFocus({
                          type: "sector",
                          id: briefingMeta.sector!.id,
                          tagId: active ? undefined : tid,
                        })
                      }
                      className={`rounded-[2px] border px-1.5 py-0.5 text-[10.5px] ${
                        active
                          ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                          : "border-border bg-bg text-text-2 hover:border-control"
                      }`}
                    >
                      #{t.name} ({t.author_count})
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* 交战区专属主攻/侧翼筛选与行动按钮 */}
            {briefingMeta.zone ? (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-2">
                <div className="inline-flex rounded-[2px] border border-border bg-bg p-0.5 text-[10.5px]">
                  {(
                    [
                      ["all", `全部 ${briefingMeta.zone.allMemberIds.length}`],
                      [
                        "primary",
                        `主攻 ${briefingMeta.zone.primaryMemberIds.length}`,
                      ],
                      [
                        "secondary",
                        `侧翼 ${briefingMeta.zone.secondaryMemberIds.length}`,
                      ],
                    ] as const
                  ).map(([role, label]) => (
                    <button
                      key={role}
                      type="button"
                      aria-pressed={zoneRoleFilter === role}
                      onClick={() => setZoneRoleFilter(role)}
                      className={`rounded-[2px] px-2 py-0.5 ${
                        zoneRoleFilter === role
                          ? "bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                          : "text-text-3 hover:text-text"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleLaunchZoneDebate}
                    className="btn-primary min-h-7 px-2.5 py-0.5 text-[11px]"
                  >
                    发起圆桌 →
                  </button>
                  <Link
                    href={`/dilemmas/${briefingMeta.zone.id}/`}
                    className="text-[11px] text-text-2 underline underline-offset-4 hover:text-accent"
                  >
                    专题馆
                  </Link>
                </div>
              </div>
            ) : null}

            {/* 移动端排序切换 + 扫描实时遥测 */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-text-3">
              <span className="font-mono-num">
                星窗 <strong className="text-text">{scanRangeLabel}</strong> · 连续滚览
              </span>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-[2px] border border-border bg-bg p-0.5 text-[10px] sm:hidden">
                  {(
                    [
                      ["relevance", "综合"],
                      ["latest", "最新"],
                      ["articles", "篇数"],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={sortMode === k}
                      onClick={() => setSortMode(k)}
                      className={`rounded-[2px] px-1.5 py-0.5 ${
                        sortMode === k
                          ? "bg-surface-2 font-medium text-text"
                          : "text-text-3"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {activeWindowForStars.visibleStart > 0 ? (
                  <button
                    type="button"
                    onClick={scrollListToTop}
                    className="text-accent hover:underline"
                  >
                    ↑ 回顶
                  </button>
                ) : null}
              </div>
            </div>

            {/* 2px 扫描进度指示条 */}
            <div
              aria-hidden="true"
              className="mt-1.5 h-[2px] w-full overflow-hidden rounded-full bg-surface-2"
            >
              <div
                className="h-full bg-accent transition-[width] duration-150"
                style={{ width: `${progressPct.toFixed(1)}%` }}
              />
            </div>
          </div>

          {/* 无分页全量虚拟滚动列表 */}
          <div
            ref={listScrollRef}
            onScroll={() => {
              if (isDesktop) scheduleMeasure();
            }}
            className="lg:flex-1 lg:overflow-y-auto lg:overscroll-contain"
          >
            {totalCount === 0 ? (
              <div className="p-8 text-center text-xs text-text-3">
                当前筛选条件下暂无匹配委员。
              </div>
            ) : (
              <div
                ref={listWrapperRef}
                className="relative w-full"
                style={{ height: `${totalListHeight}px` }}
              >
                <div
                  className="absolute left-0 right-0 top-0"
                  style={{ transform: `translateY(${offsetY}px)` }}
                >
                  {virtualSlice.map((m, i) => {
                    const realIndex = safeRenderStart + i;
                    const isActiveStar = activeStarIdSet.has(m.id);
                    const isL3 = frame.spotlightId === m.id;
                    const isPinned = pinnedSpotlightId === m.id;
                    const isPrimaryInZone =
                      briefingMeta.zone &&
                      m.primary_dilemmas.includes(briefingMeta.zone.id);
                    const sigDate = m.sig_title
                      ? formatArticleDate(m.sig_date, m.sig_status)
                      : null;

                    return (
                      <article
                        key={m.id}
                        data-member-id={m.id}
                        data-list-index={realIndex}
                        onMouseEnter={() => setHoveredCardId(m.id)}
                        onMouseLeave={() =>
                          setHoveredCardId((cur) => (cur === m.id ? null : cur))
                        }
                        style={{ height: `${itemHeight}px` }}
                        className={`flex flex-col justify-between overflow-hidden border-b border-border/80 px-3.5 py-2 text-xs transition-colors ${
                          isL3 || isPinned
                            ? "bg-[var(--accent-soft)]/70 shadow-[inset_3px_0_0_var(--accent)]"
                            : isActiveStar
                              ? "bg-surface shadow-[inset_2px_0_0_color-mix(in_oklab,var(--accent)_45%,transparent)]"
                              : "bg-surface"
                        }`}
                      >
                        {/* Row 1: 印章 + 序号 + 姓名 + 徽章 + 简介 + 紧凑入席 */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <Mark
                              mark={m.mark}
                              avatar={m.avatar}
                              name={m.name}
                              saved={seatedSet.has(m.id)}
                              variant="square"
                              size={30}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono-num shrink-0 text-[10px] text-text-3">
                                  #{String(realIndex + 1).padStart(3, "0")}
                                </span>
                                <PreviewTrigger
                                  target={{ kind: "author", id: m.id }}
                                  className="font-serif-display truncate text-[13.5px] font-bold text-text"
                                >
                                  {m.name}
                                </PreviewTrigger>
                                {isPrimaryInZone ? (
                                  <span className="shrink-0 rounded-[2px] bg-[var(--accent-soft)] px-1 py-0.2 text-[9.5px] font-medium text-accent-soft-text">
                                    主攻
                                  </span>
                                ) : null}
                              </div>
                              <p className="truncate text-[11px] leading-tight text-text-3">
                                {m.role}
                              </p>
                            </div>
                          </div>

                          <RoundtableSeatButton
                            authorId={m.id}
                            authorName={m.name}
                            compact
                            dense
                          />
                        </div>

                        {/* Row 2: 2 个透镜标签 + 一句话咨询时机 */}
                        <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
                          {m.lens.slice(0, 2).map((l) => (
                            <span
                              key={l}
                              className="shrink-0 rounded-[2px] bg-surface-2 px-1.5 py-0.5 text-[10px] leading-none text-text-2"
                            >
                              {l}
                            </span>
                          ))}
                          <span className="truncate text-[11px] text-text-2">
                            {m.when_to_consult}
                          </span>
                        </div>

                        {/* Row 3: 代表作单行递归预览 + 原文 + 棱镜 + 人物志 */}
                        <div className="flex min-w-0 items-center justify-between gap-2 text-[10.5px]">
                          {m.sig_id && m.sig_title ? (
                            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">
                              <PreviewTrigger
                                target={{ kind: "article", id: m.sig_id }}
                                className="truncate font-medium text-text"
                              >
                                《{m.sig_title}》
                              </PreviewTrigger>
                              <span className="font-mono-num hidden shrink-0 text-[10px] text-text-3 sm:inline">
                                {sigDate?.text} · {readingMinutes(m.sig_minutes)}
                              </span>
                              {m.sig_url ? (
                                <a
                                  href={m.sig_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex shrink-0 items-center gap-0.5 text-text-3 no-underline hover:text-accent"
                                >
                                  <span>原文</span>
                                  <IconExternal size={11} />
                                </a>
                              ) : null}
                            </div>
                          ) : (
                            <span className="text-text-3">暂无代表作摘录</span>
                          )}

                          <div className="flex shrink-0 items-center gap-2">
                            <Link
                              href={`/members/${m.id}/`}
                              className="inline-flex items-center gap-0.5 font-medium text-text-2 no-underline hover:text-accent"
                            >
                              <span>人物志({m.article_count})</span>
                              <IconArrowRight size={11} />
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
