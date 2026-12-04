import { NextResponse } from "next/server";
import {
  getAccountsBaseUrl,
  getOAuthClientId,
  type StoredSupportSession,
} from "./auth";
import {
  isSupportEndpointPattern,
  matchEndpointPattern,
} from "./auto-route-finder";

interface RemoteScopeDefinition {
  slug: string;
  endpoints: string[];
  enabled: boolean;
}

interface CachedPolicy {
  scopes: RemoteScopeDefinition[];
  clientAllowedScopes: string[] | null;
  expiresAt: number;
}

const POLICY_TTL_MS = 30_000;
const BASE_OAUTH_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "sse:servers",
  "sse:roles",
];

declare global {
  // eslint-disable-next-line no-var
  var _sseSupportScopePolicyCache: CachedPolicy | undefined;
}

export async function fetchLiveScopePolicy(
  forceRefresh = false
): Promise<CachedPolicy | null> {
  const cached = globalThis._sseSupportScopePolicyCache;
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached;
  }

  const url = new URL(`${getAccountsBaseUrl()}/api/scopes`);
  const clientId = getOAuthClientId();
  if (clientId) url.searchParams.set("client_id", clientId);

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return cached || null;
    const data = (await res.json()) as {
      scopes?: Array<{ slug?: string; endpoints?: unknown; enabled?: boolean }>;
      clientAllowedScopes?: unknown;
    };

    const scopes: RemoteScopeDefinition[] = Array.isArray(data.scopes)
      ? data.scopes
          .filter((s) => typeof s?.slug === "string" && s.slug.trim())
          .map((s) => ({
            slug: String(s.slug).trim(),
            endpoints: Array.isArray(s.endpoints)
              ? s.endpoints.map(String).filter(Boolean)
              : [],
            enabled: s.enabled !== false,
          }))
      : [];

    const clientAllowedScopes = Array.isArray(data.clientAllowedScopes)
      ? data.clientAllowedScopes.map(String).filter(Boolean)
      : null;

    const next: CachedPolicy = {
      scopes,
      clientAllowedScopes,
      expiresAt: Date.now() + POLICY_TTL_MS,
    };
    globalThis._sseSupportScopePolicyCache = next;
    return next;
  } catch {
    return cached || null;
  }
}

export async function getLoginScopesForSupport(): Promise<string[]> {
  const policy = await fetchLiveScopePolicy(true);
  if (!policy) return [...BASE_OAUTH_SCOPES];

  const desired = new Set<string>(BASE_OAUTH_SCOPES);
  for (const sc of policy.scopes) {
    if (!sc.enabled) continue;
    if (
      sc.slug.startsWith("sse:support") ||
      sc.endpoints.some(isSupportEndpointPattern)
    ) {
      desired.add(sc.slug);
    }
  }

  if (policy.clientAllowedScopes && policy.clientAllowedScopes.length > 0) {
    const allowed = new Set(policy.clientAllowedScopes);
    const filtered = Array.from(desired).filter((s) => allowed.has(s));
    if (filtered.length > 0) return filtered;
  }
  return Array.from(desired);
}

export async function enforceSupportEndpointScope(
  req: Request,
  session: StoredSupportSession | null
): Promise<{ ok: true } | { ok: false; response: NextResponse }> {
  const method = (req.method || "GET").toUpperCase();
  let pathname = "/";
  try {
    pathname = new URL(req.url).pathname;
  } catch {
    return { ok: true };
  }

  if (
    pathname.startsWith("/api/auth/") ||
    pathname === "/api/endpoints" ||
    pathname === "/api/health"
  ) {
    return { ok: true };
  }

  const policy = await fetchLiveScopePolicy(false);
  if (!policy || policy.scopes.length === 0) return { ok: true };

  const matching = policy.scopes.filter(
    (sc) =>
      sc.enabled &&
      sc.endpoints.some((ep) => matchEndpointPattern(ep, method, pathname))
  );
  if (matching.length === 0) return { ok: true };

  const requiredSlugs = matching.map((s) => s.slug);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Sign in required for ${method} ${pathname} (protected by scope: ${requiredSlugs.join(" or ")}).`,
          code: "AUTH_REQUIRED_FOR_SCOPE",
          requiredScopes: requiredSlugs,
        },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      ),
    };
  }

  const granted = new Set(
    Array.isArray(session.scopes) && session.scopes.length > 0
      ? session.scopes
      : BASE_OAUTH_SCOPES
  );
  const clientAllowed =
    policy.clientAllowedScopes && policy.clientAllowedScopes.length > 0
      ? new Set(policy.clientAllowedScopes)
      : null;

  const satisfied = requiredSlugs.some(
    (slug) => granted.has(slug) && (!clientAllowed || clientAllowed.has(slug))
  );
  if (satisfied) return { ok: true };

  return {
    ok: false,
    response: NextResponse.json(
      {
        error: `Missing required SSE Accounts OAuth scope (${requiredSlugs.join(" or ")}) for ${method} ${pathname}.`,
        code: "INSUFFICIENT_SCOPE",
        requiredScopes: requiredSlugs,
      },
      { status: 403, headers: { "Cache-Control": "no-store" } }
    ),
  };
}
