"use client";

import { useState } from "react";
import { IconPause, IconPlay } from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { PreviewTrigger } from "@/components/PreviewTrigger";
import type { ShowcaseMemberChip } from "@/lib/home-showcase";

type Props = {
  members: ShowcaseMemberChip[];
  totalCount: number;
};

function PortraitChip({
  member,
  decorative = false,
}: {
  member: ShowcaseMemberChip;
  decorative?: boolean;
}) {
  const inner = (
    <div className="flex w-[184px] shrink-0 items-center gap-2.5 rounded-[6px] border border-border bg-bg px-3 py-2.5 text-left transition-colors hover:border-accent">
      <Mark
        mark={member.mark}
        avatar={member.avatar}
        variant="circle"
        size={40}
        className="shrink-0"
      />
      <div className="min-w-0">
        <p className="font-serif-display truncate text-xs font-bold text-text">
          {member.name}
        </p>
        <p className="truncate text-[10.5px] text-text-3">{member.role}</p>
      </div>
    </div>
  );

  if (decorative) {
    return (
      <div aria-hidden="true" className="shrink-0 select-none">
        {inner}
      </div>
    );
  }

  return (
    <PreviewTrigger
      target={{ kind: "author", id: member.id }}
      className="shrink-0 rounded-[6px] no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      ariaLabel={`预览 ${member.name} 档案`}
      title={`预览 ${member.name} 档案`}
    >
      {inner}
    </PreviewTrigger>
  );
}

export function HomePortraitRibbon({
  members,
  totalCount,
}: Props) {
  const [paused, setPaused] = useState(false);
  const rowA = members.slice(0, 9);
  const rowB = members.slice(9, 18);

  return (
    <div className="flex h-full min-w-0 flex-col gap-5 overflow-hidden rounded-[6px] border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3.5">
        <div>
          <p className="font-mono-num text-[11px] tracking-[0.12em] text-accent">
            THINKER ARCHIVE · {totalCount} 位跨领域思想者名录
          </p>
          <h3 className="font-serif-display mt-1 text-xl font-bold text-text">
            走近每一位思想者，随手翻阅人物档案。
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "继续肖像画廊滚动" : "暂停肖像画廊滚动"}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-bg px-3 text-xs font-medium text-text-2 transition-colors hover:border-control hover:text-text"
        >
          {paused ? <IconPlay size={12} /> : <IconPause size={12} />}
          <span>{paused ? "继续" : "暂停"}</span>
        </button>
      </div>

      <div
        data-paused={paused ? "true" : "false"}
        className="portrait-marquee-host relative my-auto space-y-3 overflow-hidden py-1"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-surface to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-surface to-transparent"
        />

        <div className="portrait-marquee-track gap-3" data-dir="left">
          {rowA.map((m) => (
            <PortraitChip key={`a1-${m.id}`} member={m} />
          ))}
          {rowA.map((m) => (
            <PortraitChip key={`a2-${m.id}`} member={m} decorative />
          ))}
        </div>

        <div className="portrait-marquee-track gap-3" data-dir="right">
          {rowB.map((m) => (
            <PortraitChip key={`b1-${m.id}`} member={m} />
          ))}
          {rowB.map((m) => (
            <PortraitChip key={`b2-${m.id}`} member={m} decorative />
          ))}
        </div>
      </div>

      <p className="mt-4 text-xs text-text-3">
        悬停或聚焦任意卡片时画廊自动暂停，点击可就地展开人物简介、代表长文与思想脉络。
      </p>
    </div>
  );
}
