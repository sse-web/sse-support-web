// @route-desc: View, update status/severity/tags/rating/visibility, or delete a specific support ticket.
import { after, NextResponse } from "next/server";
import { z } from "zod";
import { safeDecodeParam } from "@/lib/params";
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
  tags: z.array(z.string().trim().min(1).max(28)).max(8).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  ratingComment: z.string().trim().max(400).optional(),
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
    .limit(250)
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
      isOwner,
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
  const { tickets, messages } = await getSupportCollections();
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
  const now = new Date();
  const updates: Record<string, unknown> = { updatedAt: now };
  const eventLines: string[] = [];

  if (isStaff) {
    if (d.status !== undefined && d.status !== doc.status) {
      updates.status = d.status;
      eventLines.push(
        `changed status from ${String(doc.status || "open").replace("_", " ")} to ${d.status.replace("_", " ")}`
      );
    }
    if (d.severity !== undefined && d.severity !== doc.severity) {
      updates.severity = d.severity;
      eventLines.push(`set severity to ${d.severity}`);
    }
    if (d.isPublic !== undefined && d.isPublic !== doc.isPublic) {
      updates.isPublic = d.isPublic;
      eventLines.push(
        d.isPublic
          ? "made this issue visible on the public tracker"
          : "changed visibility to private"
      );
    }
    if (d.assignToMe !== undefined) {
      updates.assignedTo = d.assignToMe
        ? { userId: sess.user.sub, name: sess.user.name }
        : null;
      eventLines.push(
        d.assignToMe ? "claimed this ticket" : "unassigned this ticket"
      );
    }
    if (d.tags !== undefined) {
      updates.tags = Array.from(new Set(d.tags.map((t) => t.toLowerCase())));
    }
  } else {
    if (d.status === "resolved" || d.status === "open") {
      if (d.status !== doc.status) {
        updates.status = d.status;
        eventLines.push(
          d.status === "resolved"
            ? "marked this ticket as resolved"
            : "reopened this ticket"
        );
      }
    }
  }

  if (isOwner && d.rating !== undefined) {
    updates.rating = d.rating;
    if (d.ratingComment !== undefined) {
      updates.ratingComment = d.ratingComment || null;
    }
    eventLines.push(`rated support ${d.rating}/5 ★`);
  }

  await tickets.updateOne({ _id: doc._id }, { $set: updates });

  if (eventLines.length > 0) {
    await messages.insertOne({
      ticketCode,
      kind: "event",
      body: `${sess.user.name} ${eventLines.join(" · ")}.`,
      attachments: [],
      internalNote: false,
      author: {
        userId: sess.user.sub,
        name: sess.user.name,
        image: sess.user.image,
        role: sess.user.sseRole || "member",
        isStaff,
      },
      createdAt: now,
    });
  }

  if (
    isStaff &&
    d.status &&
    d.status !== doc.status &&
    typeof doc.reporter?.email === "string"
  ) {
    const ticketUrl = `${getAppBaseUrl(req)}/tickets/${encodeURIComponent(ticketCode)}`;
    const recipient = doc.reporter.email;
    const reporterName = String(doc.reporter?.name || "there");
    const appName = String(doc.appName || "SSE");
    const title = String(doc.title || "");
    const nextStatus = d.status;

    after(async () => {
      await sendSupportEmail({
        to: recipient,
        subject: `[${ticketCode}] Status updated to ${nextStatus.replace("_", " ")}`,
        tag: "support-ticket-status",
        heading: `Ticket ${ticketCode} Updated`,
        message: `Hi ${reporterName},\n\nYour ${appName} ticket "${title}" is now marked as: ${nextStatus.replace("_", " ").toUpperCase()}.`,
        actionLabel: "Open Ticket",
        actionUrl: ticketUrl,
        accentColor: nextStatus === "resolved" ? "#10b981" : "#6366f1",
      });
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
