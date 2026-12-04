// @route-desc: List all SSE apps & websites supported by SSE Support with deep-link slugs.
import { NextResponse } from "next/server";
import { getSupportAppsCatalog } from "@/lib/apps-catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const refresh = searchParams.get("refresh") === "1";
  const apps = await getSupportAppsCatalog(refresh);
  return NextResponse.json(
    { ok: true, apps },
    { headers: { "Cache-Control": "no-store" } }
  );
}
