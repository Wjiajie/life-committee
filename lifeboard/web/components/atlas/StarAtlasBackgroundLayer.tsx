"use client";

import { memo, useCallback } from "react";
import type { AtlasFocus, StarfieldPoint } from "@/lib/atlas-graph";
import type { AtlasMode } from "@/lib/types";
import {
  COMPASS_TICKS,
  CX,
  CY,
  SECTOR_SPOKES,
  ZONE_OUTER_SPOKES,
  type AtlasPalette,
} from "./palette";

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
 * Layer 0（古典星盘双刻度环、6 星域放射经线与四向罗盘指针） + Layer 1（全库 382 颗固定恒星背景层）。
 * 与首页古典星盘共享同一视觉语言，并在宣纸星盘与深空夜盘双模式下均保持极高清晰度。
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
      {/* Layer 0: 古典天文星盘刻度环、经纬放射线与四向中心罗盘 */}
      <g aria-hidden="true">
        <circle cx={CX} cy={CY} r="225" fill="url(#atlas-core-halo)" />

        {/* 外层星盘双框刻度椭圆（呼应首页星盘 72 格赤经环） */}
        <ellipse
          cx={CX}
          cy={CY}
          rx="460"
          ry="330"
          fill="none"
          stroke={palette.gridStrong}
          strokeWidth="1.35"
        />
        <ellipse
          cx={CX}
          cy={CY}
          rx="438"
          ry="315"
          fill="none"
          stroke={palette.grid}
          strokeWidth="0.95"
        />
        <ellipse
          cx={CX}
          cy={CY}
          rx="332"
          ry="250"
          fill="none"
          stroke={palette.grid}
          strokeWidth="0.9"
          strokeDasharray="2.5 6"
        />
        <ellipse
          cx={CX}
          cy={CY}
          rx="224"
          ry="190"
          fill="none"
          stroke={palette.grid}
          strokeWidth="0.9"
          strokeDasharray="2.5 6"
        />
        <ellipse
          cx={CX}
          cy={CY}
          rx={mode === "sectors" ? 148 : 185}
          ry={mode === "sectors" ? 127 : 152}
          fill="none"
          stroke={palette.gridStrong}
          strokeWidth="1.05"
        />

        {/* 6 大星域扇区边界经线（星域模式自罗盘外缘辐射，交战区模式自外环星海内界起笔避让 15 座交战区） */}
        {(mode === "sectors" ? SECTOR_SPOKES : ZONE_OUTER_SPOKES).map((sp) => (
          <line
            key={sp.deg}
            x1={sp.x1}
            y1={sp.y1}
            x2={sp.x2}
            y2={sp.y2}
            stroke={palette.grid}
            strokeWidth="0.9"
            strokeDasharray="1.5 5.5"
          />
        ))}

        {/* 72 格赤经刻度环（椭圆框与刻度保持静止精准咬合，避免椭圆旋转错位） */}
        <g>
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

        {/* 中心古典四向罗盘指针 + 星数读数（深空模式下仅旋转正圆内环，保证严格同心） */}
        <circle
          cx={CX}
          cy={CY}
          r="50"
          fill="none"
          stroke={palette.gridStrong}
          strokeWidth="0.95"
          strokeDasharray="3 4"
          className={isCosmic ? "atlas-orbit-slow" : undefined}
        />
        <g opacity={isCosmic ? 0.45 : 0.34}>
          <path
            d={`M${CX} ${CY - 44} L${CX + 5.5} ${CY} L${CX} ${CY + 44} L${CX - 5.5} ${CY} Z`}
            fill={palette.nodeText}
          />
          <path
            d={`M${CX - 44} ${CY} L${CX} ${CY + 5.5} L${CX + 44} ${CY} L${CX} ${CY - 5.5} Z`}
            fill={palette.nodeText}
            opacity="0.45"
          />
        </g>
        <circle
          cx={CX}
          cy={CY}
          r="28"
          fill={palette.nodeBg}
          stroke={palette.gridStrong}
          strokeWidth="1"
        />
        <text
          x={CX}
          y={CY - 4}
          textAnchor="middle"
          fontFamily="var(--font-mono-stack)"
          fontSize="8.5"
          letterSpacing="0.14em"
          fill={palette.nodeMuted}
        >
          {mode === "sectors" ? "ATLAS" : "ZONES"}
        </text>
        <text
          x={CX}
          y={CY + 10}
          textAnchor="middle"
          fontFamily="var(--font-mono-stack)"
          fontSize="10.5"
          fontWeight="700"
          fill={palette.edgePrimary}
        >
          {totalCount}/{totalMembers}
        </text>
      </g>

      {/* Layer 1: 固定 382 星恒星背景层（事件委托 + 单圆透明热区） */}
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
            ? activeFilterAccent ?? (isCosmic ? st.accentHex : palette.nodeText)
            : palette.starDust;

          const dotR = isMatched
            ? isPrimaryInZone || st.featured
              ? 3.3
              : hasFilter
                ? 2.55
                : st.r + 0.45
            : 1.3;

          const dotOpacity = isMatched
            ? hasFilter
              ? isPrimaryInZone || st.featured
                ? isCosmic
                  ? 0.9
                  : 0.85
                : isCosmic
                  ? 0.56
                  : 0.52
              : isCosmic
                ? st.brightness * 0.72
                : st.featured
                  ? 0.84
                  : 0.55
            : isCosmic
              ? 0.16
              : 0.2;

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
