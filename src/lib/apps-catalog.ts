import { getAccountsBaseUrl } from "./auth";
import type { SupportAppInfo } from "./types";

const BUILTIN_FAQS: Record<string, Array<{ q: string; a: string }>> = {
  accounts: [
    {
      q: "I lost access to my 2FA authenticator app. How do I recover my SSE Account?",
      a: "Sign in with one of your saved 10-character backup codes or choose Email OTP verification on the 2FA screen. If you lost both, open a Security ticket with your registered email and linked Discord ID.",
    },
    {
      q: "Why aren't my Discord servers showing up in SSE apps?",
      a: "Open SSE Accounts → Security & Links and confirm your Discord account is connected. Then sign out and sign back into the app to receive fresh server scopes.",
    },
  ],
  vault: [
    {
      q: "I forgot my 6-digit Vault PIN. Can I reset it without losing my passwords?",
      a: "Yes. On the Vault Lock screen, tap Forgot PIN to reset using your Security Questions or a 15-minute single-use PIN Reset Email sent to your SSE Account email.",
    },
    {
      q: "Android Autofill isn't suggesting my saved logins.",
      a: "Open Android Settings → Passwords & Autofill → choose SSE Vault as your Autofill Service, then unlock the SSE Vault app once to sync offline entries.",
    },
  ],
  gitbox: [
    {
      q: "Why does GitBox say I only have read-only access on my repository?",
      a: "Install or update the SSE GitBox GitHub App on that repository from Settings → GitHub App, then refresh your repository view to enable branch commits and ZIP uploads.",
    },
    {
      q: "How does Smart Diff skip unchanged files during ZIP upload?",
      a: "GitBox computes local Git blob SHA-1 hashes (including LF-normalized fallback) before uploading and automatically reuses matching blobs already on GitHub.",
    },
  ],
  kanban: [
    {
      q: "My GitHub issues or PRs aren't syncing with my Kanban board.",
      a: "Open Board Options → GitHub Integration, ensure the repository is linked with Two-Way Sync enabled, and click Sync Now to pull the latest issues and pull requests.",
    },
    {
      q: "How do I invite collaborators to a private board?",
      a: "Click the ⋮ menu on the board header → Invite & Manage People, then add them by their SSE username, GitHub username, or email address.",
    },
  ],
  rolelogic: [
    {
      q: "My Conditional RoleLogic or Autorole isn't assigning a role.",
      a: "Open your server's Role Orbit overview and check the Hierarchy Ceiling bar. Move SSE RoleLogic's highest role above every role it manages and enable Manage Roles.",
    },
    {
      q: "Buttons or dropdowns on a Reaction Role panel stopped responding.",
      a: "Confirm the bot is online with View Channel, Send Messages, and Embed Links permissions, then click Reconcile Panel from the Reaction Panels tab.",
    },
  ],
  tournament: [
    {
      q: "How do I register a squad or check my bracket?",
      a: "Sign into SSE Tournament with your SSE Account, select your Discord server, and open the active tournament's Registration or Brackets tab.",
    },
    {
      q: "Weekly matchmaking threads aren't posting in Discord.",
      a: "Verify the tournament's announcement and match forum channels under Server Settings and check that the bot has Create Public/Private Threads permissions.",
    },
  ],
  icons: [
    {
      q: "How do I download an icon in React JSX, PNG, or optimized SVG?",
      a: "Click any icon card in SSE Icons to open the export drawer, pick your color/size, and download or copy raw SVG, React TSX, or high-DPI PNG.",
    },
  ],
  nexus: [
    {
      q: "My server bot activation key isn't working.",
      a: "Verify your Discord server ID matches the activation request in SSE Nexus and that the target bot is already invited to your Discord server.",
    },
  ],
  general: [
    {
      q: "How fast does SSE Support respond?",
      a: "Most bug reports and support tickets are triaged within 24 hours. High and Critical outages or security disclosures are prioritized first.",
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

function sanitizeInlineSvg(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("<svg") || !trimmed.endsWith("</svg>")) return null;
  if (/<script|on\w+\s*=|javascript:/i.test(trimmed)) return null;
  return trimmed.slice(0, 12_000);
}

function extractDomain(href: string | null): string | null {
  if (!href) return null;
  try {
    return new URL(href).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function matchFaqBucket(slug: string, name: string): Array<{ q: string; a: string }> {
  const hay = `${slug} ${name}`.toLowerCase();
  if (hay.includes("vault")) return BUILTIN_FAQS.vault;
  if (hay.includes("gitbox")) return BUILTIN_FAQS.gitbox;
  if (hay.includes("kanban")) return BUILTIN_FAQS.kanban;
  if (hay.includes("rolelogic") || hay.includes("role")) return BUILTIN_FAQS.rolelogic;
  if (hay.includes("tournament") || hay.includes("arena")) return BUILTIN_FAQS.tournament;
  if (hay.includes("icon")) return BUILTIN_FAQS.icons;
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
      domain: extractDomain(accountsUrl),
      badge: "Identity & SSO",
      accent: "#10b981",
      icon: null,
      iconSvg: null,
      description:
        "Central login, Passkeys, 2FA, profile badges, OAuth apps, and Email API.",
      source: "live",
      faqs: BUILTIN_FAQS.accounts,
    },
    {
      slug: "gitbox",
      name: "SSE GitBox",
      href: "https://sse-gitbox.vercel.app",
      domain: "sse-gitbox.vercel.app",
      badge: "GitHub Manager",
      accent: "#3b82f6",
      icon: null,
      iconSvg: null,
      description:
        "Mobile-first GitHub file manager, Smart Diff ZIP uploads, AI commits, PRs, and Releases.",
      source: "builtin",
      faqs: BUILTIN_FAQS.gitbox,
    },
    {
      slug: "kanban",
      name: "SSE Kanban",
      href: "https://sse-kanban.vercel.app",
      domain: "sse-kanban.vercel.app",
      badge: "Project Boards",
      accent: "#00a76f",
      icon: null,
      iconSvg: null,
      description:
        "Real-time collaborative Kanban workspaces with two-way GitHub issue & PR sync.",
      source: "builtin",
      faqs: BUILTIN_FAQS.kanban,
    },
    {
      slug: "vault",
      name: "SSE Vault",
      href: "https://sse-vault-app.vercel.app",
      domain: "sse-vault-app.vercel.app",
      badge: "Security & TOTP",
      accent: "#f59e0b",
      icon: null,
      iconSvg: null,
      description:
        "Encrypted password manager, TOTP authenticator, PIN lock, and Android Autofill.",
      source: "builtin",
      faqs: BUILTIN_FAQS.vault,
    },
    {
      slug: "rolelogic",
      name: "SSE RoleLogic",
      href: "https://sse-rolelogic.vercel.app",
      domain: "sse-rolelogic.vercel.app",
      badge: "Discord Automation",
      accent: "#8b5cf6",
      icon: null,
      iconSvg: null,
      description:
        "Automated Discord role rules, Reaction Panels, Role Orbit hierarchy, and triggers.",
      source: "builtin",
      faqs: BUILTIN_FAQS.rolelogic,
    },
    {
      slug: "tournament",
      name: "SSE Tournament",
      href: "https://sse-tournament.vercel.app",
      domain: "sse-tournament.vercel.app",
      badge: "Esports & Brackets",
      accent: "#f43f5e",
      icon: null,
      iconSvg: null,
      description:
        "SP-bracketed Mech Arena & Free Fire tournaments, matchmaking threads, and leaderboards.",
      source: "builtin",
      faqs: BUILTIN_FAQS.tournament,
    },
    {
      slug: "icons",
      name: "SSE Icons",
      href: "https://sse-icons.vercel.app",
      domain: "sse-icons.vercel.app",
      badge: "SVG Library",
      accent: "#06b6d4",
      icon: null,
      iconSvg: null,
      description:
        "Curated SVG icon library with SVGO optimization, versioning, and multi-format downloads.",
      source: "builtin",
      faqs: BUILTIN_FAQS.icons,
    },
    {
      slug: "nexus",
      name: "SSE Nexus",
      href: "https://sse-nexus.vercel.app",
      domain: "sse-nexus.vercel.app",
      badge: "Bot Hub",
      accent: "#6366f1",
      icon: null,
      iconSvg: null,
      description:
        "Central Discord bot hub, server activations, J2C voice channels, polls, and utilities.",
      source: "builtin",
      faqs: BUILTIN_FAQS.nexus,
    },
  ];

  const bySlug = new Map<string, SupportAppInfo>(
    baseApps.map((a) => [a.slug, a])
  );

  try {
    const res = await fetch(`${accountsUrl}/api/apps`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        apps?: Array<{
          slug?: string;
          name?: string;
          href?: string;
          domain?: string;
          badge?: string;
          accent?: string;
          icon?: string | null;
          iconSvg?: string | null;
          description?: string;
        }>;
      };
      for (const raw of json.apps || []) {
        const name = String(raw.name || "").trim();
        if (!name) continue;
        const slug = slugifyApp(raw.slug || name);
        const existing = bySlug.get(slug);
        const href =
          typeof raw.href === "string" && /^https?:\/\//i.test(raw.href)
            ? raw.href.replace(/\/+$/, "")
            : existing?.href || null;

        bySlug.set(slug, {
          slug,
          name,
          href,
          domain: raw.domain || extractDomain(href),
          badge: String(raw.badge || existing?.badge || "SSE App").trim(),
          accent:
            typeof raw.accent === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.accent)
              ? raw.accent
              : existing?.accent || "#10b981",
          icon:
            typeof raw.icon === "string" && /^https?:\/\//i.test(raw.icon)
              ? raw.icon
              : existing?.icon || null,
          iconSvg: sanitizeInlineSvg(raw.iconSvg) || existing?.iconSvg || null,
          description:
            typeof raw.description === "string" && raw.description.trim()
              ? raw.description.trim()
              : existing?.description || `Official SSE portal (${name}).`,
          source: "live",
          faqs: existing?.faqs || matchFaqBucket(slug, name),
        });
      }
    }
  } catch {
    /* keep built-in catalog when SSE Accounts is unreachable */
  }

  bySlug.set("general", {
    slug: "general",
    name: "SSE World General",
    href: null,
    domain: null,
    badge: "Ecosystem",
    accent: "#64748b",
    icon: null,
    iconSvg: null,
    description:
      "General questions, Discord community support, account billing, or cross-app inquiries.",
    source: "builtin",
    faqs: BUILTIN_FAQS.general,
  });

  const apps = Array.from(bySlug.values());
  globalThis._sseSupportAppsCache = {
    apps,
    expiresAt: Date.now() + 90_000,
  };
  return apps;
}

export async function resolveSupportApp(
  rawSlug: string
): Promise<SupportAppInfo | null> {
  const apps = await getSupportAppsCatalog(false);
  const norm = slugifyApp(rawSlug);
  return (
    apps.find((a) => a.slug === norm) ||
    apps.find((a) => a.slug.includes(norm) || norm.includes(a.slug)) ||
    null
  );
}
