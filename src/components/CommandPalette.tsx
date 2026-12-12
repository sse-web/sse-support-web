"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bug,
  Headphones,
  Inbox,
  Loader2,
  Search,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";
import { AppIconBadge } from "@/components/AppIconBadge";
import { StatusPill } from "@/components/TicketBadges";
import { useDebouncedValue } from "@/lib/hooks";
import type {
  KbArticleDTO,
  SupportAppInfo,
  SupportTicketDTO,
} from "@/lib/types";

interface SearchResponse {
  articles: KbArticleDTO[];
  bugs: SupportTicketDTO[];
  apps: SupportAppInfo[];
  tickets: SupportTicketDTO[];
}

export function CommandPalette() {
  const router = useRouter();
  const { user, commandOpen, setCommandOpen } = useSupportAuth();
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, 220);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResponse>({
    articles: [],
    bugs: [],
    apps: [],
    tickets: [],
  });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!commandOpen) {
      setQuery("");
      return;
    }
    if (typeof window !== "undefined" && window.innerWidth >= 768) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setCommandOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen]);

  useEffect(() => {
    if (!commandOpen) return;
    const q = debounced.trim();
    if (q.length < 2) {
      setResults({ articles: [], bugs: [], apps: [], tickets: [] });
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch(`/api/search?q=${encodeURIComponent(q)}`, {
      cache: "no-store",
      credentials: "include",
      signal: ctrl.signal,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setResults(d as SearchResponse);
      })
      .catch(() => {})
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [commandOpen, debounced]);

  if (!commandOpen || typeof document === "undefined") return null;

  function go(href: string) {
    setCommandOpen(false);
    router.push(href);
  }

  const hasResults =
    results.articles.length > 0 ||
    results.bugs.length > 0 ||
    results.apps.length > 0 ||
    results.tickets.length > 0;

  return createPortal(
    <div
      className="fixed inset-0 z-[1300] flex items-start justify-center bg-black/60 px-3 pt-16 backdrop-blur-sm sm:pt-24"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="sp-menu sp-pop-in w-full max-w-xl overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sp-divider flex items-center gap-2.5 border-b px-4 py-3">
          {loading ? (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />
          ) : (
            <Search className="sp-text-muted h-4 w-4 shrink-0" />
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help guides, bugs, SSE apps, or ticket codes..."
            className="sp-text-primary min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="sp-text-muted rounded-lg p-1 hover:text-emerald-400"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            className="sp-inset sp-text-muted rounded-lg px-2 py-0.5 font-mono text-[10px] font-bold"
          >
            ESC
          </button>
        </div>

        <div className="max-h-[65vh] space-y-3 overflow-y-auto p-3">
          {query.trim().length < 2 ? (
            <div className="space-y-1.5">
              <div className="sp-text-muted px-2 text-[10px] font-bold uppercase tracking-wider">
                Quick Actions
              </div>
              <button
                type="button"
                onClick={() => go("/report?type=bug")}
                className="sp-row flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold"
              >
                <span className="sp-text-primary inline-flex items-center gap-2.5">
                  <Bug className="h-4 w-4 text-rose-400" />
                  Report a Bug
                </span>
                <ArrowRight className="sp-text-muted h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => go("/report?type=support")}
                className="sp-row flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold"
              >
                <span className="sp-text-primary inline-flex items-center gap-2.5">
                  <Headphones className="h-4 w-4 text-emerald-400" />
                  Open a Support Ticket
                </span>
                <ArrowRight className="sp-text-muted h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => go("/kb")}
                className="sp-row flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold"
              >
                <span className="sp-text-primary inline-flex items-center gap-2.5">
                  <BookOpen className="h-4 w-4 text-sky-400" />
                  Browse Help Guides (Knowledge Base)
                </span>
                <ArrowRight className="sp-text-muted h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => go("/status")}
                className="sp-row flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold"
              >
                <span className="sp-text-primary inline-flex items-center gap-2.5">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  Live Ecosystem Status
                </span>
                <ArrowRight className="sp-text-muted h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => go("/bugs")}
                className="sp-row flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold"
              >
                <span className="sp-text-primary inline-flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  Public Bug Tracker &amp; Roadmap
                </span>
                <ArrowRight className="sp-text-muted h-3.5 w-3.5" />
              </button>
              {user && (
                <button
                  type="button"
                  onClick={() => go("/tickets")}
                  className="sp-row flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold"
                >
                  <span className="sp-text-primary inline-flex items-center gap-2.5">
                    <Inbox className="h-4 w-4 text-indigo-400" />
                    My Tickets Inbox
                  </span>
                  <ArrowRight className="sp-text-muted h-3.5 w-3.5" />
                </button>
              )}
              {user?.isStaff && (
                <button
                  type="button"
                  onClick={() => go("/staff")}
                  className="sp-row flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold"
                >
                  <span className="sp-text-primary inline-flex items-center gap-2.5">
                    <Wrench className="h-4 w-4 text-amber-400" />
                    Staff Command Desk
                  </span>
                  <ArrowRight className="sp-text-muted h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : !loading && !hasResults ? (
            <div className="space-y-3 py-8 text-center">
              <p className="sp-text-muted text-xs">
                No instant matches for &ldquo;{query}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() =>
                  go(`/report?type=support&title=${encodeURIComponent(query)}`)
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500"
              >
                Open Ticket About This
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <>
              {results.articles.length > 0 && (
                <div className="space-y-1">
                  <div className="sp-text-muted px-2 text-[10px] font-bold uppercase tracking-wider">
                    Help Guides
                  </div>
                  {results.articles.map((art) => (
                    <button
                      key={art.slug}
                      type="button"
                      onClick={() => go(`/kb/${encodeURIComponent(art.slug)}`)}
                      className="sp-row flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-3 py-2 text-left"
                    >
                      <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <div className="min-w-0 flex-1">
                        <div className="sp-text-primary truncate text-xs font-bold">
                          {art.title}
                        </div>
                        <div className="sp-text-muted line-clamp-1 text-[11px]">
                          {art.summary}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.apps.length > 0 && (
                <div className="space-y-1">
                  <div className="sp-text-muted px-2 text-[10px] font-bold uppercase tracking-wider">
                    SSE App Support Hubs
                  </div>
                  {results.apps.map((app) => (
                    <button
                      key={app.slug}
                      type="button"
                      onClick={() => go(`/p/${encodeURIComponent(app.slug)}`)}
                      className="sp-row flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left"
                    >
                      <AppIconBadge app={app} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="sp-text-primary truncate text-xs font-bold">
                          {app.name}
                        </div>
                        <div className="sp-text-muted truncate text-[11px]">
                          {app.badge}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.bugs.length > 0 && (
                <div className="space-y-1">
                  <div className="sp-text-muted px-2 text-[10px] font-bold uppercase tracking-wider">
                    Public Bugs &amp; Feature Requests
                  </div>
                  {results.bugs.map((bug) => (
                    <button
                      key={bug.ticketCode}
                      type="button"
                      onClick={() =>
                        go(`/tickets/${encodeURIComponent(bug.ticketCode)}`)
                      }
                      className="sp-row flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="sp-text-primary truncate text-xs font-bold">
                          <span className="mr-1.5 font-mono text-[10px] text-emerald-400">
                            {bug.ticketCode}
                          </span>
                          {bug.title}
                        </div>
                        <div className="sp-text-muted text-[10px]">
                          {bug.appName} · {bug.upvoteCount} upvotes
                        </div>
                      </div>
                      <StatusPill status={bug.status} />
                    </button>
                  ))}
                </div>
              )}

              {results.tickets.length > 0 && (
                <div className="space-y-1">
                  <div className="sp-text-muted px-2 text-[10px] font-bold uppercase tracking-wider">
                    Your Tickets
                  </div>
                  {results.tickets.map((t) => (
                    <button
                      key={t.ticketCode}
                      type="button"
                      onClick={() =>
                        go(`/tickets/${encodeURIComponent(t.ticketCode)}`)
                      }
                      className="sp-row flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="sp-text-primary truncate text-xs font-bold">
                          <span className="mr-1.5 font-mono text-[10px] text-sky-400">
                            {t.ticketCode}
                          </span>
                          {t.title}
                        </div>
                      </div>
                      <StatusPill status={t.status} />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
