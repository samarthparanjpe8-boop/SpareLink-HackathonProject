/** Currency (INR, en-IN), dates (en-IN), distance and number formatting. */

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrWithPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-IN");

/** ₹1,28,500 — Indian digit grouping, no paise unless asked. */
export function formatINR(amount: number, options?: { paise?: boolean }): string {
  if (!Number.isFinite(amount)) return "—";
  return options?.paise ? inrWithPaise.format(amount) : inr.format(amount);
}

/** Compact Indian spend notation for charts: ₹1.2 L, ₹4.8 Cr, ₹18,400. */
export function formatINRCompact(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  const abs = Math.abs(amount);
  if (abs >= 1_00_00_000) return `₹${(amount / 1_00_00_000).toFixed(2).replace(/\.00$/, "")} Cr`;
  if (abs >= 1_00_000) return `₹${(amount / 1_00_000).toFixed(2).replace(/\.00$/, "")} L`;
  if (abs >= 1_000) return `₹${(amount / 1_000).toFixed(1).replace(/\.0$/, "")} K`;
  return formatINR(amount);
}

/** Formats a listing price; Indian rupees use the en-IN currency style. */
export function formatMoney(amount: number, currency = "INR"): string {
  if (!Number.isFinite(amount)) return "—";
  if (!currency || currency.toUpperCase() === "INR") return formatINR(amount);
  return `${currency.toUpperCase()} ${numberFormatter.format(amount)}`;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return numberFormatter.format(value);
}

export function formatQuantity(value: number, unit = "units"): string {
  return `${numberFormatter.format(value)} ${unit}`;
}

function toDate(value: string | number | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** 18 Dec 2026 */
export function formatDate(value: string | number | Date | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const date = toDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** 18 Dec 2026, 2:45 pm */
export function formatDateTime(value: string | number | Date | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const date = toDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

/** Dec 2026 */
export function formatMonth(value: string | number | Date | null | undefined): string {
  if (value === null || value === undefined) return "—";
  const date = toDate(value);
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(date);
}

/** Relative days: "Today", "Yesterday", "in 6 days", "5 days overdue". */
export function formatRelativeDays(value: string | number | Date | null | undefined, now = new Date()): string {
  if (value === null || value === undefined) return "—";
  const date = toDate(value);
  if (!date) return "—";
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfTarget - startOfToday) / 86_400_000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays === -1) return "Yesterday";
  if (diffDays > 1) return `in ${diffDays} days`;
  return `${Math.abs(diffDays)} days overdue`;
}

/** "14.2 km" — en-IN, one decimal below 100 km. */
export function formatDistance(km: number | null | undefined): string {
  if (km === null || km === undefined || !Number.isFinite(km)) return "—";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  const digits = km < 100 ? 1 : 0;
  return `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(km)} km`;
}

/** 62% */
export function formatPercent(value: number, options?: { fractionDigits?: number; signed?: boolean }): string {
  if (!Number.isFinite(value)) return "—";
  const digits = options?.fractionDigits ?? 0;
  const sign = options?.signed && value > 0 ? "+" : "";
  return `${sign}${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value)}%`;
}

/** Human label for a YYYY-MM month key ("2026-11" -> "Nov 2026"). */
export function formatMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  if (!year || !month) return monthKey;
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(
    new Date(year, month - 1, 1),
  );
}

/** Compact relative timestamp for notification feeds: "Just now", "4 min ago", "3 hr ago", "Yesterday", "12 Dec". */
export function formatRelativeTime(
  value: string | number | Date | null | undefined,
  now: Date = new Date(),
): string {
  if (value === null || value === undefined) return "—";
  const date = toDate(value);
  if (!date) return "—";
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) {
    const futureMinutes = Math.round(Math.abs(diffMs) / 60_000);
    return futureMinutes < 1 ? "Just now" : `in ${futureMinutes} min`;
  }
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(date);
}
