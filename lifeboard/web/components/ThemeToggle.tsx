"use client";

import { useEffect } from "react";
import {
  subscribeThemeStorage,
  toggleThemeWithPreference,
} from "@/lib/theme";
import { updateUserPreferences } from "@/lib/user-cache";

export function ThemeToggle() {
  useEffect(() => subscribeThemeStorage(), []);

  function handleToggle() {
    const { preference } = toggleThemeWithPreference();
    updateUserPreferences({ theme: preference });
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-[6px] border border-border bg-surface/70 px-2 text-text-2 transition-colors hover:border-control hover:bg-surface-2 hover:text-text"
      title="切换昼 / 夜主题"
    >
      {/* 亮色态显示月亮图标（提示切到暗色沙龙） */}
      <span className="show-when-light items-center gap-1.5">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
        <span className="sr-only">切换为夜间古铜天文台主题</span>
      </span>

      {/* 暗色态显示太阳图标（提示切到昼间宣纸书阁） */}
      <span className="show-when-dark items-center gap-1.5">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
        <span className="sr-only">切换为昼间宣纸书阁主题</span>
      </span>
    </button>
  );
}
