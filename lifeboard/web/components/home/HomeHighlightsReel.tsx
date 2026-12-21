"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconPause,
  IconPlay,
  IconSpark,
} from "@/components/Icons";
import { Mark } from "@/components/Mark";
import type { HomeShowcaseData, ShowcaseMemberChip } from "@/lib/home-showcase";

type Props = {
  stats: HomeShowcaseData["stats"];
  portraitSamples: ShowcaseMemberChip[];
};

const SLIDE_META = [
  { id: "archive", label: "思想档案与肖像" },
  { id: "atlas", label: "固定银河星图" },
  { id: "roundtable", label: "7 席动态圆桌" },
  { id: "workflow", label: "递归预览与 Skill" },
] as const;

const AUTO_ADVANCE_MS = 6000;

export function HomeHighlightsReel({ stats, portraitSamples }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const pendingTargetRef = useRef<number | null>(null);
  const lastSettledRef = useRef<number>(0);

  const [activeIdx, setActiveIdx] = useState(0);
  const [statusText, setStatusText] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [inView, setInView] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [progressKey, setProgressKey] = useState(0);

  // 初始化时尊重系统减少动态效果偏好
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReduced) {
      const id = window.requestAnimationFrame(() => setIsPlaying(true));
      return () => window.cancelAnimationFrame(id);
    }
  }, []);

  // 仅当轮播进入视口时推进自动播放计时器
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const findNearestIndex = useCallback((): number => {
    const track = trackRef.current;
    if (!track) return 0;
    const slides = Array.from(track.children) as HTMLElement[];
    if (!slides.length) return 0;
    const center = track.scrollLeft + track.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < slides.length; i++) {
      const slideCenter = slides[i].offsetLeft + slides[i].offsetWidth / 2;
      const dist = Math.abs(slideCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  }, []);

  const scrollToSlide = useCallback(
    (targetIdx: number, announce = true) => {
      const track = trackRef.current;
      if (!track) return;
      const slides = Array.from(track.children) as HTMLElement[];
      const count = slides.length;
      if (!count) return;
      const normalized = ((targetIdx % count) + count) % count;
      const slide = slides[normalized];
      if (!slide) return;

      const rawLeft =
        slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
      const maxLeft = Math.max(0, track.scrollWidth - track.clientWidth);
      const targetLeft = Math.max(0, Math.min(maxLeft, rawLeft));

      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      pendingTargetRef.current = normalized;
      setActiveIdx(normalized);
      setProgressKey((k) => k + 1);
      if (announce) {
        lastSettledRef.current = normalized;
        setStatusText(
          `第 ${normalized + 1} 项，共 ${count} 项：${SLIDE_META[normalized]?.label ?? ""}`,
        );
      }
      track.scrollTo({
        left: targetLeft,
        behavior: reduced ? "auto" : "smooth",
      });
    },
    [],
  );

  // 同步原生横滑时的当前圆点，并在滚动停止后播报无障碍状态
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const handleSettled = () => {
      const nearest = findNearestIndex();
      pendingTargetRef.current = null;
      setActiveIdx((prev) => {
        if (prev !== nearest) setProgressKey((k) => k + 1);
        return nearest;
      });
      if (nearest !== lastSettledRef.current) {
        lastSettledRef.current = nearest;
        setStatusText(
          `第 ${nearest + 1} 项，共 ${SLIDE_META.length} 项：${SLIDE_META[nearest]?.label ?? ""}`,
        );
      }
    };

    const onScroll = () => {
      if (pendingTargetRef.current === null && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          const nearest = findNearestIndex();
          setActiveIdx((prev) => (prev === nearest ? prev : nearest));
        });
      }
      if (!("onscrollend" in track)) {
        if (settleTimerRef.current !== null) {
          window.clearTimeout(settleTimerRef.current);
        }
        settleTimerRef.current = window.setTimeout(() => {
          settleTimerRef.current = null;
          handleSettled();
        }, 140);
      }
    };

    track.addEventListener("scroll", onScroll, { passive: true });
    if ("onscrollend" in track) {
      track.addEventListener("scrollend", handleSettled);
    }
    return () => {
      track.removeEventListener("scroll", onScroll);
      if ("onscrollend" in track) {
        track.removeEventListener("scrollend", handleSettled);
      }
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, [findNearestIndex]);

  const effectivelyPaused = !isPlaying || !inView || isHovered || hasFocus;

  useEffect(() => {
    if (effectivelyPaused) return;
    const timer = window.setTimeout(() => {
      scrollToSlide(activeIdx + 1, false);
    }, AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [activeIdx, effectivelyPaused, progressKey, scrollToSlide]);

  function handleManualJump(nextIdx: number) {
    setIsPlaying(false);
    scrollToSlide(nextIdx, true);
  }

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="核心能力亮点"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setHasFocus(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setHasFocus(false);
        }
      }}
      className="reveal-on-scroll border-b border-border bg-surface-2/45 py-14 sm:py-18"
    >
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
              HIGHLIGHTS · 核心阅读与思考体验
            </p>
            <h2 className="font-serif-display mt-1.5 text-2xl font-bold tracking-tight text-text sm:text-4xl">
              不止于收藏与检索，与跨越时代的思想同行。
            </h2>
          </div>
          <p className="font-mono-num text-xs text-text-3">
            横滑或点击下方胶囊切换 · {activeIdx + 1} / {SLIDE_META.length}
          </p>
        </div>
      </div>

      {/* 横滑大画幅轨道（非对称露边暗示还能继续横滑） */}
      <div className="mx-auto mt-8 max-w-[1400px] px-4 sm:px-6">
        <div
          ref={trackRef}
          tabIndex={0}
          role="group"
          aria-label="亮点故事卡片轨道"
          className="home-reel-track rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        >
          {/* Card 1: 档案与银盐水墨肖像 */}
          <article
            role="group"
            aria-roledescription="slide"
            aria-label="第 1 项，共 4 项"
            className="grid shrink-0 basis-[92%] snap-center gap-6 overflow-hidden rounded-[8px] border border-border bg-surface p-6 sm:basis-[86%] sm:p-9 lg:basis-[80%] lg:max-w-[920px] lg:grid-cols-12 lg:items-center"
          >
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
                01 / ARCHIVE & PORTRAITS
              </p>
              <h3 className="font-serif-display text-2xl font-bold leading-tight text-text sm:text-3xl">
                {stats.authorCount} 位跨领域思想者，
                <br />
                {stats.articleCount} 篇经得起时间检验的长文。
              </h3>
              <p className="text-sm leading-relaxed text-text-2">
                横跨哲学、科学、产品实践与 AI 前沿，按受控标签与发表脉络悉心编目，辅以统一银盐水墨肖像与人物档案，致敬值得反复重读的真知。
              </p>
              <Link
                href="/members/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-accent no-underline hover:underline underline-offset-4"
              >
                <span>走近全部委员档案</span>
                <IconArrowRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-2.5 lg:col-span-7">
              {portraitSamples.slice(0, 8).map((m, idx) => (
                <div
                  key={m.id}
                  className={idx % 2 === 1 ? "translate-y-2 sm:translate-y-3" : ""}
                >
                  <Mark
                    mark={m.mark}
                    avatar={m.avatar}
                    name={m.name}
                    variant="plate"
                    sizes="110px"
                    className="rounded-[4px]"
                  />
                </div>
              ))}
            </div>
          </article>

          {/* Card 2: 思想星图 */}
          <article
            role="group"
            aria-roledescription="slide"
            aria-label="第 2 项，共 4 项"
            className="grid shrink-0 basis-[92%] snap-center gap-6 overflow-hidden rounded-[8px] border border-slate-700/60 bg-[#090d18] p-6 text-slate-100 sm:basis-[86%] sm:p-9 lg:basis-[80%] lg:max-w-[920px] lg:grid-cols-12 lg:items-center"
          >
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono-num text-xs tracking-[0.14em] text-sky-300">
                02 / STAR ATLAS
              </p>
              <h3 className="font-serif-display text-2xl font-bold leading-tight text-slate-50 sm:text-3xl">
                思想星图：
                <br />
                在纷繁视角中校准坐标。
              </h3>
              <p className="text-sm leading-relaxed text-slate-300">
                按 6 大知识星域与 {stats.dilemmaCount} 项现实议题绘制星图坐标。随阅读滚动实时照亮相关学者的脉络与交汇，在多元视角中看清方向。
              </p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="#star-atlas"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-300 no-underline hover:underline underline-offset-4"
                >
                  <span>下滑进入深空星图</span>
                  <IconArrowRight size={14} />
                </a>
                <Link
                  href="/atlas/"
                  className="inline-flex items-center gap-1 text-sm text-slate-300 no-underline hover:text-white"
                >
                  <span>全屏打开 ↗</span>
                </Link>
              </div>
            </div>
            <div className="flex items-center justify-center lg:col-span-7">
              <svg
                viewBox="0 0 380 260"
                className="w-full max-w-[380px]"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="hl-core" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="190" cy="130" r="118" fill="url(#hl-core)" />
                <ellipse cx="190" cy="130" rx="76" ry="58" fill="none" stroke="rgba(148,163,184,0.28)" strokeWidth="1" />
                <ellipse cx="190" cy="130" rx="128" ry="88" fill="none" stroke="rgba(148,163,184,0.2)" strokeDasharray="4 6" strokeWidth="1" />
                <ellipse cx="190" cy="130" rx="172" ry="112" fill="none" stroke="rgba(148,163,184,0.16)" strokeDasharray="6 6" strokeWidth="1" />
                <path d="M 190 72 Q 150 56 82 54" fill="none" stroke="#38bdf8" strokeWidth="1.6" strokeOpacity="0.8" />
                <path d="M 255 104 Q 290 88 320 68" fill="none" stroke="#e2b86b" strokeWidth="1.6" strokeOpacity="0.8" />
                <path d="M 124 156 Q 82 178 64 202" fill="none" stroke="#a78bfa" strokeWidth="1.6" strokeOpacity="0.8" />
                <path d="M 244 164 Q 282 192 316 206" fill="none" stroke="#34d399" strokeWidth="1.6" strokeOpacity="0.8" />
                {[
                  [190, 72, "#38bdf8", "AI 重构"],
                  [255, 104, "#e2b86b", "决策"],
                  [124, 156, "#a78bfa", "认知"],
                  [244, 164, "#34d399", "组织"],
                ].map(([cx, cy, color, lbl]) => (
                  <g key={String(lbl)}>
                    <circle cx={Number(cx)} cy={Number(cy)} r="13" fill="#0f172a" stroke={String(color)} strokeWidth="1.4" />
                    <circle cx={Number(cx)} cy={Number(cy)} r="3.5" fill={String(color)} />
                    <text x={Number(cx)} y={Number(cy) + 25} textAnchor="middle" fill="#cbd5e1" fontSize="10" fontFamily="var(--font-mono-stack)">
                      {lbl}
                    </text>
                  </g>
                ))}
                {[
                  [82, 54, "#38bdf8"],
                  [320, 68, "#e2b86b"],
                  [64, 202, "#a78bfa"],
                  [316, 206, "#34d399"],
                ].map(([cx, cy, color], i) => (
                  <g key={i}>
                    <circle cx={Number(cx)} cy={Number(cy)} r="8" fill={String(color)} fillOpacity="0.2" />
                    <circle cx={Number(cx)} cy={Number(cy)} r="3.5" fill="#f8fafc" stroke={String(color)} strokeWidth="1.4" />
                  </g>
                ))}
                {[
                  [48, 120], [116, 36], [156, 212], [230, 32], [338, 134], [286, 146], [96, 118], [218, 224],
                ].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2 : 1.3} fill="#94a3b8" opacity="0.55" />
                ))}
                <text x="190" y="134" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="700" fontFamily="var(--font-mono-stack)">
                  {stats.authorCount} STARS
                </text>
              </svg>
            </div>
          </article>

          {/* Card 3: 7 席动态圆桌 */}
          <article
            role="group"
            aria-roledescription="slide"
            aria-label="第 3 项，共 4 项"
            className="grid shrink-0 basis-[92%] snap-center gap-6 overflow-hidden rounded-[8px] border border-border bg-surface p-6 sm:basis-[86%] sm:p-9 lg:basis-[80%] lg:max-w-[920px] lg:grid-cols-12 lg:items-center"
          >
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono-num text-xs tracking-[0.14em] text-accent">
                03 / 7-SEAT ROUNDTABLE
              </p>
              <h3 className="font-serif-display text-2xl font-bold leading-tight text-text sm:text-3xl">
                7 席圆桌对谈：
                <br />
                聆听多元立场的深度碰撞。
              </h3>
              <p className="text-sm leading-relaxed text-text-2">
                不必局限于单一视角。邀请 1–7 位不同背景的思想者同席而坐，汇集其真实著作与观点对照，一键生成可在任意 AI 中开展的深度对谈指引。
              </p>
              <a
                href="#roundtable-lab"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-accent no-underline hover:underline underline-offset-4"
              >
                <span>前往圆桌议题预演</span>
                <IconArrowRight size={14} />
              </a>
            </div>
            <div className="flex flex-col items-center justify-center gap-3 lg:col-span-7">
              <div className="relative flex aspect-square w-full max-w-[250px] items-center justify-center">
                <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
                  <circle cx="50" cy="50" r="38" fill="none" stroke="var(--border)" strokeDasharray="2 2.4" strokeWidth="0.6" />
                  {[0, 1, 2, 3, 4].map((i) => {
                    const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                    const x1 = 50 + 38 * Math.cos(a1);
                    const y1 = 50 + 38 * Math.sin(a1);
                    return [i + 1, i + 2].map((off) => {
                      const j = off % 5;
                      const a2 = -Math.PI / 2 + (j * 2 * Math.PI) / 5;
                      return (
                        <line
                          key={`${i}-${j}`}
                          x1={x1}
                          y1={y1}
                          x2={50 + 38 * Math.cos(a2)}
                          y2={50 + 38 * Math.sin(a2)}
                          stroke="var(--accent)"
                          strokeOpacity={i % 2 === 0 ? 0.52 : 0.25}
                          strokeWidth="0.5"
                        />
                      );
                    });
                  })}
                  <circle cx="50" cy="50" r="17" fill="var(--surface-2)" stroke="var(--accent)" strokeWidth="0.8" />
                  <text x="50" y="51.5" textAnchor="middle" fill="var(--text)" fontSize="6.5" fontFamily="var(--font-mono-stack)" fontWeight="700">
                    1–7 席
                  </text>
                </svg>
                {portraitSamples.slice(0, 5).map((m, i) => {
                  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                  const left = 50 + 38 * Math.cos(angle);
                  const top = 50 + 38 * Math.sin(angle);
                  return (
                    <div
                      key={m.id}
                      style={{ left: `${left}%`, top: `${top}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface shadow-sm"
                    >
                      <Mark mark={m.mark} avatar={m.avatar} variant="circle" size={44} />
                    </div>
                  );
                })}
              </div>
              <span className="font-mono-num rounded-full border border-border bg-bg px-3 py-1 text-[11px] text-text-2">
                自主分阵营 · 反问推演 · 附带原文链
              </span>
            </div>
          </article>

          {/* Card 4: 两层递归预览 + Agent Skill */}
          <article
            role="group"
            aria-roledescription="slide"
            aria-label="第 4 项，共 4 项"
            className="grid shrink-0 basis-[92%] snap-center gap-6 overflow-hidden rounded-[8px] border border-border bg-surface p-6 sm:basis-[86%] sm:p-9 lg:basis-[80%] lg:max-w-[920px] lg:grid-cols-12 lg:items-center"
          >
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono-num inline-flex items-center gap-1.5 text-xs tracking-[0.14em] text-accent">
                <IconSpark size={12} />
                <span>04 / PREVIEW & SKILL</span>
              </p>
              <h3 className="font-serif-display text-2xl font-bold leading-tight text-text sm:text-3xl">
                两层递归预览，
                <br />
                无缝接入你的 AI。
              </h3>
              <p className="text-sm leading-relaxed text-text-2">
                悬停任意学者、篇目或思维模型即可就地查阅双层注释卡，守护沉浸阅读心流；亦可通过一行命令接入公开 Skill，在你的 AI 助手中基于真实文献展开请教。
              </p>
              <Link
                href="/skill/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-accent no-underline hover:underline underline-offset-4"
              >
                <span>查看 Skill 安装指南</span>
                <IconArrowRight size={14} />
              </Link>
            </div>
            <div className="space-y-3 lg:col-span-7">
              <div className="relative flex flex-col gap-3 sm:pl-6">
                <div className="rounded-[5px] border border-border bg-bg p-4 shadow-sm">
                  <p className="font-mono-num text-[10px] tracking-[0.1em] text-text-3">
                    LAYER 1 · 委员档案卡
                  </p>
                  <p className="font-serif-display mt-1 text-base font-bold text-text">
                    悬停即看代表文章与思维透镜
                  </p>
                  <p className="mt-1 text-xs text-text-2">
                    再点卡片里的思维模型或文章，右侧并排滑出第二层对照卡。
                  </p>
                </div>
                <div className="rounded-[5px] border border-accent/60 bg-[var(--accent-soft)]/50 p-4 shadow-sm sm:ml-10">
                  <p className="font-mono-num text-[10px] tracking-[0.1em] text-accent-soft-text">
                    LAYER 2 · AGENT SKILL
                  </p>
                  <code className="mt-1.5 block overflow-x-auto rounded-[3px] border border-border bg-surface px-3 py-2 font-mono text-[11px] text-text">
                    npx skills add Wjiajie/life-committee --skill life-committee
                  </code>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>

      {/* 屏幕阅读器轮播状态播报区（初次加载保持静默） */}
      <p className="sr-only" role="status" aria-live="polite">
        {statusText}
      </p>

      {/* 悬浮粘性毛玻璃胶囊控制条（对标 Apple all-access-pass） */}
      <div className="mt-5 flex justify-center px-4">
        <div className="home-aap-pill inline-flex items-center gap-1.5 rounded-full border border-border/80 px-2 py-1.5">
          <button
            type="button"
            onClick={() => handleManualJump(activeIdx - 1)}
            aria-label="上一项亮点"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text-2 transition-colors hover:bg-surface-2 hover:text-text"
          >
            <IconChevronLeft size={15} />
          </button>

          <nav aria-label="选择亮点卡片" className="flex items-center gap-1 px-1">
            {SLIDE_META.map((slide, idx) => {
              const isCurrent = idx === activeIdx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`切换到第 ${idx + 1} 项：${slide.label}`}
                  aria-current={isCurrent ? "true" : undefined}
                  onClick={() => handleManualJump(idx)}
                  className="inline-flex h-9 items-center justify-center px-1"
                >
                  <span
                    className={`relative block h-2 overflow-hidden rounded-full transition-all duration-300 ${
                      isCurrent
                        ? "w-10 bg-text/20"
                        : "w-2 bg-text/30 hover:bg-text/50"
                    }`}
                  >
                    {isCurrent ? (
                      <span
                        key={`${idx}-${progressKey}`}
                        data-active={isCurrent ? "true" : "false"}
                        data-paused={effectivelyPaused ? "true" : "false"}
                        className="home-aap-dot-progress block h-full w-full rounded-full bg-accent"
                      />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => handleManualJump(activeIdx + 1)}
            aria-label="下一项亮点"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text-2 transition-colors hover:bg-surface-2 hover:text-text"
          >
            <IconChevronRight size={15} />
          </button>

          <span className="mx-0.5 h-5 w-px bg-border" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              setIsPlaying((p) => {
                const next = !p;
                if (next) setProgressKey((k) => k + 1);
                return next;
              });
            }}
            aria-label={isPlaying ? "暂停亮点轮播" : "播放亮点轮播"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-text transition-colors hover:bg-surface-2 hover:text-accent"
          >
            {isPlaying ? <IconPause size={14} /> : <IconPlay size={14} />}
          </button>
        </div>
      </div>
    </section>
  );
}
