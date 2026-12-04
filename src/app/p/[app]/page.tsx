import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bug,
  ExternalLink,
  Globe,
  Headphones,
  HelpCircle,
  Lightbulb,
  Server,
  ShieldAlert,
} from "lucide-react";
import { resolveSupportApp } from "@/lib/apps-catalog";
import { getSupportCollections } from "@/lib/mongodb";
import { serializeTicket } from "@/lib/ticket-serializer";
import { StatusPill, SeverityPill } from "@/components/TicketBadges";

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
  if (!app) {
    notFound();
  }

  // Forward optional Discord server / page context straight into the /report form!
  const makeReportHref = (type: "bug" | "support" | "feature" | "security") => {
    const qs = new URLSearchParams({ app: app.slug, type });
    if (sp.server) qs.set("server", sp.server);
    if (sp.serverName) qs.set("serverName", sp.serverName);
    if (sp.page) qs.set("page", sp.page);
    return `/report?${qs.toString()}`;
  };

  let knownIssues: ReturnType<typeof serializeTicket>[] = [];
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

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All SSE Support Hubs
        </Link>
      </div>

      {/* Dedicated App Support Hero */}
      <section className="sp-card relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex items-start gap-4">
            {app.icon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={app.icon}
                alt={app.name}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <span
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
                style={{ backgroundColor: `${app.accent}22`, color: app.accent }}
              >
                <Globe className="h-7 w-7" />
              </span>
            )}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="sp-text-primary text-2xl font-black sm:text-3xl">
                  {app.name} Support
                </h1>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                  style={{ backgroundColor: `${app.accent}22`, color: app.accent }}
                >
                  {app.badge}
                </span>
              </div>
              <p className="sp-text-secondary max-w-2xl text-xs leading-relaxed sm:text-sm">
                {app.description}
              </p>

              {(sp.server || sp.serverName) && (
                <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold text-indigo-400">
                  <Server className="h-3.5 w-3.5" />
                  Discord Server Context Attached:{" "}
                  <strong>{sp.serverName || sp.server}</strong>
                  {sp.serverName && sp.server ? ` (${sp.server})` : ""}
                </div>
              )}
            </div>
          </div>

          {app.href && (
            <a
              href={app.href}
              target="_blank"
              rel="noreferrer"
              className="sp-inset sp-text-primary inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl px-4 py-2 text-xs font-bold hover:border-indigo-500"
            >
              Open {app.name}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        {/* Direct Action Cards (App + Server Pre-Filled!) */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href={makeReportHref("bug")}
            className="group flex flex-col justify-between gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 transition hover:bg-rose-500/15"
          >
            <Bug className="h-5 w-5 text-rose-400" />
            <div>
              <div className="sp-text-primary text-sm font-extrabold">
                Report a Bug
              </div>
              <p className="sp-text-secondary mt-0.5 text-[11px]">
                Something broken in {app.name}? Send steps &amp; screenshots.
              </p>
            </div>
          </Link>

          <Link
            href={makeReportHref("support")}
            className="group flex flex-col justify-between gap-3 rounded-2xl border border-indigo-500/35 bg-indigo-500/10 p-4 transition hover:bg-indigo-500/15"
          >
            <Headphones className="h-5 w-5 text-indigo-400" />
            <div>
              <div className="sp-text-primary text-sm font-extrabold">
                Get Private Support
              </div>
              <p className="sp-text-secondary mt-0.5 text-[11px]">
                Setup help, bot permissions, or account troubleshooting.
              </p>
            </div>
          </Link>

          <Link
            href={makeReportHref("feature")}
            className="group flex flex-col justify-between gap-3 rounded-2xl border border-violet-500/35 bg-violet-500/10 p-4 transition hover:bg-violet-500/15"
          >
            <Lightbulb className="h-5 w-5 text-violet-400" />
            <div>
              <div className="sp-text-primary text-sm font-extrabold">
                Request a Feature
              </div>
              <p className="sp-text-secondary mt-0.5 text-[11px]">
                Suggest improvements or new commands for {app.name}.
              </p>
            </div>
          </Link>

          <Link
            href={makeReportHref("security")}
            className="group flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 transition hover:bg-amber-500/15"
          >
            <ShieldAlert className="h-5 w-5 text-amber-400" />
            <div>
              <div className="sp-text-primary text-sm font-extrabold">
                Security / Privacy
              </div>
              <p className="sp-text-secondary mt-0.5 text-[11px]">
                Private channel for account recovery or vulnerability reports.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* Two-Column: Quick FAQ + Known Issues for this App */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-3 lg:col-span-6">
          <h2 className="sp-text-primary flex items-center gap-2 text-base font-black">
            <HelpCircle className="h-4 w-4 text-emerald-400" />
            Quick Help &amp; Common Fixes
          </h2>
          <div className="space-y-3">
            {app.faqs.map((faq) => (
              <div key={faq.q} className="sp-card space-y-1.5 rounded-2xl p-4">
                <div className="sp-text-primary text-xs font-extrabold">
                  {faq.q}
                </div>
                <p className="sp-text-muted text-xs leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="sp-text-primary flex items-center gap-2 text-base font-black">
              <Bug className="h-4 w-4 text-rose-400" />
              Known Issues for {app.name} ({knownIssues.length})
            </h2>
            <Link
              href={`/bugs?app=${encodeURIComponent(app.slug)}`}
              className="text-xs font-bold text-indigo-400 hover:underline"
            >
              View all →
            </Link>
          </div>

          {knownIssues.length === 0 ? (
            <div className="sp-card sp-text-muted rounded-2xl p-6 text-center text-xs">
              No public bugs currently reported for {app.name}. Found something?
              Click <strong>Report a Bug</strong> above.
            </div>
          ) : (
            <div className="space-y-2.5">
              {knownIssues.map((issue) => (
                <Link
                  key={issue.ticketCode}
                  href={`/tickets/${encodeURIComponent(issue.ticketCode)}`}
                  className="sp-card flex items-center justify-between gap-3 rounded-2xl p-4 transition hover:border-indigo-500/60"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="font-mono text-[11px] font-bold text-indigo-400">
                        {issue.ticketCode}
                      </code>
                      <StatusPill status={issue.status} />
                      <SeverityPill severity={issue.severity} />
                    </div>
                    <div className="sp-text-primary truncate text-xs font-bold" title={issue.title}>
                      {issue.title}
                    </div>
                  </div>
                  <div className="sp-text-muted flex shrink-0 items-center gap-2 text-[11px]">
                    <span>▲ {issue.upvoteCount}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
