"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Bug,
  Headphones,
  Lightbulb,
  Loader2,
  LogIn,
  Plus,
  Send,
  Server,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import type {
  SupportAppInfo,
  SupportUser,
  TicketSeverity,
  TicketType,
} from "@/lib/types";

interface GuildOption {
  id: string;
  name: string;
}

function ReportFormInner() {
  const router = useRouter();
  const sp = useSearchParams();

  const initialApp = (sp.get("app") || "vault").trim().toLowerCase();
  const rawType = (sp.get("type") || "bug").trim().toLowerCase();
  const initialType: TicketType =
    rawType === "support" || rawType === "feature" || rawType === "security"
      ? rawType
      : "bug";
  const initialServerId = (sp.get("server") || "").trim();
  const initialServerName = (sp.get("serverName") || "").trim();
  const initialPage = (sp.get("page") || "").trim();

  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<SupportUser | null>(null);
  const [apps, setApps] = useState<SupportAppInfo[]>([]);
  const [guilds, setGuilds] = useState<GuildOption[]>([]);

  const [type, setType] = useState<TicketType>(initialType);
  const [appSlug, setAppSlug] = useState(initialApp);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stepsToReproduce, setStepsToReproduce] = useState("");
  const [expectedBehavior, setExpectedBehavior] = useState("");
  const [actualBehavior, setActualBehavior] = useState("");
  const [severity, setSeverity] = useState<TicketSeverity>("medium");
  const [isPublic, setIsPublic] = useState(
    initialType === "bug" || initialType === "feature"
  );
  const [serverId, setServerId] = useState(initialServerId);
  const [serverName, setServerName] = useState(initialServerName);
  const [pageUrl, setPageUrl] = useState(initialPage);
  const [platform, setPlatform] = useState("Web Browser");
  const [browserInfo, setBrowserInfo] = useState("");
  const [attachmentInput, setAttachmentInput] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      const ua = navigator.userAgent || "";
      setBrowserInfo(ua.slice(0, 220));
      if (/Android/i.test(ua)) setPlatform("Android Mobile");
      else if (/iPhone|iPad/i.test(ua)) setPlatform("iOS Mobile");
      else setPlatform("Desktop Web");
    }

    Promise.all([
      fetch("/api/me", { cache: "no-store", credentials: "include" }),
      fetch("/api/apps", { cache: "no-store" }),
    ])
      .then(async ([meRes, appsRes]) => {
        if (appsRes.ok) {
          const ad = await appsRes.json();
          if (Array.isArray(ad?.apps) && ad.apps.length > 0) {
            setApps(ad.apps);
            const matched = (ad.apps as SupportAppInfo[]).find(
              (a) =>
                a.slug === initialApp ||
                a.slug.includes(initialApp) ||
                initialApp.includes(a.slug)
            );
            if (matched) setAppSlug(matched.slug);
            else if (!initialApp) setAppSlug(ad.apps[0].slug);
          }
        }
        if (meRes.ok) {
          const md = await meRes.json();
          if (md.authenticated && md.user) {
            setUser(md.user);
            fetch("/api/discord-guilds", {
              cache: "no-store",
              credentials: "include",
            })
              .then((r) => (r.ok ? r.json() : null))
              .then((gd) => {
                if (Array.isArray(gd?.guilds)) setGuilds(gd.guilds);
              })
              .catch(() => {});
          }
        }
      })
      .finally(() => setAuthLoading(false));
  }, [initialApp]);

  function switchType(next: TicketType) {
    setType(next);
    if (next === "security" || next === "support") {
      setIsPublic(false);
    } else {
      setIsPublic(true);
    }
  }

  function addAttachment() {
    const clean = attachmentInput.trim();
    if (!clean) return;
    if (!/^https?:\/\/.+/i.test(clean)) {
      setError("Screenshot / attachment link must start with http:// or https://");
      return;
    }
    if (attachments.length >= 5) {
      setError("You can attach up to 5 links per ticket.");
      return;
    }
    setError(null);
    if (!attachments.includes(clean)) {
      setAttachments((prev) => [...prev, clean]);
    }
    setAttachmentInput("");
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
          stepsToReproduce: stepsToReproduce.trim(),
          expectedBehavior: expectedBehavior.trim(),
          actualBehavior: actualBehavior.trim(),
          severity,
          isPublic: type === "security" || type === "support" ? false : isPublic,
          serverId: serverId.trim(),
          serverName: serverName.trim(),
          pageUrl: pageUrl.trim(),
          platform: platform.trim(),
          browserInfo: browserInfo.trim(),
          attachments,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        setError(j.error || "Could not submit your ticket.");
        return;
      }
      router.push(`/tickets/${encodeURIComponent(j.ticket.ticketCode)}`);
    } catch {
      setError("Network error while submitting ticket.");
    } finally {
      setSubmitting(false);
    }
  }

  const currentNextUrl = `/report${sp.toString() ? `?${sp.toString()}` : ""}`;

  if (authLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-8">
        <div className="sp-card h-12 animate-pulse rounded-2xl" />
        <div className="sp-card h-96 animate-pulse rounded-3xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="sp-card mx-auto mt-10 max-w-md space-y-4 rounded-3xl p-8 text-center">
        <Headphones className="mx-auto h-10 w-10 text-indigo-400" />
        <h1 className="sp-text-primary text-xl font-black">
          Sign in to Submit Your Request
        </h1>
        <p className="sp-text-muted text-xs leading-relaxed">
          Sign in with your <strong>SSE Account</strong> so we can link your
          profile, send email replies, and return you right back to this
          pre-filled form.
        </p>
        <a
          href={`/api/auth/login?next=${encodeURIComponent(currentNextUrl)}`}
          className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
        >
          <LogIn className="h-4 w-4" />
          Continue with SSE Accounts
        </a>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link
            href={appSlug ? `/p/${encodeURIComponent(appSlug)}` : "/"}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Support Hub
          </Link>
          <h1 className="sp-text-primary mt-1 text-2xl font-black">
            {type === "bug"
              ? "Report a Bug"
              : type === "feature"
                ? "Request a Feature"
                : type === "security"
                  ? "Report Security / Recovery Issue"
                  : "Open a Support Ticket"}
          </h1>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-400">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="sp-card space-y-5 rounded-3xl p-5 sm:p-7"
      >
        {/* Ticket Type Picker */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(
            [
              { id: "bug", label: "Bug Report", icon: Bug, color: "rose" },
              { id: "support", label: "Support", icon: Headphones, color: "indigo" },
              { id: "feature", label: "Feature", icon: Lightbulb, color: "violet" },
              { id: "security", label: "Security", icon: ShieldAlert, color: "amber" },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = type === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchType(item.id)}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                  active
                    ? "border-indigo-500 bg-indigo-600 text-white shadow-md"
                    : "sp-inset sp-text-secondary hover:border-indigo-500/50"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* App & Severity Row */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="sp-text-secondary mb-1 block text-xs font-bold">
              SSE Website or Bot *
            </label>
            <select
              required
              value={appSlug}
              onChange={(e) => setAppSlug(e.target.value)}
              className="sp-input w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold"
            >
              {apps.map((a) => (
                <option key={a.slug} value={a.slug}>
                  {a.name} ({a.badge})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="sp-text-secondary mb-1 block text-xs font-bold">
              Severity / Priority
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as TicketSeverity)}
              className="sp-input w-full rounded-xl px-3.5 py-2.5 text-xs font-semibold"
            >
              <option value="low">Low — Minor visual or question</option>
              <option value="medium">Medium — Standard bug / support</option>
              <option value="high">High — Feature unusable</option>
              <option value="critical">Critical — Outage or security issue</option>
            </select>
          </div>
        </div>

        {/* Summary & Description */}
        <div>
          <label className="sp-text-secondary mb-1 block text-xs font-bold">
            Short Summary *
          </label>
          <input
            required
            minLength={5}
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              type === "bug"
                ? "e.g. Reaction Role dropdown fails to save when 2 groups exist"
                : "e.g. Need help setting up RoleLogic hierarchy permissions"
            }
            className="sp-input w-full rounded-xl px-3.5 py-2.5 text-xs"
          />
        </div>

        <div>
          <label className="sp-text-secondary mb-1 block text-xs font-bold">
            Detailed Description *
          </label>
          <textarea
            required
            minLength={10}
            maxLength={5000}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, any error message shown, and what you already tried..."
            className="sp-input w-full rounded-xl px-3.5 py-2.5 text-xs leading-relaxed"
          />
        </div>

        {/* Extra Structured Bug Fields */}
        {type === "bug" && (
          <div className="sp-inset space-y-3 rounded-2xl p-4">
            <div className="sp-text-primary text-xs font-extrabold">
              Bug Reproduction Details (helps us fix it faster)
            </div>
            <div>
              <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
                Steps to Reproduce
              </label>
              <textarea
                rows={3}
                maxLength={3000}
                value={stepsToReproduce}
                onChange={(e) => setStepsToReproduce(e.target.value)}
                placeholder={"1. Go to ...\n2. Click on ...\n3. See error ..."}
                className="sp-input w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
                  Expected Behavior
                </label>
                <input
                  maxLength={1000}
                  value={expectedBehavior}
                  onChange={(e) => setExpectedBehavior(e.target.value)}
                  placeholder="What should have happened?"
                  className="sp-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
                  Actual Behavior
                </label>
                <input
                  maxLength={1000}
                  value={actualBehavior}
                  onChange={(e) => setActualBehavior(e.target.value)}
                  placeholder="What actually happened?"
                  className="sp-input w-full rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* Context: Discord Server Picker + Page URL + Platform */}
        <div className="sp-inset space-y-3 rounded-2xl p-4">
          <div className="sp-text-primary flex items-center gap-1.5 text-xs font-extrabold">
            <Server className="h-3.5 w-3.5 text-indigo-400" />
            Discord Server &amp; Environment Context (optional)
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {guilds.length > 0 ? (
              <div>
                <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
                  Pick Your Discord Server
                </label>
                <select
                  value={serverId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setServerId(id);
                    const g = guilds.find((x) => x.id === id);
                    setServerName(g ? g.name : "");
                  }}
                  className="sp-input w-full rounded-xl px-3 py-2 text-xs"
                >
                  <option value="">Not server-specific</option>
                  {guilds.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.id})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
                  Discord Server ID (if bot-related)
                </label>
                <input
                  value={serverId}
                  onChange={(e) => setServerId(e.target.value)}
                  placeholder="e.g. 123456789012345678"
                  className="sp-input w-full rounded-xl px-3 py-2 font-mono text-xs"
                />
              </div>
            )}

            <div>
              <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
                Platform / Device
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="sp-input w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="Desktop Web">Desktop Web</option>
                <option value="Android Mobile">Android Mobile Browser</option>
                <option value="Android APK">SSE Vault Android APK</option>
                <option value="iOS Mobile">iOS Mobile Browser</option>
                <option value="Discord Bot">Discord Bot / Slash Command</option>
              </select>
            </div>
          </div>

          <div>
            <label className="sp-text-muted mb-1 block text-[11px] font-semibold">
              Affected Page URL (optional)
            </label>
            <input
              value={pageUrl}
              onChange={(e) => setPageUrl(e.target.value)}
              placeholder="e.g. https://sse-rolelogic.vercel.app/dashboard/..."
              className="sp-input w-full rounded-xl px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Screenshot / Attachment Links */}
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
              placeholder="https://cdn.discordapp.com/attachments/... or imgur link"
              className="sp-input min-w-0 flex-1 rounded-xl px-3 py-2 text-xs"
            />
            <button
              type="button"
              onClick={addAttachment}
              className="sp-inset sp-text-primary inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold hover:border-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
          {attachments.length > 0 && (
            <div className="space-y-1.5">
              {attachments.map((url) => (
                <div
                  key={url}
                  className="sp-inset flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs"
                >
                  <span className="truncate font-mono text-[11px] text-indigo-400">
                    {url}
                  </span>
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

        {/* Visibility Checkbox (only for Bug / Feature) */}
        {(type === "bug" || type === "feature") && (
          <label className="sp-text-secondary flex items-center gap-2.5 text-xs">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="h-4 w-4 accent-indigo-500"
            />
            List in Public Known Bugs tracker so other users can upvote if
            affected (your email stays private).
          </label>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Submit {type === "bug" ? "Bug Report" : "Ticket"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <div className="sp-text-muted py-20 text-center text-sm">
          Loading report form...
        </div>
      }
    >
      <ReportFormInner />
    </Suspense>
  );
}
