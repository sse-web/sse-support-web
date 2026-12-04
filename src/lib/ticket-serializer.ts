import type { Document } from "mongodb";
import type {
  SupportMessageDTO,
  SupportTicketDTO,
  TicketSeverity,
  TicketStatus,
  TicketType,
} from "./types";

export function serializeTicket(
  doc: Document,
  opts?: { viewerUserId?: string | null; includeEmail?: boolean }
): SupportTicketDTO {
  const upvoters: string[] = Array.isArray(doc.upvoterIds)
    ? doc.upvoterIds.map(String)
    : [];
  const rep = (doc.reporter || {}) as Record<string, unknown>;
  const ctx = (doc.context || {}) as Record<string, unknown>;
  const assigned = doc.assignedTo as Record<string, unknown> | null | undefined;

  return {
    id: String(doc._id),
    ticketCode: String(doc.ticketCode || ""),
    type: (doc.type || "support") as TicketType,
    appSlug: String(doc.appSlug || "general"),
    appName: String(doc.appName || "SSE World"),
    title: String(doc.title || "Untitled"),
    description: String(doc.description || ""),
    stepsToReproduce:
      typeof doc.stepsToReproduce === "string" && doc.stepsToReproduce
        ? doc.stepsToReproduce
        : null,
    expectedBehavior:
      typeof doc.expectedBehavior === "string" && doc.expectedBehavior
        ? doc.expectedBehavior
        : null,
    actualBehavior:
      typeof doc.actualBehavior === "string" && doc.actualBehavior
        ? doc.actualBehavior
        : null,
    severity: (doc.severity || "medium") as TicketSeverity,
    status: (doc.status || "open") as TicketStatus,
    isPublic: Boolean(doc.isPublic),
    upvoteCount: upvoters.length,
    viewerUpvoted: opts?.viewerUserId
      ? upvoters.includes(opts.viewerUserId)
      : false,
    replyCount: Number(doc.replyCount || 0),
    context: {
      serverId: typeof ctx.serverId === "string" ? ctx.serverId : null,
      serverName: typeof ctx.serverName === "string" ? ctx.serverName : null,
      pageUrl: typeof ctx.pageUrl === "string" ? ctx.pageUrl : null,
      platform: typeof ctx.platform === "string" ? ctx.platform : null,
      browserInfo: typeof ctx.browserInfo === "string" ? ctx.browserInfo : null,
    },
    attachments: Array.isArray(doc.attachments)
      ? doc.attachments.map(String).filter(Boolean)
      : [],
    reporter: {
      userId: String(rep.userId || ""),
      name: String(rep.name || "SSE User"),
      username: typeof rep.username === "string" ? rep.username : null,
      ...(opts?.includeEmail && typeof rep.email === "string"
        ? { email: rep.email }
        : {}),
      image: typeof rep.image === "string" ? rep.image : null,
      discordId: typeof rep.discordId === "string" ? rep.discordId : null,
    },
    assignedTo:
      assigned && assigned.userId
        ? {
            userId: String(assigned.userId),
            name: String(assigned.name || "SSE Staff"),
          }
        : null,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt as string | Date).toISOString()
      : new Date().toISOString(),
    lastReplyAt: doc.lastReplyAt
      ? new Date(doc.lastReplyAt as string | Date).toISOString()
      : doc.createdAt
        ? new Date(doc.createdAt as string | Date).toISOString()
        : new Date().toISOString(),
  };
}

export function serializeMessage(doc: Document): SupportMessageDTO {
  const author = (doc.author || {}) as Record<string, unknown>;
  return {
    id: String(doc._id),
    ticketCode: String(doc.ticketCode || ""),
    body: String(doc.body || ""),
    attachments: Array.isArray(doc.attachments)
      ? doc.attachments.map(String).filter(Boolean)
      : [],
    internalNote: Boolean(doc.internalNote),
    author: {
      userId: String(author.userId || ""),
      name: String(author.name || "SSE User"),
      image: typeof author.image === "string" ? author.image : null,
      role: String(author.role || "member"),
      isStaff: Boolean(author.isStaff),
    },
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
  };
}
