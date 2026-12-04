import { getAccountsBaseUrl } from "./auth";
import type { SupportAppInfo } from "./types";

const BUILTIN_FAQS: Record<string, Array<{ q: string; a: string }>> = {
  accounts: [
    {
      q: "I lost access to my 2FA authenticator app. How do I recover my SSE Account?",
      a: "Sign in with one of your saved 10-character backup codes or choose Email OTP verification on the 2FA screen. If you lost both, submit an Account / Security ticket with your registered email and linked Discord ID.",
    },
    {
      q: "Why aren't my Discord servers showing up in SSE RoleLogic or SSE Tournament?",
      a: "Open SSE Accounts → Security & Links and make sure your Discord account is linked. Then sign out and sign back into the app so it receives fresh server permissions.",
    },
  ],
  vault: [
    {
      q: "I forgot my 6-digit Vault PIN. Can I reset it without losing my passwords?",
      a: "Yes. On the Vault Lock screen, tap Forgot PIN to reset using your Security Questions or a 15-minute single-use PIN Reset Email sent to your SSE Account email.",
    },
    {
      q: "Android Autofill isn't suggesting my saved logins.",
      a: "Open Android Settings → Passwords & Autofill → set SSE Vault as your Autofill Service, then unlock the SSE Vault Android app once so offline autofill entries sync.",
    },
  ],
  rolelogic: [
    {
      q: "My Conditional RoleLogic or Autorole isn't assigning a role.",
      a: "Open your server's Role Orbit overview and check the red Hierarchy Ceiling bar. Move SSE RoleLogic's highest role above every role it needs to assign, and verify Manage Roles permission is enabled.",
    },
    {
      q: "Buttons or dropdowns on a Reaction Role panel stopped responding.",
      a: "Confirm the bot is online, has View Channel + Send Messages + Embed Links in that channel, and click Reconcile / Refresh Panel from the Reaction Panels tab.",
    },
  ],
  tournament: [
    {
      q: "How do I register a squad or check my bracket?",
      a: "Sign into SSE Tournament with your SSE Account, pick your Discord server, and open the active tournament's Registration or Brackets tab.",
    },
    {
      q: "Match proof submission or weekly matchmaking isn't posting in Discord.",
      a: "Verify the tournament's announcement and match forum channels are configured under Server Settings and that the Tournament bot has Send Messages & Create Public/Private Threads permissions.",
    },
  ],
  nexus: [
    {
      q: "My server bot activation key isn't working.",
      a: "Confirm your Discord server ID matches the activation request in SSE Nexus and that the bot is invited to the server before activating.",
    },
  ],
  general: [
    {
      q: "How fast does SSE Support respond?",
      a: "Most bug reports and support tickets are reviewed within 24 hours. High/Critical outages and security issues are prioritized first.",
    },
  ],
};

export function slugifyApp(raw: string): string {
  const cleaned = (raw || "")
    .trim()
    .toLowerCase()
    .replace(/^sse[\s_-]+/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "general";
}

function matchFaqBucket(slug: string, name: string): Array<{ q: string; a: string }> {
  const hay = `${slug} ${name}`.toLowerCase();
  if (hay.includes("vault")) return BUILTIN_FAQS.vault;
  if (hay.includes("rolelogic") || hay.includes("role")) return BUILTIN_FAQS.rolelogic;
  if (hay.includes("tournament") || hay.includes("arena")) return BUILTIN_FAQS.tournament;
  if (hay.includes("nexus") || hay.includes("hub")) return BUILTIN_FAQS.nexus;
  if (hay.includes("account") || hay.includes("sso")) return BUILTIN_FAQS.accounts;
  return BUILTIN_FAQS.general;
}

declare global {
  // eslint-disable-next-line no-var
  var _sseSupportAppsCache:
    | { apps: SupportAppInfo[]; expiresAt: number }
    | undefined;
}

export async function getSupportAppsCatalog(
  forceRefresh = false
): Promise<SupportAppInfo[]> {
  const cached = globalThis._sseSupportAppsCache;
  if (!forceRefresh && cached && Date.now() < cached.expiresAt) {
    return cached.apps;
  }

  const accountsUrl = getAccountsBaseUrl();
  const baseApps: SupportAppInfo[] = [
    {
      slug: "accounts",
      name: "SSE Accounts",
      href: accountsUrl,
      badge: "Identity & SSO",
      accent: "#22c55e",
      icon: null,
      description:
        "Central login, Passkeys, 2FA, profile badges, OAuth apps, and Email API.",
      source: "live",
      faqs: BUILTIN_FAQS.accounts,
    },
  ];

  const seenSlugs = new Set<string>(["accounts"]);

  try {
    const res = await fetch(`${accountsUrl}/api/apps`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        apps?: Array<{
          clientId?: string;
          name?: string;
          href?: string;
          description?: string;
          badge?: string;
          accent?: string;
          icon?: string | null;
        }>;
      };
      if (Array.isArray(json.apps)) {
        for (const item of json.apps) {
          const name = String(item.name || "").trim();
          if (!name) continue;
          const slug = slugifyApp(name);
          if (slug === "support" || seenSlugs.has(slug)) continue;
          seenSlugs.add(slug);
          baseApps.push({
            slug,
            name,
            href: typeof item.href === "string" ? item.href : null,
            badge: String(item.badge || "SSE App"),
            accent: String(item.accent || "#6366f1"),
            icon: typeof item.icon === "string" ? item.icon : null,
            description: String(
              item.description ||
                `Official ${name} web portal & Discord integration.`
            ),
            source: "live",
            faqs: matchFaqBucket(slug, name),
          });
        }
      }
    }
  } catch {
    /* fall back gracefully */
  }

  // Ensure core ecosystem entries always exist even if SSE Accounts is unreachable at build time
  const fallbackCore: SupportAppInfo[] = [
    {
      slug: "vault",
      name: "SSE Vault",
      href: "https://sse-vault-amber.vercel.app",
      badge: "Passwords & TOTP",
      accent: "#f59e0b",
      icon: null,
      description:
        "Encrypted password manager, 6-digit PIN lock, TOTP authenticator, and Android APK.",
      source: "builtin",
      faqs: BUILTIN_FAQS.vault,
    },
    {
      slug: "rolelogic",
      name: "SSE RoleLogic",
      href: "https://sse-rolelogic.vercel.app",
      badge: "Discord Roles",
      accent: "#8b5cf6",
      icon: null,
      description:
        "Conditional RoleLogic (AND/OR), Human Autorole, and Reaction Role panels.",
      source: "builtin",
      faqs: BUILTIN_FAQS.rolelogic,
    },
    {
      slug: "tournament",
      name: "SSE Tournament",
      href: "https://sse-tournament.vercel.app",
      badge: "Tournaments",
      accent: "#f97316",
      icon: null,
      description:
        "Mech Arena, Free Fire & Minecraft brackets, matchmaking, and match verification.",
      source: "builtin",
      faqs: BUILTIN_FAQS.tournament,
    },
    {
      slug: "nexus",
      name: "SSE Nexus",
      href: null,
      badge: "Bot Hub",
      accent: "#10b981",
      icon: null,
      description: "Discord bot activation keys, server bindings, and uptime hub.",
      source: "builtin",
      faqs: BUILTIN_FAQS.nexus,
    },
    {
      slug: "general",
      name: "General / Other Bot",
      href: null,
      badge: "SSE World",
      accent: "#06b6d4",
      icon: null,
      description:
        "General SSE World questions, Discord server help, or other SSE bots.",
      source: "builtin",
      faqs: BUILTIN_FAQS.general,
    },
  ];

  for (const fb of fallbackCore) {
    if (!seenSlugs.has(fb.slug)) {
      seenSlugs.add(fb.slug);
      baseApps.push(fb);
    }
  }

  globalThis._sseSupportAppsCache = {
    apps: baseApps,
    expiresAt: Date.now() + 30_000,
  };
  return baseApps;
}

export async function resolveSupportApp(
  rawSlug: string | null | undefined
): Promise<SupportAppInfo | null> {
  const target = slugifyApp(rawSlug || "");
  const apps = await getSupportAppsCatalog(false);
  return (
    apps.find(
      (a) =>
        a.slug === target ||
        a.name.toLowerCase() === (rawSlug || "").trim().toLowerCase() ||
        a.slug.includes(target) ||
        target.includes(a.slug)
    ) || null
  );
}
