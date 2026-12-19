import type { MarkDef } from "@/lib/types";

type Props = {
  mark: MarkDef;
  avatar?: string | null;
  name?: string;
  articleCount?: number;
  saved?: boolean;
  /** plate: 4:5 书阁藏书票/肖像画框；square: 方形紧凑徽章 */
  variant?: "plate" | "square" | "circle";
  size?: number;
  className?: string;
};

function SealSvg({
  mark,
  size = 120,
}: {
  mark: MarkDef;
  size?: number;
}) {
  const isOrg = mark.kind !== "person";
  if (isOrg) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        aria-hidden="true"
        className="max-h-full max-w-full"
      >
        <rect
          x="18"
          y="18"
          width="84"
          height="84"
          fill="none"
          stroke="var(--ink)"
          strokeWidth={1.8 * mark.stroke_scale}
          opacity="0.88"
        />
        <rect
          x="24"
          y="24"
          width="72"
          height="72"
          fill="none"
          stroke="var(--ink-3)"
          strokeWidth="0.75"
          opacity="0.55"
        />
        <text
          x="60"
          y="63"
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--ink)"
          fontSize={mark.glyph.length > 1 ? 26 : 34}
          fontFamily="var(--font-text)"
          fontWeight="600"
        >
          {mark.glyph}
        </text>
      </svg>
    );
  }

  const cx = 60;
  const cy = 60;
  const rOuter = 43;
  const rInner = 37;
  const gap = (mark.gap_deg * Math.PI) / 180;
  const start = (mark.start_deg * Math.PI) / 180;
  const end = start + 2 * Math.PI - gap;

  const arcPath = (r: number, offset = 0) => {
    const s = start + offset;
    const e = end + offset;
    const x1 = cx + r * Math.cos(s);
    const y1 = cy + r * Math.sin(s);
    const x2 = cx + r * Math.cos(e);
    const y2 = cy + r * Math.sin(e);
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 1 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
      className="max-h-full max-w-full"
    >
      <g transform={`rotate(${mark.rotate_deg.toFixed(2)} 60 60)`}>
        <path
          d={arcPath(rOuter)}
          fill="none"
          stroke="var(--ink)"
          strokeWidth={(2.1 * mark.stroke_scale).toFixed(2)}
          strokeLinecap="round"
          opacity="0.86"
        />
        <path
          d={arcPath(rInner, 0.35)}
          fill="none"
          stroke="var(--ink-3)"
          strokeWidth="0.8"
          strokeLinecap="round"
          opacity="0.45"
        />
      </g>
      <text
        x="60"
        y="61"
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--ink)"
        fontSize={mark.glyph.length > 1 ? 25 : 34}
        fontFamily="var(--font-text)"
        fontWeight="600"
        letterSpacing={mark.glyph.length > 1 ? "0.06em" : "0"}
      >
        {mark.glyph}
      </text>
    </svg>
  );
}

export function Mark({
  mark,
  avatar = null,
  name,
  articleCount,
  saved = false,
  variant = "plate",
  size = 56,
  className = "",
}: Props) {
  if (variant === "circle") {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-rule bg-paper-2 ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt=""
            width={size}
            height={size}
            className="portrait-ink h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <SealSvg mark={mark} size={Math.round(size * 0.92)} />
        )}
      </span>
    );
  }

  if (variant === "square") {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-rule bg-paper-2 ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt=""
            width={size}
            height={size}
            className="portrait-ink h-full w-full object-cover"
            loading="lazy"
            decoding="async"
          />
        ) : (
          <SealSvg mark={mark} size={Math.round(size * 0.86)} />
        )}
        {saved ? (
          <span
            className="animate-stamp pointer-events-none absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-[1px] bg-cinnabar font-serif text-[10px] leading-none text-paper"
            title="已收藏"
          >
            藏
          </span>
        ) : null}
      </span>
    );
  }

  // 默认 plate：4:5 书阁藏书票/肖像版画统一画框
  return (
    <div
      className={`relative aspect-[4/5] w-full overflow-hidden rounded-[2px] border border-rule bg-paper-2 ${className}`}
      aria-hidden={name ? undefined : true}
    >
      {/* 内嵌极细书页框线 */}
      <div className="pointer-events-none absolute inset-2 z-10 border border-ink/8" />

      {avatar ? (
        <div className="relative h-full w-full overflow-hidden bg-paper-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatar}
            alt={name ? `${name} 墨色肖像` : ""}
            className="portrait-ink h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            loading="lazy"
            decoding="async"
          />
        </div>
      ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-center p-5">
          {/* 四角极细版画定位符 */}
          <span className="pointer-events-none absolute left-3.5 top-3.5 h-2 w-2 border-l border-t border-ink/25" />
          <span className="pointer-events-none absolute right-3.5 top-3.5 h-2 w-2 border-r border-t border-ink/25" />
          <span className="pointer-events-none absolute bottom-3.5 left-3.5 h-2 w-2 border-b border-l border-ink/25" />
          <span className="pointer-events-none absolute bottom-3.5 right-3.5 h-2 w-2 border-b border-r border-ink/25" />
          <div className="w-[68%] max-w-[132px]">
            <SealSvg mark={mark} size={132} />
          </div>
          {typeof articleCount === "number" ? (
            <span className="font-mono-num pointer-events-none absolute bottom-3.5 text-[10px] tracking-[0.2em] text-ink-3">
              {String(articleCount).padStart(2, "0")} 篇
            </span>
          ) : null}
        </div>
      )}

      {saved ? (
        <span
          className="animate-stamp pointer-events-none absolute right-3 top-3 z-20 flex h-6 w-6 items-center justify-center rounded-[1px] bg-cinnabar font-serif text-xs font-semibold leading-none text-paper"
          aria-label="已收藏"
        >
          藏
        </span>
      ) : null}
    </div>
  );
}
