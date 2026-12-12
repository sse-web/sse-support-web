# Changelog

All notable changes to **SSE Support Web** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-12

### Added
- **Complete UI Overhaul (`globals.css`, `TopNavbar.tsx`, `AuthProvider.tsx`, `AppLauncher.tsx`, `UserAvatarMenu.tsx`):**
  - Rebuilt the entire design system in a clean Linear/Vercel-inspired dark & light aesthetic with dot-grid surfaces, emerald accents, a 3-column portal **SSE App Launcher**, and a circular **User Avatar Dropdown**.
- **Global `Ctrl+K` / `⌘K` Command Palette (`CommandPalette.tsx`, `GET /api/search`):**
  - Instant unified search across Knowledge Base guides, public bugs/features, SSE app hubs, and user tickets alongside 1-click quick actions.
- **Knowledge Base & Help Guides (`/kb`, `/kb/[slug]`, `/api/kb`, `/api/kb/[slug]`, `kb-store.ts`):**
  - Added a MongoDB-backed Help Center pre-seeded with 8 SSE ecosystem troubleshooting guides, view counters, "Was this helpful?" feedback voting, and Staff publishing/deletion.
- **Live Ecosystem Status & Incidents Portal (`/status`, `/api/status`, `incidents-store.ts`):**
  - Added a real-time service health banner on the home page, a full `/status` service matrix, active incident timelines, and resolved incident history.
- **Smart Deflection in Ticket Composer (`/report`):**
  - Automatically surfaces matching Help Guides and existing public bugs as users type their summary, plus tag chips and toggleable device diagnostics.
- **Roadmap Board View & Sorting (`/bugs`, `/api/bugs`):**
  - Added List vs. 3-column Roadmap view (`Open & Queued`, `In Progress / Investigating`, `Resolved & Shipped`) and sorting by `Most Upvoted`, `Recently Updated`, or `Most Discussed`.
- **Upgraded Ticket Workspace (`/tickets/[code]`, `/api/tickets/[code]`):**
  - Added automatic timeline activity events when status/severity/assignment changes, 1-click **Staff Canned Reply Macros** (`/api/staff/macros`), and post-resolution **5-Star CSAT Ratings** for reporters.
- **5-Tab Staff Command Desk (`/staff`):**
  - Added KPI analytics (Open, High/Critical, Waiting User, Resolved, Avg CSAT), Status & Incidents Manager, Knowledge Base CMS, Canned Macros Manager, and Deep-Link Integration Kit.

### Fixed
- **Strict OAuth 2.1 Token Exchange & Duplicate-Code Deduplication (`src/app/api/auth/callback/sse/route.ts`, `src/lib/auth.ts`):**
  - Fixed sending both Basic Auth and form `client_id` simultaneously (now uses strict RFC 6749 `client_secret_basic` with `client_secret_post` fallback) and added duplicate callback deduplication + existing-session fallback.
- **Non-Blocking Notifications & Background DB Indexing (`src/lib/mongodb.ts`, `/api/tickets`):**
  - Moved Discord webhook alerts and SSE Email API calls into Next.js `after()` and backgrounded index creation for faster responses.

## [1.0.0] - 2026-12-10
- Initial SSE Support release with bug reporting, Discord guild context, and staff queue.
