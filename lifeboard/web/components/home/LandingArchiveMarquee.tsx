"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandWordmark } from "@/components/BrandIdentity";
import {
  LandingMemberDialog,
  type LandingMemberSpotlight,
} from "@/components/home/LandingMemberDialog";
import { resolveAvatarWebp } from "@/lib/avatar-sources";
import type { ShowcaseMemberChip } from "@/lib/home-showcase";

type Props = {
  members: ShowcaseMemberChip[];
  totalCount: number;
  cliInstall: string;
};

function MarqueeTrack({
  list,
  dir,
  onPick,
}: {
  list: ShowcaseMemberChip[];
  dir: "left" | "right";
  onPick: (member: ShowcaseMemberChip) => void;
}) {
  return (
    <div className="archive-marquee-row" data-dir={dir}>
      {[0, 1].map((copyIdx) => (
        <div
          key={copyIdx}
          aria-hidden={copyIdx === 1 || undefined}
          className="flex gap-4 pr-4"
        >
          {list.map((m) => {
            const webp = resolveAvatarWebp(m.avatar);
            return (
              <button
                key={`${copyIdx}-${m.id}`}
                type="button"
                tabIndex={copyIdx === 1 ? -1 : 0}
                onClick={() => onPick(m)}
                aria-label={`查看思想者 ${m.name}`}
                className="archive-marquee-face"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={webp?.src384 ?? m.avatar ?? ""}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function LandingArchiveMarquee({
  members,
  totalCount,
  cliInstall,
}: Props) {
  const [paused, setPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [copied, setCopied] = useState(false);
  const [spotlight, setSpotlight] = useState<LandingMemberSpotlight | null>(
    null,
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const half = Math.ceil(members.length / 2);
  const rowA = members.slice(0, half);
  const rowB = members.slice(half);

  async function handleCopyCli() {
    try {
      await navigator.clipboard.writeText(cliInstall);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <>
      {/* 全宽玫瑰陶土双排反向横向滚动长廊 + 超大艺术字 LifeCommittee */}
      <section
        aria-label="跨领域思想者肖像画廊"
        data-paused={paused ? "true" : "false"}
        className="archive-marquee-host reveal-on-scroll pt-10"
      >
        <div className="archive-marquee-band">
          <MarqueeTrack list={rowA} dir="left" onPick={setSpotlight} />
          <MarqueeTrack list={rowB} dir="right" onPick={setSpotlight} />
          <div className="pointer-events-none absolute inset-0 grid place-items-center px-4">
            <BrandWordmark variant="banner" />
          </div>
        </div>

        <div className="mx-auto flex max-w-[1200px] flex-wrap items-end justify-between gap-8 px-5 pt-12 sm:px-10 sm:pt-14">
          <div className="max-w-[38em] space-y-3">
            <h2 className="font-serif-display text-2xl font-semibold tracking-[0.06em] text-text sm:text-[2rem]">
              {totalCount} 位跨领域思想者名录
            </h2>
            <p className="text-[0.94rem] leading-[1.85] text-text-2">
              横跨哲学、科学、产品实践与 AI 前沿，按受控标签与发表脉络悉心编目，辅以统一银盐水墨肖像与人物档案，致敬值得反复重读的真知。
            </p>
          </div>

          <div className="flex items-center gap-6">
            <Link href="/members/" className="btn-primary">
              走近全部委员档案
            </Link>
            {!prefersReducedMotion ? (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="border-b border-border pb-0.5 text-sm text-text-2 transition-colors hover:border-text hover:text-text"
              >
                {paused ? "继续" : "暂停"}
              </button>
            ) : null}
          </div>
        </div>
      </section>

      {/* AI Skill 接入收口（复古铜版土星插画居中） */}
      <section className="reveal-on-scroll mx-auto grid max-w-[1200px] grid-cols-1 justify-items-center gap-6 px-5 py-24 text-center sm:px-10 sm:py-32">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/sky/planet.webp"
          alt=""
          width={210}
          height={98}
          loading="lazy"
          className="hero-celestial-img h-auto w-[190px] opacity-90 sm:w-[210px]"
        />
        <h2 className="font-serif-display text-2xl font-semibold tracking-[0.06em] text-text sm:text-[2rem]">
          将完整文献库接入你的 AI 助手
        </h2>
        <p className="max-w-[36em] text-[0.94rem] leading-[1.85] text-text-2">
          悬停任意学者、篇目或思维模型即可就地查阅双层注释卡；亦可通过一行命令接入公开 Skill，在你的 AI 助手中基于真实文献展开请教。
        </p>

        <div className="flex w-full min-w-0 max-w-full flex-col items-stretch gap-3 rounded-[8px] border border-border bg-surface px-4 py-3 shadow-[0_8px_24px_-18px_rgba(58,47,39,0.28)] sm:w-auto sm:flex-row sm:items-center sm:gap-4 sm:pl-6 sm:pr-3">
          <code className="min-w-0 max-w-full break-words whitespace-normal font-mono text-xs leading-relaxed text-text sm:overflow-x-auto sm:whitespace-nowrap sm:text-[13px]">
            {cliInstall}
          </code>
          <button
            type="button"
            onClick={handleCopyCli}
            className="btn-primary min-h-9 shrink-0 px-4 py-1.5 text-xs"
          >
            {copied ? "已复制 ✓" : "复制"}
          </button>
        </div>

        <Link
          href="/skill/"
          className="border-b border-border pb-0.5 text-sm text-text-2 no-underline transition-colors hover:border-text hover:text-text"
        >
          查看 Skill 安装指南 →
        </Link>
      </section>

      <LandingMemberDialog
        member={spotlight}
        onClose={() => setSpotlight(null)}
      />
    </>
  );
}
