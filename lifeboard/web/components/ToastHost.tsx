"use client";

import { useEffect, useState } from "react";
import { TOAST_EVENT } from "@/lib/user-cache";

type ToastItem = {
  id: number;
  message: string;
  tone: "info" | "success" | "warn";
};

export function ToastHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    let counter = 0;
    const onToast = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          message?: string;
          tone?: "info" | "success" | "warn";
        }>
      ).detail;
      if (!detail?.message) return;
      const id = ++counter;
      const item: ToastItem = {
        id,
        message: detail.message,
        tone: detail.tone ?? "info",
      };
      setToasts((prev) => [...prev.slice(-2), item]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3800);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="no-print pointer-events-none fixed left-1/2 top-16 z-[95] flex w-[min(460px,calc(100vw-24px))] -translate-x-1/2 flex-col items-center gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto w-full rounded-[3px] border px-4 py-2.5 text-center text-xs font-medium shadow-xl backdrop-blur-md ${
            t.tone === "warn"
              ? "border-accent bg-surface text-accent"
              : t.tone === "success"
                ? "border-read/60 bg-surface text-read-soft-text"
                : "border-border bg-text text-bg"
          }`}
        >
          {t.message}
        </div>
      ))}
    </div>
  );
}
