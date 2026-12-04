import { getAccountsBaseUrl, getAppBaseUrl } from "./auth";
import type { SupportTicketDTO } from "./types";

function getEmailApiUrl(): string {
  const custom = (process.env.SSE_EMAIL_API_URL || "").trim().replace(/\/+$/, "");
  return custom || `${getAccountsBaseUrl()}/api/email`;
}

export function isSseEmailConfigured(): boolean {
  return Boolean(
    (process.env.SSE_EMAIL_CLIENT_ID || "").trim() &&
      (process.env.SSE_EMAIL_CLIENT_SECRET || "").trim()
  );
}

export async function sendSupportEmail(params: {
  to: string;
  subject: string;
  tag: string;
  heading: string;
  message: string;
  actionLabel?: string;
  actionUrl?: string;
  accentColor?: string;
}): Promise<void> {
  const clientId = (process.env.SSE_EMAIL_CLIENT_ID || "").trim();
  const clientSecret = (process.env.SSE_EMAIL_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) return;

  const recipient = (params.to || "").trim();
  if (!recipient || !recipient.includes("@") || recipient.endsWith(".local")) {
    return;
  }

  try {
    await fetch(getEmailApiUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-client-id": clientId,
        "x-client-secret": clientSecret,
      },
      body: JSON.stringify({
        to: recipient,
        subject: params.subject,
        tag: params.tag,
        template: {
          heading: params.heading,
          message: params.message,
          actionLabel: params.actionLabel,
          actionUrl: params.actionUrl,
          accentColor: params.accentColor || "#6366f1",
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    /* non-fatal notification */
  }
}

export async function sendDiscordTicketAlert(ticket: SupportTicketDTO): Promise<void> {
  const webhook = (process.env.DISCORD_SUPPORT_WEBHOOK_URL || "").trim();
  if (!webhook || !/^https:\/\/(discord\.com|discordapp\.com)\/api\/webhooks\//i.test(webhook)) {
    return;
  }

  const colorMap: Record<string, number> = {
    critical: 0xf43f5e,
    high: 0xf97316,
    medium: 0x6366f1,
    low: 0x10b981,
  };

  const ticketUrl = `${getAppBaseUrl()}/tickets/${encodeURIComponent(ticket.ticketCode)}`;

  const fields = [
    { name: "Ticket", value: `\`${ticket.ticketCode}\``, inline: true },
    { name: "Product / App", value: ticket.appName, inline: true },
    { name: "Type & Severity", value: `${ticket.type.toUpperCase()} · ${ticket.severity.toUpperCase()}`, inline: true },
    {
      name: "Reporter",
      value: ticket.reporter.discordId
        ? `${ticket.reporter.name} (<@${ticket.reporter.discordId}>)`
        : ticket.reporter.name,
      inline: true,
    },
  ];

  if (ticket.context.serverId || ticket.context.serverName) {
    fields.push({
      name: "Discord Server",
      value: ticket.context.serverName
        ? `${ticket.context.serverName} (\`${ticket.context.serverId || "—"}\`)`
        : `\`${ticket.context.serverId}\``,
      inline: true,
    });
  }

  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        embeds: [
          {
            title: `[${ticket.ticketCode}] ${ticket.title.slice(0, 200)}`,
            url: ticketUrl,
            description: ticket.description.slice(0, 800),
            color: colorMap[ticket.severity] || 0x6366f1,
            fields,
            footer: { text: "SSE Support Portal" },
            timestamp: new Date().toISOString(),
          },
        ],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    });
  } catch {
    /* non-fatal webhook alert */
  }
}
