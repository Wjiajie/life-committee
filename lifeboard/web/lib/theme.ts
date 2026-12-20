export const THEME_STORAGE_KEY = "color-scheme";
export const THEME_CHANGE_EVENT = "lifeboard-theme-change";

export type ThemeOverride = "light" | "dark" | null;

/**
 * 极简同步内联脚本：放在 <meta name="color-scheme" content="light dark"> 紧下方，
 * 首帧渲染前同步 localStorage 覆盖值，防止亮/暗闪烁。
 */
export const THEME_INIT_SCRIPT = `try{var v=localStorage.getItem("${THEME_STORAGE_KEY}");var m=document.querySelector('meta[name="color-scheme"]');if(!m){m=document.createElement("meta");m.name="color-scheme";m.content="light dark";document.head.appendChild(m);}if(v==="light"||v==="dark"){m.content=v;document.documentElement.dataset.theme=v;}else{delete document.documentElement.dataset.theme;}}catch(e){}`;

function getMetaEl(): HTMLMetaElement | null {
  if (typeof document === "undefined") return null;
  const all = document.querySelectorAll<HTMLMetaElement>(
    'meta[name="color-scheme"]',
  );
  if (!all.length) return null;
  // 清理偶发重复标签，保证仅剩唯一 <meta name="color-scheme">
  for (let i = 1; i < all.length; i++) all[i].remove();
  return all[0];
}

export function getStoredTheme(): ThemeOverride {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(THEME_STORAGE_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

export function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

let switchingRaf1: number | null = null;
let switchingRaf2: number | null = null;

export function applyMetaTheme(override: ThemeOverride): void {
  const meta = getMetaEl();
  if (meta) {
    meta.content = override ?? "light dark";
  }
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    if (typeof window !== "undefined") {
      if (switchingRaf1 !== null) {
        window.cancelAnimationFrame(switchingRaf1);
        switchingRaf1 = null;
      }
      if (switchingRaf2 !== null) {
        window.cancelAnimationFrame(switchingRaf2);
        switchingRaf2 = null;
      }
    }
    root.dataset.themeSwitching = "true";
    if (override === "light" || override === "dark") {
      root.dataset.theme = override;
    } else {
      delete root.dataset.theme;
    }
    if (typeof window !== "undefined") {
      void window.getComputedStyle(root).backgroundColor;
      switchingRaf1 = window.requestAnimationFrame(() => {
        switchingRaf1 = null;
        switchingRaf2 = window.requestAnimationFrame(() => {
          switchingRaf2 = null;
          delete root.dataset.themeSwitching;
        });
      });
    } else {
      delete root.dataset.themeSwitching;
    }
  }
}

export function setThemePreference(pref: "system" | "light" | "dark"): void {
  const nextOverride: ThemeOverride = pref === "system" ? null : pref;
  try {
    if (nextOverride === null) {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextOverride);
    }
  } catch {
    // 隐私模式或存储受限时仍更新当前文档的 <meta>
  }
  applyMetaTheme(nextOverride);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }
}

export function getActiveThemeOverride(): ThemeOverride {
  const stored = getStoredTheme();
  if (stored !== null) return stored;
  if (typeof document !== "undefined") {
    const attr = document.documentElement.dataset.theme;
    if (attr === "light" || attr === "dark") return attr;
  }
  const meta = getMetaEl();
  if (!meta) return null;
  return meta.content === "light" || meta.content === "dark"
    ? meta.content
    : null;
}

/**
 * 两态切换（底层三态模型），返回切换后的实际主题与对应偏好值：
 * - 目标色系 = 当前实际渲染色系的反面（优先读 localStorage，受限时回退读 <meta> 避免隐私模式失效）
 * - 若目标与系统当前偏好不同，持久化写入 literal 值
 * - 若目标与系统当前偏好一致，删除 localStorage 键，恢复跟随系统
 */
export function toggleThemeWithPreference(): {
  target: "light" | "dark";
  preference: "system" | "light" | "dark";
} {
  const sys = getSystemTheme();
  const currentOverride = getActiveThemeOverride();
  const current = currentOverride ?? sys;
  const target: "light" | "dark" = current === "dark" ? "light" : "dark";
  const nextOverride: ThemeOverride = target === sys ? null : target;
  const preference: "system" | "light" | "dark" = nextOverride ?? "system";

  try {
    if (nextOverride === null) {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextOverride);
    }
  } catch {
    // 隐私模式或存储受限时仍更新当前文档的 <meta>
  }

  applyMetaTheme(nextOverride);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }
  return { target, preference };
}

export function toggleTheme(): "light" | "dark" {
  return toggleThemeWithPreference().target;
}

export function subscribeThemeStorage(): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === THEME_STORAGE_KEY) {
      applyMetaTheme(getStoredTheme());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}
