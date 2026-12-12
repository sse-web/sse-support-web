// @route-desc: Unified instant search across Knowledge Base guides, public bugs, SSE app hubs, and user tickets.
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getSupportAppsCatalog } from "@/lib/apps-catalog";
import { listKbArticles } from "@/lib/kb-store";
import { getSupportCollections, isMongoConfigured } from "@/lib/mongodb";
import { serializeTicket } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const appSlug = (searchParams.get("app") || "").trim().toLowerCase();

  if (q.length < 2) {
    return NextResponse.json(
      { articles: [], bugs: [], apps: [], tickets: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const [sess, allApps, articles] = await Promise.all([
    getSession().catch(() => null),
    getSupportAppsCatalog(false),
    listKbArticles({
      q,
      appSlug: appSlug && appSlug !== "all" ? appSlug : undefined,
      limit: 5,
    }),
  ]);

  const ql = q.toLowerCase();
  const matchedApps = allApps
    .filter(
      (a) =>
        a.name.toLowerCase().includes(ql) ||
        a.slug.toLowerCase().includes(ql) ||
        a.badge.toLowerCase().includes(ql) ||
        a.description.toLowerCase().includes(ql)
    )
    .slice(0, 4);

  let bugs: ReturnType<typeof serializeTicket>[] = [];
  let myTickets: ReturnType<typeof serializeTicket>[] = [];

  if (isMongoConfigured()) {
    try {
      const { tickets } = await getSupportCollections();
      const esc = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const textOr = [
        { title: { $regex: esc, $options: "i" } },
        { description: { $regex: esc, $options: "i" } },
        { ticketCode: { $regex: esc, $options: "i" } },
        { tags: { $regex: esc, $options: "i" } },
      ];

      const bugFilter: Record<string, unknown> = {
        isPublic: true,
        type: { $in: ["bug", "feature"] },
        $or: textOr,
      };
      if (appSlug && appSlug !== "all") bugFilter.appSlug = appSlug;

      const [bugDocs, myDocs] = await Promise.all([
        tickets.find(bugFilter).sort({ updatedAt: -1 }).limit(5).toArray(),
        sess
          ? tickets
              .find({
                ...(sess.user.isStaff ? {} : { "reporter.userId": sess.user.sub }),
                $or: textOr,
              })
              .sort({ updatedAt: -1 })
              .limit(4)
              .toArray()
          : Promise.resolve([]),
      ]);

      bugs = bugDocs.map((d) =>
        serializeTicket(d, { viewerUserId: sess?.user.sub || null })
      );
      myTickets = myDocs.map((d) =>
        serializeTicket(d, { viewerUserId: sess?.user.sub || null })
      );
    } catch {
      /* ignore */
    }
  }

  return NextResponse.json(
    {
      articles,
      bugs,
      apps: matchedApps,
      tickets: myTickets,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
