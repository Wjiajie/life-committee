import type { AtlasMode } from "@/lib/types";

export const VIEW_W = 1000;
export const VIEW_H = 720;
export const CX = 500;
export const CY = 360;
export const DESKTOP_ITEM_HEIGHT = 112;
export const MOBILE_ITEM_HEIGHT = 136;
export const DEFAULT_DESKTOP_VIEWPORT = 580;
export const DEFAULT_MOBILE_VIEWPORT = 560;
export const VELOCITY_DEBOUNCE_THRESHOLD = 2.2; // px/ms

export type AtlasPalette = {
  grid: string;
  gridStrong: string;
  edgeBase: string;
  edgePrimary: string;
  edgeSecondary: string;
  flowLine: string;
  flowOpacity: number;
  nodeBg: string;
  nodeText: string;
  nodeMuted: string;
  textHalo: string;
  starDust: string;
  seatedGold: string;
};

export function getAtlasPalette(isCosmic: boolean, mode: AtlasMode): AtlasPalette {
  if (isCosmic) {
    return {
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
    };
  }
  return {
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
}

/** 预计算 36 条慢旋天文经纬刻度，避免每次渲染重复三角函数计算 */
export const COMPASS_TICKS: ReadonlyArray<{
  deg: number;
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  strokeWidth: string;
}> = Array.from({ length: 36 }, (_, i) => {
  const deg = i * 10;
  const rad = (deg * Math.PI) / 180;
  const r1 = 368;
  const r2 = deg % 30 === 0 ? 380 : 374;
  return {
    deg,
    x1: (CX + r1 * Math.cos(rad) * 1.18).toFixed(1),
    y1: (CY + r1 * Math.sin(rad) * 0.84).toFixed(1),
    x2: (CX + r2 * Math.cos(rad) * 1.18).toFixed(1),
    y2: (CY + r2 * Math.sin(rad) * 0.84).toFixed(1),
    strokeWidth: deg % 90 === 0 ? "1.5" : "0.8",
  };
});
