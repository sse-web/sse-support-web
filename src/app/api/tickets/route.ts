// @route-desc: List user or staff support tickets (with summary stats) and submit new bug reports or support requests.
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { getAppBaseUrl, getSession } from "@/lib/auth";
import { resolveSupportApp, slugifyApp } from "@/lib/apps-catalog";
import { allocateTicketCode, getSupportCollections } from "@/lib/mongodb";
import {
  sendDiscordTicketAlert,
  sendSupportEmail,
} from "@/lib/notifications";
import { enforceSupportEndpointScope } from "@/lib/scope-enforcement";
import { serializeTicket } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store" };

const createTicketSchema = z.object({
  type: z.enum(["bug", "support", "feature", "security"]).default("bug"),
  appSlug: z.string().trim().min(1).max(60),
  title: z
    .string()
    .trim()
    .min(5, "Summary must be at least 5 characters.")
    .max(140),
  description: z
    .string()
    .trim()
    .min(10, "Please describe the issue in at least 10 characters.")
    .max(5000),
  stepsToReproduce: z.string().trim().max(3000).optional().default(""),
  expectedBehavior: z.string().trim().max(1000).optional().default(""),
  actualBehavior: z.string().trim().max(1000).optional().default(""),
  severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  isPublic: z.boolean().optional(),
  tags: z.array(z.string().trim().min(1).max(28)).max(6).optional().default([]),
  serverId: z.string().trim().max(32).optional().default(""),
  serverName: z.string().trim().max(100).optional().default(""),
  pageUrl: z.string().trim().max(400).optional().default(""),
  platform: z.string().trim().max(80).optional().default(""),
  browserInfo: z.string().trim().max(240).optional().default(""),
  attachments: z
    .array(
      z
        .string()
        .trim()
        .refine(
          (v) => /^https?:\/\/.+/i.test(v),
          "Attachment links must start with http:// or https://"
        )
    )
    .max(5)
    .optional()
    .default([]),
});

export async function GET(req: Request) {
  const sess = await getSession();
  if (!sess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_CACHE });
  }
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") === "staff" ? "staff" : "mine";
  const status = (searchParams.get("status") || "").trim().toLowerCase();
  const severity = (searchParams.get("severity") || "").trim().toLowerCase();
  const appSlug = (searchParams.get("app") || "").trim().toLowerCase();
  const type = (searchParams.get("type") || "").trim().toLowerCase();
  const q = (searchParams.get("q") || "").trim();

  if (scope === "staff" && !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }

  const baseFilter: Record<string, unknown> =
    scope === "mine" ? { "reporter.userId": sess.user.sub } : {};
  const filter: Record<string, unknown> = { ...baseFilter };

  if (status && status !== "all") {
    if (status === "active") {
      filter.status = { $in: ["open", "investigating", "waiting_user"] };
    } else {
      filter.status = status;
    }
  }
  if (severity && severity !== "all") filter.severity = severity;
  if (appSlug && appSlug !== "all") filter.appSlug = appSlug;
  if (type && type !== "all") filter.type = type;
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { ticketCode: { $regex: escaped, $options: "i" } },
      { title: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
      { tags: { $regex: escaped, $options: "i" } },
      { "reporter.name": { $regex: escaped, $options: "i" } },
      { "context.serverId": { $regex: escaped, $options: "i" } },
    ];
  }

  const { tickets } = await getSupportCollections();
  const [docs, openCount, highPriorityCount, waitingUserCount, resolvedCount, ratedDocs] =
    await Promise.all([
      tickets.find(filter).sort({ updatedAt: -1 }).limit(120).toArray(),
      tickets.countDocuments({
        ...baseFilter,
        status: { $in: ["open", "investigating"] },
      }),
      tickets.countDocuments({
        ...baseFilter,
        status: { $in: ["open", "investigating", "waiting_user"] },
        severity: { $in: ["high", "critical"] },
      }),
      tickets.countDocuments({ ...baseFilter, status: "waiting_user" }),
      tickets.countDocuments({
        ...baseFilter,
        status: { $in: ["resolved", "closed"] },
      }),
      scope === "staff"
        ? tickets
            .find({ rating: { $gte: 1, $lte: 5 } }, { projection: { rating: 1 } })
            .limit(300)
            .toArray()
        : Promise.resolve([]),
    ]);

  const avgRating =
    ratedDocs.length > 0
      ? Number(
          (
            ratedDocs.reduce((sum, d) => sum + Number(d.rating || 0), 0) /
            ratedDocs.length
          ).toFixed(1)
        )
      : null;

  return NextResponse.json(
    {
      tickets: docs.map((d) =>
        serializeTicket(d, {
          viewerUserId: sess.user.sub,
          includeEmail: scope === "staff" || true,
        })
      ),
      stats: {
        openCount,
        highPriorityCount,
        waitingUserCount,
        resolvedCount,
        avgRating,
        ratedCount: ratedDocs.length,
      },
    },
    { headers: NO_CACHE }
  );
}

export async function POST(req: Request) {
  const sess = await getSession();
  if (!sess) {
    return NextResponse.json(
      { error: "Sign in with SSE Accounts to submit a ticket." },
      { status: 401, headers: NO_CACHE }
    );
  }
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid ticket fields." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const d = parsed.data;
  const resolvedApp = await resolveSupportApp(d.appSlug);
  const appSlug = resolvedApp?.slug || slugifyApp(d.appSlug);
  const appName = resolvedApp?.name || d.appSlug;

  const isPublic =
    d.type === "security"
      ? false
      : typeof d.isPublic === "boolean"
        ? d.isPublic
        : d.type === "bug" || d.type === "feature";

  const ticketCode = await allocateTicketCode();
  const now = new Date();

  const doc = {
    ticketCode,
    type: d.type,
    appSlug,
    appName,
    title: d.title,
    description: d.description,
    stepsToReproduce: d.stepsToReproduce || null,
    expectedBehavior: d.expectedBehavior || null,
    actualBehavior: d.actualBehavior || null,
    severity: d.severity,
    status: "open",
    isPublic,
    tags: Array.from(new Set(d.tags.map((t) => t.toLowerCase()))),
    upvoterIds: [sess.user.sub],
    replyCount: 0,
    rating: null,
    ratingComment: null,
    context: {
      serverId: d.serverId || null,
      serverName: d.serverName || null,
      pageUrl: d.pageUrl || null,
      platform: d.platform || null,
      browserInfo: d.browserInfo || null,
    },
    attachments: d.attachments,
    reporter: {
      userId: sess.user.sub,
      name: sess.user.name,
      username: sess.user.username,
      email: sess.user.email,
      image: sess.user.image,
      discordId: sess.user.discordId,
    },
    assignedTo: null,
    createdAt: now,
    updatedAt: now,
    lastReplyAt: now,
  };

  const { tickets } = await getSupportCollections();
  const inserted = await tickets.insertOne(doc);
  const serialized = serializeTicket(
    { _id: inserted.insertedId, ...doc },
    { viewerUserId: sess.user.sub, includeEmail: true }
  );

  const appBase = getAppBaseUrl(req);
  const ticketUrl = `${appBase}/tickets/${encodeURIComponent(ticketCode)}`;

  after(async () => {
    await Promise.all([
      sendDiscordTicketAlert(serialized),
      sendSupportEmail({
        to: sess.user.email,
        subject: `[${ticketCode}] We received your ${appName} ${d.type} report`,
        tag: "support-ticket-created",
        heading: `Ticket ${ticketCode} Opened`,
        message: `Hi ${sess.user.name},\n\nThanks for contacting SSE Support regarding ${appName}.\n\nSummary: ${d.title}\nSeverity: ${d.severity.toUpperCase()}\n\nOur team will reply directly on your ticket thread.`,
        actionLabel: "View Ticket Thread",
        actionUrl: ticketUrl,
        accentColor: "#10b981",
      }),
    ]);
  });

  return NextResponse.json(
    { ok: true, ticket: serialized },
    { status: 201, headers: NO_CACHE }
  );
}
