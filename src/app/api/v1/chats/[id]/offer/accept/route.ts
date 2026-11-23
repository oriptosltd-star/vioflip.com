// POST /api/v1/chats/[id]/offer/accept — buyer accepts the custom offer.
// Creates an order at the offered price (same escrow-hold flow as
// Module 2's buy): price + buyer fee from src/lib/fees.ts (Module 3),
// listing -> reserved, escrow_hold ledger row. Fees come from the stored
// trustLevel of buyer/seller at accept time.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../../../lib/prisma";
import { currentUser, err, ok } from "../../../../../../../lib/http";
import { buyerTotalCents, sellerPayoutCents, trustLevelFor } from "../../../../../../../lib/fees";
import { deliveryDeadline } from "../../../../../../../lib/escrow";
import { holdForEscrow } from "../../../../../../../lib/wallet";
import { notify } from "../../../../../../../lib/notify";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const chat = await prisma.chat.findUnique({ where: { id } });
  if (!chat) return err("not_found", "Chat not found", 404);
  if (chat.buyerId !== user.id) {
    return err("forbidden", "Only the buyer can accept an offer", 403);
  }
  if (chat.customOfferStatus !== "pending" || !chat.customOfferCents) {
    return err("conflict", "No pending offer", 409);
  }
  if (!chat.listingId) {
    return err("conflict", "Offer chat has no listing", 409);
  }

  let order;
  try {
    order = await prisma.$transaction(async (tx) => {
      const listing = await tx.listing.findUnique({
        where: { id: chat.listingId as string },
      });
      if (!listing || listing.status !== "live") {
        throw new Error("LISTING_NOT_LIVE");
      }
      const buyer = await tx.user.findUnique({ where: { id: user.id } });
      const seller = await tx.user.findUnique({
        where: { id: chat.sellerId },
      });
      if (!buyer || !seller) throw new Error("USER_NOT_FOUND");

      const price = chat.customOfferCents as number;
      // Fees from the CURRENT trust level at accept time (same as Module 2
      // buy), via Module 3's fees.ts — never trust client-supplied fees.
      const buyerLevel = trustLevelFor({
        ...buyer,
        ratingAvg: buyer.ratingAvg ? Number(buyer.ratingAvg) : null,
      });
      const sellerLevel = trustLevelFor({
        ...seller,
        ratingAvg: seller.ratingAvg ? Number(seller.ratingAvg) : null,
      });
      const total = buyerTotalCents(price, buyerLevel);
      const payout = sellerPayoutCents(price, sellerLevel);
      if (buyer.walletBalanceCents < total) {
        throw new Error("INSUFFICIENT_BALANCE");
      }

      const created = await tx.order.create({
        data: {
          listingId: listing.id,
          buyerId: buyer.id,
          sellerId: seller.id,
          priceCents: price,
          buyerFeeCents: total - price,
          sellerFeeCents: price - payout,
          totalCents: total,
          sellerPayoutCents: payout,
          status: "escrow_paid",
          escrowStep: "paid",
          deliveryDeadlineAt: deliveryDeadline(new Date()),
        },
      });
      await holdForEscrow(buyer.id, total, created.id, "usdt_bep20", tx);
      await tx.listing.update({
        where: { id: listing.id },
        data: { status: "reserved" },
      });
      await tx.chat.update({
        where: { id },
        data: { customOfferStatus: "accepted", orderId: created.id },
      });
      return created;
    });
  } catch (e) {
    if (e instanceof Error && e.message === "INSUFFICIENT_BALANCE") {
      return err("insufficient_balance", "Wallet balance too low — top up first", 402);
    }
    if (e instanceof Error && e.message === "insufficient_balance") {
      return err("insufficient_balance", "Wallet balance too low — top up first", 402);
    }
    if (e instanceof Error && e.message === "LISTING_NOT_LIVE") {
      return err("conflict", "Listing is no longer available", 409);
    }
    throw e;
  }

  await notify(chat.sellerId, "order", "Custom offer accepted", "order", order.id).catch(
    () => undefined,
  );
  return ok({ data: order }, 201);
}
