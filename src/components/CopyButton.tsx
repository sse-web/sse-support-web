"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Copy } from "lucide-react";

/** Clipboard API needs HTTPS + permission; fall back to execCommand for HTTP/older browsers. */
async function writeClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = value;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function CopyButton({
  value,
  label = "Copy",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    []
  );

  async function handleCopy() {
    const ok = await writeClipboard(value);
    setState(ok ? "copied" : "failed");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  }

  const hasLabel = Boolean(label && label.trim().length > 0);
  const title =
    state === "copied"
      ? "Copied!"
      : state === "failed"
        ? "Copy failed — select the text manually"
        : hasLabel
          ? label
          : "Copy link";

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title={title}
      aria-label={hasLabel ? undefined : title}
      aria-live="polite"
      className={`sp-inset sp-text-secondary inline-flex shrink-0 items-center justify-center rounded-xl text-xs font-semibold transition hover:border-indigo-500 ${
        hasLabel ? "gap-1.5 px-3 py-1.5" : "h-8 w-8 p-0"
      } ${className}`}
    >
      {state === "copied" ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          {hasLabel && <span className="text-emerald-400">Copied</span>}
        </>
      ) : state === "failed" ? (
        <>
          <AlertCircle className="h-3.5 w-3.5 text-rose-400" />
          {hasLabel && <span className="text-rose-400">Failed</span>}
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
