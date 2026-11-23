// POST /api/v1/listings/[id]/buy — create an escrow order.
// Fees are computed server-side from the CURRENT trust levels at buy time
// (CONTRACTS.md §3, src/lib/fees.ts trustLevelFor). Never trust
// client-supplied fees. Promo discount via src/lib/payments/promo.ts
// (Module 3): discount applies to the listing price, the buyer fee is then
// computed on the discounted price, and the seller payout stays based on
// the full listing price (platform absorbs the promo).
// Requires wallet balance >= total, else 402. Locks funds (escrow_hold),
// listing -> reserved, all inside one Prisma $transaction.
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, ok, parseBody, parseIdParam, toErrorResponse } from "@/lib/validate";
import { z } from "zod";
import { buyerTotalCents, sellerPayoutCents, trustLevelFor } from "@/lib/fees";
import { applyPromo } from "@/lib/payments/promo";
import { publicUserSummary } from "../../../_shared";

const bodySchema = z.object({
  promoCode: z.string().min(1).max(32).optional(),
});

const DELIVERY_DAYS = 3;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const body = await parseBody(req, bodySchema);

    // Pre-read for the promo lookup (needs the listing price). The
    // transaction below re-reads and re-validates the listing.
    const listingPreview = await prisma.listing.findUnique({
      where: { id },
      select: { priceCents: true, status: true, sellerId: true },
    });
    if (!listingPreview) throw new ApiError(404, "listing_not_found", "Listing not found");
    if (listingPreview.sellerId === user.id) {
      throw new ApiError(403, "forbidden", "You cannot buy your own listing");
    }
    let promo: Awaited<ReturnType<typeof applyPromo>> = null;
    if (body.promoCode) {
      promo = await applyPromo(body.promoCode, listingPreview.priceCents);
      if (!promo) {
        throw new ApiError(422, "invalid_promo_code", "Promo code is invalid or expired");
      }
    }

    const result = await prisma.$transaction(async (tx) => {
      const listing = await tx.listing.findUnique({
        where: { id },
        include: { seller: true },
      });
      if (!listing) throw new ApiError(404, "listing_not_found", "Listing not found");
      if (listing.status !== "live") {
        throw new ApiError(409, "listing_not_available", "Listing is not available for purchase");
      }
      if (listing.sellerId === user.id) {
        throw new ApiError(403, "forbidden", "You cannot buy your own listing");
      }
      const buyer = await tx.user.findUnique({ where: { id: user.id } });
      if (!buyer) throw new ApiError(404, "user_not_found", "User not found");
      if (buyer.isBanned) throw new ApiError(403, "forbidden", "Account is banned");

      const toTrustInput = (u: {
        completedDeals: number;
        ratingAvg: unknown;
        ratingCount: number;
        totalSalesCents: number;
        idVerified: boolean;
        emailVerified: boolean;
        createdAt: Date;
      }) => ({
        completedDeals: u.completedDeals,
        ratingAvg: u.ratingAvg === null ? null : Number(u.ratingAvg),
        ratingCount: u.ratingCount,
        totalSalesCents: u.totalSalesCents,
        idVerified: u.idVerified,
        emailVerified: u.emailVerified,
        createdAt: u.createdAt,
      });
      const buyerLevel = trustLevelFor(toTrustInput(buyer));
      const sellerLevel = trustLevelFor(toTrustInput(listing.seller));
      const priceCents = listing.priceCents;
      const discountedPriceCents = promo ? promo.totalCents : priceCents;
      const discountCents = promo ? promo.discountCents : 0;
      const totalCents = buyerTotalCents(discountedPriceCents, buyerLevel);
      const buyerFeeCents = totalCents - discountedPriceCents;
      const sellerPayout = sellerPayoutCents(priceCents, sellerLevel);
      const sellerFeeCents = priceCents - sellerPayout;

      if (buyer.walletBalanceCents < totalCents) {
        throw new ApiError(
          402,
          "insufficient_balance",
          "Wallet balance is too low — top up to continue",
        );
      }

      const now = new Date();
      const deliveryDeadlineAt = new Date(now.getTime() + DELIVERY_DAYS * 86400000);
      const newBalance = buyer.walletBalanceCents - totalCents;

      const order = await tx.order.create({
        data: {
          listingId: listing.id,
          buyerId: buyer.id,
          sellerId: listing.sellerId,
          priceCents,
          buyerFeeCents,
          sellerFeeCents,
          totalCents,
          sellerPayoutCents: sellerPayout,
          currency: "USD",
          status: "escrow_paid",
          escrowStep: "paid",
          deliveryDeadlineAt,
          disputeStatus: "none",
        },
      });
      await tx.walletTransaction.create({
        data: {
          userId: buyer.id,
          orderId: order.id,
          type: "escrow_hold",
          amountCents: -totalCents,
          balanceAfterCents: newBalance,
          method: "usdt_bep20",
          status: "completed",
          meta: { buyerFeeCents, discountCents, promoCode: promo?.code ?? null },
        },
      });
      await tx.user.update({
        where: { id: buyer.id },
        data: { walletBalanceCents: newBalance },
      });
      await tx.listing.update({
        where: { id: listing.id },
        data: { status: "reserved" },
      });
      if (promo) {
        await tx.promoCode.update({
          where: { code: promo.code },
          data: { usedCount: { increment: 1 } },
        });
      }
      return { order };
    });

    const { order } = result;
    const full = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        buyer: {
          select: {
            id: true, username: true, avatarUrl: true, trustLevel: true,
            ratingAvg: true, ratingCount: true, completedDeals: true, lastOnlineAt: true,
          },
        },
        seller: {
          select: {
            id: true, username: true, avatarUrl: true, trustLevel: true,
            ratingAvg: true, ratingCount: true, completedDeals: true, lastOnlineAt: true,
          },
        },
        listing: {
          select: { id: true, title: true, platform: true, priceCents: true, publicUrl: true },
        },
      },
    });
    if (!full) throw new ApiError(500, "internal_error", "Order was created but could not be loaded");
    return ok(
      {
        id: full.id,
        dealNumber: full.dealNumber,
        listingId: full.listingId,
        buyerId: full.buyerId,
        sellerId: full.sellerId,
        priceCents: full.priceCents,
        buyerFeeCents: full.buyerFeeCents,
        sellerFeeCents: full.sellerFeeCents,
        totalCents: full.totalCents,
        sellerPayoutCents: full.sellerPayoutCents,
        currency: full.currency,
        status: full.status,
        escrowStep: full.escrowStep,
        deliveryDeadlineAt: full.deliveryDeadlineAt,
        confirmDeadlineAt: full.confirmDeadlineAt,
        youtubeHoldUntilAt: full.youtubeHoldUntilAt,
        createdAt: full.createdAt,
        buyer: publicUserSummary(full.buyer),
        seller: publicUserSummary(full.seller),
        listing: full.listing,
      },
      201,
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
