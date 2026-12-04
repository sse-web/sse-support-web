// @route-desc: Post a reply or internal staff note on an active support ticket thread.
import { safeDecodeParam } from "@/lib/params";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAppBaseUrl, getSession } from "@/lib/auth";
import { getSupportCollections } from "@/lib/mongodb";
import { sendSupportEmail } from "@/lib/notifications";
import { enforceSupportEndpointScope } from "@/lib/scope-enforcement";
import { serializeMessage } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const replySchema = z.object({
  body: z.string().trim().min(1, "Reply cannot be empty.").max(4000),
  internalNote: z.boolean().optional().default(false),
  attachments: z
    .array(
      z
        .string()
        .trim()
        .refine((v) => /^https?:\/\/.+/i.test(v), "Invalid attachment URL.")
    )
    .max(5)
    .optional()
    .default([]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const sess = await getSession();
  if (!sess) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const { code } = await context.params;
  const ticketCode = safeDecodeParam(code).trim().toUpperCase();
  const { tickets, messages } = await getSupportCollections();
  const doc = await tickets.findOne({ ticketCode });
  if (!doc) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const isOwner = doc.reporter?.userId === sess.user.sub;
  const isStaff = sess.user.isStaff;
  if (!isOwner && !isStaff) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = replySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid reply." },
      { status: 400 }
    );
  }

  const internalNote = isStaff ? Boolean(parsed.data.internalNote) : false;
  const now = new Date();
  const msgDoc = {
    ticketCode,
    body: parsed.data.body,
    attachments: parsed.data.attachments,
    internalNote,
    author: {
      userId: sess.user.sub,
      name: sess.user.name,
      image: sess.user.image,
      role: sess.user.sseRole || "member",
      isStaff,
    },
    createdAt: now,
  };

  const inserted = await messages.insertOne(msgDoc);

  // Update ticket counters & status smartly
  const ticketUpdates: Record<string, unknown> = {
    updatedAt: now,
    lastReplyAt: now,
  };
  if (isStaff && !internalNote) {
    if (doc.status === "open") ticketUpdates.status = "waiting_user";
    if (!doc.assignedTo) {
      ticketUpdates.assignedTo = { userId: sess.user.sub, name: sess.user.name };
    }
  } else if (isOwner && doc.status === "waiting_user") {
    ticketUpdates.status = "open";
  }

  await tickets.updateOne(
    { _id: doc._id },
    {
      $set: ticketUpdates,
      ...(internalNote ? {} : { $inc: { replyCount: 1 } }),
    }
  );

  if (isStaff && !internalNote && typeof doc.reporter?.email === "string") {
    const ticketUrl = `${getAppBaseUrl()}/tickets/${encodeURIComponent(ticketCode)}`;
    await sendSupportEmail({
      to: doc.reporter.email,
      subject: `[${ticketCode}] New reply from SSE Support`,
      tag: "support-ticket-reply",
      heading: `New Reply on ${ticketCode}`,
      message: `${sess.user.name} (SSE Staff) replied to your ${String(doc.appName || "SSE")} ticket "${String(doc.title || "")}":\n\n"${parsed.data.body.slice(0, 600)}"`,
      actionLabel: "View & Reply",
      actionUrl: ticketUrl,
      accentColor: "#6366f1",
    });
  }

  return NextResponse.json(
    { ok: true, message: serializeMessage({ ...msgDoc, _id: inserted.insertedId }) },
    { status: 201 }
  );
}
