// @route-desc: Toggle "Affects Me (+1)" upvote on a public bug report or feature request.
import { safeDecodeParam } from "@/lib/params";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getSupportCollections } from "@/lib/mongodb";
import { enforceSupportEndpointScope } from "@/lib/scope-enforcement";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const sess = await getSession();
  if (!sess) {
    return NextResponse.json(
      { error: "Sign in with SSE Accounts to upvote known issues." },
      { status: 401 }
    );
  }
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const { code } = await context.params;
  const ticketCode = safeDecodeParam(code).trim().toUpperCase();
  const { tickets } = await getSupportCollections();
  const doc = await tickets.findOne({ ticketCode, isPublic: true });
  if (!doc) {
    return NextResponse.json({ error: "Public issue not found." }, { status: 404 });
  }

  const upvoters: string[] = Array.isArray(doc.upvoterIds)
    ? doc.upvoterIds.map(String)
    : [];
  const already = upvoters.includes(sess.user.sub);

  // Apply the toggle atomically and read the resulting array back, so the
  // returned count is the real post-update count rather than a stale-read guess
  // (two voters at once would otherwise both report the same number).
  const updated = already
    ? await tickets.findOneAndUpdate(
        { _id: doc._id },
        { $pull: { upvoterIds: sess.user.sub } as never },
        { returnDocument: "after", projection: { upvoterIds: 1 } }
      )
    : await tickets.findOneAndUpdate(
        { _id: doc._id },
        { $addToSet: { upvoterIds: sess.user.sub } },
        { returnDocument: "after", projection: { upvoterIds: 1 } }
      );

  const finalCount = Array.isArray(updated?.upvoterIds)
    ? updated.upvoterIds.length
    : already
      ? Math.max(0, upvoters.length - 1)
      : upvoters.length + 1;

  return NextResponse.json({
    ok: true,
    upvoted: !already,
    upvoteCount: finalCount,
  }, { headers: { "Cache-Control": "no-store" } });
}
