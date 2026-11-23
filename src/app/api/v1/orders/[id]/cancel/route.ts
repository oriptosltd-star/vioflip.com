// POST /api/v1/orders/[id]/cancel — buyer or seller, before delivery only.
// Refunds the buyer in full to wallet, listing -> live, all in one $transaction.
// Disputed or delivered orders cannot be cancelled here (support handles those).
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, ok, parseIdParam, toErrorResponse } from "@/lib/validate";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const order = await prisma.$transaction(async (tx) => {
      const o = await tx.order.findUnique({ where: { id } });
      if (!o) throw new ApiError(404, "order_not_found", "Order not found");
      if (o.buyerId !== user.id && o.sellerId !== user.id) {
        throw new ApiError(403, "forbidden", "You are not part of this order");
      }
      if (o.deliveredAt || o.status === "completed" || o.status === "refunded" || o.status === "cancelled") {
        throw new ApiError(409, "order_not_cancellable", "This order can no longer be cancelled");
      }
      if (o.disputeStatus === "open" || o.status === "disputed") {
        throw new ApiError(409, "order_disputed", "A disputed order can only be resolved by support");
      }
      const buyer = await tx.user.findUnique({ where: { id: o.buyerId } });
      if (!buyer) throw new ApiError(404, "user_not_found", "Buyer not found");
      const newBalance = buyer.walletBalanceCents + o.totalCents;
      await tx.walletTransaction.create({
        data: {
          userId: o.buyerId,
          orderId: o.id,
          type: "refund",
          amountCents: o.totalCents,
          balanceAfterCents: newBalance,
          method: "usdt_bep20",
          status: "completed",
        },
      });
      await tx.user.update({
        where: { id: o.buyerId },
        data: { walletBalanceCents: newBalance },
      });
      await tx.listing.update({
        where: { id: o.listingId },
        data: { status: "live" },
      });
      return tx.order.update({
        where: { id: o.id },
        data: { status: "cancelled" },
      });
    });
    return ok({ id: order.id, dealNumber: order.dealNumber, status: order.status });
  } catch (err) {
    return toErrorResponse(err);
  }
}
