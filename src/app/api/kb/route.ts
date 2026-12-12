// @route-desc: Search public Knowledge Base help articles (GET) and create new guides (Staff POST).
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { listKbArticles, slugifyKb } from "@/lib/kb-store";
import { getSupportCollections } from "@/lib/mongodb";
import { serializeKbArticle } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_CACHE = { "Cache-Control": "no-store" };

const createArticleSchema = z.object({
  title: z.string().trim().min(4).max(140),
  slug: z.string().trim().max(72).optional(),
  summary: z.string().trim().min(8).max(260),
  content: z.string().trim().min(15).max(15_000),
  appSlug: z.string().trim().min(1).max(60).default("general"),
  category: z.string().trim().min(2).max(48).default("Guides"),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).optional().default([]),
  featured: z.boolean().optional().default(false),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const appSlug = (searchParams.get("app") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "").trim();
  const q = (searchParams.get("q") || "").trim();

  const articles = await listKbArticles({
    appSlug: appSlug || undefined,
    category: category || undefined,
    q: q || undefined,
  });

  const categories = Array.from(
    new Set(articles.map((a) => a.category).filter(Boolean))
  ).sort();

  return NextResponse.json(
    { articles, categories },
    { status: 200, headers: NO_CACHE }
  );
}

export async function POST(req: Request) {
  const sess = await getSession();
  if (!sess || !sess.user.isStaff) {
    return NextResponse.json(
      { error: "Staff access required." },
      { status: 403, headers: NO_CACHE }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createArticleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid article fields." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const d = parsed.data;
  const slug = slugifyKb(d.slug || d.title);
  if (slug.length < 3) {
    return NextResponse.json(
      { error: "Slug must be at least 3 characters." },
      { status: 400, headers: NO_CACHE }
    );
  }

  const { kbArticles } = await getSupportCollections();
  const exists = await kbArticles.findOne({ slug });
  if (exists) {
    return NextResponse.json(
      { error: `An article with slug "${slug}" already exists.` },
      { status: 409, headers: NO_CACHE }
    );
  }

  const now = new Date();
  const doc = {
    slug,
    title: d.title,
    summary: d.summary,
    content: d.content,
    appSlug: d.appSlug.toLowerCase(),
    category: d.category,
    tags: Array.from(new Set(d.tags.map((t) => t.toLowerCase()))),
    featured: d.featured,
    helpfulYes: 0,
    helpfulNo: 0,
    views: 0,
    createdAt: now,
    updatedAt: now,
  };

  const inserted = await kbArticles.insertOne(doc);
  return NextResponse.json(
    { ok: true, article: serializeKbArticle({ _id: inserted.insertedId, ...doc }) },
    { status: 201, headers: NO_CACHE }
  );
}
