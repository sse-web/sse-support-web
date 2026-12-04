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
} from "lucide-react";
import { SeverityPill, StatusPill, TypePill } from "@/components/TicketBadges";
import type { SupportTicketDTO } from "@/lib/types";

export default function MyTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicketDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauth, setUnauth] = useState(false);
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ scope: "mine" });
      if (status !== "all") qs.set("status", status);
      if (query.trim()) qs.set("q", query.trim());
      const res = await fetch(`/api/tickets?${qs.toString()}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (res.status === 401) {
        setUnauth(true);
        return;
      }
      if (res.ok) {
        const j = await res.json();
        setTickets(j.tickets || []);
      }
    } finally {
      setLoading(false);
    }
  }, [status, query]);

  useEffect(() => {
    void load();
  }, [load]);

  if (unauth) {
    return (
      <div className="sp-card mx-auto mt-12 max-w-md space-y-4 rounded-3xl p-8 text-center">
        <Inbox className="mx-auto h-10 w-10 text-indigo-400" />
        <h1 className="sp-text-primary text-xl font-black">
          Sign in to View Your Tickets
        </h1>
        <p className="sp-text-muted text-xs">
          Sign in with your SSE Account to track open bug reports and support
          conversations.
        </p>
        <a
          href="/api/auth/login?next=/tickets"
          className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-500"
        >
          <LogIn className="h-4 w-4" />
          Sign in with SSE Accounts
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="sp-text-primary flex items-center gap-2 text-2xl font-black">
            <Inbox className="h-6 w-6 text-indigo-400" />
            My Support Tickets ({tickets.length})
          </h1>
          <p className="sp-text-muted mt-1 text-xs">
            Track status updates, replies from SSE Staff, and resolved bugs.
          </p>
        </div>

        <Link
          href="/report"
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 sm:self-center"
        >
          <Plus className="h-4 w-4" />
          New Report / Ticket
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All" },
            { id: "open", label: "Open" },
            { id: "investigating", label: "Investigating" },
            { id: "waiting_user", label: "Waiting Reply" },
            { id: "resolved", label: "Resolved" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatus(s.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                status === s.id
                  ? "bg-indigo-600 text-white"
                  : "sp-card sp-text-muted hover:text-white"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SSE-1001 or title..."
            className="sp-input w-full rounded-xl py-2 pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="sp-card h-24 animate-pulse rounded-2xl" />
          ))}
        </div>
      ) : tickets.length === 0 ? (
        <div className="sp-card rounded-3xl p-10 text-center">
          <Inbox className="mx-auto mb-3 h-10 w-10 text-indigo-400" />
          <div className="sp-text-primary text-sm font-extrabold">
            No Tickets Found
          </div>
          <p className="sp-text-muted mt-1 text-xs">
            You haven&apos;t submitted any bug reports or support requests yet.
          </p>
          <Link
            href="/report"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Submit Your First Ticket
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <Link
              key={t.ticketCode}
              href={`/tickets/${encodeURIComponent(t.ticketCode)}`}
              className="sp-card flex flex-col justify-between gap-3 rounded-2xl p-4 transition hover:border-indigo-500/60 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <code className="font-mono text-xs font-extrabold text-indigo-400">
                    {t.ticketCode}
                  </code>
                  <TypePill type={t.type} />
                  <StatusPill status={t.status} />
                  <SeverityPill severity={t.severity} />
                  <span className="sp-inset sp-text-secondary rounded-full px-2 py-0.5 text-[10px] font-semibold">
                    {t.appName}
                  </span>
                </div>
                <div className="sp-text-primary truncate text-sm font-extrabold">
                  {t.title}
                </div>
                <div className="sp-text-muted flex flex-wrap items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {t.replyCount} repl{t.replyCount === 1 ? "y" : "ies"}
                  </span>
                  <span>Updated {new Date(t.lastReplyAt).toLocaleString()}</span>
                </div>
              </div>
              <ArrowRight className="sp-text-muted h-4 w-4 shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
