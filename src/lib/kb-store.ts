import { getSupportCollections, isMongoConfigured } from "./mongodb";
import { SEED_KB_ARTICLES } from "./seed-content";
import { serializeKbArticle } from "./ticket-serializer";
import type { KbArticleDTO } from "./types";

declare global {
  // eslint-disable-next-line no-var
  var _sseSupportKbSeeded: boolean | undefined;
}

export function slugifyKb(raw: string): string {
  return (raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export async function ensureKbSeeded(): Promise<void> {
  if (globalThis._sseSupportKbSeeded || !isMongoConfigured()) return;
  try {
    const { kbArticles } = await getSupportCollections();
    const count = await kbArticles.estimatedDocumentCount();
    if (count === 0) {
      const now = new Date();
      await kbArticles.bulkWrite(
        SEED_KB_ARTICLES.map((art) => ({
          updateOne: {
            filter: { slug: art.slug },
            update: {
              $setOnInsert: {
                ...art,
                helpfulYes: 0,
                helpfulNo: 0,
                views: 0,
                createdAt: now,
                updatedAt: now,
              },
            },
            upsert: true,
          },
        })),
        { ordered: false }
      );
    }
    globalThis._sseSupportKbSeeded = true;
  } catch {
    /* non-fatal fallback */
  }
}

function fallbackArticles(): KbArticleDTO[] {
  const iso = new Date().toISOString();
  return SEED_KB_ARTICLES.map((a) => ({
    id: a.slug,
    ...a,
    helpfulYes: 0,
    helpfulNo: 0,
    views: 0,
    createdAt: iso,
    updatedAt: iso,
  }));
}

export async function listKbArticles(opts?: {
  appSlug?: string;
  category?: string;
  q?: string;
  limit?: number;
}): Promise<KbArticleDTO[]> {
  if (!isMongoConfigured()) {
    let list = fallbackArticles();
    if (opts?.appSlug && opts.appSlug !== "all") {
      list = list.filter((a) => a.appSlug === opts.appSlug);
    }
    if (opts?.category && opts.category !== "all") {
      list = list.filter(
        (a) => a.category.toLowerCase() === opts.category!.toLowerCase()
      );
    }
    if (opts?.q) {
      const ql = opts.q.toLowerCase();
      list = list.filter(
        (a) =>
          a.title.toLowerCase().includes(ql) ||
          a.summary.toLowerCase().includes(ql) ||
          a.tags.some((t) => t.toLowerCase().includes(ql))
      );
    }
    return list.slice(0, opts?.limit || 60);
  }

  try {
    await ensureKbSeeded();
    const { kbArticles } = await getSupportCollections();
    const filter: Record<string, unknown> = {};
    if (opts?.appSlug && opts.appSlug !== "all") {
      filter.appSlug = opts.appSlug;
    }
    if (opts?.category && opts.category !== "all") {
      filter.category = opts.category;
    }
    if (opts?.q) {
      const esc = opts.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: esc, $options: "i" } },
        { summary: { $regex: esc, $options: "i" } },
        { content: { $regex: esc, $options: "i" } },
        { tags: { $regex: esc, $options: "i" } },
      ];
    }

    const docs = await kbArticles
      .find(filter)
      .sort({ featured: -1, helpfulYes: -1, updatedAt: -1 })
      .limit(opts?.limit || 80)
      .toArray();
    return docs.map(serializeKbArticle);
  } catch {
    return fallbackArticles();
  }
}

export async function getKbArticleBySlug(
  slug: string,
  incrementViews = false
): Promise<KbArticleDTO | null> {
  const clean = slugifyKb(slug);
  if (!clean) return null;

  if (!isMongoConfigured()) {
    return fallbackArticles().find((a) => a.slug === clean) || null;
  }

  try {
    await ensureKbSeeded();
    const { kbArticles } = await getSupportCollections();
    const doc = incrementViews
      ? await kbArticles.findOneAndUpdate(
          { slug: clean },
          { $inc: { views: 1 } },
          { returnDocument: "after" }
        )
      : await kbArticles.findOne({ slug: clean });
    return doc ? serializeKbArticle(doc) : null;
  } catch {
    return fallbackArticles().find((a) => a.slug === clean) || null;
  }
}
