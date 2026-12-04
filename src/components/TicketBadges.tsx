import type { TicketSeverity, TicketStatus, TicketType } from "@/lib/types";

export function StatusPill({ status }: { status: TicketStatus }) {
  const styles: Record<TicketStatus, { label: string; cls: string }> = {
    open: {
      label: "Open",
      cls: "border-indigo-500/35 bg-indigo-500/15 text-indigo-400",
    },
    investigating: {
      label: "Investigating",
      cls: "border-amber-500/35 bg-amber-500/15 text-amber-400",
    },
    waiting_user: {
      label: "Waiting Reply",
      cls: "border-cyan-500/35 bg-cyan-500/15 text-cyan-400",
    },
    resolved: {
      label: "Resolved",
      cls: "border-emerald-500/35 bg-emerald-500/15 text-emerald-400",
    },
    closed: {
      label: "Closed",
      cls: "border-slate-500/35 bg-slate-500/15 text-slate-400",
    },
  };
  const info = styles[status] || styles.open;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${info.cls}`}
    >
      {info.label}
    </span>
  );
}

export function TypePill({ type }: { type: TicketType }) {
  const styles: Record<TicketType, { label: string; cls: string }> = {
    bug: { label: "Bug Report", cls: "bg-rose-500/15 text-rose-400" },
    support: { label: "Support", cls: "bg-indigo-500/15 text-indigo-400" },
    feature: { label: "Feature", cls: "bg-violet-500/15 text-violet-400" },
    security: { label: "Security", cls: "bg-amber-500/15 text-amber-400" },
  };
  const info = styles[type] || styles.support;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${info.cls}`}
    >
      {info.label}
    </span>
  );
}

export function SeverityPill({ severity }: { severity: TicketSeverity }) {
  const styles: Record<TicketSeverity, string> = {
    low: "bg-slate-500/15 text-slate-400",
    medium: "bg-blue-500/15 text-blue-400",
    high: "bg-orange-500/15 text-orange-400",
    critical: "bg-rose-500/20 text-rose-400",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
        styles[severity] || styles.medium
      }`}
    >
      {severity}
    </span>
  );
}
