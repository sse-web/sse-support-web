export interface SeedKbArticle {
  slug: string;
  title: string;
  summary: string;
  content: string;
  appSlug: string;
  category: string;
  tags: string[];
  featured: boolean;
}

export interface SeedMacro {
  slug: string;
  title: string;
  category: string;
  body: string;
}

export const SEED_KB_ARTICLES: SeedKbArticle[] = [
  {
    slug: "recover-sse-account-2fa",
    title: "Recover Your SSE Account When 2FA Is Lost",
    summary:
      "Use backup codes, Email OTP fallback, or staff identity verification to regain access to your SSE Account.",
    appSlug: "accounts",
    category: "Account & Security",
    tags: ["2fa", "backup-codes", "recovery", "login"],
    featured: true,
    content: `## Option 1: Use a Saved Backup Code
1. Enter your email and password on the SSE Accounts sign-in screen.
2. When prompted for your 6-digit authenticator code, click **Use a Backup Code**.
3. Enter one of the 10-character recovery codes you saved during 2FA setup.

## Option 2: Switch to Email OTP Verification
If Email OTP is enabled on your account, tap **Send Code via Email** on the 2FA challenge screen and enter the 6-digit code sent to your verified inbox.

## Option 3: Request Staff Recovery
If you lost both your authenticator device and backup codes:
- Open a **Security** ticket via **Report → Security**.
- Include your registered email address, SSE username, and linked Discord ID.
- Our team verifies account ownership before resetting your 2FA factor.`,
  },
  {
    slug: "fix-discord-servers-not-showing",
    title: "Fix Missing Discord Servers Across SSE Apps",
    summary:
      "Refresh your Discord link and OAuth scopes when servers do not appear in RoleLogic, Tournament, or Support.",
    appSlug: "accounts",
    category: "Discord Integration",
    tags: ["discord", "guilds", "oauth", "permissions"],
    featured: true,
    content: `## Step 1: Verify Your Discord Link
1. Visit **SSE Accounts → Security & Linked Accounts**.
2. Confirm your Discord account shows as **Connected**. If not, click **Link Discord**.

## Step 2: Refresh Your App Session
OAuth tokens cache your server list briefly. Sign out of the SSE app (e.g. RoleLogic or Tournament) and sign back in using **Continue with SSE Accounts** so the app receives a fresh \`sse:servers\` token.

## Step 3: Check Server Permissions
Only servers where you have **Administrator** or **Manage Server** permissions appear in bot management dashboards.`,
  },
  {
    slug: "reset-vault-6-digit-pin",
    title: "Reset a Forgotten SSE Vault 6-Digit PIN Safely",
    summary:
      "Regain access to SSE Vault using your Security Questions or a single-use PIN Reset Email without losing entries.",
    appSlug: "vault",
    category: "Troubleshooting",
    tags: ["pin", "vault", "recovery", "security-questions"],
    featured: true,
    content: `## Reset via Security Questions
1. On the **Vault Lock** screen, tap **Forgot PIN?**.
2. Choose **Verify with Security Questions** and answer your configured questions.
3. Choose a new 6-digit PIN immediately.

## Reset via 15-Minute Email Link
1. Tap **Forgot PIN? → Send PIN Reset Email**.
2. Check your SSE Account email inbox for a single-use reset link valid for 15 minutes.
3. Open the link on the same browser or device and set your new PIN.

> Your encrypted passwords, TOTP authenticators, and recovery codes stay intact during a PIN reset.`,
  },
  {
    slug: "gitbox-github-app-permissions",
    title: "Connect & Grant Write Access in SSE GitBox",
    summary:
      "Enable atomic commits, Smart Diff ZIP uploads, Pull Requests, and Releases by linking the SSE GitBox GitHub App.",
    appSlug: "gitbox",
    category: "Getting Started",
    tags: ["github-app", "permissions", "zip-upload", "commits"],
    featured: true,
    content: `## Why Is a Repository Showing Read-Only?
Public repositories can be browsed immediately, but pushing commits, uploading ZIP archives, opening PRs, or publishing Releases requires the **SSE GitBox GitHub App** to be installed on that repository.

## How to Enable Push Access
1. Sign in with **SSE Accounts** in SSE GitBox.
2. Click **Connect GitHub App** in the top bar or repository banner.
3. Choose **All Repositories** or select the specific repositories you want to manage.
4. Return to GitBox — your installation is saved automatically in MongoDB so future logins restore it seamlessly.`,
  },
  {
    slug: "kanban-two-way-github-sync",
    title: "Set Up Two-Way GitHub Issue & PR Sync in SSE Kanban",
    summary:
      "Map Open, Done, and Pull Request columns to any GitHub repository for automatic real-time syncing.",
    appSlug: "kanban",
    category: "Integrations",
    tags: ["github", "sync", "issues", "pull-requests"],
    featured: false,
    content: `## Connecting a Repository
1. Open your Kanban board or topic and click **⋮ → Connect GitHub Repo**.
2. Pick a repository from your connected GitHub App installations (or paste a repo URL).
3. Map your **Open Issues**, **Done / Closed**, and optional **Pull Requests** columns.

## How Two-Way Sync Works
- Moving a GitHub-linked card into your **Done** column automatically closes the issue on GitHub.
- Moving a closed issue card back out reopens it.
- Checking subtasks updates GitHub task-list checkboxes (\`- [x]\`) cleanly.`,
  },
  {
    slug: "rolelogic-role-hierarchy-fix",
    title: "Fix Discord Role Hierarchy Issues in SSE RoleLogic",
    summary:
      "Resolve 'Missing Permissions' errors by placing the SSE RoleLogic bot role above target roles.",
    appSlug: "rolelogic",
    category: "Troubleshooting",
    tags: ["hierarchy", "permissions", "autorole", "discord-bot"],
    featured: false,
    content: `## Understanding Discord's Role Ceiling
Discord strictly prevents any bot from assigning or removing a role positioned **above or equal to** the bot's own highest role.

## Quick Fix
1. Open **Discord Server Settings → Roles**.
2. Drag the **SSE RoleLogic** role above every role you want it to assign or manage.
3. Confirm **Manage Roles** is toggled on for the bot role.
4. Return to SSE RoleLogic and check the **Role Orbit** view — green roles are manageable.`,
  },
  {
    slug: "tournament-weekly-matchmaking",
    title: "Configure Weekly Matchmaking & Proof Threads in SSE Tournament",
    summary:
      "Checklist for setting up forum matchmaking channels, tags, and automated round scheduling.",
    appSlug: "tournament",
    category: "Guides",
    tags: ["tournament", "matchmaking", "forum", "discord"],
    featured: false,
    content: `## Required Bot Permissions
Ensure the SSE Tournament bot has these permissions in both your Announcement channel and Match Forum channel:
- **View Channel & Send Messages**
- **Send Messages in Threads & Create Public Threads**
- **Manage Threads** (for locking completed rounds and applying status tags)

## Forum Tags Setup
Verify your Match Forum includes **Pending**, **Submitted**, and **Results Declared** tags so automated round updates tag threads accurately.`,
  },
  {
    slug: "writing-great-bug-report",
    title: "How to Write a Bug Report That Gets Fixed Fast",
    summary:
      "What details help SSE engineers reproduce and ship fixes on the first pass.",
    appSlug: "general",
    category: "Support Tips",
    tags: ["bug-report", "screenshots", "reproduction"],
    featured: false,
    content: `## Include These 4 Details
1. **Exact App & Page URL:** Select the affected SSE app and include the page path where the issue occurred.
2. **Clear Reproduction Steps:** 3–5 numbered steps from start to finish.
3. **Expected vs. Actual Behaviour:** Explain what should have happened versus what you observed.
4. **Screenshots or Console Logs:** Paste direct screenshot links (Discord CDN, Imgur, GitHub) or copy exact error codes.

> Tip: Before creating a new bug report, check the **Bug Tracker** to see if someone already reported it—upvoting (**Affects Me +1**) boosts its priority!`,
  },
];

export const SEED_STAFF_MACROS: SeedMacro[] = [
  {
    slug: "need-more-info",
    title: "Request Reproduction Details",
    category: "Triage",
    body: "Thanks for reporting this! To help us reproduce and fix it quickly, could you share:\n1. The exact steps right before the error happened\n2. Any screenshot or exact error text shown on screen\n3. Whether it happens on mobile, desktop, or both?",
  },
  {
    slug: "fixed-deployed",
    title: "Fix Deployed — Please Verify",
    category: "Resolution",
    body: "We've deployed a fix for this issue! Please do a quick refresh (or sign out and back in if it's an auth/scope issue) and let us know if everything works smoothly on your end.",
  },
  {
    slug: "discord-hierarchy",
    title: "Discord Role Hierarchy Reminder",
    category: "Discord Bots",
    body: "This happens when the bot's role is below the target role in Discord Server Settings → Roles. Please drag the SSE bot role above the roles it needs to manage, confirm Manage Roles is enabled, and try again.",
  },
  {
    slug: "duplicate-tracked",
    title: "Merged Into Existing Bug",
    category: "Triage",
    body: "Thanks for flagging this! We're already tracking this exact issue on the public Bug Tracker. I've noted your report and increased its priority—feel free to upvote the main issue to follow progress.",
  },
  {
    slug: "security-received",
    title: "Security Report Acknowledged",
    category: "Security",
    body: "Thank you for responsibly disclosing this security report. This ticket is strictly private to you and SSE Core Staff. We are reviewing the details now and will follow up as soon as we validate and patch it.",
  },
];
