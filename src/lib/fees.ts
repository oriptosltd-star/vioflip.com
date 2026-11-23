// Trust-level fees. Source: docs/escrow-payments.md and docs/api-data-model.md.
// Fees are computed server-side from the current trust level at buy time
// and stored on the Order. Never trust client-supplied fees.

export type TrustLevel = "new" | "verified" | "trusted" | "elite";

export const FEES: Record<TrustLevel, { sellerPct: number; buyerPct: number }> = {
  new: { sellerPct: 5, buyerPct: 4 },
  verified: { sellerPct: 4, buyerPct: 4 },
  trusted: { sellerPct: 3.5, buyerPct: 3.5 },
  elite: { sellerPct: 3, buyerPct: 3 },
};

export function buyerTotalCents(priceCents: number, level: TrustLevel): number {
  return priceCents + Math.round((priceCents * FEES[level].buyerPct) / 100);
}

export function sellerPayoutCents(priceCents: number, level: TrustLevel): number {
  return priceCents - Math.round((priceCents * FEES[level].sellerPct) / 100);
}

// Trust-level thresholds. Source: docs/api-data-model.md §4,
// docs/escrow-payments.md (fees table).
// - new: everyone starts here.
// - verified: email + ID checked (idVerified; emailVerified is optional in
//   the input — when supplied it must also be true).
// - trusted: 5 completed deals, account >= 14 days old.
// - elite: 20 completed deals, 10+ reviews, rating >= 4.7, sales >= $10,000
//   ($10,000 = 1,000,000 cents).
// Checked highest first; a user who meets elite also meets trusted.
export interface TrustLevelInput {
  completedDeals: number;
  ratingAvg: number | null;
  ratingCount: number;
  totalSalesCents: number;
  idVerified: boolean;
  emailVerified?: boolean;
  createdAt: Date;
}

export const TRUSTED_MIN_DEALS = 5;
export const TRUSTED_MIN_AGE_DAYS = 14;
export const ELITE_MIN_DEALS = 20;
export const ELITE_MIN_REVIEWS = 10;
export const ELITE_MIN_RATING = 4.7;
export const ELITE_MIN_SALES_CENTS = 1_000_000; // $10,000

export function trustLevelFor(user: TrustLevelInput): TrustLevel {
  const ageDays =
    (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24);
  const verified =
    user.idVerified && (user.emailVerified === undefined || user.emailVerified);
  // Thresholds are literal per docs/api-data-model.md §4: trusted/elite do
  // not add an ID gate beyond their deal/review/rating/sales thresholds.
  if (
    user.completedDeals >= ELITE_MIN_DEALS &&
    user.ratingCount >= ELITE_MIN_REVIEWS &&
    (user.ratingAvg ?? 0) >= ELITE_MIN_RATING &&
    user.totalSalesCents >= ELITE_MIN_SALES_CENTS
  ) {
    return "elite";
  }
  if (user.completedDeals >= TRUSTED_MIN_DEALS && ageDays >= TRUSTED_MIN_AGE_DAYS) {
    return "trusted";
  }
  if (verified) return "verified";
  return "new";
}
