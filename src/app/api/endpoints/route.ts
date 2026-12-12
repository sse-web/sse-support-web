// @route-desc: Auto-discovered list of all SSE Support v2.0 API URLs and HTTP methods.
import { NextResponse } from "next/server";
import { getAppBaseUrl } from "@/lib/auth";
import {
  discoverSupportApiEndpoints,
  getGroupedRoutes,
} from "@/lib/auto-route-finder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const refresh = searchParams.get("refresh") === "1";
  const { mode, endpoints } = discoverSupportApiEndpoints(refresh);
  const routes = getGroupedRoutes(endpoints);

  return NextResponse.json(
    {
      ok: true,
      service: "SSE Support",
      version: "2.0.0",
      discoveryMode: mode,
      baseUrl: getAppBaseUrl(req),
      totalRoutes: routes.length,
      totalEndpoints: endpoints.length,
      endpoints,
      routes,
    },
    { status: 200, headers: CORS_HEADERS }
  );
}
