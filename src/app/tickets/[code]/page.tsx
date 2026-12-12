"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Lock,
  MessageSquare,
  Paperclip,
  Send,
  Server,
  Sparkles,
  Star,
  ThumbsUp,
  Trash2,
  UserCheck,
  Zap,
} from "lucide-react";
import { CopyButton } from "@/components/CopyButton";
import { Select, type SelectOption } from "@/components/Select";
import { SeverityPill, StatusPill, TypePill } from "@/components/TicketBadges";
import type {
  StaffMacroDTO,
  SupportMessageDTO,
  SupportTicketDTO,
  TicketSeverity,
  TicketStatus,
} from "@/lib/types";

const STATUS_OPTIONS: SelectOption[] = [
  { value: "open", label: "Open" },
  { value: "investigating", label: "Investigating" },
  { value: "waiting_user", label: "Waiting on User" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const SEVERITY_OPTIONS: SelectOption[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "critical", label: "Critical" },
];

export default function TicketDetailPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = decodeURIComponent(params?.code || "").toUpperCase();

  const [ticket, setTicket] = useState<SupportTicketDTO | null>(null);
  const [messages, setMessages] = useState<SupportMessageDTO[]>([]);
  const [canReply, setCanReply] = useState(false);
  const [canManage, setCanManage] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [macros, setMacros] = useState<StaffMacroDTO[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [replyBody, setReplyBody] = useState("");
  const [internalNote, setInternalNote] = useState(false);
  const [sending, setSending] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [macroMenuOpen, setMacroMenuOpen] = useState(false);

  const [ratingVal, setRatingVal] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const [savingRating, setSavingRating] = useState(false);

  const loadTicket = useCallback(async () => {
    if (!code) return;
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
        setTicket(null);
        return;
      }
      setTicket(j.ticket as SupportTicketDTO);
      setMessages((j.messages || []) as SupportMessageDTO[]);
      setCanReply(Boolean(j.canReply));
      setCanManage(Boolean(j.canManage));
      setIsOwner(Boolean(j.isOwner));
    } catch {
      setError("Network error while loading ticket.");
    } finally {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    if (!canManage) return;
    fetch("/api/staff/macros", { cache: "no-store", credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.macros)) setMacros(d.macros as StaffMacroDTO[]);
      })
      .catch(() => {});
  }, [canManage]);

  async function patchTicket(payload: Record<string, unknown>) {
    if (!ticket) return;
    setBusyAction(true);
    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(ticket.ticketCode)}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (res.ok) {
        await loadTicket();
      }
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
    if (res.ok) {
      const j = await res.json();
      setTicket((prev) =>
        prev
          ? {
              ...prev,
              viewerUpvoted: Boolean(j.upvoted),
              upvoteCount: Number(j.upvoteCount ?? prev.upvoteCount),
            }
          : prev
      );
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!ticket || !replyBody.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(
        `/api/tickets/${encodeURIComponent(ticket.ticketCode)}/messages`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            body: replyBody.trim(),
            internalNote: canManage ? internalNote : false,
          }),
        }
      );
      if (res.ok) {
        setReplyBody("");
        setInternalNote(false);
        await loadTicket();
      }
    } finally {
      setSending(false);
    }
  }

  async function handleSubmitRating(e: React.FormEvent) {
    e.preventDefault();
    if (!ticket || ratingVal < 1) return;
    setSavingRating(true);
    try {
      await patchTicket({
        rating: ratingVal,
        ratingComment: ratingComment.trim(),
      });
    } finally {
      setSavingRating(false);
    }
  }

  async function handleDeleteTicket() {
    if (!ticket) return;
    if (!confirm(`Permanently delete ticket ${ticket.ticketCode}?`)) return;
    setBusyAction(true);
    const res = await fetch(
      `/api/tickets/${encodeURIComponent(ticket.ticketCode)}`,
      { method: "DELETE", credentials: "include" }
    );
    if (res.ok) {
      router.push(canManage ? "/staff" : "/tickets");
    } else {
      setBusyAction(false);
    }
  }

  if (loading && !ticket) {
    return (
      <div className="space-y-4">
        <div className="sp-card h-10 w-44 animate-pulse rounded-xl" />
        <div className="sp-card h-80 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="sp-card mx-auto mt-10 max-w-md space-y-4 rounded-3xl p-8 text-center">
        <AlertTriangle className="mx-auto h-9 w-9 text-amber-400" />
        <h1 className="sp-text-primary text-lg font-black">
          {error || "Ticket Not Found"}
        </h1>
        <div className="flex justify-center gap-2">
          <Link
            href="/tickets"
            className="sp-inset sp-text-primary rounded-xl px-4 py-2 text-xs font-bold"
          >
            My Tickets
          </Link>
          <Link
            href={`/sign-in?next=${encodeURIComponent(`/tickets/${code}`)}`}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const isClosed = ticket.status === "resolved" || ticket.status === "closed";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={canManage ? "/staff" : "/tickets"}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {canManage ? "Staff Desk" : "My Tickets"}
        </Link>

        <div className="flex items-center gap-2">
          <CopyButton value={ticket.ticketCode} label={ticket.ticketCode} />
          {ticket.isPublic && (
            <button
              type="button"
              onClick={() => void handleUpvote()}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                ticket.viewerUpvoted
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-400"
                  : "sp-inset sp-text-secondary hover:border-emerald-500/50"
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
              Affects Me ({ticket.upvoteCount})
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <section className="sp-card space-y-4 rounded-3xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-1.5">
              <code className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-400">
                {ticket.ticketCode}
              </code>
              <TypePill type={ticket.type} />
              <StatusPill status={ticket.status} />
              <SeverityPill severity={ticket.severity} />
              <span className="sp-inset sp-text-secondary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold">
                {ticket.isPublic ? (
                  <>
                    <Globe className="h-3 w-3 text-emerald-400" />
                    Public
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3 text-amber-400" />
                    Private
                  </>
                )}
              </span>
            </div>

            <h1 className="sp-text-primary text-xl font-black tracking-tight sm:text-2xl">
              {ticket.title}
            </h1>

            <p className="sp-text-secondary whitespace-pre-wrap text-sm leading-relaxed">
              {ticket.description}
            </p>

            {ticket.stepsToReproduce && (
              <div className="sp-inset space-y-1.5 rounded-2xl p-4">
                <div className="sp-text-muted text-[10px] font-bold uppercase tracking-wider">
                  Steps to Reproduce
                </div>
                <pre className="sp-text-primary whitespace-pre-wrap font-mono text-xs leading-relaxed">
                  {ticket.stepsToReproduce}
                </pre>
              </div>
            )}

            {(ticket.expectedBehavior || ticket.actualBehavior) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {ticket.expectedBehavior && (
                  <div className="sp-inset rounded-2xl p-3.5">
                    <div className="text-[10px] font-bold uppercase text-emerald-400">
                      Expected
                    </div>
                    <p className="sp-text-secondary mt-1 text-xs">
                      {ticket.expectedBehavior}
                    </p>
                  </div>
                )}
                {ticket.actualBehavior && (
                  <div className="sp-inset rounded-2xl p-3.5">
                    <div className="text-[10px] font-bold uppercase text-rose-400">
                      Actual
                    </div>
                    <p className="sp-text-secondary mt-1 text-xs">
                      {ticket.actualBehavior}
                    </p>
                  </div>
                )}
              </div>
            )}

            {ticket.attachments.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="sp-text-muted flex items-center gap-1.5 text-[11px] font-bold">
                  <Paperclip className="h-3.5 w-3.5" />
                  Attachments ({ticket.attachments.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {ticket.attachments.map((url, idx) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sp-inset sp-text-secondary inline-flex max-w-full items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-[11px] hover:border-emerald-500 hover:text-emerald-400"
                    >
                      <span className="truncate">Attachment #{idx + 1}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {ticket.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {ticket.tags.map((t) => (
                  <span
                    key={t}
                    className="sp-inset sp-text-muted rounded-lg px-2 py-0.5 font-mono text-[10px] font-semibold"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </section>

          {isOwner && isClosed && (
            <section className="sp-card rounded-3xl border-emerald-500/35 p-5">
              {ticket.rating ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="sp-text-primary inline-flex items-center gap-2 font-extrabold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    Thanks for rating SSE Support {ticket.rating}/5 ★
                  </span>
                  {ticket.ratingComment && (
                    <span className="sp-text-muted italic">
                      &ldquo;{ticket.ratingComment}&rdquo;
                    </span>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmitRating} className="space-y-3">
                  <div>
                    <div className="sp-text-primary text-xs font-extrabold">
                      How was your support experience on {ticket.ticketCode}?
                    </div>
                    <p className="sp-text-muted text-[11px]">
                      Rate our response so we can keep improving SSE Support.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatingVal(star)}
                        className="cursor-pointer rounded-lg p-1 transition hover:scale-110"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= ratingVal
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-600"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={ratingComment}
                      onChange={(e) => setRatingComment(e.target.value)}
                      placeholder="Optional quick feedback..."
                      className="sp-input flex-1 rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={ratingVal < 1 || savingRating}
                      className="cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white disabled:opacity-45"
                    >
                      {savingRating ? "Saving..." : "Submit Rating"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          <section className="space-y-3">
            <h2 className="sp-text-primary flex items-center gap-2 text-sm font-black">
              <MessageSquare className="h-4 w-4 text-emerald-400" />
              Activity &amp; Replies ({messages.length})
            </h2>

            {messages.length === 0 ? (
              <div className="sp-card sp-text-muted rounded-2xl p-6 text-center text-xs">
                No replies yet. Add an update below or wait for SSE Staff to
                respond.
              </div>
            ) : (
              <div className="space-y-2.5">
                {messages.map((m) =>
                  m.kind === "event" ? (
                    <div
                      key={m.id}
                      className="sp-inset sp-text-muted flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-[11px]"
                    >
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Sparkles className="h-3 w-3 text-emerald-400" />
                        {m.body}
                      </span>
                      <span className="font-mono text-[10px]">
                        {new Date(m.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ) : (
                    <div
                      key={m.id}
                      className={`sp-card space-y-2 rounded-2xl p-4 ${
                        m.internalNote
                          ? "border-amber-500/45 bg-amber-500/8"
                          : m.author.isStaff
                            ? "border-emerald-500/35"
                            : ""
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="sp-text-primary text-xs font-extrabold">
                            {m.author.name}
                          </span>
                          {m.author.isStaff && (
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-emerald-400">
                              SSE Staff
                            </span>
                          )}
                          {m.internalNote && (
                            <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-amber-400">
                              Internal Note (Hidden from User)
                            </span>
                          )}
                        </div>
                        <span className="sp-text-muted text-[10px]">
                          {new Date(m.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="sp-text-secondary whitespace-pre-wrap text-xs leading-relaxed sm:text-[13px]">
                        {m.body}
                      </p>
                    </div>
                  )
                )}
              </div>
            )}
          </section>

          {canReply && (
            <form
              onSubmit={handleSendReply}
              className="sp-card space-y-3 rounded-3xl p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="sp-text-primary text-xs font-extrabold">
                  {internalNote ? "Post Internal Staff Note" : "Post a Reply"}
                </span>

                {canManage && macros.length > 0 && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setMacroMenuOpen((v) => !v)}
                      className="sp-inset inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold text-amber-400 hover:border-amber-500/50"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      Insert Macro ({macros.length})
                    </button>
                    {macroMenuOpen && (
                      <div className="sp-menu sp-pop-in absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-2xl p-1.5">
                        {macros.map((mc) => (
                          <button
                            key={mc.slug}
                            type="button"
                            onClick={() => {
                              setReplyBody((prev) =>
                                prev.trim() ? `${prev}\n\n${mc.body}` : mc.body
                              );
                              setMacroMenuOpen(false);
                            }}
                            className="sp-row flex w-full cursor-pointer flex-col rounded-xl px-3 py-2 text-left"
                          >
                            <span className="sp-text-primary text-xs font-bold">
                              {mc.title}
                            </span>
                            <span className="sp-text-muted text-[10px]">
                              {mc.category}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <textarea
                rows={4}
                required
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder={
                  internalNote
                    ? "Write a private note only visible to SSE Staff..."
                    : "Write your reply..."
                }
                className="sp-input w-full resize-y rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                {canManage ? (
                  <label className="sp-text-secondary flex cursor-pointer items-center gap-2 text-xs font-semibold">
                    <input
                      type="checkbox"
                      checked={internalNote}
                      onChange={(e) => setInternalNote(e.target.checked)}
                      className="h-4 w-4 accent-amber-500"
                    />
                    Internal Staff Note (hidden from reporter)
                  </label>
                ) : (
                  <span className="sp-text-muted text-[11px]">
                    Replies notify SSE Staff automatically.
                  </span>
                )}

                <button
                  type="submit"
                  disabled={sending || !replyBody.trim()}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white disabled:opacity-45 ${
                    internalNote
                      ? "bg-amber-600 hover:bg-amber-500"
                      : "bg-emerald-600 hover:bg-emerald-500"
                  }`}
                >
                  {sending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {internalNote ? "Save Internal Note" : "Send Reply"}
                </button>
              </div>
            </form>
          )}
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="sp-card space-y-3 rounded-3xl p-5 text-xs">
            <div className="sp-text-muted text-[10px] font-bold uppercase tracking-wider">
              Ticket Details
            </div>

            <div className="space-y-2.5">
              <div className="flex justify-between gap-2">
                <span className="sp-text-muted">Product</span>
                <Link
                  href={`/p/${encodeURIComponent(ticket.appSlug)}`}
                  className="font-bold text-emerald-400 hover:underline"
                >
                  {ticket.appName}
                </Link>
              </div>
              <div className="flex justify-between gap-2">
                <span className="sp-text-muted">Reporter</span>
                <span className="sp-text-primary font-bold">
                  {ticket.reporter.name}
                </span>
              </div>
              {ticket.reporter.email && (
                <div className="flex justify-between gap-2">
                  <span className="sp-text-muted">Email</span>
                  <span className="sp-text-secondary truncate font-mono text-[11px]">
                    {ticket.reporter.email}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="sp-text-muted">Assigned To</span>
                <span className="sp-text-primary font-bold">
                  {ticket.assignedTo?.name || "Unassigned"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="sp-text-muted">Created</span>
                <span className="sp-text-secondary">
                  {new Date(ticket.createdAt).toLocaleDateString()}
                </span>
              </div>
              {ticket.context.platform && (
                <div className="flex justify-between gap-2">
                  <span className="sp-text-muted">Platform</span>
                  <span className="sp-text-secondary">
                    {ticket.context.platform}
                  </span>
                </div>
              )}
              {(ticket.context.serverName || ticket.context.serverId) && (
                <div className="sp-inset flex items-center gap-2 rounded-xl px-3 py-2">
                  <Server className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  <span className="sp-text-primary truncate font-semibold">
                    {ticket.context.serverName || ticket.context.serverId}
                  </span>
                </div>
              )}
              {ticket.context.pageUrl && (
                <a
                  href={ticket.context.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sp-inset flex items-center justify-between gap-2 rounded-xl px-3 py-2 font-mono text-[10px] text-emerald-400 hover:underline"
                >
                  <span className="truncate">{ticket.context.pageUrl}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" />
                </a>
              )}
            </div>
          </div>

          {isOwner && !canManage && (
            <div className="sp-card space-y-2 rounded-3xl p-5">
              <div className="sp-text-muted text-[10px] font-bold uppercase tracking-wider">
                Your Actions
              </div>
              <button
                type="button"
                disabled={busyAction}
                onClick={() =>
                  void patchTicket({
                    status: isClosed ? "open" : "resolved",
                  })
                }
                className="sp-inset sp-text-primary w-full cursor-pointer rounded-xl px-4 py-2.5 text-xs font-extrabold hover:border-emerald-500"
              >
                {isClosed ? "Reopen Ticket" : "Mark Issue Resolved"}
              </button>
            </div>
          )}

          {canManage && (
            <div className="sp-card space-y-3.5 rounded-3xl border-emerald-500/30 p-5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                Staff Triage Controls
              </div>

              <div>
                <label className="sp-text-muted mb-1 block text-[11px] font-bold">
                  Status
                </label>
                <Select
                  value={ticket.status}
                  onChange={(v) => void patchTicket({ status: v as TicketStatus })}
                  options={STATUS_OPTIONS}
                />
              </div>

              <div>
                <label className="sp-text-muted mb-1 block text-[11px] font-bold">
                  Severity
                </label>
                <Select
                  value={ticket.severity}
                  onChange={(v) =>
                    void patchTicket({ severity: v as TicketSeverity })
                  }
                  options={SEVERITY_OPTIONS}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    void patchTicket({ assignToMe: !ticket.assignedTo })
                  }
                  className="sp-inset sp-text-primary inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold hover:border-emerald-500"
                >
                  <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                  {ticket.assignedTo ? "Unassign" : "Claim"}
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() =>
                    void patchTicket({ isPublic: !ticket.isPublic })
                  }
                  className="sp-inset sp-text-primary inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold hover:border-emerald-500"
                >
                  {ticket.isPublic ? (
                    <>
                      <Lock className="h-3.5 w-3.5 text-amber-400" />
                      Private
                    </>
                  ) : (
                    <>
                      <Globe className="h-3.5 w-3.5 text-emerald-400" />
                      Public
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                disabled={busyAction}
                onClick={() => void handleDeleteTicket()}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Ticket
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
