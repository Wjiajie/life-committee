"use client";

import type { ReactNode } from "react";
import {
  useRecursivePreview,
  type PreviewTarget,
} from "@/components/RecursivePreviewProvider";

type Props = {
  target: PreviewTarget;
  children: ReactNode;
  className?: string;
  title?: string;
  ariaLabel?: string;
  /** 是否以独立小胶囊按钮形式渲染（例如紧跟外链旁的「速览」按钮） */
  asChip?: boolean;
};

/**
 * 递归预览触发器：
 * - 桌面端悬停（240ms，受偏好 hoverPreview 控制）自动弹出第 1 层原地预判卡
 * - 点击/移动端轻触立即固定预览卡，方便先判断是否值得投入时间学习再跳出原文
 */
export function PreviewTrigger({
  target,
  children,
  className = "",
  title = "预览详情",
  ariaLabel,
  asChip = false,
}: Props) {
  const { openPreview, scheduleHoverPreview, cancelHoverPreview } =
    useRecursivePreview();

  return (
    <button
      type="button"
      data-preview-trigger="true"
      title={title}
      aria-label={ariaLabel}
      onMouseEnter={(e) => scheduleHoverPreview(target, e.currentTarget)}
      onMouseLeave={cancelHoverPreview}
      onClick={(e) => {
        e.stopPropagation();
        openPreview(target, e.currentTarget, true);
      }}
      className={
        asChip
          ? `inline-flex min-h-7 items-center gap-1 rounded-[2px] border border-border bg-surface-2/80 px-2 py-0.5 text-[11px] font-medium text-text-2 transition-colors hover:border-accent hover:text-accent ${className}`
          : `gwern-trigger inline text-left ${className}`
      }
    >
      {children}
    </button>
  );
}
