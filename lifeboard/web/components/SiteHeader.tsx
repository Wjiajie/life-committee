"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandIcon, BrandWordmark } from "@/components/BrandIdentity";
import { ThemeToggle } from "@/components/ThemeToggle";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import {
  openBackupCenter,
  openCommandSearch,
  useUserCache,
} from "@/lib/user-cache";

const NAV_ITEMS = [
  { href: "/atlas/", label: "思想星图" },
  { href: "/members/", label: "委员会图谱" },
  { href: "/articles/", label: "文章时间线" },
  { href: "/dilemmas/", label: "交战区" },
  { href: "/skill/", label: "Skill" },
  { href: "/about/", label: "关于" },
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
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/"
            aria-label={`LifeCommittee · 人生董事会（收录 ${authorCount} 位思想者）`}
            className="group inline-flex shrink-0 items-center gap-2.5 no-underline"
          >
            <BrandIcon
              size={30}
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <BrandWordmark variant="header" />
          </Link>
        </div>

        {/* 桌面主导航 */}
        <nav aria-label="主导航" className="hidden items-center gap-5 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1.5 text-[0.9rem] whitespace-nowrap no-underline transition-colors ${
                  active
                    ? "font-semibold text-text"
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
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={openCommandSearch}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border border-border bg-surface/70 px-2.5 text-xs text-text-2 transition-colors hover:border-control hover:text-text"
            aria-label="全站检索委员、文章、标签与困境（Ctrl+K）"
            title="全站快捷检索（⌘K）"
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
            <kbd
              aria-hidden="true"
              className="font-mono-num hidden text-[11px] leading-none text-text-3 xl:inline"
            >
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={openBackupCenter}
            className="hidden min-h-9 items-center justify-center rounded-[6px] border border-border bg-surface/70 px-2.5 text-xs text-text-2 transition-colors hover:border-control hover:text-text sm:inline-flex"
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
          </button>

          <ThemeToggle />

          <Link
            href="/board/"
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-[6px] border px-3 text-xs font-medium no-underline transition-colors ${
              isActive("/board/")
                ? "border-text bg-text text-bg"
                : "border-text/75 bg-transparent text-text hover:bg-text/6"
            }`}
            title="董事会圆桌（最多 7 席）与圆桌辩论 Prompt 生成"
          >
            {seatCount > 0 ? (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-accent"
              />
            ) : null}
            <span>圆桌</span>
            {seatCount > 0 ? (
              <span className="font-mono-num opacity-80">
                {seatCount}/{MAX_ROUNDTABLE_SEATS}
              </span>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-[6px] border border-border text-text-2 lg:hidden"
          >
            <span className="text-sm leading-none">{menuOpen ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          aria-label="移动端导航"
          className="border-t border-border bg-bg px-5 py-3 lg:hidden"
        >
          <ul className="flex flex-col text-sm">
            {[
              ...NAV_ITEMS,
              {
                href: "/board/",
                label: `董事会圆桌 (${seatCount}/${MAX_ROUNDTABLE_SEATS})`,
              },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-11 items-center justify-between border-b border-border/60 no-underline ${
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
            <li>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openBackupCenter();
                }}
                className="flex min-h-11 w-full items-center justify-between text-left text-text-2"
              >
                <span>本地数据备份与偏好</span>
                <span aria-hidden="true" className="text-xs text-text-3">
                  →
                </span>
              </button>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
