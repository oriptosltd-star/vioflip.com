import { describe, expect, it } from "vitest";
import {
  bucketSums,
  buildWalletCsv,
  bulkListingUpdate,
  chartBuckets,
  chartRangeStart,
  csvEscape,
  cumulativeSeries,
} from "../admin-ops";

describe("bulkListingUpdate", () => {
  it("approves only pending_review", () => {
    expect(
      bulkListingUpdate("approve", { status: "pending_review", featured: false }),
    ).toEqual({ status: "live", publishedAt: expect.any(Date) });
    expect(
      bulkListingUpdate("approve", { status: "live", featured: false }),
    ).toBeNull();
  });
  it("rejects only pending_review", () => {
    expect(
      bulkListingUpdate("reject", { status: "pending_review", featured: false }),
    ).toEqual({ status: "rejected" });
    expect(
      bulkListingUpdate("reject", { status: "draft", featured: false }),
    ).toBeNull();
  });
  it("toggles featured flags", () => {
    expect(
      bulkListingUpdate("feature", { status: "live", featured: false }),
    ).toEqual({ featured: true });
    expect(
      bulkListingUpdate("feature", { status: "live", featured: true }),
    ).toBeNull();
    expect(
      bulkListingUpdate("unfeature", { status: "live", featured: true }),
    ).toEqual({ featured: false });
  });
  it("pauses only live listings", () => {
    expect(bulkListingUpdate("pause", { status: "live", featured: false })).toEqual({
      status: "paused",
    });
    expect(
      bulkListingUpdate("pause", { status: "sold", featured: false }),
    ).toBeNull();
  });
});

describe("csvEscape + buildWalletCsv", () => {
  it("quotes fields with commas, quotes and newlines", () => {
    expect(csvEscape('a"b')).toBe('"a""b"');
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape("plain")).toBe("plain");
  });
  it("builds a header + one row with USD amounts", () => {
    const csv = buildWalletCsv([
      {
        id: "tx1",
        createdAt: new Date("2026-12-01T10:00:00Z"),
        username: "seller1",
        type: "topup",
        amountCents: 1050,
        balanceAfterCents: 1050,
        method: "usdt_bep20",
        status: "completed",
        dealNumber: null,
      },
    ]);
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe(
      "id,created_at,username,type,amount_usd,balance_after_usd,method,status,order",
    );
    expect(lines[1]).toContain("tx1,2026-12-01T10:00:00.000Z,seller1,topup,10.50,10.50,usdt_bep20,completed,");
  });
});

describe("chart buckets + series", () => {
  it("today gives 24 hourly buckets", () => {
    const now = new Date("2026-12-01T15:30:00");
    const buckets = chartBuckets("today", now);
    expect(buckets).toHaveLength(24);
    expect(buckets[0].label).toBe("00:00");
    expect(chartRangeStart("today", now).getHours()).toBe(0);
  });
  it("1y gives 12 monthly buckets", () => {
    const buckets = chartBuckets("1y", new Date("2026-12-01T15:30:00"));
    expect(buckets).toHaveLength(12);
    expect(buckets[0].label).toBe("Jan");
    expect(buckets[11].label).toBe("Dec");
  });
  it("cumulativeSeries accumulates in bucket order", () => {
    const buckets = chartBuckets("today", new Date("2026-12-01T15:30:00"));
    const series = cumulativeSeries(
      buckets,
      [new Date("2026-12-01T02:00:00"), new Date("2026-12-01T05:00:00")],
      10,
    );
    expect(series[0]).toBe(10);
    expect(series[2]).toBe(11);
    expect(series[5]).toBe(12);
    expect(series[23]).toBe(12);
  });
  it("bucketSums sums values into their bucket", () => {
    const buckets = chartBuckets("15d", new Date("2026-12-01T15:30:00"));
    const sums = bucketSums(buckets, [
      { at: new Date("2026-11-18T10:00:00"), value: 5000 },
      { at: new Date("2026-11-18T11:00:00"), value: 2500 },
    ]);
    expect(sums.reduce((a, b) => a + b, 0)).toBe(7500);
  });
});
