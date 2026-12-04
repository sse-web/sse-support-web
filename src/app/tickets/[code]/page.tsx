"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  Send,
  Server,
  ShieldCheck,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { SeverityPill, StatusPill, TypePill } from "@/components/TicketBadges";
import type {
  SupportMessageDTO,
  SupportTicketDTO,
  TicketSeverity,
  TicketStatus,
} from "@/lib/types";

export default function TicketDetailPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = decodeURIComponent(params.code || "");

  const [ticket, setTicket] = useState<SupportTicketDTO | null>(null);
  const [messages, setMessages] = useState<SupportMessageDTO[]>([]);
  const [canReply, setCanReply] = useState(false);
  const [canManage, setCanManage] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [internalNote, setInternalNote] = useState(false);
  const [sending, setSending] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(code)}`, {
        cache: "no-store",
        credentials: "include",
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not load ticket.");
        return;
      }
      setTicket(j.ticket);
      setMessages(j.messages || []);
      setCanReply(Boolean(j.canReply));
      setCanManage(Boolean(j.canManage));
    } catch {
      setError("Network error while loading ticket.");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSending(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(code)}/messages`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            body: replyText.trim(),
            internalNote: canManage ? internalNote : false,
          }),
        }
      );
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not post reply.");
        return;
      }
      setReplyText("");
      setInternalNote(false);
      await load();
    } finally {
      setSending(false);
    }
  }

  async function patchTicket(payload: {
    status?: TicketStatus;
    severity?: TicketSeverity;
    isPublic?: boolean;
    assignToMe?: boolean;
  }) {
    setBusyAction(true);
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(code)}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) await load();
    } finally {
      setBusyAction(false);
    }
  }

  async function handleUpvote() {
    if (!ticket) return;
    const res = await fetch(
      `/api/bugs/${encodeURIComponent(ticket.ticketCode)}/upvote`,
      { method: "POST", credentials: "include" }
    );
    if (res.status === 401) {
      router.push(`/sign-in?next=${encodeURIComponent(`/tickets/${ticket.ticketCode}`)}`);
      return;
    }
    if (res.ok) await load();
  }

  async function deleteTicket() {
    if (!confirm(`Permanently delete ticket ${code}?`)) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/tickets/${encodeURIComponent(code)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) router.push("/staff");
    } finally {
      setBusyAction(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 py-8">
        <div className="sp-card h-24 animate-pulse rounded-3xl" />
        <div className="sp-card h-72 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="sp-card mx-auto mt-12 max-w-md space-y-4 rounded-3xl p-8 text-center">
        <AlertTriangle className="mx-auto h-9 w-9 text-amber-400" />
        <h1 className="sp-text-primary text-lg font-extrabold">
          Unable to Open Ticket
        </h1>
        <p className="sp-text-muted text-xs">{error || "Ticket not found."}</p>
        <div className="flex justify-center gap-2">
          <Link
            href="/tickets"
            className="sp-inset sp-text-primary rounded-xl px-4 py-2 text-xs font-bold"
          >
            My Tickets
          </Link>
          <a
            href={`/api/auth/login?next=${encodeURIComponent(`/tickets/${code}`)}`}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
          >
            Sign In
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={canManage ? "/staff" : "/tickets"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {canManage ? "Staff Desk" : "My Tickets"}
        </Link>

        {ticket.isPublic && (
          <button
            type="button"
            onClick={() => void handleUpvote()}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
              ticket.viewerUpvoted
                ? "border-indigo-500 bg-indigo-600/20 text-indigo-300"
                : "sp-card sp-text-secondary hover:border-indigo-500"
            }`}
          >
            <ThumbsUp className="h-3.5 w-3.5" />
            Affects Me ({ticket.upvoteCount})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Conversation Column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Ticket Body Card */}
          <article className="sp-card space-y-4 rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-lg bg-indigo-500/15 px-2.5 py-1 font-mono text-xs font-extrabold text-indigo-400">
                {ticket.ticketCode}
              </code>
              <TypePill type={ticket.type} />
              <StatusPill status={ticket.status} />
              <SeverityPill severity={ticket.severity} />
              <span className="sp-inset sp-text-secondary rounded-full px-2.5 py-0.5 text-[10px] font-bold">
                {ticket.appName}
              </span>
              {!ticket.isPublic && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2 py-0.5 text-[10px] font-bold text-slate-400">
                  <Lock className="h-2.5 w-2.5" />
                  Private
                </span>
              )}
            </div>

            <h1 className="sp-text-primary text-xl font-black leading-snug">
              {ticket.title}
            </h1>

            <p className="sp-text-secondary whitespace-pre-wrap text-xs leading-relaxed sm:text-sm">
              {ticket.description}
            </p>

            {(ticket.stepsToReproduce ||
              ticket.expectedBehavior ||
              ticket.actualBehavior) && (
              <div className="sp-inset space-y-3 rounded-2xl p-4 text-xs">
                {ticket.stepsToReproduce && (
                  <div>
                    <div className="sp-text-muted text-[10px] font-extrabold uppercase">
                      Steps to Reproduce
                    </div>
                    <p className="sp-text-primary mt-1 whitespace-pre-wrap">
                      {ticket.stepsToReproduce}
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {ticket.expectedBehavior && (
                    <div>
                      <div className="text-[10px] font-extrabold uppercase text-emerald-400">
                        Expected
                      </div>
                      <p className="sp-text-secondary mt-0.5">
                        {ticket.expectedBehavior}
                      </p>
                    </div>
                  )}
                  {ticket.actualBehavior && (
                    <div>
                      <div className="text-[10px] font-extrabold uppercase text-rose-400">
                        Actual
                      </div>
                      <p className="sp-text-secondary mt-0.5">
                        {ticket.actualBehavior}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {ticket.attachments.length > 0 && (
              <div className="space-y-1.5">
                <div className="sp-text-muted text-[10px] font-extrabold uppercase">
                  Attachments
                </div>
                <div className="flex flex-wrap gap-2">
                  {ticket.attachments.map((url, idx) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="sp-inset inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-indigo-400 hover:border-indigo-500"
                    >
                      Attachment #{idx + 1}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </article>

          {/* Replies Timeline */}
          <section className="space-y-3">
            <h2 className="sp-text-primary text-sm font-extrabold">
              Conversation ({messages.length})
            </h2>

            {messages.length === 0 ? (
              <div className="sp-card sp-text-muted rounded-2xl p-6 text-center text-xs">
                No replies yet. SSE Staff will respond here shortly.
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-2xl border p-4 ${
                    m.internalNote
                      ? "border-amber-500/40 bg-amber-500/10"
                      : m.author.isStaff
                        ? "border-indigo-500/35 bg-indigo-500/10"
                        : "sp-card"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="sp-text-primary text-xs font-extrabold">
                        {m.author.name}
                      </span>
                      {m.author.isStaff && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold uppercase text-emerald-400">
                          <ShieldCheck className="h-2.5 w-2.5" />
                          SSE Staff
                        </span>
                      )}
                      {m.internalNote && (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-300">
                          Internal Note (Staff Only)
                        </span>
                      )}
                    </div>
                    <span className="sp-text-muted font-mono text-[10px]">
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="sp-text-secondary mt-2 whitespace-pre-wrap text-xs leading-relaxed">
                    {m.body}
                  </p>
                </div>
              ))
            )}

            {/* Reply Composer */}
            {canReply && (
              <form
                onSubmit={sendReply}
                className="sp-card space-y-3 rounded-3xl p-4"
              >
                <textarea
                  required
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    internalNote
                      ? "Write a private internal note (invisible to reporter)..."
                      : "Write your reply..."
                  }
                  className="sp-input w-full rounded-2xl px-3.5 py-2.5 text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {canManage ? (
                    <label className="sp-text-secondary flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={internalNote}
                        onChange={(e) => setInternalNote(e.target.checked)}
                        className="h-4 w-4 accent-amber-500"
                      />
                      Internal staff note (hidden from user)
                    </label>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() =>
                        void patchTicket({
                          status:
                            ticket.status === "resolved" ? "open" : "resolved",
                        })
                      }
                      className="sp-inset sp-text-secondary inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold hover:border-emerald-500"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      {ticket.status === "resolved"
                        ? "Reopen Ticket"
                        : "Mark as Resolved"}
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-indigo-500 disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    {internalNote ? "Save Note" : "Send Reply"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>

        {/* Right Metadata + Staff Controls Column */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="sp-card space-y-3 rounded-3xl p-5 text-xs">
            <div className="sp-text-muted text-[10px] font-extrabold uppercase tracking-wider">
              Ticket Details
            </div>
            <div className="space-y-2">
              <div className="flex justify-between gap-2">
                <span className="sp-text-muted">Reporter</span>
                <span className="sp-text-primary font-bold">
                  {ticket.reporter.name}
                </span>
              </div>
              {ticket.reporter.discordId && (
                <div className="flex justify-between gap-2">
                  <span className="sp-text-muted">Discord ID</span>
                  <code className="font-mono text-[11px] text-indigo-400">
                    {ticket.reporter.discordId}
                  </code>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="sp-text-muted">App</span>
                <Link
                  href={`/p/${encodeURIComponent(ticket.appSlug)}`}
                  className="font-bold text-indigo-400 hover:underline"
                >
                  {ticket.appName}
                </Link>
              </div>
              {ticket.context.platform && (
                <div className="flex justify-between gap-2">
                  <span className="sp-text-muted">Platform</span>
                  <span className="sp-text-secondary font-semibold">
                    {ticket.context.platform}
                  </span>
                </div>
              )}
              {(ticket.context.serverId || ticket.context.serverName) && (
                <div className="sp-inset flex items-start gap-2 rounded-xl p-2.5">
                  <Server className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                  <div className="min-w-0">
                    <div className="sp-text-primary truncate font-bold">
                      {ticket.context.serverName || "Discord Server"}
                    </div>
                    {ticket.context.serverId && (
                      <code className="sp-text-muted font-mono text-[10px]">
                        {ticket.context.serverId}
                      </code>
                    )}
                  </div>
                </div>
              )}
              {ticket.context.pageUrl && (
                <div className="sp-inset rounded-xl p-2.5">
                  <div className="sp-text-muted text-[10px] font-bold">
                    Affected Page
                  </div>
                  <div className="mt-0.5 break-all font-mono text-[10px] text-indigo-400">
                    {ticket.context.pageUrl}
                  </div>
                </div>
              )}
            </div>
          </div>

          {canManage && (
            <div className="sp-card space-y-3 rounded-3xl border-indigo-500/30 p-5 text-xs">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-400">
                SSE Staff Controls
              </div>

              <div>
                <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
                  Status
                </label>
                <select
                  disabled={busyAction}
                  value={ticket.status}
                  onChange={(e) =>
                    void patchTicket({ status: e.target.value as TicketStatus })
                  }
                  className="sp-input w-full rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="waiting_user">Waiting for User</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div>
                <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
                  Severity
                </label>
                <select
                  disabled={busyAction}
                  value={ticket.severity}
                  onChange={(e) =>
                    void patchTicket({
                      severity: e.target.value as TicketSeverity,
                    })
                  }
                  className="sp-input w-full rounded-xl px-3 py-2 text-xs font-bold"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void patchTicket({ isPublic: !ticket.isPublic })}
                  className="sp-inset sp-text-secondary rounded-xl px-3 py-2 text-xs font-bold hover:border-indigo-500"
                >
                  {ticket.isPublic
                    ? "Make Private (Hide from /bugs)"
                    : "Publish to Known Bugs (/bugs)"}
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void deleteTicket()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete Ticket
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
