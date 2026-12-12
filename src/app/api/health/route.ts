// @route-desc: Health and MongoDB connectivity check for SSE Support v2.0.
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return NextResponse.json(
      { ok: true, service: "SSE Support", version: "2.0.0", db: "connected" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        service: "SSE Support",
        version: "2.0.0",
        error: err instanceof Error ? err.message : "DB error",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
