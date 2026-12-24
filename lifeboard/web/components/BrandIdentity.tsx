type BrandIconProps = {
  size?: number;
  className?: string;
};

/**
 * 极简星盘北极星徽标（开环圆桌轨道 + 四芒星坐标 + 暖陶土卫星点）
 * 自动适配昼·宣纸墨褐与夜·深空暖金主题。
 */
export function BrandIcon({ size = 28, className = "" }: BrandIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        width="32"
        height="32"
        rx="8"
        fill="var(--brand-badge-bg)"
      />
      <path
        d="M23.5 11.4A9.2 9.2 0 1 1 20.6 7.8"
        stroke="var(--brand-badge-fg)"
        strokeOpacity="0.48"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M16 7.2L17.65 14.35L24.8 16L17.65 17.65L16 24.8L14.35 17.65L7.2 16L14.35 14.35Z"
        fill="var(--brand-badge-fg)"
      />
      <circle cx="22.8" cy="9.2" r="2.05" fill="var(--brand-star-dot)" />
    </svg>
  );
}

type BrandWordmarkProps = {
  variant?: "header" | "footer" | "banner";
  className?: string;
};

/**
 * 手写连笔花体艺术字 `LifeCommittee`
 * 使用自托管极轻量开源花体字体子集，离线零闪烁。
 */
export function BrandWordmark({
  variant = "header",
  className = "",
}: BrandWordmarkProps) {
  if (variant === "banner") {
    return (
      <span
        aria-hidden="true"
        className={`brand-script-banner select-none ${className}`}
      >
        LifeCommittee
      </span>
    );
  }

  if (variant === "footer") {
    return (
      <span className={`brand-script-footer ${className}`}>
        LifeCommittee
      </span>
    );
  }

  return (
    <span className={`brand-script-header ${className}`}>
      LifeCommittee
    </span>
  );
}

/** 四月相天文徽记：用于 4 大交战区困境大类（新月 / 上弦 / 满月 / 下弦） */
export function MoonPhaseIcon({
  phase,
  size = 28,
  className = "",
}: {
  phase: 0 | 1 | 2 | 3;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`moon-phase-icon shrink-0 ${className}`}
    >
      <circle
        cx="16"
        cy="16"
        r="11.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      {phase === 0 ? (
        <path
          d="M16 4.5 A11.5 11.5 0 0 1 16 27.5 A5.8 11.5 0 0 0 16 4.5Z"
          fill="currentColor"
        />
      ) : phase === 1 ? (
        <path d="M16 4.5 A11.5 11.5 0 0 1 16 27.5Z" fill="currentColor" />
      ) : phase === 2 ? (
        <circle cx="16" cy="16" r="11.5" fill="currentColor" />
      ) : (
        <path
          d="M16 4.5 A11.5 11.5 0 0 0 16 27.5 A5.8 11.5 0 0 1 16 4.5Z"
          fill="currentColor"
        />
      )}
    </svg>
  );
}
