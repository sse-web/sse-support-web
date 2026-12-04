"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Bug, Plus, Search, ThumbsUp, X } from "lucide-react";
import { Select, type SelectOption } from "@/components/Select";
import { SeverityPill, StatusPill, TypePill } from "@/components/TicketBadges";
import { useDebouncedValue } from "@/lib/hooks";
import type { SupportAppInfo, SupportTicketDTO } from "@/lib/types";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "all", label: "All Statuses" },
  { value: "open", label: "Open" },
  { value: "investigating", label: "Investigating" },
  { value: "waiting_user", label: "Waiting Reply" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

function BugsBoardInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const urlApp = sp.get("app") || "all";

  const [apps, setApps] = useState<SupportAppInfo[]>([]);
  const [bugs, setBugs] = useState<SupportTicketDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [pendingVotes, setPendingVotes] = useState<Set<string>>(new Set());

  const [appFilter, setAppFilter] = useState(urlApp);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);

  // Keep the filter in sync when the URL changes (e.g. clicking "Known Bugs"
  // in the navbar while already on this page).
  useEffect(() => {
    setAppFilter(urlApp);
  }, [urlApp]);

  useEffect(() => {
    fetch("/api/apps", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.apps)) setApps(d.apps);
      })
      .catch(() => {});
  }, []);

  // Abort superseded requests so a slow earlier response can never overwrite
  // the results of a newer filter.
  const abortRef = useRef<AbortController | null>(null);
  const loadBugs = useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setFailed(false);
    try {
      const qs = new URLSearchParams();
      if (appFilter !== "all") qs.set("app", appFilter);
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (debouncedQuery.trim()) qs.set("q", debouncedQuery.trim());
      const res = await fetch(`/api/bugs?${qs.toString()}`, {
        cache: "no-store",
        credentials: "include",
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error("bad response");
      const j = await res.json();
      setBugs(j.bugs || []);
      setLoading(false);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setFailed(true);
      setLoading(false);
    }
  }, [appFilter, statusFilter, debouncedQuery]);

  useEffect(() => {
    void loadBugs();
    return () => abortRef.current?.abort();
  }, [loadBugs]);

  function patchBug(code: string, patch: Partial<SupportTicketDTO>) {
    setBugs((list) =>
      list.map((b) => (b.ticketCode === code ? { ...b, ...patch } : b))
    );
  }

  async function toggleUpvote(code: string) {
    if (pendingVotes.has(code)) return;
    const current = bugs.find((b) => b.ticketCode === code);
    if (!current) return;

    const before = {
      viewerUpvoted: current.viewerUpvoted,
      upvoteCount: current.upvoteCount,
    };
    // Optimistic update
    patchBug(code, {
      viewerUpvoted: !before.viewerUpvoted,
      upvoteCount: Math.max(0, before.upvoteCount + (before.viewerUpvoted ? -1 : 1)),
    });
    setPendingVotes((s) => new Set(s).add(code));

    try {
      const res = await fetch(`/api/bugs/${encodeURIComponent(code)}/upvote`, {
        method: "POST",
        credentials: "include",
      });
      if (res.status === 401) {
        patchBug(code, before);
        router.push("/sign-in?next=/bugs");
        return;
      }
      if (!res.ok) {
        patchBug(code, before);
        return;
      }
      const j = await res.json();
      patchBug(code, {
        viewerUpvoted: Boolean(j.upvoted),
        upvoteCount: Number(j.upvoteCount ?? before.upvoteCount),
      });
    } catch {
      patchBug(code, before);
    } finally {
      setPendingVotes((s) => {
        const next = new Set(s);
        next.delete(code);
        return next;
      });
    }
  }

  const chip = (id: string, label: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setAppFilter(id)}
      data-active={appFilter === id}
      aria-pressed={appFilter === id}
      className="sp-chip rounded-xl px-3 py-1.5 text-xs font-bold"
    >
      {label}
    </button>
  );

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
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1.5">
          {chip("all", "All Apps")}
          {apps.map((a) => chip(a.slug, a.name))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Select
            ariaLabel="Filter by status"
            size="sm"
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
            className="sm:w-44"
          />
          <div className="relative sm:w-56">
            <Search className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bugs..."
              aria-label="Search bugs"
              className="sp-input w-full rounded-xl py-2 pl-8 pr-8 text-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="sp-text-muted absolute right-2 top-2 rounded-md p-0.5 hover:text-[var(--sp-text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((n) => (
            <div key={n} className="sp-card h-24 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : failed ? (
        <div className="sp-card rounded-3xl p-10 text-center text-xs">
          <p className="sp-text-muted">Could not load the bug tracker.</p>
          <button
            type="button"
            onClick={() => void loadBugs()}
            className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 font-bold text-white hover:bg-indigo-500"
          >
            Try again
          </button>
        </div>
      ) : bugs.length === 0 ? (
        <div className="sp-card sp-text-muted rounded-3xl p-10 text-center text-xs">
          No public bugs match these filters.
        </div>
      ) : (
        <div className="space-y-3">
          {bugs.map((b) => (
            <div
              key={b.ticketCode}
              className="sp-card flex flex-col justify-between gap-4 rounded-2xl p-4 transition hover:border-indigo-500/50 sm:flex-row sm:items-center"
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
                <div className="sp-text-primary break-words text-sm font-extrabold">
                  {b.title}
                </div>
                <p className="sp-text-muted line-clamp-1 text-xs">
                  {b.description}
                </p>
              </Link>

              <button
                type="button"
                onClick={() => void toggleUpvote(b.ticketCode)}
                disabled={pendingVotes.has(b.ticketCode)}
                aria-pressed={Boolean(b.viewerUpvoted)}
                aria-label={`Affects me — ${b.upvoteCount} ${
                  b.upvoteCount === 1 ? "person" : "people"
                } affected`}
                className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border px-3.5 py-2 text-xs font-bold transition disabled:opacity-60 sm:self-center ${
                  b.viewerUpvoted
                    ? "border-indigo-500 bg-indigo-600/20 text-indigo-400"
                    : "sp-inset sp-text-secondary hover:border-indigo-500"
                }`}
              >
                <ThumbsUp
                  className={`h-3.5 w-3.5 ${b.viewerUpvoted ? "fill-current" : ""}`}
                />
                <span className="tabular-nums">{b.upvoteCount}</span>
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
