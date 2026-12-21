type IconProps = {
  className?: string;
  size?: number;
};

function baseProps(size: number, className: string) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };
}

export function IconAtlas({ size = 16, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="2.5" />
      <ellipse cx="12" cy="12" rx="9" ry="4.2" transform="rotate(-24 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="4.2" transform="rotate(36 12 12)" />
    </svg>
  );
}

export function IconZone({ size = 16, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <polygon points="12 3 21 12 12 21 3 12" />
      <circle cx="12" cy="12" r="2.2" />
    </svg>
  );
}

export function IconMembers({ size = 16, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
    </svg>
  );
}

export function IconList({ size = 16, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M8 6h12" />
      <path d="M8 12h12" />
      <path d="M8 18h12" />
      <circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconTimeline({ size = 16, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export function IconRoundtable({ size = 16, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="3.5" r="1.3" />
      <circle cx="19.3" cy="8.2" r="1.3" />
      <circle cx="17.8" cy="17.6" r="1.3" />
      <circle cx="6.2" cy="17.6" r="1.3" />
      <circle cx="4.7" cy="8.2" r="1.3" />
    </svg>
  );
}

export function IconSpark({ size = 16, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9Z" />
    </svg>
  );
}

export function IconSearch({ size = 15, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

export function IconBackup({ size = 15, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
      <polyline points="17 21 17 13 7 13 7 21" />
      <polyline points="7 3 7 8 15 8" />
    </svg>
  );
}

export function IconDownload({ size = 15, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}

export function IconUpload({ size = 15, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 15V3" />
      <path d="m7 8 5-5 5 5" />
      <path d="M5 20h14" />
    </svg>
  );
}

export function IconCopy({ size = 15, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="9" y="9" width="11" height="11" rx="1.5" />
      <path d="M5 15H4a1.5 1.5 0 0 1-1.5-1.5V4A1.5 1.5 0 0 1 4 2.5h9.5A1.5 1.5 0 0 1 15 4v1" />
    </svg>
  );
}

export function IconCheck({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="m5 12 4.5 4.5L19 7" />
    </svg>
  );
}

export function IconEye({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}

export function IconExternal({ size = 13, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M7 17 17 7" />
      <path d="M9 7h8v8" />
    </svg>
  );
}

export function IconShuffle({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M16 3h5v5" />
      <path d="M4 20 21 3" />
      <path d="M21 16v5h-5" />
      <path d="m15 15 6 6" />
      <path d="M4 4l5 5" />
    </svg>
  );
}

export function IconPlus({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function IconX({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export function IconArrowRight({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  );
}

export function IconShare({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="18" cy="5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="19" r="2.5" />
      <path d="m8.2 10.7 7.6-4.4" />
      <path d="m8.2 13.3 7.6 4.4" />
    </svg>
  );
}

export function IconPrint({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M6 9V3h12v6" />
      <rect x="4" y="9" width="16" height="8" rx="1.5" />
      <path d="M6 14h12v7H6z" />
    </svg>
  );
}

export function IconUser({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19.5c1.6-3.6 4.1-5 7-5s5.4 1.4 7 5" />
    </svg>
  );
}

export function IconBookmark({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M6.5 4h11v16L12 16l-5.5 4Z" />
    </svg>
  );
}

export function IconTrash({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="M6.5 7 7.5 20h9l1-13" />
    </svg>
  );
}

export function IconChevronLeft({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}

export function IconChevronRight({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function IconPlay({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <polygon points="7 5 19 12 7 19 7 5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconPause({ size = 14, className = "" }: IconProps) {
  return (
    <svg {...baseProps(size, className)}>
      <rect x="6.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="13.5" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconDilemmaGroup({
  groupId,
  size = 15,
  className = "",
}: {
  groupId: string;
  size?: number;
  className?: string;
}) {
  if (groupId === "self") {
    return (
      <svg {...baseProps(size, className)}>
        <circle cx="12" cy="12" r="8.5" />
        <polygon points="10 10 15.5 8.5 14 14 8.5 15.5" />
      </svg>
    );
  }
  if (groupId === "work") {
    return (
      <svg {...baseProps(size, className)}>
        <path d="M4 19h4v-5h4v-4h4V5h4" />
        <path d="M4 19h16" />
      </svg>
    );
  }
  if (groupId === "mind") {
    return (
      <svg {...baseProps(size, className)}>
        <polygon points="12 3 20 8.5 17 19 7 19 4 8.5" />
        <path d="M12 3v16" />
      </svg>
    );
  }
  return (
    <svg {...baseProps(size, className)}>
      <circle cx="12" cy="12" r="8.5" />
      <ellipse cx="12" cy="12" rx="3.8" ry="8.5" />
      <path d="M3.8 12h16.4" />
    </svg>
  );
}
