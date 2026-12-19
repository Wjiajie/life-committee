"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { openCommandSearch } from "@/components/CommandSearch";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useSavedStore } from "@/lib/saved-storage";

const NAV_ITEMS = [
  { href: "/", label: "探索" },
  { href: "/articles/", label: "文章时间线" },
  { href: "/members/", label: "委员会" },
  { href: "/dilemmas/", label: "困境馆" },
  { href: "/skill/", label: "Skill" },
  { href: "/about/", label: "关于" },
];

type Props = {
  authorCount: number;
};

export function SiteHeader({ authorCount }: Props) {
  const pathname = usePathname() || "/";
  const saved = useSavedStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const savedCount = saved.members.length;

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
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-3 px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            className="group inline-flex shrink-0 items-center gap-2.5 no-underline"
          >
            <span
              aria-hidden="true"
              className="flex h-7 w-7 items-center justify-center rounded-[3px] bg-accent text-xs font-semibold leading-none text-accent-fg transition-transform duration-150 group-hover:scale-105"
            >
              董
            </span>
            <span className="text-[0.98rem] font-semibold tracking-tight text-text">
              人生董事会
            </span>
          </Link>
          <span className="font-mono-num hidden rounded-[2px] border border-border bg-surface-2 px-2 py-0.5 text-xs tracking-[0.08em] text-text-3 lg:inline">
            INDEX {authorCount}
          </span>
        </div>

        {/* 桌面导航 */}
        <nav aria-label="主导航" className="hidden items-center gap-5 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1.5 text-sm whitespace-nowrap no-underline transition-colors ${
                  active
                    ? "font-medium text-text"
                    : "text-text-2 hover:text-text"
                }`}
              >
                {item.label}
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-accent"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* 右侧工具栏 */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={openCommandSearch}
            className="inline-flex min-h-9 items-center gap-2 rounded-[3px] border border-border bg-bg px-2.5 text-xs text-text-2 transition-colors hover:border-control hover:text-text"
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
            <span className="hidden sm:inline">全站检索</span>
            <kbd className="font-mono-num hidden rounded-[2px] border border-border bg-surface-2 px-1.5 py-0.5 text-xs leading-none text-text-3 md:inline">
              ⌘K
            </kbd>
          </button>

          <ThemeToggle />

          <Link
            href="/board/"
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-[3px] border px-2.5 text-xs no-underline transition-colors ${
              isActive("/board/")
                ? "border-accent bg-[var(--accent-soft)] font-medium text-accent-soft-text"
                : "border-border text-text-2 hover:border-control hover:text-text"
            }`}
          >
            {savedCount > 0 ? (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-accent"
              />
            ) : null}
            <span className="hidden sm:inline">收藏</span>
            <span className="font-mono-num">{savedCount}</span>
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
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-11 items-center justify-between border-b border-border/60 no-underline last:border-b-0 ${
                    isActive(item.href)
                      ? "font-medium text-accent"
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
