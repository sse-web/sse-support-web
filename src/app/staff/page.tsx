"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Inbox,
  Link2,
  Lock,
  Plus,
  Search,
  Star,
  Trash2,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";
import { CopyButton } from "@/components/CopyButton";
import { Select, type SelectOption } from "@/components/Select";
import {
  IncidentPhasePill,
  ServiceStatusPill,
  SeverityPill,
  StatusPill,
  TypePill,
} from "@/components/TicketBadges";
import { useDebouncedValue } from "@/lib/hooks";
import type {
  IncidentImpact,
  IncidentStatus,
  KbArticleDTO,
  StaffMacroDTO,
  SupportIncidentDTO,
  SupportTicketDTO,
} from "@/lib/types";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "all", label: "All Statuses" },
  { value: "active", label: "Active Only" },
  { value: "open", label: "Open" },
  { value: "investigating", label: "Investigating" },
  { value: "waiting_user", label: "Waiting User" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const SEVERITY_OPTIONS: SelectOption[] = [
  { value: "all", label: "All Severities" },
  { value: "critical", label: "Critical" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

const IMPACT_OPTIONS: SelectOption[] = [
  { value: "degraded", label: "Degraded Performance" },
  { value: "outage", label: "Service Outage" },
  { value: "maintenance", label: "Scheduled Maintenance" },
];

interface StaffStats {
  openCount: number;
  highPriorityCount: number;
  waitingUserCount: number;
  resolvedCount: number;
  avgRating: number | null;
  ratedCount: number;
}

function StaffDeskInner() {
  const sp = useSearchParams();
  const { user, loading: authLoading, apps } = useSupportAuth();

  const initialTab = sp.get("tab");
  const [tab, setTab] = useState<
    "queue" | "incidents" | "kb" | "macros" | "links"
  >(
    initialTab === "incidents" ||
      initialTab === "kb" ||
      initialTab === "macros" ||
      initialTab === "links"
      ? initialTab
      : "queue"
  );

  const [tickets, setTickets] = useState<SupportTicketDTO[]>([]);
  const [stats, setStats] = useState<StaffStats>({
    openCount: 0,
    highPriorityCount: 0,
    waitingUserCount: 0,
    resolvedCount: 0,
    avgRating: null,
    ratedCount: 0,
  });
  const [queueLoading, setQueueLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("active");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [appFilter, setAppFilter] = useState("all");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 240);

  const [activeIncidents, setActiveIncidents] = useState<SupportIncidentDTO[]>(
    []
  );
  const [pastIncidents, setPastIncidents] = useState<SupportIncidentDTO[]>([]);
  const [incTitle, setIncTitle] = useState("");
  const [incApp, setIncApp] = useState("general");
  const [incImpact, setIncImpact] =
    useState<Exclude<IncidentImpact, "operational">>("degraded");
  const [incSummary, setIncSummary] = useState("");
  const [incBusy, setIncBusy] = useState(false);

  const [articles, setArticles] = useState<KbArticleDTO[]>([]);
  const [kbTitle, setKbTitle] = useState("");
  const [kbSummary, setKbSummary] = useState("");
  const [kbCategory, setKbCategory] = useState("Guides");
  const [kbApp, setKbApp] = useState("general");
  const [kbTags, setKbTags] = useState("");
  const [kbContent, setKbContent] = useState("");
  const [kbBusy, setKbBusy] = useState(false);

  const [macros, setMacros] = useState<StaffMacroDTO[]>([]);
  const [macroTitle, setMacroTitle] = useState("");
  const [macroCategory, setMacroCategory] = useState("General");
  const [macroBody, setMacroBody] = useState("");
  const [macroBusy, setMacroBusy] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);
  const [origin, setOrigin] = useState("https://sse-support.vercel.app");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  const appOptions = useMemo<SelectOption[]>(
    () => [
      { value: "all", label: "All SSE Apps" },
      ...apps.map((a) => ({ value: a.slug, label: a.name, description: a.badge })),
    ],
    [apps]
  );

  const singleAppOptions = useMemo<SelectOption[]>(
    () => apps.map((a) => ({ value: a.slug, label: a.name, description: a.badge })),
    [apps]
  );

  const loadQueue = useCallback(async () => {
    if (!user?.isStaff) return;
    setQueueLoading(true);
    try {
      const qs = new URLSearchParams({ scope: "staff" });
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (severityFilter !== "all") qs.set("severity", severityFilter);
      if (appFilter !== "all") qs.set("app", appFilter);
      if (debouncedQuery.trim()) qs.set("q", debouncedQuery.trim());

      const res = await fetch(`/api/tickets?${qs.toString()}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const j = await res.json();
        setTickets((j.tickets || []) as SupportTicketDTO[]);
        if (j.stats) setStats(j.stats as StaffStats);
      }
    } finally {
      setQueueLoading(false);
    }
  }, [user, statusFilter, severityFilter, appFilter, debouncedQuery]);

  const loadIncidents = useCallback(async () => {
    const res = await fetch("/api/status", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setActiveIncidents((d.activeIncidents || []) as SupportIncidentDTO[]);
      setPastIncidents((d.pastIncidents || []) as SupportIncidentDTO[]);
    }
  }, []);

  const loadKb = useCallback(async () => {
    const res = await fetch("/api/kb", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setArticles((d.articles || []) as KbArticleDTO[]);
    }
  }, []);

  const loadMacros = useCallback(async () => {
    if (!user?.isStaff) return;
    const res = await fetch("/api/staff/macros", {
      cache: "no-store",
      credentials: "include",
    });
    if (res.ok) {
      const d = await res.json();
      setMacros((d.macros || []) as StaffMacroDTO[]);
    }
  }, [user]);

  useEffect(() => {
    if (!user?.isStaff) return;
    void loadQueue();
  }, [user, loadQueue]);

  useEffect(() => {
    if (!user?.isStaff) return;
    if (tab === "incidents") void loadIncidents();
    if (tab === "kb") void loadKb();
    if (tab === "macros") void loadMacros();
  }, [tab, user, loadIncidents, loadKb, loadMacros]);

  async function handleCreateIncident(e: React.FormEvent) {
    e.preventDefault();
    setIncBusy(true);
    try {
      const res = await fetch("/api/status", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: incTitle.trim(),
          appSlug: incApp,
          impact: incImpact,
          status: "investigating",
          summary: incSummary.trim(),
        }),
      });
      if (res.ok) {
        setIncTitle("");
        setIncSummary("");
        flash("Incident published to /status.");
        await loadIncidents();
      }
    } finally {
      setIncBusy(false);
    }
  }

  async function handleResolveIncident(inc: SupportIncidentDTO, nextStatus: IncidentStatus) {
    const res = await fetch("/api/status", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: inc.id,
        status: nextStatus,
        message:
          nextStatus === "resolved"
            ? "Issue has been resolved and systems are operating normally."
            : `Updated incident phase to ${nextStatus}.`,
      }),
    });
    if (res.ok) {
      flash(`Incident updated to ${nextStatus}.`);
      await loadIncidents();
    }
  }

  async function handleDeleteIncident(id: string) {
    if (!confirm("Delete this incident record?")) return;
    const res = await fetch(`/api/status?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      flash("Incident deleted.");
      await loadIncidents();
    }
  }

  async function handleCreateKb(e: React.FormEvent) {
    e.preventDefault();
    setKbBusy(true);
    try {
      const res = await fetch("/api/kb", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: kbTitle.trim(),
          summary: kbSummary.trim(),
          category: kbCategory.trim() || "Guides",
          appSlug: kbApp,
          tags: kbTags
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          content: kbContent.trim(),
          featured: true,
        }),
      });
      if (res.ok) {
        setKbTitle("");
        setKbSummary("");
        setKbTags("");
        setKbContent("");
        flash("Help guide published to /kb.");
        await loadKb();
      }
    } finally {
      setKbBusy(false);
    }
  }

  async function handleDeleteKb(slug: string) {
    if (!confirm(`Delete guide "${slug}"?`)) return;
    const res = await fetch(`/api/kb/${encodeURIComponent(slug)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      flash("Help guide removed.");
      await loadKb();
    }
  }

  async function handleCreateMacro(e: React.FormEvent) {
    e.preventDefault();
    setMacroBusy(true);
    try {
      const res = await fetch("/api/staff/macros", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: macroTitle.trim(),
          category: macroCategory.trim() || "General",
          body: macroBody.trim(),
        }),
      });
      if (res.ok) {
        setMacroTitle("");
        setMacroBody("");
        flash("Saved new canned reply macro.");
        await loadMacros();
      }
    } finally {
      setMacroBusy(false);
    }
  }

  async function handleDeleteMacro(slug: string) {
    const res = await fetch(
      `/api/staff/macros?slug=${encodeURIComponent(slug)}`,
      { method: "DELETE", credentials: "include" }
    );
    if (res.ok) {
      flash("Macro deleted.");
      await loadMacros();
    }
  }

  if (authLoading) {
    return <div className="sp-card h-72 animate-pulse rounded-3xl" />;
  }

  if (!user?.isStaff) {
    return (
      <div className="sp-card mx-auto mt-12 max-w-md space-y-4 rounded-3xl p-8 text-center">
        <Lock className="mx-auto h-9 w-9 text-rose-400" />
        <h1 className="sp-text-primary text-lg font-black">
          SSE Staff Access Required
        </h1>
        <p className="sp-text-muted text-xs">
          Only SSE Admins, Heads, Moderators, or configured Support Staff can
          open the Staff Command Desk.
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white"
        >
          Back Home
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="sp-hero rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
              <Wrench className="h-3 w-3" />
              SSE Engineering &amp; Support Staff
            </span>
            <h1 className="sp-text-primary mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Staff Command Desk
            </h1>
          </div>

          <div className="sp-inset inline-flex flex-wrap gap-1 rounded-2xl p-1 text-xs font-bold">
            {(
              [
                { id: "queue", label: "Triage Queue", icon: Inbox },
                { id: "incidents", label: "Status & Incidents", icon: Activity },
                { id: "kb", label: "Help Guides", icon: BookOpen },
                { id: "macros", label: "Macros", icon: Zap },
                { id: "links", label: "Deep Links", icon: Link2 },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 transition ${
                    tab === item.id
                      ? "bg-emerald-600 text-white"
                      : "sp-text-muted hover:text-emerald-400"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          <div className="sp-inset rounded-2xl px-3.5 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase">
              Open / Active
            </div>
            <div className="mt-0.5 text-xl font-black text-sky-400">
              {stats.openCount}
            </div>
          </div>
          <div className="sp-inset rounded-2xl px-3.5 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase">
              High / Critical
            </div>
            <div className="mt-0.5 text-xl font-black text-rose-400">
              {stats.highPriorityCount}
            </div>
          </div>
          <div className="sp-inset rounded-2xl px-3.5 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase">
              Waiting User
            </div>
            <div className="mt-0.5 text-xl font-black text-violet-400">
              {stats.waitingUserCount}
            </div>
          </div>
          <div className="sp-inset rounded-2xl px-3.5 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase">
              Resolved
            </div>
            <div className="mt-0.5 text-xl font-black text-emerald-400">
              {stats.resolvedCount}
            </div>
          </div>
          <div className="sp-inset col-span-2 rounded-2xl px-3.5 py-3 sm:col-span-1">
            <div className="sp-text-muted text-[10px] font-bold uppercase">
              Avg CSAT
            </div>
            <div className="mt-0.5 flex items-center gap-1 text-xl font-black text-amber-400">
              <Star className="h-4 w-4 fill-amber-400" />
              {stats.avgRating !== null ? stats.avgRating : "—"}
            </div>
          </div>
        </div>
      </section>

      {notice && (
        <div className="sp-card flex items-center gap-2 rounded-2xl border-emerald-500/40 px-4 py-3 text-xs font-bold text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {tab === "queue" && (
        <section className="space-y-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <div className="relative sm:col-span-5">
              <Search className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-4 w-4" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search code, reporter, title, server ID..."
                className="sp-input w-full rounded-xl py-2 pl-9 pr-8 text-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="sp-text-muted absolute right-2.5 top-2 p-0.5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="sm:col-span-2">
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_OPTIONS}
              />
            </div>
            <div className="sm:col-span-2">
              <Select
                value={severityFilter}
                onChange={setSeverityFilter}
                options={SEVERITY_OPTIONS}
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                value={appFilter}
                onChange={setAppFilter}
                options={appOptions}
              />
            </div>
          </div>

          {queueLoading ? (
            <div className="space-y-2.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="sp-card h-20 animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : tickets.length === 0 ? (
            <div className="sp-card sp-text-muted rounded-3xl p-10 text-center text-xs">
              Queue clear! No tickets match your current filters.
            </div>
          ) : (
            <div className="space-y-2.5">
              {tickets.map((t) => (
                <Link
                  key={t.ticketCode}
                  href={`/tickets/${encodeURIComponent(t.ticketCode)}`}
                  className="sp-card sp-row flex items-start justify-between gap-3 rounded-2xl p-4"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="font-mono text-[10px] font-bold text-emerald-400">
                        {t.ticketCode}
                      </code>
                      <TypePill type={t.type} />
                      <StatusPill status={t.status} />
                      <SeverityPill severity={t.severity} />
                      <span className="sp-text-muted text-[11px] font-semibold">
                        · {t.appName}
                      </span>
                    </div>
                    <div className="sp-text-primary truncate text-sm font-extrabold">
                      {t.title}
                    </div>
                    <div className="sp-text-muted flex flex-wrap items-center gap-3 text-[11px]">
                      <span>by {t.reporter.name}</span>
                      <span>
                        Assignee: {t.assignedTo?.name || "Unassigned"}
                      </span>
                      <span>{t.replyCount} replies</span>
                    </div>
                  </div>
                  <ArrowRight className="sp-text-muted mt-1 h-4 w-4 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "incidents" && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateIncident}
            className="sp-card space-y-3.5 rounded-3xl p-5 lg:col-span-5"
          >
            <h2 className="sp-text-primary text-sm font-black">
              Post Service Incident / Maintenance
            </h2>
            <input
              required
              minLength={4}
              value={incTitle}
              onChange={(e) => setIncTitle(e.target.value)}
              placeholder="e.g. Delayed Discord Bot Sync on Render"
              className="sp-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
            />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Select
                value={incApp}
                onChange={setIncApp}
                options={singleAppOptions}
              />
              <Select
                value={incImpact}
                onChange={(v) =>
                  setIncImpact(v as Exclude<IncidentImpact, "operational">)
                }
                options={IMPACT_OPTIONS}
              />
            </div>
            <textarea
              required
              minLength={8}
              rows={3}
              value={incSummary}
              onChange={(e) => setIncSummary(e.target.value)}
              placeholder="What users are experiencing and what the team is doing..."
              className="sp-input w-full rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={incBusy}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              {incBusy ? "Publishing..." : "Publish Incident Notice"}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            <h2 className="sp-text-primary text-sm font-black">
              Active Incidents ({activeIncidents.length})
            </h2>
            {activeIncidents.length === 0 ? (
              <div className="sp-card sp-text-muted rounded-2xl p-6 text-xs">
                No active incidents — all systems show Operational.
              </div>
            ) : (
              activeIncidents.map((inc) => (
                <div
                  key={inc.id}
                  className="sp-card space-y-3 rounded-2xl border-amber-500/35 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ServiceStatusPill status={inc.impact} />
                      <IncidentPhasePill status={inc.status} />
                      <span className="sp-text-primary text-xs font-extrabold">
                        {inc.title}
                      </span>
                    </div>
                    <span className="sp-text-muted text-[11px]">
                      {inc.appName}
                    </span>
                  </div>
                  <p className="sp-text-secondary text-xs">{inc.summary}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleResolveIncident(inc, "monitoring")}
                      className="sp-inset sp-text-primary cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold hover:border-sky-500"
                    >
                      Mark Monitoring
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleResolveIncident(inc, "resolved")}
                      className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-extrabold text-white hover:bg-emerald-500"
                    >
                      Mark Resolved
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteIncident(inc.id)}
                      className="ml-auto cursor-pointer rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}

            {pastIncidents.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="sp-text-muted text-xs font-extrabold uppercase tracking-wider">
                  Resolved History ({pastIncidents.length})
                </h3>
                {pastIncidents.slice(0, 5).map((inc) => (
                  <div
                    key={inc.id}
                    className="sp-card flex items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs"
                  >
                    <span className="sp-text-secondary truncate font-semibold">
                      {inc.title} ({inc.appName})
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteIncident(inc.id)}
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "kb" && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateKb}
            className="sp-card space-y-3 rounded-3xl p-5 lg:col-span-5"
          >
            <h2 className="sp-text-primary text-sm font-black">
              Publish New Help Guide
            </h2>
            <input
              required
              minLength={4}
              value={kbTitle}
              onChange={(e) => setKbTitle(e.target.value)}
              placeholder="Guide Title"
              className="sp-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
            />
            <input
              required
              minLength={8}
              value={kbSummary}
              onChange={(e) => setKbSummary(e.target.value)}
              placeholder="1-line summary shown in search results"
              className="sp-input w-full rounded-xl px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={kbApp}
                onChange={setKbApp}
                options={singleAppOptions}
              />
              <input
                value={kbCategory}
                onChange={(e) => setKbCategory(e.target.value)}
                placeholder="Category"
                className="sp-input rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <input
              value={kbTags}
              onChange={(e) => setKbTags(e.target.value)}
              placeholder="Tags (comma separated, e.g. 2fa, oauth)"
              className="sp-input w-full rounded-xl px-3 py-2 text-xs"
            />
            <textarea
              required
              minLength={15}
              rows={6}
              value={kbContent}
              onChange={(e) => setKbContent(e.target.value)}
              placeholder={"## Step 1\nExplain how to fix it..."}
              className="sp-input w-full rounded-xl px-3 py-2 font-mono text-xs"
            />
            <button
              type="submit"
              disabled={kbBusy}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              {kbBusy ? "Publishing..." : "Publish Help Guide"}
            </button>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            <h2 className="sp-text-primary text-sm font-black">
              Published Guides ({articles.length})
            </h2>
            {articles.map((art) => (
              <div
                key={art.slug}
                className="sp-card flex items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-400">
                      {art.category}
                    </span>
                    <span className="sp-text-muted font-mono text-[10px]">
                      {art.appSlug} · {art.helpfulYes} helpful · {art.views} views
                    </span>
                  </div>
                  <Link
                    href={`/kb/${encodeURIComponent(art.slug)}`}
                    className="sp-text-primary block truncate text-xs font-extrabold hover:text-emerald-400"
                  >
                    {art.title}
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteKb(art.slug)}
                  className="cursor-pointer rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "macros" && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateMacro}
            className="sp-card space-y-3 rounded-3xl p-5 lg:col-span-5"
          >
            <h2 className="sp-text-primary text-sm font-black">
              Create Canned Reply Macro
            </h2>
            <input
              required
              minLength={3}
              value={macroTitle}
              onChange={(e) => setMacroTitle(e.target.value)}
              placeholder="Macro Name (e.g. Clear Browser Cache)"
              className="sp-input w-full rounded-xl px-3 py-2 text-xs font-semibold"
            />
            <input
              value={macroCategory}
              onChange={(e) => setMacroCategory(e.target.value)}
              placeholder="Category (e.g. Triage, Resolution)"
              className="sp-input w-full rounded-xl px-3 py-2 text-xs"
            />
            <textarea
              required
              minLength={10}
              rows={5}
              value={macroBody}
              onChange={(e) => setMacroBody(e.target.value)}
              placeholder="Reusable reply text staff can insert in 1 click..."
              className="sp-input w-full rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={macroBusy}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500 disabled:opacity-45"
            >
              <Zap className="h-3.5 w-3.5" />
              {macroBusy ? "Saving..." : "Save Macro"}
            </button>
          </form>

          <div className="space-y-2.5 lg:col-span-7">
            <h2 className="sp-text-primary text-sm font-black">
              Saved Staff Macros ({macros.length})
            </h2>
            {macros.map((m) => (
              <div
                key={m.slug}
                className="sp-card space-y-1.5 rounded-2xl p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="sp-text-primary text-xs font-extrabold">
                      {m.title}
                    </span>
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-400">
                      {m.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteMacro(m.slug)}
                    className="cursor-pointer rounded-lg p-1 text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="sp-text-muted whitespace-pre-wrap text-xs">
                  {m.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === "links" && (
        <section className="space-y-4">
          <div className="sp-card space-y-3 rounded-3xl p-5">
            <h2 className="sp-text-primary text-sm font-black">
              Ecosystem Support Deep Links
            </h2>
            <p className="sp-text-muted text-xs">
              Drop these direct URLs into any SSE website footer, navbar, or
              Discord bot embed to pre-select the app and carry server/page
              context straight into SSE Support.
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {apps.map((app) => {
                const hubUrl = `${origin}/p/${encodeURIComponent(app.slug)}`;
                const bugUrl = `${origin}/report?app=${encodeURIComponent(app.slug)}&type=bug`;
                return (
                  <div
                    key={app.slug}
                    className="sp-inset space-y-2 rounded-2xl p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="sp-text-primary text-xs font-extrabold">
                        {app.name}
                      </span>
                      <a
                        href={hubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:underline"
                      >
                        Preview
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <code className="sp-text-secondary truncate font-mono text-[10px]">
                        {hubUrl}
                      </code>
                      <CopyButton value={hubUrl} label="Hub" />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <code className="sp-text-muted truncate font-mono text-[10px]">
                        {bugUrl}
                      </code>
                      <CopyButton value={bugUrl} label="Bug" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default function StaffDeskPage() {
  return (
    <Suspense
      fallback={<div className="sp-card h-72 animate-pulse rounded-3xl" />}
    >
      <StaffDeskInner />
    </Suspense>
  );
}
