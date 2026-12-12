// @route-desc: List, create, or delete reusable Staff canned reply macros.
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { listStaffMacros } from "@/lib/macros-store";
import { getSupportCollections } from "@/lib/mongodb";
import { serializeMacro } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store" };

const createMacroSchema = z.object({
  title: z.string().trim().min(3).max(80),
  category: z.string().trim().min(2).max(40).default("General"),
  body: z.string().trim().min(10).max(3000),
});

export async function GET() {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }
  const macros = await listStaffMacros();
  return NextResponse.json({ macros }, { headers: NO_CACHE });
}

export async function POST(req: Request) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }
  const raw = await req.json().catch(() => null);
  const parsed = createMacroSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid macro payload." },
      { status: 400, headers: NO_CACHE }
    );
  }
  const slug =
    parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) +
    "-" +
    Date.now().toString(36).slice(-4);

  const now = new Date();
  const doc = {
    slug,
    title: parsed.data.title,
    category: parsed.data.category,
    body: parsed.data.body,
    createdAt: now,
  };
  const { macros } = await getSupportCollections();
  const inserted = await macros.insertOne(doc);
  return NextResponse.json(
    { ok: true, macro: serializeMacro({ _id: inserted.insertedId, ...doc }) },
    { status: 201, headers: NO_CACHE }
  );
}

export async function DELETE(req: Request) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }
  const { searchParams } = new URL(req.url);
  const slug = (searchParams.get("slug") || "").trim();
  if (!slug) {
    return NextResponse.json({ error: "slug is required." }, { status: 400, headers: NO_CACHE });
  }
  const { macros } = await getSupportCollections();
  await macros.deleteOne({ slug });
  return NextResponse.json({ ok: true }, { headers: NO_CACHE });
}
