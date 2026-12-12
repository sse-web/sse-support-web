"use client";

import { useState } from "react";
import type { SupportAppInfo } from "@/lib/types";

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return name.slice(0, 2).toUpperCase() || "SS";
}

export function AppIconBadge({
  app,
  size = "md",
}: {
  app: Pick<SupportAppInfo, "name" | "accent" | "icon" | "iconSvg">;
  size?: "sm" | "md" | "lg";
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === "sm"
      ? "h-8 w-8 rounded-xl p-1.5 text-[10px]"
      : size === "lg"
        ? "h-12 w-12 rounded-2xl p-2.5 text-sm"
        : "h-10 w-10 rounded-xl p-2 text-xs";

  if (app.iconSvg) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center [&>svg]:h-full [&>svg]:w-full ${dims}`}
        style={{
          backgroundColor: `${app.accent}1a`,
          color: app.accent,
          border: `1px solid ${app.accent}3d`,
        }}
        dangerouslySetInnerHTML={{ __html: app.iconSvg }}
      />
    );
  }

  if (app.icon && !imgFailed) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${dims}`}
        style={{
          backgroundColor: `${app.accent}14`,
          border: `1px solid ${app.accent}35`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={app.icon}
          alt={app.name}
          onError={() => setImgFailed(true)}
          className="h-full w-full rounded-lg object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center font-black tracking-tight ${dims}`}
      style={{
        backgroundColor: `${app.accent}1c`,
        color: app.accent,
        border: `1px solid ${app.accent}40`,
      }}
    >
      {initials(app.name)}
    </span>
  );
}
