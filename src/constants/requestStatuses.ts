import type { RequestStatus, TransactionStatus } from "@/types";

export type StatusTone = "neutral" | "primary" | "verified" | "info" | "success" | "danger" | "muted";

export interface RequestStatusMeta {
  status: RequestStatus;
  label: string;
  description: string;
  tone: StatusTone;
  /** Allowed next statuses for this state (sections 7.2, 8.3, 16.1). */
  transitions: readonly RequestStatus[];
}

/**
 * Request lifecycle (section 16.1):
 *   pending -> quoted | accepted | rejected | cancelled
 *   quoted -> accepted | rejected | cancelled
 *   accepted -> processing
 *   processing -> completed
 */
export const REQUEST_STATUSES: readonly RequestStatus[] = [
  "pending",
  "quoted",
  "accepted",
  "processing",
  "completed",
  "rejected",
  "cancelled",
] as const;

export const REQUEST_STATUS_META: Readonly<Record<RequestStatus, RequestStatusMeta>> = {
  pending: {
    status: "pending",
    label: "Pending",
    description: "Awaiting the supplier's response.",
    tone: "neutral",
    transitions: ["quoted", "accepted", "rejected", "cancelled"],
  },
  quoted: {
    status: "quoted",
    label: "Quoted",
    description: "The supplier has sent a price for the factory to confirm.",
    tone: "primary",
    transitions: ["accepted", "rejected", "cancelled"],
  },
  accepted: {
    status: "accepted",
    label: "Accepted",
    description: "Confirmed order. A transaction record now exists.",
    tone: "success",
    transitions: ["processing"],
  },
  processing: {
    status: "processing",
    label: "Processing",
    description: "The supplier is preparing or dispatching the order.",
    tone: "info",
    transitions: ["completed"],
  },
  completed: {
    status: "completed",
    label: "Completed",
    description: "The order was fulfilled and closed.",
    tone: "verified",
    transitions: [],
  },
  rejected: {
    status: "rejected",
    label: "Rejected",
    description: "The supplier declined the request with a stated reason.",
    tone: "danger",
    transitions: [],
  },
  cancelled: {
    status: "cancelled",
    label: "Cancelled",
    description: "The factory withdrew the request before acceptance.",
    tone: "muted",
    transitions: [],
  },
};

/** Tabs on My Requests / Incoming Requests, in spec order. */
export const REQUEST_STATUS_TABS: readonly ("all" | RequestStatus)[] = [
  "all",
  "pending",
  "quoted",
  "accepted",
  "processing",
  "completed",
  "rejected",
  "cancelled",
] as const;

/** Statuses the factory may cancel from. */
export const FACTORY_CANCELLABLE_STATUSES: readonly RequestStatus[] = ["pending", "quoted"] as const;

/** Statuses where the supplier may still act. */
export const SUPPLIER_ACTIONABLE_STATUSES: readonly RequestStatus[] = [
  "pending",
  "accepted",
  "processing",
] as const;

export function canTransition(from: RequestStatus, to: RequestStatus): boolean {
  return REQUEST_STATUS_META[from].transitions.includes(to);
}

/** Statuses that count as a confirmed procurement / sale for analytics and AI. */
export const CONFIRMED_TRANSACTION_STATUSES: readonly TransactionStatus[] = [
  "confirmed",
  "processing",
  "completed",
] as const;

export const TRANSACTION_STATUS_META: Readonly<
  Record<TransactionStatus, { label: string; description: string; tone: StatusTone }>
> = {
  confirmed: {
    label: "Confirmed",
    description: "Accepted procurement record. Payment and logistics are not tracked.",
    tone: "primary",
  },
  processing: {
    label: "Processing",
    description: "The supplier is fulfilling the confirmed order.",
    tone: "info",
  },
  completed: {
    label: "Completed",
    description: "The order was delivered and closed.",
    tone: "verified",
  },
  cancelled: {
    label: "Cancelled",
    description: "Excluded from procurement analytics and forecasts.",
    tone: "muted",
  },
};

/** Statuses that mark a listing as needing an amber Refurbished/Used badge. */
export const CONDITION_META = {
  new: { label: "New", tone: "neutral" as const },
  refurbished: { label: "Refurbished", tone: "amber" as const },
  used: { label: "Used", tone: "amber" as const },
};

export const AVAILABILITY_META: Readonly<
  Record<
    import("@/types").AvailabilityStatus,
    { label: string; tone: StatusTone | "amber" }
  >
> = {
  in_stock: { label: "In stock", tone: "verified" },
  low_stock: { label: "Low stock", tone: "danger" },
  out_of_stock: { label: "Out of stock", tone: "muted" },
  made_to_order: { label: "Made to order", tone: "info" },
};
