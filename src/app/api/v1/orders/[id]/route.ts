// GET /api/v1/orders/[id] — deal page. Buyer or seller only.
// Never exposes the handover payload (Module 6 owns handover).
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, ok, parseIdParam, toErrorResponse } from "@/lib/validate";
import { publicUserSummary } from "../../_shared";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const order = await prisma.order.findUnique({
      where: { id },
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
          select: {
            id: true, title: true, platform: true, assetType: true,
            priceCents: true, publicUrl: true, followers: true, status: true,
          },
        },
        review: { select: { id: true, rating: true, comment: true, createdAt: true } },
      },
    });
    if (!order) throw new ApiError(404, "order_not_found", "Order not found");
    if (order.buyerId !== user.id && order.sellerId !== user.id) {
      throw new ApiError(403, "forbidden", "You are not part of this order");
    }
    return ok({
      id: order.id,
      dealNumber: order.dealNumber,
      listingId: order.listingId,
      buyerId: order.buyerId,
      sellerId: order.sellerId,
      priceCents: order.priceCents,
      buyerFeeCents: order.buyerFeeCents,
      sellerFeeCents: order.sellerFeeCents,
      totalCents: order.totalCents,
      sellerPayoutCents: order.sellerPayoutCents,
      currency: order.currency,
      status: order.status,
      escrowStep: order.escrowStep,
      deliveryDeadlineAt: order.deliveryDeadlineAt,
      confirmDeadlineAt: order.confirmDeadlineAt,
      youtubeHoldUntilAt: order.youtubeHoldUntilAt,
      deliveredAt: order.deliveredAt,
      confirmedAt: order.confirmedAt,
      paidOutAt: order.paidOutAt,
      disputeReason: order.disputeReason,
      disputeStatus: order.disputeStatus,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      buyer: publicUserSummary(order.buyer),
      seller: publicUserSummary(order.seller),
      listing: order.listing,
      review: order.review,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
