"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";
import {
  IncidentPhasePill,
  ServiceStatusPill,
} from "@/components/TicketBadges";
import type {
  IncidentImpact,
  ServiceHealthItem,
  SupportIncidentDTO,
} from "@/lib/types";

interface StatusPayload {
  overallStatus: IncidentImpact;
  services: ServiceHealthItem[];
  activeIncidents: SupportIncidentDTO[];
  pastIncidents: SupportIncidentDTO[];
}

export default function EcosystemStatusPage() {
  const { user } = useSupportAuth();
  const [data, setData] = useState<StatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStatus = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await fetch("/api/status", { cache: "no-store" });
      if (res.ok) {
        setData((await res.json()) as StatusPayload);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus(false);
  }, [loadStatus]);

  return (
    <div className="space-y-8">
      <section className="sp-hero rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                <Activity className="h-3 w-3" />
                Live Status
              </span>
              {data && <ServiceStatusPill status={data.overallStatus} />}
            </div>
            <h1 className="sp-text-primary text-2xl font-black tracking-tight sm:text-3xl">
              {loading
                ? "Checking SSE Ecosystem Status..."
                : data?.overallStatus === "operational"
                  ? "All SSE Systems Operational"
                  : data?.overallStatus === "maintenance"
                    ? "Scheduled Maintenance In Progress"
                    : "Active Service Notice"}
            </h1>
            <p className="sp-text-secondary text-xs sm:text-sm">
              Real-time operational health and incident log across SSE web
              portals and Discord bots.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => void loadStatus(true)}
              className="sp-inset sp-text-primary inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold hover:border-emerald-500/60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
            {user?.isStaff && (
              <Link
                href="/staff?tab=incidents"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-500"
              >
                <Wrench className="h-3.5 w-3.5" />
                Manage Incidents
              </Link>
            )}
          </div>
        </div>
      </section>

      {data && data.activeIncidents.length > 0 && (
        <section className="space-y-3">
          <h2 className="sp-text-primary text-base font-black">
            Active Incidents ({data.activeIncidents.length})
          </h2>
          <div className="space-y-3">
            {data.activeIncidents.map((inc) => (
              <div
                key={inc.id}
                className="sp-card space-y-3 rounded-2xl border-amber-500/40 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <ServiceStatusPill status={inc.impact} />
                    <IncidentPhasePill status={inc.status} />
                    <span className="sp-text-muted text-xs font-bold">
                      {inc.appName}
                    </span>
                  </div>
                  <span className="sp-text-muted text-[11px]">
                    Updated {new Date(inc.updatedAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="sp-text-primary text-base font-extrabold">
                  {inc.title}
                </h3>
                <div className="sp-divider space-y-2 border-t pt-3">
                  {inc.updates
                    .slice()
                    .reverse()
                    .map((upd, idx) => (
                      <div key={idx} className="sp-inset rounded-xl p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="sp-text-primary font-bold capitalize">
                            {upd.status} · {upd.authorName}
                          </span>
                          <span className="sp-text-muted text-[10px]">
                            {new Date(upd.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="sp-text-secondary mt-1 whitespace-pre-wrap">
                          {upd.message}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="sp-text-primary text-base font-black">
          SSE Ecosystem Services
        </h2>
        {loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="sp-card h-20 animate-pulse rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(data?.services || []).map((svc) => (
              <div
                key={svc.slug}
                className="sp-card flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: svc.accent }}
                    />
                    <Link
                      href={`/p/${encodeURIComponent(svc.slug)}`}
                      className="sp-text-primary truncate text-sm font-extrabold hover:text-emerald-400"
                    >
                      {svc.name}
                    </Link>
                    {svc.href && (
                      <a
                        href={svc.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="sp-text-muted hover:text-emerald-400"
                        aria-label={`Visit ${svc.name}`}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <div className="sp-text-muted mt-0.5 truncate text-[11px]">
                    {svc.activeIncidentTitle || svc.badge}
                  </div>
                </div>
                <ServiceStatusPill status={svc.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="sp-text-primary text-base font-black">
          Recent Incident History
        </h2>
        {!data || data.pastIncidents.length === 0 ? (
          <div className="sp-card flex items-center gap-3 rounded-2xl p-5 text-xs">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
            <span className="sp-text-secondary">
              No past outages or incidents recorded recently. Experiencing an
              unlisted problem?{" "}
              <Link
                href="/report?type=bug"
                className="font-bold text-emerald-400 hover:underline"
              >
                Report it here
              </Link>
              .
            </span>
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.pastIncidents.map((inc) => (
              <div key={inc.id} className="sp-card space-y-2 rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <IncidentPhasePill status="resolved" />
                    <span className="sp-text-primary text-xs font-extrabold">
                      {inc.title}
                    </span>
                    <span className="sp-text-muted text-[11px]">
                      · {inc.appName}
                    </span>
                  </div>
                  <span className="sp-text-muted text-[10px]">
                    Resolved{" "}
                    {new Date(inc.resolvedAt || inc.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="sp-text-muted text-xs">{inc.summary}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
