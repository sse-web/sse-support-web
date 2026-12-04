# SSE Support (`sse-support-web`)

Unified Support Portal, Bug Tracker, and Deep-Link Help Center for the entire **SSE Ecosystem** (**SSE Accounts**, **SSE Vault**, **SSE Tournament**, **SSE RoleLogic**, **SSE Nexus**, and any future first-party SSE app).

## Key Features
- **Direct App & Server Deep Links:** Link straight to any product's dedicated support hub via `/p/[app]` (e.g. `/p/vault`, `/p/rolelogic`, `/p/tournament`, `/p/accounts`) or directly into a pre-filled Bug / Support form via `/report?app=rolelogic&type=bug&server=123456789`.
- **Auto-Discovered SSE Apps:** Dynamically pulls registered first-party apps from SSE Accounts (`/api/apps`) — no hardcoded app URLs in `.env`.
- **Structured Bug Reports & Support Tickets:** Sequential ticket IDs (`SSE-1001`), severity levels, steps to reproduce, expected vs actual behavior, screenshot URLs, Discord Server selector, and live conversation threads.
- **Public Known Issues / Bug Tracker (`/bugs`):** Users can check active bugs by app and tap **Affects Me (+1)** instead of filing duplicates.
- **Staff Support Desk & Link Generator (`/staff`):** Triage all tickets, post internal staff-only notes, update statuses/visibility, and copy ready-to-paste deep links for every website and Discord server.
- **Auto Route Finder (`/api/endpoints`) + Live SSE Accounts Scope Enforcement:** Automatically discovers all API routes on build/runtime and enforces live scopes configured in SSE Accounts Scope Studio.
- **Optional Branded Emails & Discord Webhook Alerts:** Integrates with SSE Accounts `POST /api/email` and optional Discord staff webhooks.
