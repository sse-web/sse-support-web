// @route-desc: List user or staff support tickets and submit new bug reports or support requests.
import { NextResponse } from "next/server";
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
  const appSlug = (searchParams.get("app") || "").trim().toLowerCase();
  const type = (searchParams.get("type") || "").trim().toLowerCase();
  const q = (searchParams.get("q") || "").trim();

  if (scope === "staff" && !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }

  const filter: Record<string, unknown> = {};
  if (scope === "mine") {
    filter["reporter.userId"] = sess.user.sub;
  }
  if (status && status !== "all") filter.status = status;
  if (appSlug && appSlug !== "all") filter.appSlug = appSlug;
  if (type && type !== "all") filter.type = type;
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { ticketCode: { $regex: escaped, $options: "i" } },
      { title: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
      { "reporter.name": { $regex: escaped, $options: "i" } },
      { "context.serverId": { $regex: escaped, $options: "i" } },
    ];
  }

  const { tickets } = await getSupportCollections();
  const docs = await tickets
    .find(filter)
    .sort({ lastReplyAt: -1, createdAt: -1 })
    .limit(scope === "staff" ? 120 : 60)
    .toArray();

  return NextResponse.json(
    {
      tickets: docs.map((d) =>
        serializeTicket(d, {
          viewerUserId: sess.user.sub,
          includeEmail: sess.user.isStaff || scope === "mine",
        })
      ),
    },
    { headers: NO_CACHE }
  );
}

export async function POST(req: Request) {
  const sess = await getSession();
  if (!sess) {
    return NextResponse.json(
      { error: "Please sign in with SSE Accounts to submit a ticket." },
      { status: 401, headers: NO_CACHE }
    );
  }
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const body = await req.json().catch(() => null);
  const parsed = createTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid submission data." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const d = parsed.data;
  const resolvedApp = await resolveSupportApp(d.appSlug);
  const appSlug = resolvedApp ? resolvedApp.slug : slugifyApp(d.appSlug);
  const appName = resolvedApp ? resolvedApp.name : d.appSlug;

  // Security & personal support tickets are always private by default
  const isPublic =
    d.type === "security" || d.type === "support"
      ? false
      : d.isPublic !== undefined
        ? d.isPublic
        : d.type === "bug" || d.type === "feature";

  const ticketCode = await allocateTicketCode();
  const now = new Date();
  const { tickets } = await getSupportCollections();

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
    upvoterIds: isPublic ? [sess.user.sub] : [],
    replyCount: 0,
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

  const inserted = await tickets.insertOne(doc);
  const dto = serializeTicket(
    { ...doc, _id: inserted.insertedId },
    { viewerUserId: sess.user.sub, includeEmail: true }
  );

  const ticketUrl = `${getAppBaseUrl()}/tickets/${encodeURIComponent(ticketCode)}`;

  // Fire-and-forget email confirmation + optional Discord webhook alert
  await Promise.allSettled([
    sendSupportEmail({
      to: sess.user.email,
      subject: `[${ticketCode}] We received your ${d.type} report for ${appName}`,
      tag: "support-ticket-created",
      heading: `Ticket ${ticketCode} Opened`,
      message: `Hi ${sess.user.name},\n\nWe received your ${d.type} request for ${appName}:\n\n"${d.title}"\n\nOur SSE team will review it and reply directly in your ticket thread.`,
      actionLabel: `View Ticket ${ticketCode}`,
      actionUrl: ticketUrl,
      accentColor: d.type === "bug" ? "#f43f5e" : "#6366f1",
    }),
    sendDiscordTicketAlert(dto),
  ]);

  return NextResponse.json(
    { ok: true, ticket: dto },
    { status: 201, headers: NO_CACHE }
  );
}
