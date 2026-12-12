import type { Document } from "mongodb";
import type {
  IncidentImpact,
  IncidentStatus,
  IncidentUpdateItem,
  KbArticleDTO,
  StaffMacroDTO,
  SupportIncidentDTO,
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
    tags: Array.isArray(doc.tags)
      ? doc.tags.map(String).filter(Boolean).slice(0, 8)
      : [],
    upvoteCount: upvoters.length,
    viewerUpvoted: opts?.viewerUserId
      ? upvoters.includes(opts.viewerUserId)
      : false,
    replyCount: Number(doc.replyCount || 0),
    rating:
      typeof doc.rating === "number" && doc.rating >= 1 && doc.rating <= 5
        ? doc.rating
        : null,
    ratingComment:
      typeof doc.ratingComment === "string" && doc.ratingComment.trim()
        ? doc.ratingComment.trim()
        : null,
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
  const rawKind = String(doc.kind || "");
  const kind: SupportMessageDTO["kind"] =
    rawKind === "event"
      ? "event"
      : doc.internalNote || rawKind === "note"
        ? "note"
        : "reply";

  return {
    id: String(doc._id),
    ticketCode: String(doc.ticketCode || ""),
    kind,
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

export function serializeKbArticle(doc: Document): KbArticleDTO {
  return {
    id: String(doc._id || doc.slug),
    slug: String(doc.slug || ""),
    title: String(doc.title || "Untitled Guide"),
    summary: String(doc.summary || ""),
    content: String(doc.content || ""),
    appSlug: String(doc.appSlug || "general"),
    category: String(doc.category || "Guides"),
    tags: Array.isArray(doc.tags) ? doc.tags.map(String).filter(Boolean) : [],
    helpfulYes: Number(doc.helpfulYes || 0),
    helpfulNo: Number(doc.helpfulNo || 0),
    views: Number(doc.views || 0),
    featured: Boolean(doc.featured),
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt as string | Date).toISOString()
      : new Date().toISOString(),
  };
}

export function serializeIncident(doc: Document): SupportIncidentDTO {
  const rawUpdates = Array.isArray(doc.updates)
    ? (doc.updates as Array<Record<string, unknown>>)
    : [];
  const updates: IncidentUpdateItem[] = rawUpdates.map((u) => ({
    status: (u.status || "investigating") as IncidentStatus,
    message: String(u.message || ""),
    authorName: String(u.authorName || "SSE Staff"),
    createdAt: u.createdAt
      ? new Date(u.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
  }));

  return {
    id: String(doc._id),
    title: String(doc.title || "Service Incident"),
    appSlug: String(doc.appSlug || "general"),
    appName: String(doc.appName || "SSE Ecosystem"),
    impact: (doc.impact || "degraded") as Exclude<IncidentImpact, "operational">,
    status: (doc.status || "investigating") as IncidentStatus,
    summary: String(doc.summary || ""),
    updates,
    createdBy: String(doc.createdBy || "SSE Staff"),
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
    updatedAt: doc.updatedAt
      ? new Date(doc.updatedAt as string | Date).toISOString()
      : new Date().toISOString(),
    resolvedAt: doc.resolvedAt
      ? new Date(doc.resolvedAt as string | Date).toISOString()
      : null,
  };
}

export function serializeMacro(doc: Document): StaffMacroDTO {
  return {
    id: String(doc._id || doc.slug),
    slug: String(doc.slug || ""),
    title: String(doc.title || "Quick Reply"),
    category: String(doc.category || "General"),
    body: String(doc.body || ""),
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
  };
}
