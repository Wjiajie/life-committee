"use client";

import { memo, useCallback } from "react";
import type { AtlasFocus, StarfieldPoint } from "@/lib/atlas-graph";
import type { AtlasMode } from "@/lib/types";
import { COMPASS_TICKS, CX, CY, type AtlasPalette } from "./palette";

type Props = {
  mode: AtlasMode;
  isCosmic: boolean;
  palette: AtlasPalette;
  starfield: StarfieldPoint[];
  starById: Map<string, StarfieldPoint>;
  matchedIdSet: ReadonlySet<string>;
  primaryZoneMemberSet: ReadonlySet<string>;
  hasFilter: boolean;
  isZoneFocus: boolean;
  activeFilterAccent: string | null;
  totalCount: number;
  totalMembers: number;
  onStarHover: (
    star: StarfieldPoint | null,
    isMatched: boolean,
  ) => void;
  onStarClick: (memberId: string, isCurrentlyMatched: boolean) => void;
};

/**
 * Layer 0（经纬参考环与中心读数） + Layer 1（全库 382 颗固定恒星背景层）。
 * - 使用事件委托替代 382×3 个内联闭包；
 * - 单圆 + 透明描边热区（strokeWidth=11, pointerEvents="all"）将 1146 个 SVG 节点缩减为 382 个；
 * - 与滚动激活视窗完全解耦（L2/L3 具名星在上方 Layer 4c 覆盖不透明底盘），因此滚览与卡片悬停期间零重渲染。
 */
export const StarAtlasBackgroundLayer = memo(function StarAtlasBackgroundLayer({
  mode,
  isCosmic,
  palette,
  starfield,
  starById,
  matchedIdSet,
  primaryZoneMemberSet,
  hasFilter,
  isZoneFocus,
  activeFilterAccent,
  totalCount,
  totalMembers,
  onStarHover,
  onStarClick,
}: Props) {
  const handlePointerOver = useCallback(
    (e: React.PointerEvent<SVGGElement>) => {
      const target = e.target as Element | null;
      const starId = target?.getAttribute("data-atlas-star-id");
      if (!starId) return;
      const st = starById.get(starId);
      if (st) onStarHover(st, matchedIdSet.has(starId));
    },
    [matchedIdSet, onStarHover, starById],
  );

  const handlePointerOut = useCallback(
    (e: React.PointerEvent<SVGGElement>) => {
      const target = e.target as Element | null;
      if (target?.hasAttribute("data-atlas-star-id")) {
        onStarHover(null, false);
      }
    },
    [onStarHover],
  );

  const handleClick = useCallback(
    (e: React.MouseEvent<SVGGElement>) => {
      const target = e.target as Element | null;
      const starId = target?.getAttribute("data-atlas-star-id");
      if (!starId) return;
      e.stopPropagation();
      onStarClick(starId, matchedIdSet.has(starId));
    },
    [matchedIdSet, onStarClick],
  );

  return (
    <>
      {/* Layer 0: 天文经纬参考环与慢旋刻度 */}
      <g aria-hidden="true">
        <circle cx={CX} cy={CY} r="225" fill="url(#atlas-core-halo)" />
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
          {COMPASS_TICKS.map((tick) => (
            <line
              key={tick.deg}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={palette.gridStrong}
              strokeWidth={tick.strokeWidth}
            />
          ))}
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
          {totalCount}/{totalMembers}
        </text>
      </g>

      {/* Layer 1: 固定 382 星银河底座（事件委托 + 单圆透明热区） */}
      <g
        aria-label={`全库 ${totalMembers} 颗固定坐标恒星背景层`}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
        onClick={handleClick}
      >
        {starfield.map((st, idx) => {
          const isMatched = matchedIdSet.has(st.id);
          const isPrimaryInZone =
            isZoneFocus && primaryZoneMemberSet.has(st.id);

          const dotFill = isMatched
            ? activeFilterAccent ?? (isCosmic ? st.accentHex : st.archivalHex)
            : palette.starDust;

          const dotR = isMatched
            ? isPrimaryInZone || st.featured
              ? 3.4
              : hasFilter
                ? 2.65
                : st.r + 0.55
            : 1.25;

          const dotOpacity = isMatched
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
            <circle
              key={st.id}
              cx={st.x}
              cy={st.y}
              r={dotR}
              fill={dotFill}
              fillOpacity={dotOpacity}
              stroke="transparent"
              strokeWidth="11"
              pointerEvents="all"
              data-atlas-node="true"
              data-atlas-star-id={st.id}
              className={`atlas-star-dot cursor-pointer ${twinkleClass}`}
            />
          );
        })}
      </g>
    </>
  );
});

export type BackgroundLayerFocusHelper = AtlasFocus;
