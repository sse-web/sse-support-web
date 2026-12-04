// @route-desc: List public bug reports and feature requests across SSE apps.
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getSupportCollections } from "@/lib/mongodb";
import { serializeTicket } from "@/lib/ticket-serializer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sess = await getSession();
  const { searchParams } = new URL(req.url);
  const appSlug = (searchParams.get("app") || "").trim().toLowerCase();
  const status = (searchParams.get("status") || "").trim().toLowerCase();
  const type = (searchParams.get("type") || "").trim().toLowerCase();
  const q = (searchParams.get("q") || "").trim();

  const filter: Record<string, unknown> = { isPublic: true };
  if (appSlug && appSlug !== "all") filter.appSlug = appSlug;
  if (status && status !== "all") filter.status = status;
  if (type === "bug" || type === "feature") {
    filter.type = type;
  } else {
    filter.type = { $in: ["bug", "feature"] };
  }
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { description: { $regex: escaped, $options: "i" } },
      { ticketCode: { $regex: escaped, $options: "i" } },
    ];
  }

  try {
    const { tickets } = await getSupportCollections();
    const docs = await tickets
      .find(filter)
      .sort({ updatedAt: -1 })
      .limit(80)
      .toArray();

    return NextResponse.json(
      {
        bugs: docs.map((d) =>
          serializeTicket(d, {
            viewerUserId: sess?.user.sub || null,
            includeEmail: false,
          })
        ),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { bugs: [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
