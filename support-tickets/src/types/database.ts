// Agent Type
export type Agent = {
  id: string;
  name: string;
  email: string;
  role: "agent" | "admin";
};

// Ticket Categories
export const TICKET_CATEGORY = {
  BILLING: "billing",
  TECHNICAL: "technical",
  ACCOUNT: "account",
  OTHER: "other",
} as const;

export type TicketCategory =
  (typeof TICKET_CATEGORY)[keyof typeof TICKET_CATEGORY];

// Ticket Priorities
export const TICKET_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
} as const;

export type TicketPriority =
  (typeof TICKET_PRIORITY)[keyof typeof TICKET_PRIORITY];

// Ticket Status
export type TicketStatus =
  | "open"
  | "in_progress"
  | "resolved";

// Ticket Type
export type Ticket = {
  id: string;
  customer_name: string;
  customer_email: string;
  subject: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  assigned_to: string | null;
  created_at: string;
};


// AI Log Type
export type AiLog = {
  id: string;
  ticket_id: string;
  ai_category: TicketCategory;
  ai_priority: TicketPriority;
  ai_reasoning: string;
  created_at: string;
};

// Ticket Comment Type
export type TicketComment = {
  id: string;
  ticket_id: string;
  agent_id: string | null;
  comment: string;
  created_at: string;
};