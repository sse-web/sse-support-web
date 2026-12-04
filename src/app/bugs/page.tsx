"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bug, Plus, Search, ThumbsUp } from "lucide-react";
import { SeverityPill, StatusPill, TypePill } from "@/components/TicketBadges";
import type { SupportAppInfo, SupportTicketDTO } from "@/lib/types";

function BugsBoardInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const [apps, setApps] = useState<SupportAppInfo[]>([]);
  const [bugs, setBugs] = useState<SupportTicketDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const [appFilter, setAppFilter] = useState(sp.get("app") || "all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    fetch("/api/apps", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.apps)) setApps(d.apps);
      })
      .catch(() => {});
  }, []);

  const loadBugs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (appFilter !== "all") qs.set("app", appFilter);
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (query.trim()) qs.set("q", query.trim());
      const res = await fetch(`/api/bugs?${qs.toString()}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const j = await res.json();
        setBugs(j.bugs || []);
      }
    } finally {
      setLoading(false);
    }
  }, [appFilter, statusFilter, query]);

  useEffect(() => {
    void loadBugs();
  }, [loadBugs]);

  async function toggleUpvote(code: string) {
    const res = await fetch(`/api/bugs/${encodeURIComponent(code)}/upvote`, {
      method: "POST",
      credentials: "include",
    });
    if (res.status === 401) {
      router.push("/sign-in?next=/bugs");
      return;
    }
    if (res.ok) void loadBugs();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="sp-text-primary flex items-center gap-2 text-2xl font-black">
            <Bug className="h-6 w-6 text-rose-400" />
            Public Bug Tracker &amp; Known Issues
          </h1>
          <p className="sp-text-muted mt-1 text-xs">
            Check if a bug is already being investigated across SSE apps and
            click <strong>Affects Me</strong> to boost priority.
          </p>
        </div>

        <Link
          href={
            appFilter !== "all"
              ? `/report?app=${encodeURIComponent(appFilter)}&type=bug`
              : "/report?type=bug"
          }
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-rose-600/25 hover:bg-rose-500 sm:self-center"
        >
          <Plus className="h-4 w-4" />
          Report New Bug
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setAppFilter("all")}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              appFilter === "all"
                ? "bg-indigo-600 text-white"
                : "sp-card sp-text-muted hover:text-white"
            }`}
          >
            All Apps
          </button>
          {apps.map((a) => (
            <button
              key={a.slug}
              type="button"
              onClick={() => setAppFilter(a.slug)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                appFilter === a.slug
                  ? "bg-indigo-600 text-white"
                  : "sp-card sp-text-muted hover:text-white"
              }`}
            >
              {a.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="sp-input rounded-xl px-3 py-2 text-xs font-semibold"
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
          </select>
          <div className="relative flex-1 sm:w-52">
            <Search className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bugs..."
              className="sp-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="sp-card h-24 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : bugs.length === 0 ? (
        <div className="sp-card rounded-3xl p-10 text-center text-xs text-slate-400">
          No public bugs match these filters.
        </div>
      ) : (
        <div className="space-y-3">
          {bugs.map((b) => (
            <div
              key={b.ticketCode}
              className="sp-card flex flex-col justify-between gap-4 rounded-2xl p-4 sm:flex-row sm:items-center"
            >
              <Link
                href={`/tickets/${encodeURIComponent(b.ticketCode)}`}
                className="min-w-0 flex-1 space-y-1.5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <code className="font-mono text-xs font-extrabold text-indigo-400">
                    {b.ticketCode}
                  </code>
                  <TypePill type={b.type} />
                  <StatusPill status={b.status} />
                  <SeverityPill severity={b.severity} />
                  <span className="sp-inset sp-text-secondary rounded-full px-2 py-0.5 text-[10px] font-semibold">
                    {b.appName}
                  </span>
                </div>
                <div className="sp-text-primary text-sm font-extrabold hover:text-indigo-400">
                  {b.title}
                </div>
                <p className="sp-text-muted line-clamp-1 text-xs">
                  {b.description}
                </p>
              </Link>

              <button
                type="button"
                onClick={() => void toggleUpvote(b.ticketCode)}
                className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:self-center ${
                  b.viewerUpvoted
                    ? "border-indigo-500 bg-indigo-600/20 text-indigo-300"
                    : "sp-inset sp-text-secondary hover:border-indigo-500"
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>{b.upvoteCount}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BugsPage() {
  return (
    <Suspense
      fallback={
        <div className="sp-text-muted py-20 text-center text-sm">
          Loading public bug tracker...
        </div>
      }
    >
      <BugsBoardInner />
    </Suspense>
  );
}
