"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Mark";
import { MAX_ROUNDTABLE_SEATS } from "@/lib/cache-core";
import {
  getCachedMembersIndex,
  loadMembersIndexClient,
} from "@/lib/client-catalog";
import type { MemberCardItem } from "@/lib/types";
import {
  OPEN_TRAY_EVENT,
  openBackupCenter,
  useUserCache,
} from "@/lib/user-cache";

const LazyRoundtableDeskDrawer = dynamic(
  () =>
    import("@/components/RoundtableDeskDrawer").then(
      (m) => m.RoundtableDeskDrawer,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="border-t border-border py-6 text-center text-xs text-text-3">
        正在展开董事会圆桌工作区……
      </div>
    ),
  },
);

export function RoundtableDeskTray() {
  const pathname = usePathname() || "/";
  const cache = useUserCache();
  const [expanded, setExpanded] = useState(false);
  const [membersById, setMembersById] = useState<
    Record<string, MemberCardItem> | null
  >(() => getCachedMembersIndex()?.byId ?? null);

  const seats = cache.data.roundtableSeats;

  // 仅当有席位需要在折叠条展示头像与姓名时，复用轻量共享委员索引（避免下载完整 preview-corpus）
  useEffect(() => {
    if (seats.length === 0 || membersById) return;
    const cached = getCachedMembersIndex();
    if (cached) {
      const id = window.requestAnimationFrame(() =>
        setMembersById(cached.byId),
      );
      return () => window.cancelAnimationFrame(id);
    }
    let alive = true;
    loadMembersIndexClient()
      .then((bundle) => {
        if (alive) setMembersById(bundle.byId);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [seats.length, membersById, pathname, expanded]);

  useEffect(() => {
    const onOpenTray = () => setExpanded(true);
    window.addEventListener(OPEN_TRAY_EVENT, onOpenTray);
    return () => window.removeEventListener(OPEN_TRAY_EVENT, onOpenTray);
  }, []);

  if (pathname.startsWith("/board")) {
    return null;
  }

  return (
    <aside
      aria-label="董事会圆桌席位托盘"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 shadow-[0_-8px_32px_rgba(58,47,39,0.14)] backdrop-blur-md"
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex min-h-12 items-center justify-between gap-2 py-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
            <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-text">
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  seats.length > 0 ? "bg-accent" : "border border-control"
                }`}
              />
              <span className="font-serif-display hidden sm:inline">
                董事会圆桌
              </span>
              <span className="font-serif-display sm:hidden">圆桌</span>
              <span className="font-mono-num shrink-0 rounded-[5px] border border-accent/50 bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] text-accent-soft-text">
                <span className="hidden sm:inline">
                  {seats.length} / {MAX_ROUNDTABLE_SEATS} 席
                </span>
                <span className="sm:hidden">
                  {seats.length}/{MAX_ROUNDTABLE_SEATS}
                </span>
              </span>
            </span>

            <div className="hidden min-w-0 items-center gap-1.5 overflow-hidden md:flex">
              {seats.slice(0, 5).map((s, idx) => {
                const a = membersById?.[s.id];
                return (
                  <span
                    key={s.id}
                    className="inline-flex shrink-0 items-center gap-1 rounded-[5px] border border-border bg-bg px-1.5 py-0.5 text-[11px] text-text-2"
                  >
                    {a ? (
                      <Mark
                        mark={a.mark}
                        avatar={a.avatar}
                        variant="circle"
                        size={15}
                      />
                    ) : null}
                    <span className="max-w-[64px] truncate">
                      {a?.name || `席位 #${idx + 1}`}
                    </span>
                  </span>
                );
              })}
              {seats.length > 5 ? (
                <span className="font-mono-num shrink-0 rounded-[5px] border border-border bg-surface-2 px-1.5 py-0.5 text-[10.5px] text-text-3">
                  +{seats.length - 5}
                </span>
              ) : null}
              {seats.length === 0 ? (
                <span className="truncate text-[11.5px] text-text-3">
                  最多 7 席 · 动态分阵营
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={openBackupCenter}
              className="hidden min-h-8 items-center rounded-[6px] border border-border bg-bg px-2.5 text-xs text-text-2 transition-colors hover:border-control hover:text-text sm:inline-flex"
            >
              本地备份
            </button>
            <Link
              href="/board/"
              className="inline-flex min-h-8 items-center whitespace-nowrap rounded-[6px] border border-border bg-bg px-2 text-xs text-text-2 no-underline transition-colors hover:border-control hover:text-text sm:px-2.5"
            >
              <span className="hidden sm:inline">圆桌议事厅 →</span>
              <span className="sm:hidden">议事厅 →</span>
            </Link>
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((v) => !v)}
              className="btn-primary min-h-8 whitespace-nowrap px-2.5 py-1 text-xs sm:px-3"
            >
              <span className="hidden sm:inline">
                {expanded ? "收起圆桌 ▼" : "圆桌 Prompt ▲"}
              </span>
              <span className="sm:hidden">
                {expanded ? "收起 ▼" : "Prompt ▲"}
              </span>
            </button>
          </div>
        </div>

        {expanded ? (
          <LazyRoundtableDeskDrawer onCloseDrawer={() => setExpanded(false)} />
        ) : null}
      </div>
    </aside>
  );
}
