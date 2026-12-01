// Admin operations — pure helpers (no DB, no I/O) so they are unit-testable.
// Used by the bulk-listings API, the wallet CSV export, and the overview
// charts. Money is integer cents everywhere.

import type { ListingStatus } from "@prisma/client";

export type BulkAction = "approve" | "reject" | "feature" | "unfeature" | "pause";

export const BULK_ACTIONS: BulkAction[] = [
  "approve",
  "reject",
  "feature",
  "unfeature",
  "pause",
];

/**
 * What a bulk action does to one listing, given its current status.
 * Returns null when the transition does not apply (counted as skipped).
 * Approve/reject only apply to pending_review; pause only to live.
 * Feature/unfeature are flags and apply to any status.
 */
export function bulkListingUpdate(
  action: BulkAction,
  listing: { status: string; featured: boolean },
): { status?: ListingStatus; featured?: boolean; publishedAt?: Date } | null {
  switch (action) {
    case "approve":
      return listing.status === "pending_review"
        ? { status: "live", publishedAt: new Date() }
        : null;
    case "reject":
      return listing.status === "pending_review" ? { status: "rejected" } : null;
    case "feature":
      return listing.featured ? null : { featured: true };
    case "unfeature":
      return listing.featured ? { featured: false } : null;
    case "pause":
      return listing.status === "live" ? { status: "paused" } : null;
    default:
      return null;
  }
}

// --- Wallet CSV export -----------------------------------------------------

const CSV_HEADERS = [
  "id",
  "created_at",
  "username",
  "type",
  "amount_usd",
  "balance_after_usd",
  "method",
  "status",
  "order",
] as const;

export type WalletCsvRow = {
  id: string;
  createdAt: Date | string;
  username: string;
  type: string;
  amountCents: number;
  balanceAfterCents: number;
  method: string;
  status: string;
  dealNumber: number | null;
};

export function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function usd(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function buildWalletCsv(rows: WalletCsvRow[]): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const r of rows) {
    const d = r.createdAt instanceof Date ? r.createdAt : new Date(r.createdAt);
    lines.push(
      [
        csvEscape(r.id),
        csvEscape(isNaN(d.getTime()) ? "" : d.toISOString()),
        csvEscape(r.username),
        csvEscape(r.type),
        usd(r.amountCents),
        usd(r.balanceAfterCents),
        csvEscape(r.method),
        csvEscape(r.status),
        r.dealNumber === null ? "" : String(r.dealNumber),
      ].join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}

// --- Overview charts -------------------------------------------------------

export type ChartRange = "today" | "15d" | "6m" | "1y";

export const CHART_RANGES: { value: ChartRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "15d", label: "15 Days" },
  { value: "6m", label: "6 Months" },
  { value: "1y", label: "This Year" },
];

export function chartRangeStart(range: ChartRange, now: Date): Date {
  const d = new Date(now);
  if (range === "today") {
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (range === "15d") {
    d.setDate(d.getDate() - 14);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  if (range === "6m") {
    d.setMonth(d.getMonth() - 6);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  d.setMonth(0, 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

export type ChartBucket = { label: string; start: Date; end: Date };

/** Bucket boundaries for a range. today → 24 hourly, 15d → 15 daily,
 *  6m → 26 weekly, 1y → 12 monthly. */
export function chartBuckets(range: ChartRange, now: Date): ChartBucket[] {
  const start = chartRangeStart(range, now);
  const buckets: ChartBucket[] = [];
  if (range === "today") {
    for (let h = 0; h < 24; h++) {
      const s = new Date(start);
      s.setHours(h, 0, 0, 0);
      const e = new Date(s);
      e.setHours(h + 1, 0, 0, 0);
      buckets.push({ label: `${String(h).padStart(2, "0")}:00`, start: s, end: e });
    }
    return buckets;
  }
  if (range === "15d") {
    for (let i = 0; i < 15; i++) {
      const s = new Date(start);
      s.setDate(s.getDate() + i);
      const e = new Date(s);
      e.setDate(e.getDate() + 1);
      buckets.push({
        label: s.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        start: s,
        end: e,
      });
    }
    return buckets;
  }
  if (range === "6m") {
    const s0 = new Date(start);
    // Align to the Monday of the start week.
    const day = (s0.getDay() + 6) % 7;
    s0.setDate(s0.getDate() - day);
    for (let i = 0; i < 26; i++) {
      const s = new Date(s0);
      s.setDate(s.getDate() + i * 7);
      const e = new Date(s);
      e.setDate(e.getDate() + 7);
      buckets.push({
        label: s.toLocaleDateString("en-GB", { day: "2-digit", month: "short" }),
        start: s,
        end: e,
      });
    }
    return buckets;
  }
  for (let m = 0; m < 12; m++) {
    const s = new Date(start.getFullYear(), m, 1);
    const e = new Date(start.getFullYear(), m + 1, 1);
    buckets.push({
      label: s.toLocaleDateString("en-GB", { month: "short" }),
      start: s,
      end: e,
    });
  }
  return buckets;
}

/** Cumulative user count at the end of each bucket (growth curve). */
export function cumulativeSeries(
  buckets: ChartBucket[],
  createdAtList: (Date | string)[],
  baseCount: number,
): number[] {
  const times = createdAtList
    .map((d) => (d instanceof Date ? d : new Date(d)).getTime())
    .filter((t) => !isNaN(t))
    .sort((a, b) => a - b);
  let idx = 0;
  let count = baseCount;
  return buckets.map((b) => {
    const end = b.end.getTime();
    while (idx < times.length && times[idx] < end) {
      idx++;
      count++;
    }
    return count;
  });
}

/** Sum of values per bucket (sales volume curve). */
export function bucketSums(
  buckets: ChartBucket[],
  points: { at: Date | string; value: number }[],
): number[] {
  return buckets.map((b) => {
    const s = b.start.getTime();
    const e = b.end.getTime();
    let sum = 0;
    for (const p of points) {
      const t = (p.at instanceof Date ? p.at : new Date(p.at)).getTime();
      if (!isNaN(t) && t >= s && t < e) sum += p.value;
    }
    return sum;
  });
}
