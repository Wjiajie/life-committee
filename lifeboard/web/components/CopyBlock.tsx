"use client";

import { useState } from "react";

type Props = {
  label: string;
  content: string;
  wrap?: boolean;
};

export function CopyBlock({ label, content, wrap = true }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="min-w-0 max-w-full overflow-hidden rounded-[8px] border border-border bg-surface shadow-[0_6px_18px_-14px_rgba(58,47,39,0.18)]">
      <div className="flex items-center justify-between border-b border-border bg-surface-2/55 px-4 py-2 text-xs">
        <span className="font-mono-num text-text-3">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="font-medium text-text-2 transition-colors hover:text-accent"
        >
          {copied ? "已复制 ✓" : "复制"}
        </button>
      </div>
      <pre
        className={
          wrap
            ? "whitespace-pre-wrap break-words [overflow-wrap:anywhere] p-4 font-mono text-xs leading-relaxed text-text"
            : "overflow-x-auto p-4 font-mono text-xs leading-relaxed text-text"
        }
      >
        <code>{content}</code>
      </pre>
    </div>
  );
}
