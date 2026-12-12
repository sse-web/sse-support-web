"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bug,
  Columns3,
  LayoutList,
  MessageSquare,
  Plus,
  Search,
  ThumbsUp,
  X,
} from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";
import { Select, type SelectOption } from "@/components/Select";
import { SeverityPill, StatusPill, TypePill } from "@/components/TicketBadges";
import { useDebouncedValue } from "@/lib/hooks";
import type { SupportTicketDTO } from "@/lib/types";

const TYPE_OPTIONS: SelectOption[] = [
  { value: "all", label: "Bugs & Features" },
  { value: "bug", label: "Bug Reports" },
  { value: "feature", label: "Feature Ideas" },
];

const SORT_OPTIONS: SelectOption[] = [
  { value: "votes", label: "Most Upvoted" },
  { value: "recent", label: "Recently Updated" },
  { value: "discussed", label: "Most Discussed" },
];

function BugsRoadmapInner() {
  const sp = useSearchParams();
  const { user, apps } = useSupportAuth();

  const [viewMode, setViewMode] = useState<"list" | "roadmap">("list");
  const [bugs, setBugs] = useState<SupportTicketDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [appFilter, setAppFilter] = useState(sp.get("app") || "all");
  const [typeFilter, setTypeFilter] = useState(sp.get("type") || "all");
  const [sortBy, setSortBy] = useState("votes");
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, 240);
  const [votingCode, setVotingCode] = useState<string | null>(null);
  const [voteNotice, setVoteNotice] = useState<string | null>(null);

  const loadBugs = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ sort: sortBy });
      if (appFilter !== "all") qs.set("app", appFilter);
      if (typeFilter !== "all") qs.set("type", typeFilter);
      if (debounced.trim()) qs.set("q", debounced.trim());

      const res = await fetch(`/api/bugs?${qs.toString()}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const d = await res.json();
        setBugs((d.bugs || []) as SupportTicketDTO[]);
      }
    } finally {
      setLoading(false);
    }
  }, [appFilter, typeFilter, sortBy, debounced]);

  useEffect(() => {
    void loadBugs();
  }, [loadBugs]);

  async function toggleUpvote(ticket: SupportTicketDTO) {
    if (!user) {
      setVoteNotice("Sign in with SSE Accounts to upvote known bugs and feature requests.");
      return;
    }
    setVotingCode(ticket.ticketCode);
    setVoteNotice(null);
    try {
      const res = await fetch(
        `/api/bugs/${encodeURIComponent(ticket.ticketCode)}/upvote`,
        { method: "POST", credentials: "include" }
      );
      const j = await res.json();
      if (!res.ok) {
        setVoteNotice(j.error || "Could not update vote.");
        return;
      }
      setBugs((prev) =>
        prev.map((b) =>
          b.ticketCode === ticket.ticketCode
            ? {
                ...b,
                viewerUpvoted: Boolean(j.upvoted),
                upvoteCount: Number(j.upvoteCount ?? b.upvoteCount),
              }
            : b
        )
      );
    } finally {
      setVotingCode(null);
    }
  }

  const appOptions = useMemo<SelectOption[]>(
    () => [
      { value: "all", label: "All SSE Apps" },
      ...apps.map((a) => ({ value: a.slug, label: a.name, description: a.badge })),
    ],
    [apps]
  );

  const roadmapCols = useMemo(() => {
    const open = bugs.filter((b) => b.status === "open" || b.status === "waiting_user");
    const investigating = bugs.filter((b) => b.status === "investigating");
    const shipped = bugs.filter(
      (b) => b.status === "resolved" || b.status === "closed"
    );
    return [
      { key: "open", title: "Open & Queued", accent: "text-sky-400", items: open },
      {
        key: "investigating",
        title: "In Progress / Investigating",
        accent: "text-amber-400",
        items: investigating,
      },
      {
        key: "shipped",
        title: "Resolved & Shipped",
        accent: "text-emerald-400",
        items: shipped,
      },
    ];
  }, [bugs]);

  return (
    <div className="space-y-6">
      <section className="sp-hero rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-400">
              <Bug className="h-3 w-3" />
              Public Tracker &amp; Roadmap
            </span>
            <h1 className="sp-text-primary text-2xl font-black tracking-tight sm:text-3xl">
              Known Bugs &amp; Feature Roadmap
            </h1>
            <p className="sp-text-secondary text-xs sm:text-sm">
              Track public fixes, upvote issues affecting you (<strong>+1</strong>),
              and follow upcoming SSE ecosystem features.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="sp-inset inline-flex rounded-xl p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                  viewMode === "list"
                    ? "bg-emerald-600 text-white"
                    : "sp-text-muted hover:text-emerald-400"
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode("roadmap")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                  viewMode === "roadmap"
                    ? "bg-emerald-600 text-white"
                    : "sp-text-muted hover:text-emerald-400"
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" />
                Roadmap
              </button>
            </div>

            <Link
              href="/report?type=bug"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Report Issue
            </Link>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-4 w-4" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bug titles, tags, or SSE-1001..."
              className="sp-input w-full rounded-xl py-2 pl-9 pr-8 text-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="sp-text-muted absolute right-2.5 top-2 p-0.5 hover:text-emerald-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="sm:col-span-3">
            <Select value={appFilter} onChange={setAppFilter} options={appOptions} />
          </div>
          <div className="sm:col-span-2">
            <Select
              value={typeFilter}
              onChange={setTypeFilter}
              options={TYPE_OPTIONS}
            />
          </div>
          <div className="sm:col-span-2">
            <Select value={sortBy} onChange={setSortBy} options={SORT_OPTIONS} />
          </div>
        </div>
      </section>

      {voteNotice && (
        <div className="sp-card flex items-center justify-between gap-2 rounded-2xl border-amber-500/40 px-4 py-3 text-xs font-semibold text-amber-400">
          <span>{voteNotice}</span>
          <Link
            href="/sign-in?next=/bugs"
            className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1 font-extrabold text-white"
          >
            Sign In
          </Link>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="sp-card h-24 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : bugs.length === 0 ? (
        <div className="sp-card rounded-3xl p-10 text-center">
          <Bug className="mx-auto h-9 w-9 text-rose-400" />
          <div className="sp-text-primary mt-3 text-sm font-extrabold">
            No public issues match your filters
          </div>
          <p className="sp-text-muted mt-1 text-xs">
            Submit a bug report or feature idea to start tracking it here.
          </p>
        </div>
      ) : viewMode === "list" ? (
        <div className="space-y-3">
          {bugs.map((bug) => (
            <div
              key={bug.ticketCode}
              className="sp-card flex items-start gap-3.5 rounded-2xl p-4 transition hover:border-emerald-500/45 sm:p-5"
            >
              <button
                type="button"
                disabled={votingCode === bug.ticketCode}
                onClick={() => void toggleUpvote(bug)}
                className={`flex w-14 shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border py-2 text-xs font-extrabold transition ${
                  bug.viewerUpvoted
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                    : "sp-inset sp-text-secondary hover:border-emerald-500/50 hover:text-emerald-400"
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>{bug.upvoteCount}</span>
              </button>

              <Link
                href={`/tickets/${encodeURIComponent(bug.ticketCode)}`}
                className="min-w-0 flex-1 space-y-1.5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <code className="font-mono text-[10px] font-bold text-emerald-400">
                    {bug.ticketCode}
                  </code>
                  <TypePill type={bug.type} />
                  <StatusPill status={bug.status} />
                  <SeverityPill severity={bug.severity} />
                  <span className="sp-text-muted text-[11px] font-semibold">
                    · {bug.appName}
                  </span>
                </div>
                <h2 className="sp-text-primary text-sm font-extrabold sm:text-base">
                  {bug.title}
                </h2>
                <p className="sp-text-muted line-clamp-2 text-xs">
                  {bug.description}
                </p>
                <div className="sp-text-muted flex flex-wrap items-center gap-3 pt-1 text-[11px]">
                  <span>by {bug.reporter.name}</span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {bug.replyCount} replies
                  </span>
                  {bug.tags.slice(0, 3).map((t) => (
                    <span
                      key={t}
                      className="sp-inset rounded px-1.5 py-0.5 font-mono text-[10px]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </Link>

              <Link
                href={`/tickets/${encodeURIComponent(bug.ticketCode)}`}
                aria-label={`Open ${bug.ticketCode}`}
                className="sp-text-muted mt-1 hidden shrink-0 hover:text-emerald-400 sm:inline-flex"
              >
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {roadmapCols.map((col) => (
            <div key={col.key} className="sp-card flex flex-col gap-3 rounded-3xl p-4">
              <div className="flex items-center justify-between px-1">
                <h2 className={`text-xs font-black uppercase tracking-wider ${col.accent}`}>
                  {col.title}
                </h2>
                <span className="sp-inset sp-text-secondary rounded-lg px-2 py-0.5 font-mono text-[10px] font-bold">
                  {col.items.length}
                </span>
              </div>

              {col.items.length === 0 ? (
                <div className="sp-inset sp-text-muted rounded-2xl p-6 text-center text-xs">
                  No items here yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {col.items.map((bug) => (
                    <div
                      key={bug.ticketCode}
                      className="sp-inset space-y-2 rounded-2xl p-3.5 transition hover:border-emerald-500/45"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <TypePill type={bug.type} />
                          <span className="sp-text-muted text-[10px] font-bold">
                            {bug.appName}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={votingCode === bug.ticketCode}
                          onClick={() => void toggleUpvote(bug)}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-extrabold ${
                            bug.viewerUpvoted
                              ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                              : "sp-card sp-text-secondary hover:text-emerald-400"
                          }`}
                        >
                          <ThumbsUp className="h-3 w-3" />
                          {bug.upvoteCount}
                        </button>
                      </div>
                      <Link
                        href={`/tickets/${encodeURIComponent(bug.ticketCode)}`}
                        className="sp-text-primary block text-xs font-extrabold hover:text-emerald-400"
                      >
                        {bug.title}
                      </Link>
                      <div className="sp-text-muted flex items-center justify-between text-[10px]">
                        <code className="font-mono">{bug.ticketCode}</code>
                        <span>{bug.replyCount} replies</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
      fallback={<div className="sp-card h-72 animate-pulse rounded-3xl" />}
    >
      <BugsRoadmapInner />
    </Suspense>
  );
}
