"use client";

import { useEffect, useRef } from "react";
import { IconArrowRight, IconShuffle, IconX } from "@/components/Icons";
import { Mark } from "@/components/Mark";
import { RoundtableSeatButton } from "@/components/RoundtableSeatButton";
import { SmartLink } from "@/components/SmartLink";
import type { MarkDef } from "@/lib/types";

export type LandingMemberSpotlight = {
  id: string;
  name: string;
  name_en?: string | null;
  role: string;
  quote_hook: string;
  when_to_consult?: string;
  avatar: string | null;
  mark?: MarkDef;
  lens?: string[];
  article_count: number;
};

type Props = {
  member: LandingMemberSpotlight | null;
  onClose: () => void;
  onAnother?: () => void;
};

/**
 * 首页复古精装人物偶遇卡片弹框（原生 <dialog> top-layer）：
 * 供 Hero 漂浮肖像点击、「随手摘一颗星」、古典星盘点选、横向长廊点选共用。
 */
export function LandingMemberDialog({ member, onClose, onAnother }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (member && !dlg.open) {
      dlg.showModal();
    } else if (!member && dlg.open) {
      dlg.close();
    }
  }, [member]);

  // Safari 等暂不支持 <dialog closedby="any"> 的点击遮罩轻关闭兜底（双端校验，防止框选文本误关）
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg || "closedBy" in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dlg.close();
    };
    dlg.addEventListener("pointerdown", onDown);
    dlg.addEventListener("pointerup", onUp);
    return () => {
      dlg.removeEventListener("pointerdown", onDown);
      dlg.removeEventListener("pointerup", onUp);
    };
  }, []);

  const fallbackMark: MarkDef = member?.mark ?? {
    glyph: (member?.name || "?").slice(0, 1),
    kind: "person",
    size: "lg",
    gap_deg: 90,
    start_deg: 0,
    stroke_scale: 1,
    rotate_deg: 0,
  };

  return (
    <dialog
      ref={dialogRef}
      className="star-card-dialog"
      onClose={onClose}
      aria-label={member ? `${member.name} 人物简卡` : "思想者简卡"}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {member ? (
        <article
          key={member.id}
          className="spring-swap relative grid overflow-hidden rounded-[12px] border border-border bg-bg shadow-[0_32px_80px_-20px_rgba(30,22,16,0.52)] sm:grid-cols-[236px_1fr]"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭人物卡片"
            className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-bg/85 text-text-2 backdrop-blur-sm transition-colors hover:border-text hover:text-text"
          >
            <IconX size={16} />
          </button>

          {/* 左侧玫瑰陶土银盐肖像 */}
          <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden bg-[var(--rose)] sm:min-h-[320px]">
            {member.avatar ? (
              <Mark
                mark={fallbackMark}
                avatar={member.avatar}
                name={member.name}
                variant="plate"
                eager
                sizes="240px"
                className="!aspect-auto !h-full !w-full !rounded-none !border-0 !bg-transparent"
              />
            ) : (
              <span
                aria-hidden="true"
                className="font-serif-display text-6xl font-black text-bg"
              >
                {fallbackMark.glyph}
              </span>
            )}
          </div>

          {/* 右侧典雅人物志摘录 */}
          <div className="flex flex-col justify-between gap-4 p-6 sm:p-9">
            <div className="space-y-3">
              <div>
                <p className="font-mono-num text-[11px] tracking-[0.12em] text-accent">
                  收录 {member.article_count} 篇长文
                </p>
                <h2 className="font-serif-display mt-1 text-2xl font-bold tracking-tight text-text sm:text-[1.7rem]">
                  {member.name}
                </h2>
                {member.role ? (
                  <p className="mt-1 text-xs leading-relaxed text-text-2">
                    {member.role}
                  </p>
                ) : null}
              </div>

              {member.quote_hook ? (
                <blockquote className="border-l-2 border-accent/60 pl-3.5 text-[0.98rem] leading-relaxed text-text">
                  “{member.quote_hook}”
                </blockquote>
              ) : null}

              {member.when_to_consult ? (
                <p className="text-xs leading-relaxed text-text-2">
                  <span className="font-semibold text-text">何时请教：</span>
                  {member.when_to_consult}
                </p>
              ) : null}

              {member.lens && member.lens.length > 0 ? (
                <ul className="flex flex-wrap gap-1.5 pt-1">
                  {member.lens.slice(0, 4).map((l) => (
                    <li
                      key={l}
                      className="rounded-[4px] border border-border bg-surface px-2.5 py-0.5 text-xs text-text-2"
                    >
                      {l}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-border/80 pt-4">
              <RoundtableSeatButton
                authorId={member.id}
                authorName={member.name}
                compact
              />
              <SmartLink
                href={`/members/${member.id}/`}
                onClick={onClose}
                className="btn-primary min-h-9 px-4 py-1.5 text-xs"
              >
                <span>翻开人物志</span>
                <IconArrowRight size={13} />
              </SmartLink>
              {onAnother ? (
                <button
                  type="button"
                  onClick={onAnother}
                  className="inline-flex min-h-9 items-center gap-1.5 px-2 text-xs text-text-2 underline decoration-border underline-offset-4 transition-colors hover:text-text hover:decoration-text"
                >
                  <IconShuffle size={12} />
                  <span>再摘一颗</span>
                </button>
              ) : null}
            </div>
          </div>
        </article>
      ) : null}
    </dialog>
  );
}
