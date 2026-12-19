"use client";

import { useState } from "react";

type Props = {
  label: string;
  content: string;
};

export function CopyBlock({ label, content }: Props) {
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
    <div className="border border-rule bg-paper-2/70">
      <div className="flex items-center justify-between border-b border-rule px-4 py-2 text-xs">
        <span className="font-mono-num text-ink-3">{label}</span>
        <button
          type="button"
          onClick={copy}
          className="text-ink-2 transition-colors hover:text-cinnabar"
        >
          {copied ? "已复制 ✓" : "复制"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-ink">
        <code>{content}</code>
      </pre>
    </div>
  );
}
