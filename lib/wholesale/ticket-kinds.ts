/** Help request types and statuses — shared by the portal and the office (client-safe). */
export const TICKET_KINDS = {
  missing: "Something was missing",
  wrong_quantity: "Wrong quantity",
  wrong_item: "Wrong item sent",
  damaged: "Damaged on arrival",
  quality: "Problem with the coffee or product",
  equipment: "Equipment problem",
  other: "Something else",
} as const;
export type TicketKind = keyof typeof TICKET_KINDS;

export const TICKET_STATUS = {
  open: { label: "Open", tone: "amber" },
  waiting_customer: { label: "Replied", tone: "blue" },
  resolved: { label: "Resolved", tone: "green" },
} as const;
