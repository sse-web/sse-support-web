import { NextResponse } from "next/server";
import { getAccountsBaseUrl, getAppBaseUrl, getSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sess = await getSession();
  return NextResponse.json(
    {
      authenticated: Boolean(sess),
      user: sess?.user || null,
      scopes: sess?.scopes ?? [],
      accountsUrl: getAccountsBaseUrl(),
      appUrl: getAppBaseUrl(),
      supportInviteUrl: (process.env.NEXT_PUBLIC_SUPPORT_SERVER_INVITE || "").trim(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
