import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bug,
  ExternalLink,
  Headphones,
  HelpCircle,
  Lightbulb,
  Server,
  ShieldAlert,
  ThumbsUp,
} from "lucide-react";
import { resolveSupportApp } from "@/lib/apps-catalog";
import { getEcosystemStatusSnapshot } from "@/lib/incidents-store";
import { listKbArticles } from "@/lib/kb-store";
import { getSupportCollections, isMongoConfigured } from "@/lib/mongodb";
import { serializeTicket } from "@/lib/ticket-serializer";
import { AppIconBadge } from "@/components/AppIconBadge";
import {
  ServiceStatusPill,
  SeverityPill,
  StatusPill,
} from "@/components/TicketBadges";

export const dynamic = "force-dynamic";

export default async function DirectAppSupportPage({
  params,
  searchParams,
}: {
  params: Promise<{ app: string }>;
  searchParams: Promise<{
    server?: string;
    serverName?: string;
    page?: string;
  }>;
}) {
  const { app: rawApp } = await params;
  const sp = await searchParams;
  const app = await resolveSupportApp(decodeURIComponent(rawApp));
  if (!app) notFound();

  const makeReportHref = (type: "bug" | "support" | "feature" | "security") => {
    const qs = new URLSearchParams({ app: app.slug, type });
    if (sp.server) qs.set("server", sp.server);
    if (sp.serverName) qs.set("serverName", sp.serverName);
    if (sp.page) qs.set("page", sp.page);
    return `/report?${qs.toString()}`;
  };

  const [statusSnap, guides] = await Promise.all([
    getEcosystemStatusSnapshot(),
    listKbArticles({ appSlug: app.slug, limit: 6 }),
  ]);

  const serviceStatus =
    statusSnap.services.find((s) => s.slug === app.slug)?.status || "operational";

  let knownIssues: ReturnType<typeof serializeTicket>[] = [];
  if (isMongoConfigured()) {
    try {
      const { tickets } = await getSupportCollections();
      const docs = await tickets
        .find({
          isPublic: true,
          appSlug: app.slug,
          type: { $in: ["bug", "feature"] },
        })
        .sort({ updatedAt: -1 })
        .limit(8)
        .toArray();
      knownIssues = docs.map((d) => serializeTicket(d));
    } catch {
      knownIssues = [];
    }
  }

  return (
    <div className="space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to SSE Support Home
      </Link>

      <section className="sp-hero rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            <AppIconBadge app={app} size="lg" />
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="sp-text-primary text-2xl font-black tracking-tight sm:text-3xl">
                  {app.name} Support
                </h1>
                <ServiceStatusPill status={serviceStatus} />
              </div>
              <p className="sp-text-secondary max-w-2xl text-xs leading-relaxed sm:text-sm">
                {app.description}
              </p>
            </div>
          </div>

          {app.href && (
            <a
              href={app.href}
              target="_blank"
              rel="noopener noreferrer"
              className="sp-inset sp-text-primary inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl px-4 py-2 text-xs font-bold transition hover:border-emerald-500/60"
            >
              Open {app.name}
              <ExternalLink className="h-3.5 w-3.5 text-emerald-400" />
            </a>
          )}
        </div>

        {(sp.server || sp.serverName || sp.page) && (
          <div className="sp-inset mt-4 flex flex-wrap items-center gap-2 rounded-2xl px-4 py-2.5 text-xs">
            <Server className="h-4 w-4 text-emerald-400" />
            <span className="sp-text-secondary font-semibold">
              Pre-attached context:
            </span>
            {(sp.serverName || sp.server) && (
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-400">
                {sp.serverName || sp.server}
              </span>
            )}
            {sp.page && (
              <span className="sp-text-muted truncate font-mono text-[11px]">
                {sp.page}
              </span>
            )}
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href={makeReportHref("bug")}
            className="flex items-center justify-between rounded-2xl bg-rose-600 px-4 py-3 text-xs font-extrabold text-white shadow-lg shadow-rose-600/20 transition hover:bg-rose-500"
          >
            <span className="inline-flex items-center gap-2">
              <Bug className="h-4 w-4" />
              Report a Bug
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={makeReportHref("support")}
            className="flex items-center justify-between rounded-2xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
          >
            <span className="inline-flex items-center gap-2">
              <Headphones className="h-4 w-4" />
              Get Support
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href={makeReportHref("feature")}
            className="sp-inset sp-text-primary flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold transition hover:border-amber-500/50"
          >
            <span className="inline-flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-amber-400" />
              Request Feature
            </span>
            <ArrowRight className="h-3.5 w-3.5 opacity-60" />
          </Link>
          <Link
            href={makeReportHref("security")}
            className="sp-inset sp-text-primary flex items-center justify-between rounded-2xl px-4 py-3 text-xs font-bold transition hover:border-fuchsia-500/50"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-fuchsia-400" />
              Security Issue
            </span>
            <ArrowRight className="h-3.5 w-3.5 opacity-60" />
          </Link>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <h2 className="sp-text-primary flex items-center gap-2 text-base font-black">
            <BookOpen className="h-4.5 w-4.5 text-sky-400" />
            Troubleshooting Guides
          </h2>

          {guides.length > 0 ? (
            <div className="space-y-2.5">
              {guides.map((g) => (
                <Link
                  key={g.slug}
                  href={`/kb/${encodeURIComponent(g.slug)}`}
                  className="sp-card sp-row flex items-start justify-between gap-3 rounded-2xl p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="sp-text-primary text-sm font-extrabold">
                      {g.title}
                    </div>
                    <p className="sp-text-muted text-xs">{g.summary}</p>
                  </div>
                  <ArrowRight className="sp-text-muted mt-1 h-4 w-4 shrink-0" />
                </Link>
              ))}
            </div>
          ) : null}

          {app.faqs.length > 0 && (
            <div className="space-y-2.5 pt-2">
              <h3 className="sp-text-secondary flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
                <HelpCircle className="h-3.5 w-3.5 text-emerald-400" />
                Quick FAQs
              </h3>
              {app.faqs.map((faq, idx) => (
                <div key={idx} className="sp-card space-y-1.5 rounded-2xl p-4">
                  <div className="sp-text-primary text-xs font-extrabold">
                    {faq.q}
                  </div>
                  <p className="sp-text-muted text-xs leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="sp-text-primary flex items-center gap-2 text-base font-black">
              <Bug className="h-4.5 w-4.5 text-rose-400" />
              Known Issues for {app.name}
            </h2>
            <Link
              href={`/bugs?app=${encodeURIComponent(app.slug)}`}
              className="text-xs font-bold text-emerald-400 hover:underline"
            >
              See All
            </Link>
          </div>

          {knownIssues.length === 0 ? (
            <div className="sp-card rounded-2xl p-8 text-center text-xs text-slate-400">
              No public bugs or feature requests tracked for {app.name} yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {knownIssues.map((bug) => (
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
                      <StatusPill status={bug.status} />
                      <SeverityPill severity={bug.severity} />
                    </div>
                    <div className="sp-text-primary text-sm font-extrabold">
                      {bug.title}
                    </div>
                  </div>
                  <span className="sp-inset sp-text-secondary inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold">
                    <ThumbsUp className="h-3 w-3 text-emerald-400" />
                    {bug.upvoteCount}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
