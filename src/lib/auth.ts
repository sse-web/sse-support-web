import crypto from "crypto";
import { cookies } from "next/headers";
import type { SupportUser } from "./types";

export const SESSION_COOKIE = "sse_support_session";
export const OAUTH_STATE_COOKIE = "sse_support_oauth_state";

export interface StoredSupportSession {
  user: SupportUser;
  accessToken: string;
  refreshToken?: string | null;
  scopes?: string[];
  expiresAt: number;
}

function normalizeUrl(raw?: string | null): string {
  const cleaned = (raw || "").trim().replace(/\/+$/, "");
  if (!cleaned) return "";
  return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
}

export function sanitizeNextPath(
  raw: string | null | undefined,
  fallback = "/"
): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  if (raw.includes("\\") || /[\u0000-\u001f]/.test(raw)) return fallback;
  return raw;
}

export function getAccountsBaseUrl(): string {
  return (
    normalizeUrl(process.env.SSE_ISSUER_URL) ||
    normalizeUrl(process.env.SSE_ACCOUNTS_URL) ||
    normalizeUrl(process.env.NEXT_PUBLIC_SSE_ACCOUNTS_URL) ||
    "https://sse-account.vercel.app"
  );
}

export function getAppBaseUrl(): string {
  return (
    normalizeUrl(process.env.NEXT_PUBLIC_APP_URL) ||
    normalizeUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
    normalizeUrl(process.env.VERCEL_URL) ||
    "http://localhost:3000"
  );
}

export function getOAuthClientId(): string {
  return (
    process.env.SSE_CLIENT_ID ||
    process.env.SSE_OAUTH_CLIENT_ID ||
    ""
  ).trim();
}

export function getOAuthClientSecret(): string {
  return (
    process.env.SSE_CLIENT_SECRET ||
    process.env.SSE_OAUTH_CLIENT_SECRET ||
    ""
  ).trim();
}

function getSessionSecret(): Buffer {
  const raw =
    (process.env.SESSION_SECRET || "").trim() ||
    (process.env.BETTER_AUTH_SECRET || "").trim() ||
    getOAuthClientSecret() ||
    "sse-support-dev-fallback-secret-change-in-production";
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export function encryptCookiePayload(data: unknown): string {
  const key = getSessionSecret();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(data), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function decryptCookiePayload<T>(token: string): T | null {
  try {
    const buf = Buffer.from(token, "base64url");
    if (buf.length < 29) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", getSessionSecret(), iv);
    decipher.setAuthTag(tag);
    const out = Buffer.concat([decipher.update(data), decipher.final()]);
    return JSON.parse(out.toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function createPkcePair(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier, "utf8")
    .digest("base64url");
  return { verifier, challenge };
}

export function getCookieSecurityOptions(maxAgeSeconds: number) {
  const isHttps =
    getAppBaseUrl().startsWith("https://") ||
    process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export function isSupportStaff(params: {
  discordId?: string | null;
  email?: string | null;
  sseRole?: string | null;
  sseRoles?: string[];
  ssePermissions?: string[];
}): boolean {
  const staffDiscordIds = new Set(
    (process.env.SUPPORT_STAFF_DISCORD_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );
  const staffEmails = new Set(
    (process.env.SUPPORT_STAFF_EMAILS || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  if (params.discordId && staffDiscordIds.has(params.discordId)) return true;
  if (params.email && staffEmails.has(params.email.toLowerCase())) return true;

  const roles = new Set(
    [params.sseRole || "", ...(params.sseRoles || [])]
      .map((r) => r.toLowerCase())
      .filter(Boolean)
  );
  if (
    roles.has("head") ||
    roles.has("owner") ||
    roles.has("admin") ||
    roles.has("moderator") ||
    roles.has("support") ||
    roles.has("staff")
  ) {
    return true;
  }

  const perms = new Set(params.ssePermissions || []);
  return (
    perms.has("*") ||
    perms.has("support:manage") ||
    perms.has("users:manage") ||
    perms.has("accounts:admin")
  );
}

export async function getSession(): Promise<StoredSupportSession | null> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const session = decryptCookiePayload<StoredSupportSession>(raw);
  if (!session?.user?.sub || !session.accessToken) return null;
  if (session.expiresAt && Date.now() >= session.expiresAt) return null;
  return session;
}

export async function fetchUserDiscordGuilds(
  accessToken: string
): Promise<Array<{ id: string; name: string; icon: string | null }>> {
  if (!accessToken) return [];
  try {
    const res = await fetch(`${getAccountsBaseUrl()}/api/sso/discord/guilds`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      guilds?: Array<{ id: string; name: string; icon?: string | null }>;
    };
    return Array.isArray(data.guilds)
      ? data.guilds.map((g) => ({
          id: String(g.id),
          name: String(g.name || g.id),
          icon: g.icon || null,
        }))
      : [];
  } catch {
    return [];
  }
}
