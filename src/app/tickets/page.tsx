"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Inbox,
  LogIn,
  MessageSquare,
  Plus,
  Search,
  Star,
  X,
} from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";
import { SeverityPill, StatusPill, TypePill } from "@/components/TicketBadges";
import { useDebouncedValue } from "@/lib/hooks";
import type { SupportTicketDTO } from "@/lib/types";

interface TicketStats {
  openCount: number;
  waitingUserCount: number;
  resolvedCount: number;
}

export default function MyTicketsPage() {
  const { user, loading: authLoading } = useSupportAuth();
  const [tickets, setTickets] = useState<SupportTicketDTO[]>([]);
  const [stats, setStats] = useState<TicketStats>({
    openCount: 0,
    waitingUserCount: 0,
    resolvedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState<
    "all" | "active" | "waiting_user" | "resolved"
  >("all");
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, 240);

  const loadTickets = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({ scope: "mine" });
      if (statusTab !== "all") qs.set("status", statusTab);
      if (debounced.trim()) qs.set("q", debounced.trim());

      const res = await fetch(`/api/tickets?${qs.toString()}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (res.ok) {
        const d = await res.json();
        setTickets((d.tickets || []) as SupportTicketDTO[]);
        if (d.stats) setStats(d.stats as TicketStats);
      }
    } finally {
      setLoading(false);
    }
  }, [user, statusTab, debounced]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  if (authLoading) {
    return <div className="sp-card h-64 animate-pulse rounded-3xl" />;
  }

  if (!user) {
    return (
      <div className="sp-hero mx-auto mt-10 max-w-md space-y-4 rounded-3xl p-8 text-center">
        <Inbox className="mx-auto h-10 w-10 text-emerald-400" />
        <h1 className="sp-text-primary text-xl font-black">My Tickets Inbox</h1>
        <p className="sp-text-secondary text-xs">
          Sign in with SSE Accounts to view your open support threads and bug
          submissions.
        </p>
        <a
          href="/api/auth/login?next=/tickets"
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-xs font-extrabold text-white hover:bg-emerald-500"
        >
          <LogIn className="h-4 w-4" />
          Sign In with SSE Accounts
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="sp-hero rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="sp-text-primary flex items-center gap-2 text-2xl font-black tracking-tight">
              <Inbox className="h-6 w-6 text-emerald-400" />
              My Support Tickets
            </h1>
            <p className="sp-text-secondary mt-1 text-xs sm:text-sm">
              Track replies from SSE Staff, update ticket status, or open a new
              request.
            </p>
          </div>
          <Link
            href="/report"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4" />
            New Ticket
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="sp-inset rounded-2xl px-4 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase">
              Open
            </div>
            <div className="mt-0.5 text-xl font-black text-sky-400">
              {stats.openCount}
            </div>
          </div>
          <div className="sp-inset rounded-2xl px-4 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase">
              Awaiting You
            </div>
            <div className="mt-0.5 text-xl font-black text-violet-400">
              {stats.waitingUserCount}
            </div>
          </div>
          <div className="sp-inset rounded-2xl px-4 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase">
              Resolved
            </div>
            <div className="mt-0.5 text-xl font-black text-emerald-400">
              {stats.resolvedCount}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="sp-inset inline-flex flex-wrap gap-1 rounded-xl p-1 text-xs font-bold">
            {(
              [
                { id: "all", label: "All" },
                { id: "active", label: "Active" },
                { id: "waiting_user", label: "Needs Reply" },
                { id: "resolved", label: "Resolved" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusTab(t.id)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 transition ${
                  statusTab === t.id
                    ? "bg-emerald-600 text-white"
                    : "sp-text-muted hover:text-emerald-400"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your tickets..."
              className="sp-input w-full rounded-xl py-2 pl-8 pr-8 text-xs"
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
        </div>
      </section>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="sp-card h-24 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="sp-card rounded-3xl p-10 text-center">
          <Inbox className="mx-auto h-9 w-9 text-emerald-400" />
          <div className="sp-text-primary mt-3 text-sm font-extrabold">
            No tickets found
          </div>
          <p className="sp-text-muted mt-1 text-xs">
            Need help with an SSE app or want to report a bug?
          </p>
          <Link
            href="/report"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Open a Ticket
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {tickets.map((t) => (
            <Link
              key={t.ticketCode}
              href={`/tickets/${encodeURIComponent(t.ticketCode)}`}
              className="sp-card sp-row flex items-start justify-between gap-3 rounded-2xl p-4 sm:p-5"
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
                <h2 className="sp-text-primary truncate text-sm font-extrabold sm:text-base">
                  {t.title}
                </h2>
                <div className="sp-text-muted flex flex-wrap items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {t.replyCount} replies
                  </span>
                  <span>
                    Updated {new Date(t.updatedAt).toLocaleDateString()}
                  </span>
                  {t.rating && (
                    <span className="inline-flex items-center gap-0.5 font-bold text-amber-400">
                      <Star className="h-3 w-3 fill-amber-400" />
                      {t.rating}/5
                    </span>
                  )}
                </div>
              </div>
              <ArrowRight className="sp-text-muted mt-1 h-4 w-4 shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
