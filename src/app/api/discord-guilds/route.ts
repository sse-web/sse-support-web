// @route-desc: List the signed-in user's Discord servers for attaching server context to bug reports.
import { NextResponse } from "next/server";
import { fetchUserDiscordGuilds, getSession } from "@/lib/auth";
import { enforceSupportEndpointScope } from "@/lib/scope-enforcement";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const sess = await getSession();
  if (!sess) {
    return NextResponse.json({ guilds: [] }, { status: 200 });
  }
  const guard = await enforceSupportEndpointScope(req, sess);
  if (!guard.ok) return guard.response;

  const guilds = await fetchUserDiscordGuilds(sess.accessToken);
  return NextResponse.json(
    { guilds },
    { headers: { "Cache-Control": "no-store" } }
  );
}
