"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { IconPause, IconPlay, IconShuffle } from "@/components/Icons";
import {
  LandingMemberDialog,
  type LandingMemberSpotlight,
} from "@/components/home/LandingMemberDialog";
import { resolveAvatarWebp } from "@/lib/avatar-sources";
import {
  computeDriftItemFrame,
  resolveDriftNodePresentation,
  type HomeShowcaseData,
  type ShowcaseMemberChip,
} from "@/lib/home-showcase";

type Props = {
  driftMembers: ShowcaseMemberChip[];
  stats: HomeShowcaseData["stats"];
};

const CELESTIAL_ASSETS = [
  { name: "planet", src: "/sky/planet.webp", ratio: 262 / 560, tone: "solid" },
  { name: "moon", src: "/sky/moon.webp", ratio: 559 / 560, tone: "solid" },
  { name: "comet", src: "/sky/comet.webp", ratio: 560 / 542, tone: "ink" },
  { name: "armillary", src: "/sky/armillary.webp", ratio: 560 / 402, tone: "solid" },
  { name: "galaxy", src: "/sky/galaxy.webp", ratio: 346 / 560, tone: "ink" },
] as const;

const FRAME_TILE_CLASSES: ReadonlyArray<string | null> = [
  "hero-frame-rose",
  "hero-frame-sage",
  "hero-frame-sand",
  null,
  null,
  null,
  null,
];

type DriftNode =
  | {
      key: string;
      kind: "celestial";
      src: string;
      ratio: number;
      tone: "solid" | "ink";
      size: number;
      angle: number;
      t: number;
      speed: number;
    }
  | {
      key: string;
      kind: "member";
      member: ShowcaseMemberChip;
      size: number;
      tileClass: string | null;
      angle: number;
      t: number;
      speed: number;
    };

function createRng(seed: number) {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function buildDriftNodes(
  members: ShowcaseMemberChip[],
  seed: number,
): DriftNode[] {
  const rand = createRng(seed);
  const shuffled = [...members]
    .map((m) => ({ m, k: rand() }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.m);

  const nodes: DriftNode[] = [];
  let skyIdx = 0;
  let mIdx = 0;
  const totalSlots = Math.min(42, shuffled.length + 8);

  for (let i = 0; i < totalSlots; i++) {
    const angle = (i / totalSlots) * Math.PI * 2 + (rand() - 0.5) * 0.42;
    const t = (i / totalSlots + rand() * 0.45) % 1;
    const speed = 0.022 + rand() * 0.015;

    if (i % 5 === 2 && skyIdx < 8) {
      const sky = CELESTIAL_ASSETS[skyIdx % CELESTIAL_ASSETS.length];
      skyIdx += 1;
      nodes.push({
        key: `sky-${seed}-${sky.name}-${i}`,
        kind: "celestial",
        src: sky.src,
        ratio: sky.ratio,
        tone: sky.tone,
        size: 74 + rand() * 52,
        angle,
        t,
        speed,
      });
    } else if (mIdx < shuffled.length) {
      const member = shuffled[mIdx++];
      nodes.push({
        key: `mem-${seed}-${member.id}`,
        kind: "member",
        member,
        size: 48 + rand() * 44,
        tileClass:
          FRAME_TILE_CLASSES[Math.floor(rand() * FRAME_TILE_CLASSES.length)],
        angle,
        t,
        speed,
      });
    }
  }
  return nodes;
}

export function LandingHeroDrift({ driftMembers, stats }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const hoverPauseRef = useRef(false);
  const userPausedRef = useRef(false);
  const syncLoopRef = useRef<(() => void) | null>(null);
  const relayoutRef = useRef<(() => void) | null>(null);

  const [seed, setSeed] = useState(17);
  const [clientReady, setClientReady] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [spotlight, setSpotlight] = useState<LandingMemberSpotlight | null>(
    null,
  );

  // 客户端首次挂载后在首次绘制前初始化组合（减少动效模式保持静定零跳变），保持 SSR hydration 完全一致
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setPrefersReducedMotion(mq.matches);
    syncMotion();
    mq.addEventListener("change", syncMotion);
    const nextSeed = mq.matches
      ? 17
      : Math.floor(Math.random() * 90000) + 1000;
    const id = window.requestAnimationFrame(() => {
      setSeed(nextSeed);
      setClientReady(true);
    });
    return () => {
      window.cancelAnimationFrame(id);
      mq.removeEventListener("change", syncMotion);
    };
  }, []);

  useEffect(() => {
    userPausedRef.current = userPaused;
    syncLoopRef.current?.();
  }, [userPaused]);

  const nodes = useMemo(
    () => buildDriftNodes(driftMembers, seed),
    [driftMembers, seed],
  );

  useEffect(() => {
    if (!clientReady) return;
    const stage = stageRef.current;
    if (!stage) return;

    const reducedMotion =
      prefersReducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let relayoutRafId = 0;
    let lastTs = performance.now();
    let inView = true;

    const applyLayout = (dt: number, allowAdvance: boolean) => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (w <= 0 || h <= 0) return;

      const shouldAdvance =
        allowAdvance &&
        !reducedMotion &&
        !hoverPauseRef.current &&
        !userPausedRef.current;

      nodes.forEach((node, idx) => {
        if (shouldAdvance) {
          node.t = (node.t + dt * node.speed) % 1;
        }
        const heightRatio = node.kind === "celestial" ? node.ratio : 1.25;
        const frame = computeDriftItemFrame({
          kind: node.kind,
          size: node.size,
          heightRatio,
          angle: node.angle,
          t: node.t,
          stageWidth: w,
          stageHeight: h,
        });

        const el = itemRefs.current[idx];
        if (!el) return;

        const btn = el.firstElementChild as HTMLElement | null;
        const isFocused =
          node.kind === "member" && Boolean(btn) && document.activeElement === btn;
        const pres = resolveDriftNodePresentation({
          kind: node.kind,
          frame,
          isFocused,
          size: node.size,
          heightRatio,
          stageWidth: w,
          stageHeight: h,
        });

        el.style.transform = `translate3d(${pres.translateX.toFixed(1)}px, ${pres.translateY.toFixed(1)}px, 0) scale(${pres.scale.toFixed(3)})`;
        el.style.opacity = pres.opacity.toFixed(3);
        el.style.zIndex = String(pres.zIndex);

        const nextVis = pres.visible ? "visible" : "hidden";
        if (el.style.visibility !== nextVis) el.style.visibility = nextVis;

        if (btn && node.kind === "member") {
          const nextPointer = pres.canInteract ? "auto" : "none";
          if (btn.style.pointerEvents !== nextPointer) {
            btn.style.pointerEvents = nextPointer;
          }
          if (btn.tabIndex !== pres.tabIndex) btn.tabIndex = pres.tabIndex;
          if (!pres.ariaHidden) {
            if (btn.hasAttribute("aria-hidden")) {
              btn.removeAttribute("aria-hidden");
            }
          } else if (btn.getAttribute("aria-hidden") !== "true") {
            btn.setAttribute("aria-hidden", "true");
          }
        }
      });
    };

    const scheduleStaticRelayout = () => {
      if (relayoutRafId !== 0) return;
      relayoutRafId = window.requestAnimationFrame(() => {
        relayoutRafId = 0;
        applyLayout(0, false);
      });
    };

    const shouldRunLoop = () =>
      !reducedMotion &&
      inView &&
      !hoverPauseRef.current &&
      !userPausedRef.current;

    const renderFrame = (ts: number) => {
      rafId = 0;
      if (!shouldRunLoop()) return;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      applyLayout(dt, true);
      if (shouldRunLoop()) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    const syncLoop = () => {
      if (shouldRunLoop()) {
        if (rafId === 0) {
          lastTs = performance.now();
          rafId = window.requestAnimationFrame(renderFrame);
        }
      } else if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    syncLoopRef.current = syncLoop;
    relayoutRef.current = scheduleStaticRelayout;

    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((e) => e.isIntersecting);
              if (inView && !shouldRunLoop()) {
                scheduleStaticRelayout();
              }
              syncLoop();
            },
            { threshold: 0.02 },
          )
        : null;
    io?.observe(stage);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (!shouldRunLoop()) {
              scheduleStaticRelayout();
            }
          })
        : null;
    ro?.observe(stage);

    const onWindowResize = () => {
      if (!shouldRunLoop()) {
        scheduleStaticRelayout();
      }
    };
    window.addEventListener("resize", onWindowResize, { passive: true });

    // 首帧定位后按需启动动效循环（暂停/离屏/减少动效下零多余 rAF 与零 DOM 写入）
    scheduleStaticRelayout();
    syncLoop();

    return () => {
      syncLoopRef.current = null;
      relayoutRef.current = null;
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      if (relayoutRafId !== 0) window.cancelAnimationFrame(relayoutRafId);
      io?.disconnect();
      ro?.disconnect();
      window.removeEventListener("resize", onWindowResize);
    };
  }, [nodes, prefersReducedMotion, clientReady]);

  const pickRandomMember = useCallback(
    (excludeId?: string) => {
      if (!driftMembers.length) return;
      const pool =
        excludeId && driftMembers.length > 1
          ? driftMembers.filter((m) => m.id !== excludeId)
          : driftMembers;
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      if (chosen) setSpotlight(chosen);
    },
    [driftMembers],
  );

  return (
    <>
      <section className="hero-celestial-stage">
        {/* 中央宣言与行动区（DOM 首位，确保键盘 Tab 先抵达主行动与暂停控制） */}
        <div className="hero-copy-veil pointer-events-none relative z-[120] mx-auto max-w-3xl px-6 text-center">
          <h1 className="hero-title text-text">
            在思想<span className="whitespace-nowrap">星海中</span>校准坐标，
            <br />
            召集你的 7 席<span className="whitespace-nowrap">人生董事会</span>
          </h1>
          <p className="prose-copy mx-auto mt-6 max-w-[36em] text-[0.95rem] text-text-2 sm:text-[1.02rem]">
            精选跨越时代与 AI 浪潮的深度长文，在思想星图中厘清坐标，邀约不同领域的智者围坐圆桌，陪你独立思辨。
          </p>
          <div className="pointer-events-auto mt-9 flex flex-wrap items-center justify-center gap-4">
            <a href="#roundtable" className="btn-primary">
              进入圆桌预演
            </a>
            <button
              type="button"
              onClick={() => pickRandomMember()}
              className="btn-ghost !bg-bg/85 backdrop-blur-[2px]"
            >
              随手摘一颗星
            </button>
          </div>
        </div>

        {/* 底部克制动效控制条（WCAG 2.2.2 暂停机制 + 换一批星海，避开底部圆桌托盘） */}
        <div className="pointer-events-auto absolute bottom-16 right-4 z-[125] flex items-center gap-2 sm:bottom-16 sm:right-6">
          <button
            type="button"
            onClick={() =>
              setSeed((s) => ((s * 37 + 1013) % 90000) + 100)
            }
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-bg/85 px-3 text-xs text-text-2 backdrop-blur-sm transition-colors hover:border-control hover:text-text"
            title="随机切换漂浮的委员与天体组合"
          >
            <IconShuffle size={12} />
            <span>换一批</span>
          </button>
          {!prefersReducedMotion ? (
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              aria-label={userPaused ? "继续星海漂浮动画" : "暂停星海漂浮动画"}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-bg/85 px-3 text-xs text-text-2 backdrop-blur-sm transition-colors hover:border-control hover:text-text"
            >
              {userPaused ? <IconPlay size={11} /> : <IconPause size={11} />}
              <span>{userPaused ? "继续" : "暂停"}</span>
            </button>
          ) : null}
        </div>

        {/* 随机漂浮委员肖像与复古天体背景星海（仅清晰可见节点进入 Tab 序） */}
        <div
          ref={stageRef}
          role="group"
          className="hero-drift-layer"
          aria-label="漂浮的思想者肖像与古典天体"
        >
          {nodes.map((node, idx) => {
            const heightPx = Math.round(
              node.size * (node.kind === "celestial" ? node.ratio : 1.25),
            );
            const widthPx = Math.round(node.size);
            if (node.kind === "celestial") {
              return (
                <div
                  key={node.key}
                  ref={(el) => {
                    itemRefs.current[idx] = el;
                  }}
                  className="hero-drift-item"
                  style={{ width: widthPx, height: heightPx }}
                  aria-hidden="true"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={node.src}
                    alt=""
                    draggable={false}
                    data-celestial-tone={node.tone}
                    className="hero-celestial-img"
                  />
                </div>
              );
            }

            const webp = resolveAvatarWebp(node.member.avatar);
            const isHovered = hoveredId === node.member.id;
            return (
              <div
                key={node.key}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                className="hero-drift-item"
                style={{ width: widthPx, height: heightPx }}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  className={`hero-specimen ${node.tileClass ? `is-framed ${node.tileClass}` : ""}`}
                  aria-label={`查看委员 ${node.member.name}`}
                  onPointerEnter={() => {
                    hoverPauseRef.current = true;
                    syncLoopRef.current?.();
                    setHoveredId(node.member.id);
                  }}
                  onPointerLeave={() => {
                    hoverPauseRef.current = false;
                    syncLoopRef.current?.();
                    setHoveredId(null);
                  }}
                  onFocus={() => {
                    hoverPauseRef.current = true;
                    syncLoopRef.current?.();
                    setHoveredId(node.member.id);
                  }}
                  onBlur={() => {
                    hoverPauseRef.current = false;
                    setHoveredId(null);
                    relayoutRef.current?.();
                    syncLoopRef.current?.();
                  }}
                  onClick={() => setSpotlight(node.member)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={webp?.src128 ?? node.member.avatar ?? ""}
                    alt=""
                    draggable={false}
                    decoding="async"
                  />
                  {isHovered ? (
                    <span className="hero-specimen-caption">
                      {node.member.name}
                    </span>
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 典藏数字带 */}
      <section
        aria-label="典藏统计"
        className="reveal-on-scroll mx-auto grid max-w-[1080px] grid-cols-3 gap-4 border-b border-border px-5 py-14 sm:py-20"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <b className="font-serif-display text-3xl font-normal tracking-tight text-text sm:text-5xl">
            {stats.authorCount}
          </b>
          <span className="text-xs text-text-2 sm:text-sm">
            位跨领域思想者
          </span>
        </div>
        <div className="flex flex-col items-center gap-2 text-center">
          <b className="font-serif-display text-3xl font-normal tracking-tight text-text sm:text-5xl">
            {stats.articleCount}
          </b>
          <span className="text-xs text-text-2 sm:text-sm">
            篇经得起时间检验的长文
          </span>
        </div>
        <div className="flex flex-col items-center gap-2 text-center">
          <b className="font-serif-display text-3xl font-normal tracking-tight text-text sm:text-5xl">
            {stats.dilemmaCount}
          </b>
          <span className="text-xs text-text-2 sm:text-sm">
            座交战区专题馆
          </span>
        </div>
      </section>

      <LandingMemberDialog
        member={spotlight}
        onClose={() => setSpotlight(null)}
        onAnother={() => pickRandomMember(spotlight?.id)}
      />
    </>
  );
}
