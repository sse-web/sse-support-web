// @route-desc: Read a Knowledge Base guide (GET), submit helpfulness vote (POST), or edit/delete (Staff PATCH/DELETE).
import { NextResponse } from "next/server";
import { z } from "zod";
import { safeDecodeParam } from "@/lib/params";
import { getSession } from "@/lib/auth";
import { getKbArticleBySlug, slugifyKb } from "@/lib/kb-store";
import { getSupportCollections } from "@/lib/mongodb";
import { serializeKbArticle } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store" };

const patchSchema = z.object({
  title: z.string().trim().min(4).max(140).optional(),
  summary: z.string().trim().min(8).max(260).optional(),
  content: z.string().trim().min(15).max(15_000).optional(),
  appSlug: z.string().trim().min(1).max(60).optional(),
  category: z.string().trim().min(2).max(48).optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
  featured: z.boolean().optional(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const article = await getKbArticleBySlug(safeDecodeParam(slug), true);
  if (!article) {
    return NextResponse.json(
      { error: "Guide not found." },
      { status: 404, headers: NO_CACHE }
    );
  }
  return NextResponse.json({ article }, { headers: NO_CACHE });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const clean = slugifyKb(safeDecodeParam(slug));
  const body = (await req.json().catch(() => null)) as { helpful?: boolean } | null;
  if (typeof body?.helpful !== "boolean") {
    return NextResponse.json(
      { error: "helpful boolean is required." },
      { status: 400, headers: NO_CACHE }
    );
  }
  const { kbArticles } = await getSupportCollections();
  const field = body.helpful ? "helpfulYes" : "helpfulNo";
  const updated = await kbArticles.findOneAndUpdate(
    { slug: clean },
    { $inc: { [field]: 1 } },
    { returnDocument: "after" }
  );
  if (!updated) {
    return NextResponse.json(
      { error: "Guide not found." },
      { status: 404, headers: NO_CACHE }
    );
  }
  return NextResponse.json(
    {
      ok: true,
      helpfulYes: Number(updated.helpfulYes || 0),
      helpfulNo: Number(updated.helpfulNo || 0),
    },
    { headers: NO_CACHE }
  );
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }
  const { slug } = await context.params;
  const clean = slugifyKb(safeDecodeParam(slug));
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const updates: Record<string, unknown> = { updatedAt: new Date() };
  const d = parsed.data;
  if (d.title !== undefined) updates.title = d.title;
  if (d.summary !== undefined) updates.summary = d.summary;
  if (d.content !== undefined) updates.content = d.content;
  if (d.appSlug !== undefined) updates.appSlug = d.appSlug.toLowerCase();
  if (d.category !== undefined) updates.category = d.category;
  if (d.tags !== undefined) updates.tags = d.tags.map((t) => t.toLowerCase());
  if (d.featured !== undefined) updates.featured = d.featured;

  const { kbArticles } = await getSupportCollections();
  const updated = await kbArticles.findOneAndUpdate(
    { slug: clean },
    { $set: updates },
    { returnDocument: "after" }
  );
  if (!updated) {
    return NextResponse.json({ error: "Guide not found." }, { status: 404, headers: NO_CACHE });
  }
  return NextResponse.json(
    { ok: true, article: serializeKbArticle(updated) },
    { headers: NO_CACHE }
  );
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json({ error: "Staff access required." }, { status: 403, headers: NO_CACHE });
  }
  const { slug } = await context.params;
  const clean = slugifyKb(safeDecodeParam(slug));
  const { kbArticles } = await getSupportCollections();
  await kbArticles.deleteOne({ slug: clean });
  return NextResponse.json({ ok: true }, { headers: NO_CACHE });
}
