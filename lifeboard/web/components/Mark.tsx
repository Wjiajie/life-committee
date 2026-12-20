import type { MarkDef } from "@/lib/types";

type Props = {
  mark: MarkDef;
  avatar?: string | null;
  name?: string;
  catalogNo?: number;
  articleCount?: number;
  saved?: boolean;
  /** plate: 4:5 策展展板；square: 方形紧凑徽章；circle: 微型叠影圆标 */
  variant?: "plate" | "square" | "circle";
  size?: number;
  eager?: boolean;
  className?: string;
};

function MonogramGlyph({
  mark,
  compact = false,
  tiny = false,
}: {
  mark: MarkDef;
  compact?: boolean;
  tiny?: boolean;
}) {
  const isOrg = mark.kind !== "person";
  return (
    <span
      className={`inline-flex items-center justify-center font-semibold leading-none tracking-tight text-text ${
        isOrg && !tiny ? "border border-control/60 px-2 py-1" : ""
      } ${
        tiny
          ? "text-[10px]"
          : compact
            ? mark.glyph.length > 1
              ? "text-xs"
              : "text-sm"
            : mark.glyph.length > 1
              ? "text-4xl tracking-[0.06em]"
              : "text-5xl"
      }`}
      aria-hidden="true"
    >
      {mark.glyph}
    </span>
  );
}

export function Mark({
  mark,
  avatar = null,
  name,
  catalogNo,
  articleCount,
  saved = false,
  variant = "plate",
  size = 56,
  eager = false,
  className = "",
}: Props) {
  if (variant === "circle") {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-[var(--portrait-mat)] ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        {avatar ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatar}
              alt=""
              width={size}
              height={size}
              className="portrait-ink h-full w-full object-cover object-top"
              loading="eager"
              decoding="sync"
            />
            <span className="portrait-vignette pointer-events-none absolute inset-0 rounded-full" />
          </>
        ) : (
          <MonogramGlyph mark={mark} compact tiny={size <= 28} />
        )}
      </span>
    );
  }

  if (variant === "square") {
    return (
      <span
        className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[2px] border border-border bg-[var(--portrait-mat)] ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        {avatar ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={avatar}
              alt=""
              width={size}
              height={size}
              className="portrait-ink h-full w-full object-cover object-top"
              loading={eager ? "eager" : "lazy"}
              decoding={eager ? "sync" : "async"}
            />
            <span className="portrait-vignette pointer-events-none absolute inset-0" />
          </>
        ) : (
          <MonogramGlyph mark={mark} compact />
        )}
        {saved ? (
          <span
            className="pointer-events-none absolute right-1 top-1 h-2 w-2 rounded-full bg-accent ring-2 ring-surface"
            title="已收藏"
          />
        ) : null}
      </span>
    );
  }

  // 默认 plate：4:5 银盐肖像 / 瑞士策展 Monogram 统一展板
  const noLabel =
    typeof catalogNo === "number"
      ? `NO.${String(catalogNo).padStart(3, "0")}`
      : null;

  return (
    <div
      className={`relative aspect-[4/5] w-full overflow-hidden rounded-[2px] border border-border bg-[var(--portrait-mat)] ${className}`}
      aria-hidden={name ? undefined : true}
    >
      {avatar ? (
        <div className="relative h-full w-full overflow-hidden bg-[var(--portrait-mat)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatar}
            alt={name ? `${name} 黑白肖像` : ""}
            className="portrait-ink h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            loading={eager ? "eager" : "lazy"}
            decoding={eager ? "sync" : "async"}
          />
          <span className="portrait-vignette pointer-events-none absolute inset-0" />
        </div>
      ) : (
        <div className="relative flex h-full w-full flex-col items-center justify-center bg-surface-2 p-5">
          {/* 极简几何轨道底纹，提升无肖像字标展板视觉质感 */}
          <svg
            viewBox="0 0 120 150"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
          >
            <circle
              cx="60"
              cy="75"
              r="38"
              fill="none"
              stroke="var(--border)"
              strokeWidth="0.9"
            />
            <circle
              cx="60"
              cy="75"
              r="50"
              fill="none"
              stroke="var(--border)"
              strokeWidth="0.7"
              strokeDasharray="3 4"
            />
            <line
              x1="14"
              y1="75"
              x2="106"
              y2="75"
              stroke="var(--border)"
              strokeWidth="0.6"
            />
            <line
              x1="60"
              y1="18"
              x2="60"
              y2="132"
              stroke="var(--border)"
              strokeWidth="0.6"
            />
          </svg>
          {noLabel ? (
            <span className="font-mono-num pointer-events-none absolute left-3.5 top-3 text-xs tracking-[0.06em] text-text-3">
              {noLabel}
            </span>
          ) : null}

          <span
            aria-hidden="true"
            className="pointer-events-none relative mb-3 h-px w-8 bg-control/60"
            style={{
              transform: `rotate(${(mark.rotate_deg * 1.4).toFixed(1)}deg)`,
            }}
          />
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full border border-border/90 bg-surface/85 shadow-2xs">
            <MonogramGlyph mark={mark} />
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none relative mt-3 h-1.5 w-1.5 rounded-full bg-accent/75"
          />

          {typeof articleCount === "number" ? (
            <span className="font-mono-num pointer-events-none absolute bottom-3 right-3.5 text-xs text-text-3">
              {String(articleCount).padStart(2, "0")} 篇
            </span>
          ) : null}
        </div>
      )}

      {saved ? (
        <span
          className="pointer-events-none absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-[2px] bg-accent px-2 py-0.5 text-xs font-medium leading-none text-accent-fg"
          aria-label="已收藏"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-accent-fg" />
          已藏
        </span>
      ) : null}
    </div>
  );
}
