export function readingMinutes(charCount: number | null | undefined): string {
  if (!charCount) return "时长不详";
  const min = Math.max(1, Math.round(charCount / 400));
  return `约 ${min} 分钟`;
}

export function helpLabel(help: string | null | undefined): string | null {
  switch (help) {
    case "method":
      return "可执行方法";
    case "perspective":
      return "换个视角";
    case "solace":
      return "理解与慰藉";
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
