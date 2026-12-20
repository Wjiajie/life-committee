"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { openCommandSearch } from "@/components/CommandSearch";
import { ThemeToggle } from "@/components/ThemeToggle";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import { openBackupCenter, useUserCache } from "@/lib/user-cache";

const NAV_ITEMS = [
  { href: "/", label: "探索" },
  { href: "/atlas/", label: "思想星图" },
  { href: "/members/", label: "委员会图谱" },
  { href: "/articles/", label: "文章时间线" },
  { href: "/dilemmas/", label: "交战区" },
  { href: "/skill/", label: "Skill" },
];

type Props = {
  authorCount: number;
};

export function SiteHeader({ authorCount }: Props) {
  const pathname = usePathname() || "/";
  const cache = useUserCache();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const seatCount = cache.data.roundtableSeats.length;

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href.replace(/\/$/, ""));
  };

  // scroll-state container query 渐进增强兜底（Firefox / Safari）
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (CSS.supports("container-type", "scroll-state")) return;
    const bar = headerRef.current;
    if (!bar) return;
    let lastY = window.scrollY;
    const onScroll = () => {
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      const y = Math.max(0, Math.min(window.scrollY, maxScroll));
      if (y === lastY) return;
      bar.classList.toggle("is-hidden", y > lastY && y > bar.offsetHeight + 8);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      ref={headerRef}
      data-menu-open={menuOpen ? "true" : "false"}
      className="site-header"
    >
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2 px-3.5 sm:gap-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            className="group inline-flex shrink-0 items-center gap-2 no-underline sm:gap-2.5"
          >
            <span
              aria-hidden="true"
              className="font-serif-display flex h-7 w-7 items-center justify-center rounded-[3px] bg-accent text-xs font-bold leading-none text-accent-fg transition-transform duration-150 group-hover:scale-105"
            >
              董
            </span>
            <span className="font-serif-display text-[0.94rem] font-bold tracking-tight text-text sm:text-[1.02rem]">
              人生董事会
            </span>
          </Link>
          <span className="font-mono-num hidden rounded-[2px] border border-border bg-surface-2 px-2 py-0.5 text-[11px] tracking-[0.08em] text-text-3 xl:inline">
            ATLAS {authorCount}
          </span>
        </div>

        {/* 桌面导航 */}
        <nav aria-label="主导航" className="hidden items-center gap-4 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1.5 text-sm whitespace-nowrap no-underline transition-colors ${
                  active
                    ? "font-semibold text-text"
                    : "text-text-2 hover:text-text"
                }`}
              >
                {item.label}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[2px] bg-accent"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* 右侧工具栏 */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={openCommandSearch}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[3px] border border-border bg-bg px-2.5 text-xs text-text-2 transition-colors hover:border-control hover:text-text"
            aria-label="全站检索委员、文章、标签与困境（Ctrl+K）"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <span className="hidden md:inline">检索</span>
            <kbd className="font-mono-num hidden rounded-[2px] border border-border bg-surface-2 px-1 py-0.5 text-[11px] leading-none text-text-3 xl:inline">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={openBackupCenter}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[3px] border border-border bg-bg px-2.5 text-xs text-text-2 transition-colors hover:border-control hover:text-text"
            title="浏览器缓存偏好与本地数据备份/恢复"
            aria-label="打开浏览器缓存与本地数据备份面板"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            <span className="hidden md:inline">备份</span>
          </button>

          <ThemeToggle />

          <Link
            href="/board/"
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-[3px] border px-2.5 text-xs no-underline transition-colors ${
              isActive("/board/")
                ? "border-accent bg-[var(--accent-soft)] font-semibold text-accent-soft-text"
                : "border-border bg-bg text-text-2 hover:border-accent hover:text-accent"
            }`}
            title="董事会圆桌（最多 7 席）与圆桌辩论 Prompt 生成"
          >
            {seatCount > 0 ? (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-accent"
              />
            ) : null}
            <span className="hidden sm:inline">圆桌</span>
            <span className="font-mono-num">
              {seatCount}/{MAX_ROUNDTABLE_SEATS}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-[3px] border border-border text-text-2 lg:hidden"
          >
            <span className="text-sm leading-none">{menuOpen ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          aria-label="移动端导航"
          className="border-t border-border bg-surface px-5 py-2 lg:hidden"
        >
          <ul className="flex flex-col text-sm">
            {[
              ...NAV_ITEMS,
              { href: "/board/", label: `董事会圆桌 (${seatCount}/${MAX_ROUNDTABLE_SEATS})` },
              { href: "/about/", label: "关于与版权" },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-11 items-center justify-between border-b border-border/60 no-underline last:border-b-0 ${
                    isActive(item.href)
                      ? "font-semibold text-accent"
                      : "text-text-2"
                  }`}
                >
                  <span>{item.label}</span>
                  <span aria-hidden="true" className="text-xs text-text-3">
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
