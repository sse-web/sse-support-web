// @route-desc: Health and MongoDB connectivity check for SSE Support.
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    return NextResponse.json(
      { ok: true, service: "SSE Support", db: "connected" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        service: "SSE Support",
        error: err instanceof Error ? err.message : "DB error",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
