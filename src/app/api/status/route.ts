// @route-desc: Get SSE ecosystem operational status & incidents (GET) and manage incidents (Staff POST/PATCH/DELETE).
import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { resolveSupportApp } from "@/lib/apps-catalog";
import { getEcosystemStatusSnapshot } from "@/lib/incidents-store";
import { getSupportCollections } from "@/lib/mongodb";
import { serializeIncident } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store" };

const createIncidentSchema = z.object({
  title: z.string().trim().min(4).max(140),
  appSlug: z.string().trim().min(1).max(60).default("general"),
  impact: z.enum(["degraded", "outage", "maintenance"]).default("degraded"),
  status: z
    .enum(["investigating", "identified", "monitoring", "resolved"])
    .default("investigating"),
  summary: z.string().trim().min(8).max(1500),
});

const patchIncidentSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(["investigating", "identified", "monitoring", "resolved"]),
  impact: z.enum(["degraded", "outage", "maintenance"]).optional(),
  message: z.string().trim().min(4).max(1200),
});

export async function GET() {
  const snapshot = await getEcosystemStatusSnapshot();
  return NextResponse.json(snapshot, { status: 200, headers: NO_CACHE });
}

export async function POST(req: Request) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }

  const body = await req.json().catch(() => null);
  const parsed = createIncidentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid incident payload." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const d = parsed.data;
  const app = await resolveSupportApp(d.appSlug);
  const now = new Date();
  const doc = {
    title: d.title,
    appSlug: app?.slug || d.appSlug.toLowerCase(),
    appName: app?.name || "SSE Ecosystem",
    impact: d.impact,
    status: d.status,
    summary: d.summary,
    updates: [
      {
        status: d.status,
        message: d.summary,
        authorName: sess.user.name,
        createdAt: now,
      },
    ],
    createdBy: sess.user.name,
    createdAt: now,
    updatedAt: now,
    resolvedAt: d.status === "resolved" ? now : null,
  };

  const { incidents } = await getSupportCollections();
  const inserted = await incidents.insertOne(doc);
  return NextResponse.json(
    { ok: true, incident: serializeIncident({ _id: inserted.insertedId, ...doc }) },
    { status: 201, headers: NO_CACHE }
  );
}

export async function PATCH(req: Request) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchIncidentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const d = parsed.data;
  if (!ObjectId.isValid(d.id)) {
    return NextResponse.json({ error: "Invalid incident ID." }, { status: 400, headers: NO_CACHE });
  }

  const now = new Date();
  const { incidents } = await getSupportCollections();
  const updated = await incidents.findOneAndUpdate(
    { _id: new ObjectId(d.id) },
    {
      $set: {
        status: d.status,
        ...(d.impact ? { impact: d.impact } : {}),
        updatedAt: now,
        ...(d.status === "resolved" ? { resolvedAt: now } : { resolvedAt: null }),
      },
      $push: {
        updates: {
          status: d.status,
          message: d.message,
          authorName: sess.user.name,
          createdAt: now,
        } as never,
      },
    },
    { returnDocument: "after" }
  );

  if (!updated) {
    return NextResponse.json({ error: "Incident not found." }, { status: 404, headers: NO_CACHE });
  }

  return NextResponse.json(
    { ok: true, incident: serializeIncident(updated) },
    { headers: NO_CACHE }
  );
}

export async function DELETE(req: Request) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }
  const { searchParams } = new URL(req.url);
  const id = (searchParams.get("id") || "").trim();
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Valid incident id is required." }, { status: 400, headers: NO_CACHE });
  }
  const { incidents } = await getSupportCollections();
  await incidents.deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ ok: true }, { headers: NO_CACHE });
}
