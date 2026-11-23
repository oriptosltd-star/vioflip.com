// Promo codes. Source: docs/escrow-payments.md, CONTRACTS.md §2/§4.
// Seeded by Module 2 (prisma/seed.ts): FLIP10 −10%, FIRST5 −5%.
// The PromoCode model is added by Module 2's schema — until the client is
// regenerated, access it via (prisma as any).promoCode (CONTRACTS §5).

import { prisma } from "../prisma";

// Pure math, unit-tested without a DB.
export function computePromoDiscount(
  priceCents: number,
  percentOff: number,
): { discountCents: number; totalCents: number } {
  const discountCents = Math.round((priceCents * percentOff) / 100);
  return { discountCents, totalCents: Math.max(0, priceCents - discountCents) };
}

export interface PromoResult {
  code: string;
  percentOff: number;
  discountCents: number;
  totalCents: number;
}

export async function applyPromo(
  code: string,
  priceCents: number,
): Promise<PromoResult | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized || priceCents <= 0) return null;
  // Added by Module 2 schema — cast until the Prisma client is regenerated.
  const promo = await (prisma as any).promoCode.findUnique({
    where: { code: normalized },
  });
  if (!promo) return null;
  if (!promo.active) return null;
  if (promo.expiresAt && new Date(promo.expiresAt).getTime() <= Date.now()) {
    return null;
  }
  const { discountCents, totalCents } = computePromoDiscount(
    priceCents,
    promo.percentOff as number,
  );
  return {
    code: promo.code as string,
    percentOff: promo.percentOff as number,
    discountCents,
    totalCents,
  };
}
