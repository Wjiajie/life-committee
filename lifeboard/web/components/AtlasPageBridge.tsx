"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AtlasLoadingSkeleton } from "@/components/atlas/AtlasLoadingSkeleton";
import { StarAtlasClient } from "@/components/StarAtlasClient";
import {
  getCachedMembersIndex,
  loadMembersIndexClient,
} from "@/lib/client-catalog";
import type {
  AtlasMemberNode,
  AtlasMode,
  DilemmaGroup,
  TagDef,
} from "@/lib/types";

type Props = {
  groups: DilemmaGroup[];
  tags: TagDef[];
  totalMembers: number;
};

export function AtlasPageBridge({ groups, tags, totalMembers }: Props) {
  const params = useSearchParams();
  const rawMode = params.get("mode");
  const initialMode: AtlasMode | undefined =
    rawMode === "sectors" || rawMode === "zones" ? rawMode : undefined;
  const tagId = params.get("tag") || undefined;
  const zoneId = params.get("zone") || undefined;
  const sectorId = params.get("sector") || undefined;

  const [members, setMembers] = useState<AtlasMemberNode[] | null>(
    () => getCachedMembersIndex()?.atlasMembers ?? null,
  );
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (members) return;
    let alive = true;
    loadMembersIndexClient()
      .then((bundle) => {
        if (alive) setMembers(bundle.atlasMembers);
      })
      .catch(() => {
        if (alive) setLoadError("思想星图坐标未能载入，请刷新重试。");
      });
    return () => {
      alive = false;
    };
  }, [members]);

  if (loadError) {
    return (
      <div className="space-y-3 rounded-[10px] border border-border bg-surface p-12 text-center text-sm shadow-[0_8px_24px_-18px_rgba(58,47,39,0.2)]">
        <p className="text-accent">{loadError}</p>
        <button
          type="button"
          onClick={() => {
            setLoadError(null);
            loadMembersIndexClient()
              .then((bundle) => setMembers(bundle.atlasMembers))
              .catch(() => setLoadError("思想星图坐标未能载入，请刷新重试。"));
          }}
          className="btn-ghost text-xs"
        >
          重新载入星图
        </button>
      </div>
    );
  }

  if (!members) {
    return <AtlasLoadingSkeleton immersive totalMembers={totalMembers} />;
  }

  return (
    <StarAtlasClient
      key={`${rawMode || ""}-${sectorId || ""}-${tagId || ""}-${zoneId || ""}`}
      members={members}
      groups={groups}
      tags={tags}
      immersive
      initialMode={initialMode}
      initialFocusSectorId={sectorId}
      initialFocusTagId={tagId}
      initialFocusZoneId={zoneId}
    />
  );
}
