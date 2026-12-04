export type TicketType = "bug" | "support" | "feature" | "security";
export type TicketSeverity = "low" | "medium" | "high" | "critical";
export type TicketStatus =
  | "open"
  | "investigating"
  | "waiting_user"
  | "resolved"
  | "closed";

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
  badge: string;
  accent: string;
  icon: string | null;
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
  upvoteCount: number;
  viewerUpvoted?: boolean;
  replyCount: number;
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
