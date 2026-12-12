"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Bug,
  Headphones,
  Lightbulb,
  Loader2,
  LogIn,
  Plus,
  Send,
  Server,
  ShieldAlert,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { useSupportAuth } from "@/components/AuthProvider";
import { Select, type SelectOption } from "@/components/Select";
import { useDebouncedValue } from "@/lib/hooks";
import type {
  KbArticleDTO,
  SupportTicketDTO,
  TicketSeverity,
  TicketType,
} from "@/lib/types";

interface GuildOption {
  id: string;
  name: string;
}

const SEVERITY_OPTIONS: SelectOption[] = [
  { value: "low", label: "Low", description: "Minor visual tweak or question" },
  { value: "medium", label: "Medium", description: "Standard bug or support request" },
  { value: "high", label: "High", description: "Key workflow is broken" },
  { value: "critical", label: "Critical", description: "Outage or security impact" },
];

const PLATFORM_OPTIONS: SelectOption[] = [
  { value: "Desktop Web", label: "Desktop Web" },
  { value: "Android Mobile", label: "Android Mobile Browser" },
  { value: "Android APK", label: "Android App / APK" },
  { value: "iOS Mobile", label: "iOS Mobile Browser" },
  { value: "Discord Bot", label: "Discord Bot / Slash Command" },
];

function ReportFormInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, loading: authLoading, apps } = useSupportAuth();

  const initialApp = (sp.get("app") || "accounts").trim().toLowerCase();
  const rawType = (sp.get("type") || "bug").trim().toLowerCase();
  const initialType: TicketType =
    rawType === "support" || rawType === "feature" || rawType === "security"
      ? rawType
      : "bug";

  const [type, setType] = useState<TicketType>(initialType);
  const [appSlug, setAppSlug] = useState(initialApp);
  const [title, setTitle] = useState((sp.get("title") || "").trim());
  const [description, setDescription] = useState("");
  const [stepsToReproduce, setStepsToReproduce] = useState("");
  const [expectedBehavior, setExpectedBehavior] = useState("");
  const [actualBehavior, setActualBehavior] = useState("");
  const [severity, setSeverity] = useState<TicketSeverity>(
    initialType === "security" ? "high" : "medium"
  );
  const [isPublic, setIsPublic] = useState(
    initialType === "bug" || initialType === "feature"
  );
  const [tagDraft, setTagDraft] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [guilds, setGuilds] = useState<GuildOption[]>([]);
  const [serverId, setServerId] = useState((sp.get("server") || "").trim());
  const [serverName, setServerName] = useState(
    (sp.get("serverName") || "").trim()
  );
  const [pageUrl, setPageUrl] = useState((sp.get("page") || "").trim());
  const [platform, setPlatform] = useState("Desktop Web");
  const [browserInfo, setBrowserInfo] = useState("");
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [attachmentInput, setAttachmentInput] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);

  const debouncedTitle = useDebouncedValue(title, 350);
  const [suggestedGuides, setSuggestedGuides] = useState<KbArticleDTO[]>([]);
  const [suggestedBugs, setSuggestedBugs] = useState<SupportTicketDTO[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (error) {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [error]);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      const ua = navigator.userAgent || "";
      const vp =
        typeof window !== "undefined"
          ? ` · ${window.innerWidth}x${window.innerHeight}`
          : "";
      setBrowserInfo(`${ua.slice(0, 190)}${vp}`);
      if (/Android/i.test(ua)) setPlatform("Android Mobile");
      else if (/iPhone|iPad/i.test(ua)) setPlatform("iOS Mobile");
      else setPlatform("Desktop Web");
    }
  }, []);

  useEffect(() => {
    if (apps.length === 0) return;
    const exact = apps.find((a) => a.slug === appSlug);
    if (exact) return;
    const loose = apps.find(
      (a) => a.slug.includes(initialApp) || initialApp.includes(a.slug)
    );
    setAppSlug(loose ? loose.slug : apps[0].slug);
  }, [apps, appSlug, initialApp]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/discord-guilds", { cache: "no-store", credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.guilds)) setGuilds(d.guilds as GuildOption[]);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const q = debouncedTitle.trim();
    if (q.length < 4) {
      setSuggestedGuides([]);
      setSuggestedBugs([]);
      return;
    }
    const ctrl = new AbortController();
    fetch(
      `/api/search?q=${encodeURIComponent(q)}&app=${encodeURIComponent(appSlug)}`,
      { cache: "no-store", signal: ctrl.signal }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setSuggestedGuides(((d.articles || []) as KbArticleDTO[]).slice(0, 3));
          setSuggestedBugs(((d.bugs || []) as SupportTicketDTO[]).slice(0, 3));
        }
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [debouncedTitle, appSlug]);

  const appOptions = useMemo<SelectOption[]>(
    () =>
      apps.map((a) => ({
        value: a.slug,
        label: a.name,
        description: a.badge,
      })),
    [apps]
  );

  const guildOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: "No Discord Server attached" },
      ...guilds.map((g) => ({ value: g.id, label: g.name, description: g.id })),
    ],
    [guilds]
  );

  function handleTypePick(next: TicketType) {
    setType(next);
    if (next === "security") {
      setIsPublic(false);
      setSeverity("high");
    } else if (next === "bug" || next === "feature") {
      setIsPublic(true);
    } else {
      setIsPublic(false);
    }
  }

  function addTag() {
    const clean = tagDraft
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .slice(0, 24);
    if (!clean || tags.includes(clean) || tags.length >= 5) return;
    setTags((prev) => [...prev, clean]);
    setTagDraft("");
  }

  function addAttachment() {
    const cleaned = attachmentInput.trim();
    if (!cleaned) return;
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      setError("Attachment link must start with https:// or http://");
      return;
    }
    if (attachments.length >= 5) {
      setError("Maximum 5 attachment URLs allowed.");
      return;
    }
    if (!attachments.includes(cleaned)) {
      setAttachments((prev) => [...prev, cleaned]);
    }
    setAttachmentInput("");
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          appSlug,
          title: title.trim(),
          description: description.trim(),
          stepsToReproduce:
            type === "bug" ? stepsToReproduce.trim() : "",
          expectedBehavior:
            type === "bug" ? expectedBehavior.trim() : "",
          actualBehavior:
            type === "bug" ? actualBehavior.trim() : "",
          severity,
          isPublic: type === "security" ? false : isPublic,
          tags,
          serverId: serverId.trim(),
          serverName: serverName.trim(),
          pageUrl: pageUrl.trim(),
          platform: includeDiagnostics ? platform : "",
          browserInfo: includeDiagnostics ? browserInfo : "",
          attachments,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not submit ticket.");
        return;
      }
      router.push(`/tickets/${encodeURIComponent(j.ticket.ticketCode)}`);
    } catch {
      setError("Network error while submitting ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="sp-card h-12 w-48 animate-pulse rounded-2xl" />
        <div className="sp-card h-96 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (!user) {
    const nextUrl = `/report?app=${encodeURIComponent(initialApp)}&type=${encodeURIComponent(initialType)}`;
    return (
      <div className="sp-hero mx-auto mt-10 max-w-md space-y-4 rounded-3xl p-8 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
          <LogIn className="h-6 w-6" />
        </span>
        <h1 className="sp-text-primary text-xl font-black">
          Sign in to Submit a Ticket
        </h1>
        <p className="sp-text-secondary text-xs leading-relaxed">
          Sign in with your <strong>SSE Account</strong> so we can link your
          ticket thread, email status updates, and attach your Discord server
          context automatically.
        </p>
        <a
          href={`/api/auth/login?next=${encodeURIComponent(nextUrl)}`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3 text-xs font-extrabold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-500"
        >
          <LogIn className="h-4 w-4" />
          Continue with SSE Accounts
        </a>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Help Center
          </Link>
          <h1 className="sp-text-primary mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Submit a Ticket or Bug Report
          </h1>
        </div>
        <div className="sp-inset sp-text-secondary rounded-xl px-3 py-1.5 text-[11px] font-semibold">
          Reporting as <strong className="sp-text-primary">{user.name}</strong>
        </div>
      </div>

      {error && (
        <div
          ref={errorRef}
          className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs font-semibold text-rose-400"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="sp-card space-y-4 rounded-3xl p-5 sm:p-6">
          <div className="sp-text-primary text-xs font-extrabold uppercase tracking-wider">
            1. Category &amp; Affected App
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                {
                  id: "bug",
                  label: "Bug Report",
                  icon: Bug,
                  active: "border-rose-500 bg-rose-500/15 text-rose-400",
                },
                {
                  id: "support",
                  label: "Support Help",
                  icon: Headphones,
                  active:
                    "border-emerald-500 bg-emerald-500/15 text-emerald-400",
                },
                {
                  id: "feature",
                  label: "Feature Idea",
                  icon: Lightbulb,
                  active: "border-amber-500 bg-amber-500/15 text-amber-400",
                },
                {
                  id: "security",
                  label: "Security",
                  icon: ShieldAlert,
                  active:
                    "border-fuchsia-500 bg-fuchsia-500/15 text-fuchsia-400",
                },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const selected = type === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleTypePick(opt.id)}
                  className={`flex cursor-pointer items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-xs font-extrabold transition ${
                    selected
                      ? opt.active
                      : "sp-inset sp-text-secondary hover:border-emerald-500/40"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
                SSE Website / Bot *
              </label>
              <Select
                value={appSlug}
                onChange={setAppSlug}
                options={appOptions}
                placeholder="Select an SSE app..."
              />
            </div>

            <div>
              <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
                Severity / Urgency
              </label>
              <Select
                value={severity}
                onChange={(v) => setSeverity(v as TicketSeverity)}
                options={SEVERITY_OPTIONS}
              />
            </div>
          </div>
        </section>

        <section className="sp-card space-y-4 rounded-3xl p-5 sm:p-6">
          <div className="sp-text-primary text-xs font-extrabold uppercase tracking-wider">
            2. Describe the Issue
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="sp-text-secondary text-xs font-bold">
                Short Summary *
              </label>
              <span className="sp-text-muted font-mono text-[10px]">
                {title.length}/140
              </span>
            </div>
            <input
              required
              minLength={5}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === "bug"
                  ? "e.g. OAuth callback flashes invalid code on mobile browser"
                  : type === "feature"
                    ? "e.g. Add keyboard shortcuts for switching columns"
                    : "e.g. Help recovering 2FA access on my account"
              }
              className="sp-input w-full rounded-xl px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>

          {(suggestedGuides.length > 0 || suggestedBugs.length > 0) && (
            <div className="sp-inset space-y-2.5 rounded-2xl border-emerald-500/30 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                Possible Existing Solutions &amp; Related Bugs
              </div>
              <div className="space-y-1.5">
                {suggestedGuides.map((g) => (
                  <Link
                    key={g.slug}
                    href={`/kb/${encodeURIComponent(g.slug)}`}
                    target="_blank"
                    className="sp-row flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs"
                  >
                    <span className="sp-text-primary inline-flex min-w-0 items-center gap-2 font-bold">
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                      <span className="truncate">{g.title}</span>
                    </span>
                    <ArrowUpRight className="sp-text-muted h-3.5 w-3.5 shrink-0" />
                  </Link>
                ))}
                {suggestedBugs.map((b) => (
                  <Link
                    key={b.ticketCode}
                    href={`/tickets/${encodeURIComponent(b.ticketCode)}`}
                    target="_blank"
                    className="sp-row flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs"
                  >
                    <span className="sp-text-primary inline-flex min-w-0 items-center gap-2 font-bold">
                      <Bug className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      <span className="truncate">
                        [{b.ticketCode}] {b.title} ({b.upvoteCount} upvotes)
                      </span>
                    </span>
                    <ArrowUpRight className="sp-text-muted h-3.5 w-3.5 shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
              Detailed Explanation *
            </label>
            <textarea
              required
              minLength={10}
              maxLength={5000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what happened, error messages seen, and any helpful context..."
              className="sp-input w-full resize-y rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
            />
          </div>

          {type === "bug" && (
            <div className="space-y-3.5 pt-1">
              <div>
                <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
                  Steps to Reproduce (optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={3000}
                  value={stepsToReproduce}
                  onChange={(e) => setStepsToReproduce(e.target.value)}
                  placeholder={"1. Go to ...\n2. Tap on ...\n3. Notice error ..."}
                  className="sp-input w-full resize-y rounded-xl px-3.5 py-2 font-mono text-xs"
                />
              </div>
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
                    Expected Behaviour
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={expectedBehavior}
                    onChange={(e) => setExpectedBehavior(e.target.value)}
                    placeholder="What should have happened?"
                    className="sp-input w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
                    Actual Behaviour
                  </label>
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={actualBehavior}
                    onChange={(e) => setActualBehavior(e.target.value)}
                    placeholder="What happened instead?"
                    className="sp-input w-full rounded-xl px-3.5 py-2 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
              Labels / Tags (optional, up to 5)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-400"
                >
                  #{t}
                  <button
                    type="button"
                    onClick={() =>
                      setTags((prev) => prev.filter((x) => x !== t))
                    }
                    className="hover:text-rose-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              {tags.length < 5 && (
                <div className="flex items-center gap-1.5">
                  <input
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder="e.g. mobile, oauth, ui"
                    className="sp-input w-40 rounded-xl px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="sp-inset sp-text-primary inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold hover:border-emerald-500"
                  >
                    <Tag className="h-3 w-3 text-emerald-400" />
                    Add
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="sp-card space-y-4 rounded-3xl p-5 sm:p-6">
          <div className="sp-text-primary text-xs font-extrabold uppercase tracking-wider">
            3. Environment, Attachments &amp; Visibility
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
                Platform
              </label>
              <Select
                value={platform}
                onChange={setPlatform}
                options={PLATFORM_OPTIONS}
              />
            </div>

            <div>
              <label className="sp-text-secondary mb-1.5 block text-xs font-bold">
                Page URL (optional)
              </label>
              <input
                value={pageUrl}
                onChange={(e) => setPageUrl(e.target.value)}
                placeholder="https://sse-..."
                className="sp-input w-full rounded-xl px-3.5 py-2 font-mono text-xs"
              />
            </div>
          </div>

          {guilds.length > 0 && (
            <div>
              <label className="sp-text-secondary mb-1.5 flex items-center gap-1.5 text-xs font-bold">
                <Server className="h-3.5 w-3.5 text-emerald-400" />
                Affected Discord Server (optional)
              </label>
              <Select
                value={serverId}
                onChange={(val) => {
                  setServerId(val);
                  const found = guilds.find((g) => g.id === val);
                  setServerName(found?.name || "");
                }}
                options={guildOptions}
                placeholder="Select Discord server..."
              />
            </div>
          )}

          <div className="space-y-2">
            <label className="sp-text-secondary block text-xs font-bold">
              Screenshot or Log Links (optional, up to 5)
            </label>
            <div className="flex gap-2">
              <input
                value={attachmentInput}
                onChange={(e) => setAttachmentInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addAttachment();
                  }
                }}
                placeholder="https://cdn.discordapp.com/... or screenshot URL"
                className="sp-input min-w-0 flex-1 rounded-xl px-3.5 py-2 font-mono text-xs"
              />
              <button
                type="button"
                onClick={addAttachment}
                className="sp-inset sp-text-primary inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold hover:border-emerald-500"
              >
                <Plus className="h-3.5 w-3.5 text-emerald-400" />
                Attach
              </button>
            </div>
            {attachments.length > 0 && (
              <div className="space-y-1.5">
                {attachments.map((url) => (
                  <div
                    key={url}
                    className="sp-inset flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 font-mono text-[11px]"
                  >
                    <span className="sp-text-secondary truncate">{url}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((u) => u !== url))
                      }
                      className="text-rose-400 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sp-inset space-y-2.5 rounded-2xl p-4 text-xs">
            <label className="sp-text-secondary flex cursor-pointer items-start gap-2.5">
              <input
                type="checkbox"
                checked={includeDiagnostics}
                onChange={(e) => setIncludeDiagnostics(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
              />
              <span>
                <strong className="sp-text-primary">
                  Include automatic device &amp; browser diagnostics
                </strong>
                <span className="sp-text-muted mt-0.5 block text-[11px]">
                  Helps engineers reproduce mobile/desktop layout issues faster.
                </span>
              </span>
            </label>

            {type !== "security" ? (
              <label className="sp-text-secondary flex cursor-pointer items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-500"
                />
                <span>
                  <strong className="sp-text-primary">
                    List on the Public Bug Tracker &amp; Roadmap
                  </strong>
                  <span className="sp-text-muted mt-0.5 block text-[11px]">
                    Others experiencing this can upvote (+1). Your email is
                    always kept private.
                  </span>
                </span>
              </label>
            ) : (
              <div className="flex items-center gap-2 font-semibold text-fuchsia-400">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                Security tickets are strictly private to you and SSE Core Staff.
              </div>
            )}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <Link
            href="/"
            className="sp-inset sp-text-secondary rounded-2xl px-5 py-2.5 text-xs font-bold"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-xs font-extrabold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {submitting ? "Submitting Ticket..." : "Submit Ticket"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense
      fallback={<div className="sp-card mx-auto h-96 max-w-4xl animate-pulse rounded-3xl" />}
    >
      <ReportFormInner />
    </Suspense>
  );
}
