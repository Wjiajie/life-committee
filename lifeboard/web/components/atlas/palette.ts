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
      grid: "rgba(216, 166, 121, 0.16)",
      gridStrong: "rgba(216, 166, 121, 0.34)",
      edgeBase: "rgba(195, 183, 166, 0.34)",
      edgePrimary: mode === "sectors" ? "#D8A679" : "#E59866",
      edgeSecondary: mode === "sectors" ? "#8AC4DF" : "#D4958A",
      flowLine: "#F6F0E1",
      flowOpacity: 0.78,
      nodeBg: "#191512",
      nodeText: "#EFE9DC",
      nodeMuted: "#B8AA98",
      textHalo: "#120F0D",
      starDust: "#9E9080",
      seatedGold: "#E8BF86",
    };
  }
  // 宣纸星盘模式：与首页古典星盘同源，经由 CSS 变量自动适配昼·宣纸星盘与夜·古铜星盘
  return {
    grid: "var(--atlas-grid)",
    gridStrong: "var(--atlas-grid-strong)",
    edgeBase: "var(--atlas-edge-base)",
    edgePrimary: "var(--atlas-edge-primary)",
    edgeSecondary: "var(--atlas-edge-secondary)",
    flowLine: "var(--atlas-flow-line)",
    flowOpacity: 0.36,
    nodeBg: "var(--atlas-node-bg)",
    nodeText: "var(--atlas-node-text)",
    nodeMuted: "var(--atlas-node-muted)",
    textHalo: "var(--atlas-text-halo)",
    starDust: "var(--atlas-star-dust)",
    seatedGold: "var(--atlas-seated-gold)",
  };
}

/** 将星域 / 交战区亮色原色映射至可自动响应昼夜主题的 CSS 变量 */
const ARCHIVAL_HEX_TO_CSS_VAR: Record<string, string> = {
  "#0E5A8A": "var(--atlas-sec-mind)",
  "#8C5A08": "var(--atlas-sec-decision)",
  "#1B6B50": "var(--atlas-sec-career)",
  "#6339A6": "var(--atlas-sec-ai)",
  "#A64412": "var(--atlas-sec-org)",
  "#9E2955": "var(--atlas-sec-self)",
  "#9A5B06": "var(--atlas-zone-self)",
  "#A62646": "var(--atlas-zone-world)",
};

export function resolveArchivalAccent(hex: string): string {
  return ARCHIVAL_HEX_TO_CSS_VAR[hex.toUpperCase()] ?? hex;
}

/** 预计算 72 条古典天文星盘赤经刻度（与首页星盘同源，每 5° 一格、每 30° 一主刻度） */
export const COMPASS_TICKS: ReadonlyArray<{
  deg: number;
  x1: string;
  y1: string;
  x2: string;
  y2: string;
  strokeWidth: string;
}> = Array.from({ length: 72 }, (_, i) => {
  const deg = i * 5;
  const rad = ((deg - 90) * Math.PI) / 180;
  const r1 = 368;
  const r2 = i % 6 === 0 ? 386 : 376;
  return {
    deg,
    x1: (CX + r1 * Math.cos(rad) * 1.19).toFixed(1),
    y1: (CY + r1 * Math.sin(rad) * 0.855).toFixed(1),
    x2: (CX + r2 * Math.cos(rad) * 1.19).toFixed(1),
    y2: (CY + r2 * Math.sin(rad) * 0.855).toFixed(1),
    strokeWidth: i % 6 === 0 ? "1.35" : "0.75",
  };
});

/** 6 条星域放射经线（与首页星盘 60° 扇区一致） */
export const SECTOR_SPOKES: ReadonlyArray<{
  deg: number;
  x1: string;
  y1: string;
  x2: string;
  y2: string;
}> = Array.from({ length: 6 }, (_, i) => {
  const deg = i * 60;
  const rad = ((deg - 90) * Math.PI) / 180;
  return {
    deg,
    x1: (CX + 52 * Math.cos(rad) * 1.16).toFixed(1),
    y1: (CY + 52 * Math.sin(rad) * 0.86).toFixed(1),
    x2: (CX + 368 * Math.cos(rad) * 1.19).toFixed(1),
    y2: (CY + 368 * Math.sin(rad) * 0.855).toFixed(1),
  };
});
