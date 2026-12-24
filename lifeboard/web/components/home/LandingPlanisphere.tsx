"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  LandingMemberDialog,
  type LandingMemberSpotlight,
} from "@/components/home/LandingMemberDialog";
import type { PlanisphereData, PlanisphereStar } from "@/lib/atlas-graph";

type Props = {
  planisphere: PlanisphereData;
  dilemmaCount: number;
};

const CX = 500;
const CY = 500;

function polar(degFromNorth: number, radius: number): [number, number] {
  const rad = ((degFromNorth - 90) * Math.PI) / 180;
  return [
    Math.round((CX + radius * Math.cos(rad)) * 10) / 10,
    Math.round((CY + radius * Math.sin(rad)) * 10) / 10,
  ];
}

const DIAL_TICKS = Array.from({ length: 72 }, (_, i) => {
  const deg = i * 5;
  const [x1, y1] = polar(deg, 438);
  const [x2, y2] = polar(deg, i % 6 === 0 ? 470 : 452);
  return { deg, x1, y1, x2, y2, major: i % 6 === 0 };
});

export function LandingPlanisphere({ planisphere, dilemmaCount }: Props) {
  const [activeSectorId, setActiveSectorId] = useState<string | null>(null);
  const [hoveredStar, setHoveredStar] = useState<PlanisphereStar | null>(null);
  const [spotlight, setSpotlight] = useState<LandingMemberSpotlight | null>(
    null,
  );

  const brightest = useMemo(() => {
    if (activeSectorId && planisphere.brightestBySector[activeSectorId]) {
      return planisphere.brightestBySector[activeSectorId];
    }
    return planisphere.brightestAll;
  }, [activeSectorId, planisphere]);

  const starMatchesSector = (star: PlanisphereStar) =>
    !activeSectorId || star.sectorIds.includes(activeSectorId);

  const atlasHref = activeSectorId
    ? `/atlas/?sector=${encodeURIComponent(activeSectorId)}`
    : "/atlas/";

  return (
    <section
      id="star-atlas"
      className="reveal-on-scroll mx-auto max-w-[1200px] px-5 py-20 sm:px-10 sm:py-28"
    >
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(290px,390px)_1fr] lg:gap-16">
        {/* 左侧：星域控制与最亮的星 */}
        <div className="space-y-7">
          <div className="space-y-3">
            <h2 className="font-serif-display text-3xl font-semibold tracking-[0.06em] text-text sm:text-[2.1rem]">
              思想星图
            </h2>
            <p className="text-[0.94rem] leading-relaxed text-text-2">
              翻过纸页，步入思想星海。在 {planisphere.sectors.length}{" "}
              大知识星域与 {dilemmaCount}{" "}
              项现实议题中，循着脉络发现同频与互补的视角。
            </p>
          </div>

          {/* 2×3 星域切换网格 */}
          <div
            role="group"
            aria-label="按星域筛选星盘"
            className="grid grid-cols-2 gap-2.5"
          >
            {planisphere.sectors.map((sec) => {
              const pressed = activeSectorId === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() =>
                    setActiveSectorId((cur) => (cur === sec.id ? null : sec.id))
                  }
                  className={`flex min-h-11 items-baseline justify-between rounded-[6px] border px-3.5 py-2 text-left text-sm transition-colors ${
                    pressed
                      ? "border-text bg-text font-semibold text-bg"
                      : "border-border bg-surface/55 text-text hover:border-control hover:bg-surface"
                  }`}
                >
                  <span>{sec.shortName}</span>
                  <em
                    className={`font-mono-num text-xs not-italic ${
                      pressed ? "text-bg/75" : "text-text-2"
                    }`}
                  >
                    {sec.count}
                  </em>
                </button>
              );
            })}
          </div>

          {/* 最亮的星 */}
          <div>
            <h3 className="mb-2.5 text-xs tracking-[0.14em] text-text-2">
              {activeSectorId
                ? `${
                    planisphere.sectors.find((s) => s.id === activeSectorId)
                      ?.shortName ?? ""
                  } · 最亮的星`
                : "最亮的星"}
            </h3>
            <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
              {brightest.map((star) => (
                <li key={star.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setHoveredStar(star)}
                    onMouseLeave={() =>
                      setHoveredStar((cur) =>
                        cur?.id === star.id ? null : cur,
                      )
                    }
                    onFocus={() => setHoveredStar(star)}
                    onBlur={() =>
                      setHoveredStar((cur) =>
                        cur?.id === star.id ? null : cur,
                      )
                    }
                    onClick={() => setSpotlight(star)}
                    className="border-b border-border pb-0.5 text-sm text-text-2 transition-colors hover:border-text hover:text-text"
                  >
                    {star.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-1">
            <Link href={atlasHref} className="btn-primary">
              全屏进入星图
            </Link>
          </div>
        </div>

        {/* 右侧：古典天文星盘 SVG */}
        <div className="relative mx-auto w-full max-w-[640px]">
          <svg
            viewBox="0 0 1000 1000"
            role="img"
            aria-label={`由 ${planisphere.stars.length} 位委员组成的古典思想星盘`}
            onPointerLeave={() => setHoveredStar(null)}
            className="planisphere-svg"
          >
            {/* 同心星盘外环与星轨虚圆 */}
            <circle
              cx={CX}
              cy={CY}
              r="470"
              className="planisphere-ring planisphere-ring-outer"
            />
            <circle cx={CX} cy={CY} r="438" className="planisphere-ring" />
            <circle
              cx={CX}
              cy={CY}
              r="300"
              className="planisphere-ring planisphere-ring-dashed"
            />
            <circle
              cx={CX}
              cy={CY}
              r="160"
              className="planisphere-ring planisphere-ring-dashed"
            />

            {/* 72 格赤经刻度线 */}
            <g aria-hidden="true">
              {DIAL_TICKS.map((t) => (
                <line
                  key={t.deg}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  className="planisphere-tick"
                  strokeWidth={t.major ? "1.35" : "0.9"}
                />
              ))}
            </g>

            {/* 6 大星域经线与弧形铭文 */}
            {planisphere.sectors.map((sec, idx) => {
              const deg = idx * 60;
              const [x1, y1] = polar(deg, 60);
              const [x2, y2] = polar(deg, 438);
              const midDeg = deg + 30;
              const [lx, ly] = polar(midDeg, 410);
              const rot = midDeg > 90 && midDeg < 270 ? midDeg + 180 : midDeg;
              const isActive = activeSectorId === sec.id;

              return (
                <g
                  key={sec.id}
                  className={`planisphere-sector-group ${isActive ? "is-active" : ""}`}
                >
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    className="planisphere-spoke"
                  />
                  <text
                    x={lx}
                    y={ly}
                    transform={`rotate(${rot} ${lx} ${ly})`}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    onClick={() =>
                      setActiveSectorId((cur) =>
                        cur === sec.id ? null : sec.id,
                      )
                    }
                    className="planisphere-sector-label hidden cursor-pointer sm:block"
                  >
                    {sec.shortName}
                  </text>
                </g>
              );
            })}

            {/* 星座连线 */}
            <g aria-hidden="true">
              {planisphere.constellations.map((edge, idx) => {
                const dim =
                  activeSectorId !== null && edge.sectorId !== activeSectorId;
                return (
                  <line
                    key={idx}
                    x1={edge.x1}
                    y1={edge.y1}
                    x2={edge.x2}
                    y2={edge.y2}
                    className={`planisphere-constellation ${dim ? "is-dim" : ""}`}
                  />
                );
              })}
            </g>

            {/* 382 颗恒星节点 */}
            <g>
              {planisphere.stars.map((star) => {
                const matched = starMatchesSector(star);
                const isHov = hoveredStar?.id === star.id;
                const dFourPoint = `M0 ${-(star.r * 2.15).toFixed(1)} L${(star.r * 0.48).toFixed(1)} 0 L0 ${(star.r * 2.15).toFixed(1)} L${-(star.r * 0.48).toFixed(1)} 0 Z M${-(star.r * 2.15).toFixed(1)} 0 L0 ${(star.r * 0.48).toFixed(1)} L${(star.r * 2.15).toFixed(1)} 0 L0 ${-(star.r * 0.48).toFixed(1)} Z`;

                return (
                  <g
                    key={star.id}
                    transform={`translate(${star.x} ${star.y})`}
                    role="button"
                    tabIndex={star.bright && matched ? 0 : -1}
                    aria-label={`${star.name}，${star.role}`}
                    onPointerEnter={() => setHoveredStar(star)}
                    onFocus={() => setHoveredStar(star)}
                    onBlur={() =>
                      setHoveredStar((cur) =>
                        cur?.id === star.id ? null : cur,
                      )
                    }
                    onClick={() => setSpotlight(star)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        setSpotlight(star);
                      } else if (e.key === " ") {
                        e.preventDefault();
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.key === " ") {
                        e.preventDefault();
                        setSpotlight(star);
                      }
                    }}
                    className={`planisphere-star ${matched ? "" : "is-dim"} ${star.bright ? "is-bright" : ""} ${isHov ? "is-highlighted" : ""}`}
                  >
                    <circle r={star.r + 7.5} fill="transparent" />
                    {isHov ? (
                      <circle
                        r={star.r * 2.8 + 4}
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="1.4"
                        opacity="0.7"
                      />
                    ) : null}
                    {star.bright ? (
                      <path
                        d={dFourPoint}
                        className="planisphere-star-shape"
                      />
                    ) : (
                      <circle r={star.r} />
                    )}
                  </g>
                );
              })}
            </g>

            {/* 中心古典四向罗盘指针 */}
            <g aria-hidden="true">
              <circle cx={CX} cy={CY} r="26" className="planisphere-ring" />
              <path
                d="M500 454 L507 500 L500 546 L493 500 Z"
                fill="var(--text)"
                opacity="0.72"
              />
              <path
                d="M454 500 L500 507 L546 500 L500 493 Z"
                fill="var(--text)"
                opacity="0.34"
              />
              <circle cx={CX} cy={CY} r="4.5" fill="var(--bg)" stroke="var(--text)" strokeWidth="1.2" />
            </g>

            {/* 悬停恒星宣纸描边星名提示 */}
            {hoveredStar ? (
              <g
                transform={`translate(${Math.max(120, Math.min(880, hoveredStar.x))} ${Math.max(56, hoveredStar.y - 20)})`}
                pointerEvents="none"
              >
                <text
                  textAnchor="middle"
                  className="planisphere-tooltip-text"
                >
                  {hoveredStar.name}
                </text>
              </g>
            ) : null}
          </svg>
        </div>
      </div>

      <LandingMemberDialog
        member={spotlight}
        onClose={() => setSpotlight(null)}
      />
    </section>
  );
}
