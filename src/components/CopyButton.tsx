"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore clipboard error */
    }
  }

  const hasLabel = Boolean(label && label.trim().length > 0);
  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? "Copied!" : hasLabel ? label : "Copy link"}
      className={`sp-inset sp-text-secondary inline-flex shrink-0 items-center justify-center rounded-xl text-xs font-semibold transition hover:border-indigo-500 ${
        hasLabel ? "gap-1.5 px-3 py-1.5" : "h-8 w-8 p-0"
      } ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          {hasLabel && <span className="text-emerald-400">Copied</span>}
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {hasLabel && <span>{label}</span>}
        </>
      )}
    </button>
  );
}
