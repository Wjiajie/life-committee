"use client";

import { useSearchParams } from "next/navigation";
import { StarAtlasClient } from "@/components/StarAtlasClient";
import type { AtlasMemberNode, AtlasMode, DilemmaGroup, TagDef } from "@/lib/types";

type Props = {
  members: AtlasMemberNode[];
  groups: DilemmaGroup[];
  tags: TagDef[];
};

export function AtlasPageBridge({ members, groups, tags }: Props) {
  const params = useSearchParams();
  const rawMode = params.get("mode");
  const initialMode: AtlasMode | undefined =
    rawMode === "sectors" || rawMode === "zones" ? rawMode : undefined;
  const tagId = params.get("tag") || undefined;
  const zoneId = params.get("zone") || undefined;

  return (
    <StarAtlasClient
      key={`${rawMode || ""}-${tagId || ""}-${zoneId || ""}`}
      members={members}
      groups={groups}
      tags={tags}
      immersive
      initialMode={initialMode}
      initialFocusTagId={tagId}
      initialFocusZoneId={zoneId}
    />
  );
}
