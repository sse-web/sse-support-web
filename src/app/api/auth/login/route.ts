// @route-desc: Start SSE Accounts OAuth 2.1 PKCE login flow.
import crypto from "crypto";
import { NextResponse } from "next/server";
import {
  OAUTH_STATE_COOKIE,
  createPkcePair,
  encryptCookiePayload,
  getAccountsBaseUrl,
  getAppBaseUrl,
  getCookieSecurityOptions,
  getOAuthClientId,
  sanitizeNextPath,
} from "@/lib/auth";
import { getLoginScopesForSupport } from "@/lib/scope-enforcement";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const appBase = getAppBaseUrl(req);
  const { searchParams } = new URL(req.url);
  const nextPath = sanitizeNextPath(searchParams.get("next"), "/tickets");

  const clientId = getOAuthClientId();
  if (!clientId) {
    return NextResponse.redirect(
      new URL(
        `/sign-in?error=${encodeURIComponent(
          "SSE_CLIENT_ID is not configured in environment variables."
        )}`,
        appBase
      )
    );
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const { verifier, challenge } = createPkcePair();
  const redirectUri = `${appBase}/api/auth/callback/sse`;
  const requestedScopes = await getLoginScopesForSupport();

  const authUrl = new URL(`${getAccountsBaseUrl()}/api/auth/oauth2/authorize`);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", requestedScopes.join(" "));
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", challenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  const payload = encryptCookiePayload({
    state,
    verifier,
    nextPath,
    redirectUri,
    requestedScopes,
    createdAt: Date.now(),
  });

  const res = NextResponse.redirect(authUrl.toString());
  res.headers.set(
    "Cache-Control",
    "private, no-store, no-cache, must-revalidate, max-age=0"
  );
  res.cookies.set(OAUTH_STATE_COOKIE, payload, getCookieSecurityOptions(600, req));
  return res;
}
