"use client";

import Link, { type LinkProps } from "next/link";
import { useState, type AnchorHTMLAttributes, type ReactNode } from "react";

type SmartLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  keyof LinkProps
> &
  Omit<LinkProps, "prefetch"> & {
    children: ReactNode;
  };

/**
 * 意图触发预取链接（参考 Next.js 16 Hover-triggered prefetch 最佳实践）：
 * 默认关闭视口自动预取以避免列表/卡片页产生数十个并发 RSC 预取风暴；
 * 当用户悬停或键盘聚焦链接时立即激活预取，保证点击跳转依旧瞬时响应。
 */
export function SmartLink({
  onMouseEnter,
  onFocus,
  onTouchStart,
  children,
  ...props
}: SmartLinkProps) {
  const [armed, setArmed] = useState(false);

  return (
    <Link
      {...props}
      prefetch={armed ? null : false}
      onMouseEnter={(e) => {
        if (!armed) setArmed(true);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        if (!armed) setArmed(true);
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        if (!armed) setArmed(true);
        onTouchStart?.(e);
      }}
    >
      {children}
    </Link>
  );
}
