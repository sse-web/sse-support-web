export type TicketType = "bug" | "support" | "feature" | "security";
export type TicketSeverity = "low" | "medium" | "high" | "critical";
export type TicketStatus =
  | "open"
  | "investigating"
  | "waiting_user"
  | "resolved"
  | "closed";

export type IncidentImpact = "operational" | "degraded" | "outage" | "maintenance";
export type IncidentStatus =
  | "investigating"
  | "identified"
  | "monitoring"
  | "resolved";

export interface SupportUser {
  sub: string;
  name: string;
  username: string | null;
  email: string;
  image: string | null;
  discordId: string | null;
  sseRole: string;
  sseRoles: string[];
  ssePermissions: string[];
  isStaff: boolean;
}

export interface SupportAppInfo {
  slug: string;
  name: string;
  href: string | null;
  domain: string | null;
  badge: string;
  accent: string;
  icon: string | null;
  iconSvg: string | null;
  description: string;
  source: "live" | "builtin";
  faqs: Array<{ q: string; a: string }>;
}

export interface TicketContextMeta {
  serverId: string | null;
  serverName: string | null;
  pageUrl: string | null;
  platform: string | null;
  browserInfo: string | null;
}

export interface SupportTicketDTO {
  id: string;
  ticketCode: string;
  type: TicketType;
  appSlug: string;
  appName: string;
  title: string;
  description: string;
  stepsToReproduce: string | null;
  expectedBehavior: string | null;
  actualBehavior: string | null;
  severity: TicketSeverity;
  status: TicketStatus;
  isPublic: boolean;
  tags: string[];
  upvoteCount: number;
  viewerUpvoted?: boolean;
  replyCount: number;
  rating: number | null;
  ratingComment: string | null;
  context: TicketContextMeta;
  attachments: string[];
  reporter: {
    userId: string;
    name: string;
    username: string | null;
    email?: string;
    image: string | null;
    discordId: string | null;
  };
  assignedTo: { userId: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
  lastReplyAt: string;
}

export interface SupportMessageDTO {
  id: string;
  ticketCode: string;
  kind: "reply" | "note" | "event";
  body: string;
  attachments: string[];
  internalNote: boolean;
  author: {
    userId: string;
    name: string;
    image: string | null;
    role: string;
    isStaff: boolean;
  };
  createdAt: string;
}

export interface KbArticleDTO {
  id: string;
  slug: string;
  title: string;
  summary: string;
  content: string;
  appSlug: string;
  category: string;
  tags: string[];
  helpfulYes: number;
  helpfulNo: number;
  views: number;
  featured: boolean;
  updatedAt: string;
  createdAt: string;
}

export interface IncidentUpdateItem {
  status: IncidentStatus;
  message: string;
  authorName: string;
  createdAt: string;
}

export interface SupportIncidentDTO {
  id: string;
  title: string;
  appSlug: string;
  appName: string;
  impact: Exclude<IncidentImpact, "operational">;
  status: IncidentStatus;
  summary: string;
  updates: IncidentUpdateItem[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface StaffMacroDTO {
  id: string;
  slug: string;
  title: string;
  category: string;
  body: string;
  createdAt: string;
}

export interface ServiceHealthItem {
  slug: string;
  name: string;
  href: string | null;
  accent: string;
  badge: string;
  status: IncidentImpact;
  activeIncidentTitle: string | null;
}
