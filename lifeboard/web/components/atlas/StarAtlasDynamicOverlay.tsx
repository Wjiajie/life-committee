"use client";

import { memo } from "react";
import type {
  AtlasFocus,
  GalaxyFrame,
  OrbitalInnerNode,
} from "@/lib/atlas-graph";
import { resolveArchivalAccent, type AtlasPalette } from "./palette";

export type AtlasHoverTarget = {
  type: "sector" | "zone" | "member" | "star";
  id: string;
  label: string;
  sub?: string;
};

type Props = {
  isCosmic: boolean;
  palette: AtlasPalette;
  focus: AtlasFocus;
  hoveredInnerId: string | null;
  innerNodes: OrbitalInnerNode[];
  innerAccentById: Record<string, string>;
  activeFilterAccent: string | null;
  frame: GalaxyFrame;
  offscreenSeatedStars: ReadonlyArray<{
    id: string;
    name: string;
    x: number;
    y: number;
  }>;
  onHoverTarget: (target: AtlasHoverTarget | null) => void;
  onToggleNodeFocus: (next: AtlasFocus) => void;
  onStarClick: (memberId: string, isCurrentlyMatched: boolean) => void;
};

/**
 * Layer 2（激活航线）+ Layer 3（6 星域 / 15 交战区核心核）+ Layer 4（在席金环 / 预热星 / 5–6 颗激活具名星）。
 * 全部采用纯矢量双层柔光描边替代 SVG <feGaussianBlur> 滤镜，在缩放/拖拽/滚览下零离屏滤镜光栅化开销。
 */
export const StarAtlasDynamicOverlay = memo(function StarAtlasDynamicOverlay({
  isCosmic,
  palette,
  focus,
  hoveredInnerId,
  innerNodes,
  innerAccentById,
  activeFilterAccent,
  frame,
  offscreenSeatedStars,
  onHoverTarget,
  onToggleNodeFocus,
  onStarClick,
}: Props) {
  const hasInnerFocus =
    focus?.type === "sector" ||
    focus?.type === "zone" ||
    Boolean(hoveredInnerId);

  return (
    <>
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
          const mainStroke = edge.isPrimary
            ? sourceAccent
            : isCosmic
              ? palette.edgeSecondary
              : palette.edgeBase;

          return (
            <g key={edge.id}>
              {isL3 && isCosmic ? (
                <path
                  d={pathD}
                  fill="none"
                  stroke={mainStroke}
                  strokeWidth={edge.isPrimary ? 6.5 : 4.2}
                  opacity="0.22"
                  strokeLinecap="round"
                />
              ) : null}
              <path
                d={pathD}
                pathLength={edge.isPrimary ? 100 : undefined}
                fill="none"
                stroke={mainStroke}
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
                className={
                  edge.isPrimary ? "atlas-beam-draw" : "atlas-beam-fade"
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
        const isDim = hasInnerFocus && !isActive;
        const nodeAccent = isCosmic
          ? node.accentHex
          : resolveArchivalAccent(node.archivalHex);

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
              onHoverTarget({
                type: node.type,
                id: node.id,
                label: `${node.code} ${node.label}`,
                sub: node.sublabel,
              })
            }
            onMouseLeave={() => onHoverTarget(null)}
            onClick={(e) => {
              e.stopPropagation();
              onToggleNodeFocus(
                node.type === "sector"
                  ? { type: "sector", id: node.id }
                  : { type: "zone", id: node.id },
              );
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onToggleNodeFocus(
                  node.type === "sector"
                    ? { type: "sector", id: node.id }
                    : { type: "zone", id: node.id },
                );
              } else if (e.key === " ") {
                e.preventDefault();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === " ") {
                e.preventDefault();
                onToggleNodeFocus(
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
              <>
                {isCosmic ? (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={node.type === "sector" ? 38 : 22}
                    fill="none"
                    stroke={nodeAccent}
                    strokeWidth="6"
                    opacity="0.18"
                  />
                ) : null}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.type === "sector" ? 38 : 22}
                  fill="none"
                  stroke={nodeAccent}
                  strokeWidth="1.6"
                  strokeDasharray="6 4"
                />
              </>
            ) : null}

            {node.type === "sector" ? (
              <>
                {isActive && isCosmic ? (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r="34"
                    fill="none"
                    stroke={nodeAccent}
                    strokeWidth="5"
                    opacity="0.16"
                  />
                ) : null}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="31"
                  fill={palette.nodeBg}
                  stroke={nodeAccent}
                  strokeWidth={isActive ? 2.5 : 1.6}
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
                  fontSize={node.label.length > 5 ? "9.5" : "12"}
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
                <circle cx={node.x} cy={node.y} r="22" fill="transparent" />
                {isActive && isCosmic ? (
                  <polygon
                    points={`${node.x},${node.y - 19} ${node.x + 19},${node.y} ${node.x},${node.y + 19} ${node.x - 19},${node.y}`}
                    fill="none"
                    stroke={nodeAccent}
                    strokeWidth="4"
                    opacity="0.2"
                  />
                ) : null}
                <polygon
                  points={`${node.x},${node.y - 16} ${node.x + 16},${node.y} ${node.x},${node.y + 16} ${node.x - 16},${node.y}`}
                  fill={palette.nodeBg}
                  stroke={nodeAccent}
                  strokeWidth={isActive ? 2.4 : 1.5}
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
            <circle cx={st.x} cy={st.y} r="3.6" fill={palette.seatedGold} />
          </g>
        ))}
      </g>

      {/* Layer 4b: L1.5 预热光环与微亮核（视窗上下缓冲各 2 颗） */}
      <g aria-hidden="true">
        {frame.prewarmStars.map((pw) => {
          const pwColor =
            activeFilterAccent ??
            (isCosmic ? pw.accentHex : resolveArchivalAccent(pw.archivalHex));
          return (
            <g key={`pw-${pw.id}`} className="atlas-beam-fade">
              <circle
                cx={pw.x}
                cy={pw.y}
                r="6.2"
                fill="none"
                stroke={pwColor}
                strokeWidth="1"
                opacity={isCosmic ? 0.55 : 0.42}
              />
              <circle cx={pw.x} cy={pw.y} r="3.8" fill={pwColor} opacity="0.9" />
            </g>
          );
        })}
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
          (isCosmic ? st.accentHex : resolveArchivalAccent(st.archivalHex));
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
              onHoverTarget({
                type: "member",
                id: m.id,
                label: m.name,
                sub: m.lens.slice(0, 2).join(" · "),
              })
            }
            onMouseLeave={() => onHoverTarget(null)}
            onClick={(e) => {
              e.stopPropagation();
              onStarClick(m.id, true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                onStarClick(m.id, true);
              } else if (e.key === " ") {
                e.preventDefault();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === " ") {
                e.preventDefault();
                onStarClick(m.id, true);
              }
            }}
          >
            <circle cx={st.x} cy={st.y} r={markR + 8} fill="transparent" />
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

            {/* L3 旋转靶标准星（纯矢量柔光，无 feGaussianBlur） */}
            {isL3 ? (
              <g className="atlas-reticle-spin">
                {isCosmic ? (
                  <circle
                    cx={st.x}
                    cy={st.y}
                    r={markR + 9.5}
                    fill="none"
                    stroke={accent}
                    strokeWidth="5.5"
                    opacity="0.22"
                  />
                ) : null}
                <circle
                  cx={st.x}
                  cy={st.y}
                  r={markR + 9.5}
                  fill="none"
                  stroke={accent}
                  strokeWidth="1.4"
                  strokeDasharray="6 4 2 4"
                  opacity="0.9"
                />
              </g>
            ) : null}

            {isCosmic ? (
              <circle
                cx={st.x}
                cy={st.y}
                r={markR + 2}
                fill="none"
                stroke={strokeMain}
                strokeWidth="4.5"
                opacity="0.18"
              />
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
    </>
  );
});
