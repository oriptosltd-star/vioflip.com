// Fee math per trust level, trust-level thresholds, promo math.
// Run: npx vitest run src/lib/__tests__/fees.test.ts
import { describe, expect, it, vi } from "vitest";
import {
  FEES,
  buyerTotalCents,
  sellerPayoutCents,
  trustLevelFor,
} from "../fees";
import { computePromoDiscount, applyPromo } from "../payments/promo";
import { depositAddressFor, uniqueCentsFor } from "../payments/usdt";

const findUnique = vi.hoisted(() => vi.fn());
vi.mock("../prisma", () => ({
  prisma: { promoCode: { findUnique } },
}));

describe("fee math", () => {
  it("matches the spec table (new 5%/4%, verified 4%/4%, trusted 3.5%/3.5%, elite 3%/3%)", () => {
    expect(FEES).toEqual({
      new: { sellerPct: 5, buyerPct: 4 },
      verified: { sellerPct: 4, buyerPct: 4 },
      trusted: { sellerPct: 3.5, buyerPct: 3.5 },
      elite: { sellerPct: 3, buyerPct: 3 },
    });
  });

  it("$100 listing, Trusted buyer = $103.50 total (spec example)", () => {
    expect(buyerTotalCents(10_000, "trusted")).toBe(10_350);
  });

  it("$100 listing, Trusted seller receives $96.50 (spec example)", () => {
    expect(sellerPayoutCents(10_000, "trusted")).toBe(9_650);
  });

  it("buyer total per trust level on $100", () => {
    expect(buyerTotalCents(10_000, "new")).toBe(10_400);
    expect(buyerTotalCents(10_000, "verified")).toBe(10_400);
    expect(buyerTotalCents(10_000, "elite")).toBe(10_300);
  });

  it("seller payout per trust level on $100", () => {
    expect(sellerPayoutCents(10_000, "new")).toBe(9_500);
    expect(sellerPayoutCents(10_000, "verified")).toBe(9_600);
    expect(sellerPayoutCents(10_000, "elite")).toBe(9_700);
  });

  it("rounds half cents on odd prices", () => {
    // $10.01 at 4% buyer fee = 40.04 -> 40
    expect(buyerTotalCents(1001, "new")).toBe(1001 + 40);
    // $10.01 at 5% seller fee = 50.05 -> 50
    expect(sellerPayoutCents(1001, "new")).toBe(1001 - 50);
  });
});

describe("trustLevelFor", () => {
  const base = {
    completedDeals: 0,
    ratingAvg: null as number | null,
    ratingCount: 0,
    totalSalesCents: 0,
    idVerified: false,
    createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
  };

  it("new user starts at new", () => {
    expect(trustLevelFor(base)).toBe("new");
  });

  it("verified needs ID verified", () => {
    expect(trustLevelFor({ ...base, idVerified: true })).toBe("verified");
    expect(
      trustLevelFor({ ...base, idVerified: true, emailVerified: false }),
    ).toBe("new");
  });

  it("trusted: 5 deals + account >= 14 days", () => {
    expect(trustLevelFor({ ...base, completedDeals: 5 })).toBe("trusted");
    expect(
      trustLevelFor({
        ...base,
        completedDeals: 5,
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      }),
    ).toBe("new");
    expect(trustLevelFor({ ...base, completedDeals: 4 })).toBe("new");
  });

  it("elite: 20 deals, 10+ reviews, rating >= 4.7, sales >= $10,000", () => {
    const elite = {
      ...base,
      completedDeals: 20,
      ratingAvg: 4.8,
      ratingCount: 12,
      totalSalesCents: 1_200_000,
    };
    expect(trustLevelFor(elite)).toBe("elite");
    expect(trustLevelFor({ ...elite, ratingAvg: 4.6 })).toBe("trusted");
    expect(trustLevelFor({ ...elite, ratingCount: 9 })).toBe("trusted");
    expect(trustLevelFor({ ...elite, totalSalesCents: 999_999 })).toBe("trusted");
    expect(trustLevelFor({ ...elite, completedDeals: 19 })).toBe("trusted");
  });
});

describe("promo math", () => {
  it("FLIP10 -10%: $100 -> $90", () => {
    expect(computePromoDiscount(10_000, 10)).toEqual({
      discountCents: 1_000,
      totalCents: 9_000,
    });
  });

  it("FIRST5 -5%: $100 -> $95", () => {
    expect(computePromoDiscount(10_000, 5)).toEqual({
      discountCents: 500,
      totalCents: 9_500,
    });
  });

  it("never goes below zero", () => {
    expect(computePromoDiscount(100, 100).totalCents).toBe(0);
  });

  it("applyPromo returns null for unknown/inactive/expired codes", async () => {
    findUnique.mockResolvedValueOnce(null);
    expect(await applyPromo("NOPE", 10_000)).toBeNull();

    findUnique.mockResolvedValueOnce({
      code: "FLIP10",
      percentOff: 10,
      active: false,
      expiresAt: null,
    });
    expect(await applyPromo("flip10", 10_000)).toBeNull();

    findUnique.mockResolvedValueOnce({
      code: "FLIP10",
      percentOff: 10,
      active: true,
      expiresAt: new Date(Date.now() - 1000),
    });
    expect(await applyPromo("FLIP10", 10_000)).toBeNull();
  });

  it("applyPromo applies a valid code (case-insensitive)", async () => {
    findUnique.mockResolvedValueOnce({
      code: "FLIP10",
      percentOff: 10,
      active: true,
      expiresAt: null,
    });
    expect(await applyPromo("flip10", 10_000)).toEqual({
      code: "FLIP10",
      percentOff: 10,
      discountCents: 1_000,
      totalCents: 9_000,
    });
  });
});

describe("deposit amount uniqueness", () => {
  it("unique cents are 1..99 and deterministic per user+amount", () => {
    const a = uniqueCentsFor("user-1", 10_000);
    expect(a).toBeGreaterThanOrEqual(1);
    expect(a).toBeLessThanOrEqual(99);
    expect(uniqueCentsFor("user-1", 10_000)).toBe(a);
    // Different user or amount gives a (usually) different payment ID.
    expect(uniqueCentsFor("user-2", 10_000)).not.toBe(a);
  });

  it("depositAddressFor returns the platform address + exact amount", () => {
    process.env.USDT_BEP20_WALLET_ADDRESS =
      "0x0000000000000000000000000000000000000001";
    const r = depositAddressFor("user-1", 10_000);
    expect(r.address).toBe("0x0000000000000000000000000000000000000001");
    expect(r.exactAmountCents).toBe(10_000 + uniqueCentsFor("user-1", 10_000));
  });
});
