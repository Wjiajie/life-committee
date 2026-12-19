import type { DateStatus } from "./types";

/**
 * 统一阅读时长估算：优先使用正整数 est_minutes，仅缺失时回退 char_count / 400。
 */
export function readingMinutes(
  estMinutes: number | null | undefined,
  charCount?: number | null | undefined,
): string {
  if (typeof estMinutes === "number" && estMinutes > 0) {
    return `约 ${Math.round(estMinutes)} 分钟`;
  }
  if (typeof charCount === "number" && charCount > 0) {
    const min = Math.max(1, Math.round(charCount / 400));
    return `约 ${min} 分钟`;
  }
  return "时长不详";
}

export function formatArticleDate(
  publishedAt: string | null | undefined,
  dateStatus?: DateStatus | null,
): { text: string; isUndated: boolean } {
  if (!publishedAt || dateStatus === "undated") {
    return { text: "源站未标日期", isUndated: true };
  }
  return { text: publishedAt, isUndated: false };
}

export function helpLabel(help: string | null | undefined): string | null {
  switch (help) {
    case "method":
      return "方法论";
    case "perspective":
      return "换个视角";
    case "solace":
      return "安慰共鸣";
    case "exemplar":
      return "他山榜样";
    default:
      return null;
  }
}

export function kindLabel(kind: string | null | undefined): string {
  switch (kind) {
    case "publication":
      return "刊物";
    case "organization":
      return "机构";
    default:
      return "委员";
  }
}

export function padIndex(n: number): string {
  return String(n).padStart(2, "0");
}
