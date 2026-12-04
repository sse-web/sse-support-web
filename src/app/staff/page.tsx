"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Inbox,
  Link2,
  Lock,
  Search,
  Wrench,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { SeverityPill, StatusPill, TypePill } from "@/components/TicketBadges";
import type { SupportAppInfo, SupportTicketDTO } from "@/lib/types";

export default function StaffDeskPage() {
  const [tab, setTab] = useState<"queue" | "links">("queue");
  const [tickets, setTickets] = useState<SupportTicketDTO[]>([]);
  const [apps, setApps] = useState<SupportAppInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [status, setStatus] = useState("all");
  const [appFilter, setAppFilter] = useState("all");
  const [query, setQuery] = useState("");

  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://sse-support.vercel.app";

  useEffect(() => {
    fetch("/api/apps", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.apps)) setApps(d.apps);
      })
      .catch(() => {});
  }, []);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ scope: "staff" });
      if (status !== "all") qs.set("status", status);
      if (appFilter !== "all") qs.set("app", appFilter);
      if (query.trim()) qs.set("q", query.trim());

      const res = await fetch(`/api/tickets?${qs.toString()}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (res.status === 401 || res.status === 403) {
        setForbidden(true);
        return;
      }
      if (res.ok) {
        const j = await res.json();
        setTickets(j.tickets || []);
      }
    } finally {
      setLoading(false);
    }
  }, [status, appFilter, query]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  if (forbidden) {
    return (
      <div className="sp-card mx-auto mt-12 max-w-md space-y-4 rounded-3xl p-8 text-center">
        <Lock className="mx-auto h-9 w-9 text-rose-400" />
        <h1 className="sp-text-primary text-lg font-black">
          SSE Staff Access Required
        </h1>
        <p className="sp-text-muted text-xs">
          Only SSE Admins, Heads, Moderators, or Support Staff can access the
          triage queue and deep-link generator.
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white"
        >
          Back to Help Hub
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="sp-text-primary flex items-center gap-2 text-2xl font-black">
            <Wrench className="h-6 w-6 text-emerald-400" />
            SSE Staff Support Desk
          </h1>
          <p className="sp-text-muted mt-1 text-xs">
            Triage bug reports across every SSE website and copy direct deep
            links for your Discord servers and apps.
          </p>
        </div>

        <div className="sp-card inline-flex rounded-2xl p-1">
          <button
            type="button"
            onClick={() => setTab("queue")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "queue"
                ? "bg-indigo-600 text-white"
                : "sp-text-muted hover:text-white"
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            Ticket Queue ({tickets.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("links")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === "links"
                ? "bg-indigo-600 text-white"
                : "sp-text-muted hover:text-white"
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Server &amp; Website Links
          </button>
        </div>
      </div>

      {tab === "queue" ? (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-2">
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="sp-input rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <option value="all">All Statuses</option>
                <option value="open">Open</option>
                <option value="investigating">Investigating</option>
                <option value="waiting_user">Waiting User</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>

              <select
                value={appFilter}
                onChange={(e) => setAppFilter(e.target.value)}
                className="sp-input rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <option value="all">All SSE Apps</option>
                {apps.map((a) => (
                  <option key={a.slug} value={a.slug}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative sm:w-64">
              <Search className="sp-text-muted pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search code, user, server ID..."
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
            <div className="sp-card sp-text-muted rounded-3xl p-10 text-center text-xs">
              No tickets match the selected filters.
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
                      <span className="sp-inset sp-text-secondary rounded-full px-2 py-0.5 text-[10px] font-bold">
                        {t.appName}
                      </span>
                    </div>
                    <div className="sp-text-primary truncate text-sm font-extrabold">
                      {t.title}
                    </div>
                    <div className="sp-text-muted text-[11px]">
                      By <strong>{t.reporter.name}</strong>
                      {t.context.serverId ? ` · Server ${t.context.serverId}` : ""} ·{" "}
                      {new Date(t.lastReplyAt).toLocaleString()}
                    </div>
                  </div>
                  <ArrowRight className="sp-text-muted h-4 w-4 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* Direct Server & Website Link Generator */
        <div className="space-y-4">
          <div className="sp-card space-y-2 rounded-3xl p-5 text-xs">
            <h2 className="sp-text-primary text-sm font-extrabold">
              Ready-to-Share Direct Support Links
            </h2>
            <p className="sp-text-muted leading-relaxed">
              Paste any of these links into your Discord servers (pinned
              messages, <code>/help</code> menus, channel topics) or website
              footers. Opening a link takes users straight to that specific
              app&apos;s support page with the product and optional Discord
              server pre-selected.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {apps.map((app) => {
              const hubUrl = `${origin}/p/${app.slug}`;
              const bugUrl = `${origin}/report?app=${app.slug}&type=bug`;
              const supportUrl = `${origin}/report?app=${app.slug}&type=support`;
              const botTemplate = `${origin}/p/${app.slug}?server={guild.id}&serverName={guild.name}`;
              return (
                <div
                  key={app.slug}
                  className="sp-card space-y-3 rounded-3xl p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="sp-text-primary text-sm font-extrabold">
                      {app.name}
                    </div>
                    <a
                      href={hubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-400 hover:underline"
                    >
                      Test Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {[
                    { label: "Direct Support Hub (Best for Discord Servers)", url: hubUrl },
                    { label: "Direct Bug Report Form", url: bugUrl },
                    { label: "Direct Support Ticket Form", url: supportUrl },
                    { label: "Discord Bot Dynamic Link (auto-fills Server)", url: botTemplate },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="sp-inset flex items-center justify-between gap-2 rounded-xl px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="sp-text-muted text-[10px] font-bold">
                          {row.label}
                        </div>
                        <div className="truncate font-mono text-[11px] text-indigo-400">
                          {row.url}
                        </div>
                      </div>
                      <CopyButton value={row.url} label="" />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
