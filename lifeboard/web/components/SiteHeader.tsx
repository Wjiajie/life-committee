"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useSavedStore } from "@/lib/saved-storage";

const NAV_ITEMS = [
  { href: "/", label: "探索" },
  { href: "/members/", label: "委员会" },
  { href: "/dilemmas/", label: "困境馆" },
  { href: "/skill/", label: "Skill" },
  { href: "/about/", label: "关于" },
];

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const saved = useSavedStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const savedCount = saved.members.length;

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href.replace(/\/$/, ""));
  };

  return (
    <header className="sticky top-0 z-30 border-b border-rule/90 bg-paper/92 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 no-underline"
        >
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded-[1px] bg-cinnabar font-serif text-xs font-semibold leading-none text-paper transition-transform duration-200 group-hover:scale-105"
          >
            董
          </span>
          <span className="font-serif text-lg font-semibold tracking-tight text-ink">
            人生董事会
          </span>
          <span className="font-mono-num hidden text-[10px] tracking-[0.2em] text-ink-3 sm:inline">
            LIFE COMMITTEE
          </span>
        </Link>

        {/* 桌面导航 */}
        <nav
          aria-label="主导航"
          className="hidden items-center gap-6 text-sm md:flex"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`no-underline transition-colors ${
                isActive(item.href)
                  ? "font-medium text-ink"
                  : "text-ink-2 hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/board/"
            className={`inline-flex items-center gap-1.5 rounded-[2px] border px-2.5 py-1 text-xs no-underline transition-colors ${
              isActive("/board/")
                ? "border-cinnabar text-cinnabar"
                : "border-rule text-ink-2 hover:border-control hover:text-ink"
            }`}
          >
            <span>我的收藏</span>
            {savedCount > 0 ? (
              <span className="font-mono-num text-cinnabar">· {savedCount}</span>
            ) : null}
          </Link>
        </nav>

        {/* 移动端操作区 */}
        <div className="flex items-center gap-2 md:hidden">
          <Link
            href="/board/"
            className="inline-flex items-center gap-1 rounded-[2px] border border-rule px-2.5 py-1 text-xs text-ink-2 no-underline"
          >
            <span>收藏</span>
            {savedCount > 0 ? (
              <span className="font-mono-num text-cinnabar">{savedCount}</span>
            ) : null}
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "关闭导航菜单" : "打开导航菜单"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-rule text-ink-2"
          >
            <span className="text-sm leading-none">{menuOpen ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav
          aria-label="移动端导航"
          className="border-t border-rule bg-paper px-5 py-3 md:hidden"
        >
          <ul className="flex flex-col gap-1 text-sm">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`block py-2 no-underline ${
                    isActive(item.href) ? "font-medium text-ink" : "text-ink-2"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
