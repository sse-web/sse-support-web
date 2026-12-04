// @route-desc: View, update status/severity/visibility, or delete a specific support ticket.
import { safeDecodeParam } from "@/lib/params";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppBaseUrl, getSession } from "@/lib/auth";
import { getSupportCollections } from "@/lib/mongodb";
import { sendSupportEmail } from "@/lib/notifications";
import { enforceSupportEndpointScope } from "@/lib/scope-enforcement";
import { serializeMessage, serializeTicket } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store" };

const patchSchema = z.object({
  status: z
    .enum(["open", "investigating", "waiting_user", "resolved", "closed"])
    .optional(),
  severity: z.enum(["low", "medium", "high", "critical"]).optional(),
  isPublic: z.boolean().optional(),
  assignToMe: z.boolean().optional(),
});

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const sess = await getSession();
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const { code } = await context.params;
  const ticketCode = safeDecodeParam(code).trim().toUpperCase();
  const { tickets, messages } = await getSupportCollections();
  const doc = await tickets.findOne({ ticketCode });
  if (!doc) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404, headers: NO_CACHE });
  }

  const isOwner = Boolean(sess && doc.reporter?.userId === sess.user.sub);
  const isStaff = Boolean(sess?.user.isStaff);

  if (!doc.isPublic && !isOwner && !isStaff) {
    return NextResponse.json(
      { error: "Sign in as the ticket creator or SSE Staff to view this private ticket." },
      { status: sess ? 403 : 401, headers: NO_CACHE }
    );
  }

  const msgFilter: Record<string, unknown> = { ticketCode };
  if (!isStaff) {
    msgFilter.internalNote = { $ne: true };
  }
  const msgDocs = await messages
    .find(msgFilter)
    .sort({ createdAt: 1 })
    .limit(200)
    .toArray();

  return NextResponse.json(
    {
      ticket: serializeTicket(doc, {
        viewerUserId: sess?.user.sub || null,
        includeEmail: isOwner || isStaff,
      }),
      messages: msgDocs.map(serializeMessage),
      canReply: Boolean(isOwner || isStaff),
      canManage: isStaff,
    },
    { headers: NO_CACHE }
  );
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const sess = await getSession();
  if (!sess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_CACHE });
  }
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const { code } = await context.params;
  const ticketCode = safeDecodeParam(code).trim().toUpperCase();
  const { tickets } = await getSupportCollections();
  const doc = await tickets.findOne({ ticketCode });
  if (!doc) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404, headers: NO_CACHE });
  }

  const isOwner = doc.reporter?.userId === sess.user.sub;
  const isStaff = sess.user.isStaff;
  if (!isOwner && !isStaff) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403, headers: NO_CACHE });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update payload." }, { status: 400, headers: NO_CACHE });
  }

  const d = parsed.data;
  const updates: Record<string, unknown> = { updatedAt: new Date() };

  if (isStaff) {
    if (d.status !== undefined) updates.status = d.status;
    if (d.severity !== undefined) updates.severity = d.severity;
    if (d.isPublic !== undefined) updates.isPublic = d.isPublic;
    if (d.assignToMe !== undefined) {
      updates.assignedTo = d.assignToMe
        ? { userId: sess.user.sub, name: sess.user.name }
        : null;
    }
  } else {
    // Reporters can mark their own ticket resolved or reopen it
    if (d.status === "resolved" || d.status === "open") {
      updates.status = d.status;
    }
  }

  await tickets.updateOne({ _id: doc._id }, { $set: updates });

  if (
    isStaff &&
    d.status &&
    d.status !== doc.status &&
    typeof doc.reporter?.email === "string"
  ) {
    const ticketUrl = `${getAppBaseUrl()}/tickets/${encodeURIComponent(ticketCode)}`;
    await sendSupportEmail({
      to: doc.reporter.email,
      subject: `[${ticketCode}] Status updated to ${d.status.replace("_", " ")}`,
      tag: "support-ticket-status",
      heading: `Ticket ${ticketCode} Updated`,
      message: `Hi ${String(doc.reporter?.name || "there")},\n\nYour ${String(doc.appName || "SSE")} ticket "${String(doc.title || "")}" is now marked as: ${d.status.replace("_", " ").toUpperCase()}.`,
      actionLabel: "Open Ticket",
      actionUrl: ticketUrl,
      accentColor: d.status === "resolved" ? "#10b981" : "#6366f1",
    });
  }

  return NextResponse.json({ ok: true }, { headers: NO_CACHE });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const { code } = await context.params;
  const ticketCode = safeDecodeParam(code).trim().toUpperCase();
  const { tickets, messages } = await getSupportCollections();

  await Promise.all([
    tickets.deleteOne({ ticketCode }),
    messages.deleteMany({ ticketCode }),
  ]);

  return NextResponse.json({ ok: true }, { headers: NO_CACHE });
}
