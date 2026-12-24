"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import {
  getCachedMembersIndex,
  loadMembersIndexClient,
} from "@/lib/client-catalog";
import type { AtlasMemberNode, DilemmaGroup, TagDef } from "@/lib/types";

const LazyStarAtlasClient = dynamic(
  () =>
    import("@/components/StarAtlasClient").then((mod) => mod.StarAtlasClient),
  {
    ssr: false,
    loading: () => <AtlasLoadingSkeleton />,
  },
);

type Props = {
  groups: DilemmaGroup[];
  tags: TagDef[];
  totalMembers: number;
};

export function AtlasLoadingSkeleton({
  immersive = false,
  totalMembers,
}: {
  immersive?: boolean;
  totalMembers?: number;
}) {
  return (
    <div className="space-y-4" aria-busy="true">
      <div className="h-[62px] rounded-[8px] border border-border bg-surface/80" />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div
            data-atlas-theme="archival"
            className="star-atlas-viewport flex aspect-[1000/720] w-full flex-col items-center justify-center rounded-[10px] text-center font-mono text-xs text-text-2"
          >
            <span className="tracking-[0.16em] text-accent">PLANISPHERE ATLAS</span>
            <span className="mt-2 text-[11px] opacity-75">
              正在装载{totalMembers ? ` ${totalMembers} 位委员` : ""}思想星盘坐标……
            </span>
          </div>
        </div>
        <div
          className={`rounded-[10px] border border-border bg-surface p-4 lg:col-span-5 ${
            immersive ? "lg:h-[796px]" : "lg:h-[756px]"
          }`}
        >
          <div className="h-4 w-32 rounded bg-surface-2" />
          <div className="mt-2 h-5 w-48 rounded bg-surface-2" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-[100px] rounded-[2px] border border-border/60 bg-bg/60"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 首页思想星图按需懒加载包装：
 * - 避免将 450KB 委员全量数据和星图 JS 阻塞首页 Hero 首屏 HTML/RSC；
 * - 距视口 350px 内（或通过 #star-atlas 锚点直达、或共享缓存已热）即无缝挂载。
 */
export function HomeStarAtlasSection({ groups, tags, totalMembers }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [members, setMembers] = useState<AtlasMemberNode[] | null>(
    () => getCachedMembersIndex()?.atlasMembers ?? null,
  );
  const [shouldLoad, setShouldLoad] = useState<boolean>(
    () => Boolean(getCachedMembersIndex()),
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (shouldLoad) return;
    if (typeof window !== "undefined" && window.location.hash === "#star-atlas") {
      const id = window.requestAnimationFrame(() => setShouldLoad(true));
      return () => window.cancelAnimationFrame(id);
    }
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      const id = window.requestAnimationFrame(() => setShouldLoad(true));
      return () => window.cancelAnimationFrame(id);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          io.disconnect();
        }
      },
      { rootMargin: "350px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldLoad]);

  useEffect(() => {
    if (!shouldLoad || members) return;
    let alive = true;
    loadMembersIndexClient()
      .then((bundle) => {
        if (alive) setMembers(bundle.atlasMembers);
      })
      .catch(() => {
        if (alive) setLoadError("星图索引未能载入，请刷新重试。");
      });
    return () => {
      alive = false;
    };
  }, [shouldLoad, members]);

  return (
    <div ref={hostRef}>
      {loadError ? (
        <div className="space-y-3 rounded-[4px] border border-border bg-surface p-10 text-center text-xs">
          <p className="text-accent">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setLoadError(null);
              loadMembersIndexClient()
                .then((bundle) => setMembers(bundle.atlasMembers))
                .catch(() => setLoadError("星图索引未能载入，请刷新重试。"));
            }}
            className="btn-ghost text-xs"
          >
            重新载入星图
          </button>
        </div>
      ) : members ? (
        <LazyStarAtlasClient members={members} groups={groups} tags={tags} />
      ) : (
        <AtlasLoadingSkeleton totalMembers={totalMembers} />
      )}
    </div>
  );
}
