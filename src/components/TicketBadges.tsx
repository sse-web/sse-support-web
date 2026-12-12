import {
  Activity,
  AlertOctagon,
  Bug,
  CheckCircle2,
  Clock,
  Headphones,
  Lightbulb,
  Search,
  ShieldAlert,
  Wrench,
  XCircle,
} from "lucide-react";
import type {
  IncidentImpact,
  IncidentStatus,
  TicketSeverity,
  TicketStatus,
  TicketType,
} from "@/lib/types";

export function StatusPill({ status }: { status: TicketStatus }) {
  const cfg: Record<
    TicketStatus,
    { label: string; cls: string; icon: typeof Clock }
  > = {
    open: {
      label: "Open",
      cls: "bg-sky-500/15 text-sky-400 border-sky-500/30",
      icon: Clock,
    },
    investigating: {
      label: "Investigating",
      cls: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      icon: Search,
    },
    waiting_user: {
      label: "Waiting on User",
      cls: "bg-violet-500/15 text-violet-400 border-violet-500/30",
      icon: Clock,
    },
    resolved: {
      label: "Resolved",
      cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      icon: CheckCircle2,
    },
    closed: {
      label: "Closed",
      cls: "bg-slate-500/15 text-slate-400 border-slate-500/30",
      icon: XCircle,
    },
  };
  const item = cfg[status] || cfg.open;
  const Icon = item.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${item.cls}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {item.label}
    </span>
  );
}

export function SeverityPill({ severity }: { severity: TicketSeverity }) {
  const cfg: Record<TicketSeverity, string> = {
    low: "bg-slate-500/15 text-slate-400 border-slate-500/25",
    medium: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    high: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    critical: "bg-rose-500/15 text-rose-400 border-rose-500/35",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
        cfg[severity] || cfg.medium
      }`}
    >
      {severity}
    </span>
  );
}

export function TypePill({ type }: { type: TicketType }) {
  const cfg: Record<
    TicketType,
    { label: string; cls: string; icon: typeof Bug }
  > = {
    bug: {
      label: "Bug",
      cls: "bg-rose-500/15 text-rose-400 border-rose-500/30",
      icon: Bug,
    },
    support: {
      label: "Support",
      cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      icon: Headphones,
    },
    feature: {
      label: "Feature",
      cls: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      icon: Lightbulb,
    },
    security: {
      label: "Security",
      cls: "bg-fuchsia-500/15 text-fuchsia-400 border-fuchsia-500/30",
      icon: ShieldAlert,
    },
  };
  const item = cfg[type] || cfg.support;
  const Icon = item.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${item.cls}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {item.label}
    </span>
  );
}

export function ServiceStatusPill({ status }: { status: IncidentImpact }) {
  const cfg: Record<
    IncidentImpact,
    { label: string; cls: string; dot: string; icon: typeof Activity }
  > = {
    operational: {
      label: "Operational",
      cls: "bg-emerald-500/12 text-emerald-400 border-emerald-500/30",
      dot: "bg-emerald-400",
      icon: CheckCircle2,
    },
    maintenance: {
      label: "Maintenance",
      cls: "bg-sky-500/15 text-sky-400 border-sky-500/30",
      dot: "bg-sky-400",
      icon: Wrench,
    },
    degraded: {
      label: "Degraded",
      cls: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      dot: "bg-amber-400",
      icon: Activity,
    },
    outage: {
      label: "Outage",
      cls: "bg-rose-500/15 text-rose-400 border-rose-500/35",
      dot: "bg-rose-400",
      icon: AlertOctagon,
    },
  };
  const item = cfg[status] || cfg.operational;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${item.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${item.dot}`} />
      {item.label}
    </span>
  );
}

export function IncidentPhasePill({ status }: { status: IncidentStatus }) {
  const cfg: Record<IncidentStatus, string> = {
    investigating: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    identified: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    monitoring: "bg-sky-500/15 text-sky-400 border-sky-500/30",
    resolved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold capitalize ${
        cfg[status] || cfg.investigating
      }`}
    >
      {status}
    </span>
  );
}
