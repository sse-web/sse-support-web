import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bug,
  CheckCircle2,
  ExternalLink,
  Headphones,
  Lightbulb,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  ThumbsUp,
} from "lucide-react";
import { getSupportAppsCatalog } from "@/lib/apps-catalog";
import { getEcosystemStatusSnapshot } from "@/lib/incidents-store";
import { listKbArticles } from "@/lib/kb-store";
import { getSupportCollections, isMongoConfigured } from "@/lib/mongodb";
import { serializeTicket } from "@/lib/ticket-serializer";
import { AppIconBadge } from "@/components/AppIconBadge";
import { HomeSearchHero } from "@/components/HomeSearchHero";
import {
  ServiceStatusPill,
  StatusPill,
  TypePill,
} from "@/components/TicketBadges";

export const dynamic = "force-dynamic";

async function getHomeData() {
  const [apps, statusSnap, featuredGuides] = await Promise.all([
    getSupportAppsCatalog(false),
    getEcosystemStatusSnapshot(),
    listKbArticles({ limit: 4 }),
  ]);

  let openCount = 0;
  let resolvedCount = 0;
  let trendingIssues: ReturnType<typeof serializeTicket>[] = [];

  if (isMongoConfigured()) {
    try {
      const { tickets } = await getSupportCollections();
      const [openC, resC, pubDocs] = await Promise.all([
        tickets.countDocuments({
          status: { $in: ["open", "investigating", "waiting_user"] },
        }),
        tickets.countDocuments({ status: { $in: ["resolved", "closed"] } }),
        tickets
          .find({ isPublic: true, type: { $in: ["bug", "feature"] } })
          .sort({ updatedAt: -1 })
          .limit(6)
          .toArray(),
      ]);
      openCount = openC;
      resolvedCount = resC;
      trendingIssues = pubDocs
        .map((d) => serializeTicket(d))
        .sort((a, b) => b.upvoteCount - a.upvoteCount)
        .slice(0, 4);
    } catch {
      /* gracefully keep empty defaults */
    }
  }

  return {
    apps,
    statusSnap,
    featuredGuides,
    openCount,
    resolvedCount,
    trendingIssues,
  };
}

export default async function SupportHomePage() {
  const {
    apps,
    statusSnap,
    featuredGuides,
    openCount,
    resolvedCount,
    trendingIssues,
  } = await getHomeData();

  const discordInvite = (
    process.env.NEXT_PUBLIC_SUPPORT_SERVER_INVITE || ""
  ).trim();
  const activeIncidents = statusSnap.activeIncidents;

  return (
    <div className="space-y-10">
      <Link
        href="/status"
        className={`sp-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 transition hover:border-emerald-500/50 ${
          activeIncidents.length > 0
            ? "border-amber-500/40 bg-amber-500/5"
            : ""
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <ServiceStatusPill status={statusSnap.overallStatus} />
          <span className="sp-text-primary truncate text-xs font-bold">
            {activeIncidents.length > 0
              ? `${activeIncidents.length} active notice: ${activeIncidents[0].title}`
              : `All ${statusSnap.services.length} SSE ecosystem services are operational`}
          </span>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-emerald-400">
          View System Status
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </Link>

      <section className="sp-hero relative overflow-hidden rounded-3xl p-6 sm:p-10">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            SSE World Support &amp; Engineering Desk
          </span>

          <h1 className="sp-text-primary mt-4 text-3xl font-black tracking-tight sm:text-5xl">
            How can we help with{" "}
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400 bg-clip-text text-transparent">
              SSE World
            </span>{" "}
            today?
          </h1>

          <p className="sp-text-secondary mt-3 text-sm leading-relaxed sm:text-base">
            Search troubleshooting guides, upvote known bugs on the live
            roadmap, inspect service health, or open a tracked ticket synced
            with your <strong>SSE Account</strong>.
          </p>

          <HomeSearchHero />

          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            <span className="sp-text-muted font-semibold">Popular:</span>
            {[
              { label: "2FA Recovery", href: "/kb/recover-sse-account-2fa" },
              { label: "Vault PIN Reset", href: "/kb/reset-vault-6-digit-pin" },
              {
                label: "GitBox Push Access",
                href: "/kb/gitbox-github-app-permissions",
              },
              {
                label: "Discord Servers",
                href: "/kb/fix-discord-servers-not-showing",
              },
            ].map((chip) => (
              <Link
                key={chip.href}
                href={chip.href}
                className="sp-inset sp-text-secondary rounded-full px-3 py-1 text-[11px] font-semibold transition hover:border-emerald-500/50 hover:text-emerald-400"
              >
                {chip.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="sp-divider mt-8 grid grid-cols-2 gap-3 border-t pt-6 sm:grid-cols-4">
          <div className="sp-inset rounded-2xl px-4 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase tracking-wider">
              Covered Apps
            </div>
            <div className="sp-text-primary mt-1 text-xl font-black">
              {apps.length}
            </div>
          </div>
          <div className="sp-inset rounded-2xl px-4 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase tracking-wider">
              Help Guides
            </div>
            <div className="mt-1 text-xl font-black text-sky-400">
              {featuredGuides.length}+
            </div>
          </div>
          <div className="sp-inset rounded-2xl px-4 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase tracking-wider">
              Active Tickets
            </div>
            <div className="mt-1 text-xl font-black text-amber-400">
              {openCount}
            </div>
          </div>
          <div className="sp-inset rounded-2xl px-4 py-3">
            <div className="sp-text-muted text-[10px] font-bold uppercase tracking-wider">
              Resolved Cases
            </div>
            <div className="mt-1 text-xl font-black text-emerald-400">
              {resolvedCount}
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            href: "/report?type=bug",
            title: "Report a Bug",
            desc: "Log reproducible issues with screenshots & auto diagnostics.",
            icon: Bug,
            tone: "text-rose-400 bg-rose-500/12 border-rose-500/25",
          },
          {
            href: "/report?type=support",
            title: "Get Direct Support",
            desc: "Account access, Discord bot setup, or private help thread.",
            icon: Headphones,
            tone: "text-emerald-400 bg-emerald-500/12 border-emerald-500/25",
          },
          {
            href: "/report?type=feature",
            title: "Suggest a Feature",
            desc: "Propose new ideas and let the community upvote them.",
            icon: Lightbulb,
            tone: "text-amber-400 bg-amber-500/12 border-amber-500/25",
          },
          {
            href: "/report?type=security",
            title: "Security Disclosure",
            desc: "Strictly private, encrypted report straight to SSE Core Staff.",
            icon: ShieldAlert,
            tone: "text-fuchsia-400 bg-fuchsia-500/12 border-fuchsia-500/25",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="sp-card group flex flex-col justify-between gap-3 rounded-2xl p-5 transition duration-150 hover:-translate-y-0.5 hover:border-emerald-500/50"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <ArrowRight className="sp-text-muted h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:text-emerald-400" />
              </div>
              <div>
                <h2 className="sp-text-primary text-sm font-extrabold">
                  {item.title}
                </h2>
                <p className="sp-text-muted mt-1 text-xs leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </Link>
          );
        })}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="sp-text-primary text-lg font-black sm:text-xl">
              Product &amp; Bot Support Hubs
            </h2>
            <p className="sp-text-muted mt-0.5 text-xs">
              Pick an SSE website or Discord bot for tailored guides, FAQs, and
              pre-filled bug forms.
            </p>
          </div>
          <Link
            href="/status"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 hover:underline"
          >
            <Activity className="h-3.5 w-3.5" />
            Live Service Health
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => {
            const svc = statusSnap.services.find((s) => s.slug === app.slug);
            return (
              <div
                key={app.slug}
                className="sp-card group flex flex-col justify-between gap-4 rounded-2xl p-5 transition duration-150 hover:-translate-y-0.5 hover:border-emerald-500/50"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <AppIconBadge app={app} size="md" />
                      <div className="min-w-0">
                        <h3 className="sp-text-primary truncate text-sm font-extrabold">
                          {app.name}
                        </h3>
                        <span className="sp-text-muted text-[11px] font-semibold">
                          {app.badge}
                        </span>
                      </div>
                    </div>
                    {svc && <ServiceStatusPill status={svc.status} />}
                  </div>

                  <p className="sp-text-muted line-clamp-2 text-xs leading-relaxed">
                    {app.description}
                  </p>
                </div>

                <div className="sp-divider flex items-center justify-between gap-2 border-t pt-3">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/p/${encodeURIComponent(app.slug)}`}
                      className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-400 hover:underline"
                    >
                      Open Hub
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    {app.href && (
                      <a
                        href={app.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Visit ${app.name}`}
                        className="sp-text-muted inline-flex items-center gap-0.5 text-[11px] font-semibold hover:text-emerald-400"
                      >
                        Site
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <Link
                    href={`/report?app=${encodeURIComponent(app.slug)}&type=bug`}
                    className="sp-inset sp-text-secondary rounded-lg px-2.5 py-1 text-[11px] font-bold hover:border-emerald-500/50 hover:text-emerald-400"
                  >
                    Report
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="sp-text-primary flex items-center gap-2 text-base font-black">
              <BookOpen className="h-4.5 w-4.5 text-sky-400" />
              Featured Help Guides
            </h2>
            <Link
              href="/kb"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 hover:underline"
            >
              All Guides
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {featuredGuides.map((guide) => (
              <Link
                key={guide.slug}
                href={`/kb/${encodeURIComponent(guide.slug)}`}
                className="sp-card sp-row flex items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-sky-500/12 px-2 py-0.5 text-[10px] font-bold text-sky-400">
                      {guide.category}
                    </span>
                    <span className="sp-text-muted font-mono text-[10px] uppercase">
                      {guide.appSlug}
                    </span>
                  </div>
                  <div className="sp-text-primary text-sm font-extrabold">
                    {guide.title}
                  </div>
                  <p className="sp-text-muted line-clamp-2 text-xs">
                    {guide.summary}
                  </p>
                </div>
                <ArrowRight className="sp-text-muted mt-1 h-4 w-4 shrink-0" />
              </Link>
            ))}
          </div>
        </div>

        <div className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="sp-text-primary flex items-center gap-2 text-base font-black">
              <Bug className="h-4.5 w-4.5 text-rose-400" />
              Trending Bugs &amp; Feature Ideas
            </h2>
            <Link
              href="/bugs"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400 hover:underline"
            >
              View Roadmap
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {trendingIssues.length === 0 ? (
            <div className="sp-card rounded-2xl p-8 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
              <div className="sp-text-primary mt-2 text-sm font-extrabold">
                No public bugs reported yet
              </div>
              <p className="sp-text-muted mt-1 text-xs">
                Spot an issue or have an idea? Be the first to share it on the
                public tracker.
              </p>
              <Link
                href="/report?type=bug"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-500"
              >
                Submit Report
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {trendingIssues.map((bug) => (
                <Link
                  key={bug.ticketCode}
                  href={`/tickets/${encodeURIComponent(bug.ticketCode)}`}
                  className="sp-card sp-row flex items-start justify-between gap-3 rounded-2xl p-4"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="font-mono text-[10px] font-bold text-emerald-400">
                        {bug.ticketCode}
                      </code>
                      <TypePill type={bug.type} />
                      <StatusPill status={bug.status} />
                      <span className="sp-text-muted text-[10px] font-semibold">
                        · {bug.appName}
                      </span>
                    </div>
                    <div className="sp-text-primary truncate text-sm font-extrabold">
                      {bug.title}
                    </div>
                    <div className="sp-text-muted flex items-center gap-3 text-[11px]">
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="h-3 w-3 text-emerald-400" />
                        {bug.upvoteCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare className="h-3 w-3" />
                        {bug.replyCount}
                      </span>
                    </div>
                  </div>
                  <ArrowRight className="sp-text-muted mt-1 h-4 w-4 shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {discordInvite && (
        <section className="sp-card flex flex-col items-start justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
          <div>
            <h3 className="sp-text-primary text-base font-black">
              Prefer live community chat?
            </h3>
            <p className="sp-text-muted mt-1 text-xs">
              Join the official SSE Discord server for real-time announcements,
              bot status pings, and community help.
            </p>
          </div>
          <a
            href={discordInvite}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#5865F2] px-5 py-2.5 text-xs font-extrabold text-white transition hover:opacity-90"
          >
            Join Discord Server
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </section>
      )}
    </div>
  );
}
