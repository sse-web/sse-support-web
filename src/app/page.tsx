import Link from "next/link";
import {
  ArrowRight,
  Bug,
  CheckCircle2,
  ExternalLink,
  Globe,
  Headphones,
  Inbox,
  LifeBuoy,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getSupportAppsCatalog } from "@/lib/apps-catalog";
import { getSupportCollections } from "@/lib/mongodb";
import { StatusPill, TypePill } from "@/components/TicketBadges";
import { serializeTicket } from "@/lib/ticket-serializer";

export const dynamic = "force-dynamic";

async function getOverviewData() {
  const apps = await getSupportAppsCatalog(false);
  try {
    const { tickets } = await getSupportCollections();
    const [openCount, resolvedCount, publicBugs] = await Promise.all([
      tickets.countDocuments({ status: { $in: ["open", "investigating", "waiting_user"] } }),
      tickets.countDocuments({ status: { $in: ["resolved", "closed"] } }),
      tickets
        .find({ isPublic: true, type: "bug" })
        .sort({ updatedAt: -1 })
        .limit(4)
        .toArray(),
    ]);
    return {
      apps,
      openCount,
      resolvedCount,
      recentBugs: publicBugs.map((d) => serializeTicket(d)),
    };
  } catch {
    return { apps, openCount: 0, resolvedCount: 0, recentBugs: [] };
  }
}

export default async function SupportHomePage() {
  const { apps, openCount, resolvedCount, recentBugs } = await getOverviewData();
  const discordInvite = (process.env.NEXT_PUBLIC_SUPPORT_SERVER_INVITE || "").trim();

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-slate-900 via-[#0d1428] to-indigo-950/60 p-7 sm:p-10">
        <div className="max-w-3xl space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Official SSE World Help Center
          </span>

          <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl">
            Report a bug or get help for any{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
              SSE app or Discord bot
            </span>
            .
          </h1>

          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            Pick your website or bot below to jump straight to its dedicated
            support hub, check known bugs, or open a tracked ticket synced with
            your <strong>SSE Account</strong>.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/report?type=bug"
              className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-xs font-extrabold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-500"
            >
              <Bug className="h-4 w-4" />
              Report a Bug
            </Link>
            <Link
              href="/report?type=support"
              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3 text-xs font-extrabold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              <Headphones className="h-4 w-4" />
              Get Support
            </Link>
            <Link
              href="/tickets"
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/80 px-5 py-3 text-xs font-bold text-slate-200 hover:border-indigo-500 hover:text-white"
            >
              <Inbox className="h-4 w-4 text-indigo-400" />
              My Tickets
            </Link>
            {discordInvite && (
              <a
                href={discordInvite}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-xs font-bold text-emerald-300 hover:border-emerald-500"
              >
                Discord Support Server
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Live Counters */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/65 p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Supported Apps
            </div>
            <div className="mt-1 text-2xl font-black text-white">
              {apps.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/65 p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Active Tickets
            </div>
            <div className="mt-1 text-2xl font-black text-indigo-400">
              {openCount}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/65 p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Resolved Issues
            </div>
            <div className="mt-1 text-2xl font-black text-emerald-400">
              {resolvedCount}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800/90 bg-slate-950/65 p-4">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              SSO Protected
            </div>
            <div className="mt-1 flex items-center gap-1.5 text-lg font-black text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
              SSE Accounts
            </div>
          </div>
        </div>
      </section>

      {/* Choose Your App / Direct Support Hubs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="sp-text-primary flex items-center gap-2 text-xl font-black">
              <LifeBuoy className="h-5 w-5 text-indigo-400" />
              Choose a Website or Bot
            </h2>
            <p className="sp-text-muted mt-1 text-xs">
              Each app has its own direct support link (e.g.{" "}
              <code>/p/vault</code>, <code>/p/rolelogic</code>,{" "}
              <code>/p/tournament</code>) that you can share inside Discord
              servers or websites.
            </p>
          </div>
          <Link
            href="/bugs"
            className="text-xs font-bold text-indigo-400 hover:underline"
          >
            Browse All Known Bugs →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => (
            <div
              key={app.slug}
              className="sp-card flex flex-col justify-between gap-4 rounded-3xl p-5 transition hover:border-indigo-500/60"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {app.icon ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={app.icon}
                        alt={app.name}
                        className="h-11 w-11 rounded-2xl object-cover"
                      />
                    ) : (
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                        style={{
                          backgroundColor: `${app.accent}22`,
                          color: app.accent,
                        }}
                      >
                        <Globe className="h-5 w-5" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h3 className="sp-text-primary truncate text-base font-extrabold">
                        {app.name}
                      </h3>
                      <span
                        className="mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: `${app.accent}20`,
                          color: app.accent,
                        }}
                      >
                        {app.badge}
                      </span>
                    </div>
                  </div>
                  <code className="sp-inset sp-text-muted rounded-lg px-2 py-0.5 font-mono text-[10px]">
                    /p/{app.slug}
                  </code>
                </div>

                <p className="sp-text-muted text-xs leading-relaxed">
                  {app.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/70 pt-3">
                <Link
                  href={`/p/${encodeURIComponent(app.slug)}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  Open Support
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/report?app=${encodeURIComponent(app.slug)}&type=bug`}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-400 hover:bg-rose-500/20"
                >
                  <Bug className="h-3.5 w-3.5" />
                  Bug
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Public Bug Reports */}
      {recentBugs.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="sp-text-primary flex items-center gap-2 text-lg font-black">
              <CheckCircle2 className="h-5 w-5 text-emerald-400" />
              Recent Tracked Bugs
            </h2>
            <Link
              href="/bugs"
              className="text-xs font-bold text-indigo-400 hover:underline"
            >
              View Public Bug Tracker →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {recentBugs.map((bug) => (
              <Link
                key={bug.ticketCode}
                href={`/tickets/${encodeURIComponent(bug.ticketCode)}`}
                className="sp-card flex items-start justify-between gap-3 rounded-2xl p-4 transition hover:border-indigo-500/60"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <code className="font-mono text-[11px] font-bold text-indigo-400">
                      {bug.ticketCode}
                    </code>
                    <TypePill type={bug.type} />
                    <StatusPill status={bug.status} />
                  </div>
                  <div className="sp-text-primary truncate text-sm font-bold">
                    {bug.title}
                  </div>
                  <div className="sp-text-muted text-[11px]">
                    {bug.appName} · {bug.upvoteCount} affected
                  </div>
                </div>
                <ArrowRight className="sp-text-muted mt-1 h-4 w-4 shrink-0" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
