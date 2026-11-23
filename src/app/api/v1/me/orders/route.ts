// GET /api/v1/me/orders?type=buying|selling&status&... — own orders only.
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, paginated, parsePagination, toErrorResponse } from "@/lib/validate";
import { publicUserSummary } from "../../_shared";

const ORDER_STATUSES = [
  "escrow_paid", "delivering", "awaiting_confirmation", "safety_review",
  "completed", "refunded", "disputed", "cancelled",
];

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const sp = new URL(req.url).searchParams;
    const { page, limit } = parsePagination(sp);
    const type = sp.get("type") ?? "buying";
    if (type !== "buying" && type !== "selling") {
      throw new ApiError(400, "invalid_type", "type must be buying or selling");
    }
    const status = sp.get("status");
    if (status && !ORDER_STATUSES.includes(status)) {
      throw new ApiError(400, "invalid_status", `status must be one of ${ORDER_STATUSES.join(", ")}`);
    }
    const where = {
      ...(type === "buying" ? { buyerId: user.id } : { sellerId: user.id }),
      ...(status ? { status: status as never } : {}),
    };
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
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
      }),
      prisma.order.count({ where }),
    ]);
    return paginated(
      orders.map((o) => ({
        id: o.id,
        dealNumber: o.dealNumber,
        listingId: o.listingId,
        buyerId: o.buyerId,
        sellerId: o.sellerId,
        priceCents: o.priceCents,
        buyerFeeCents: o.buyerFeeCents,
        sellerFeeCents: o.sellerFeeCents,
        totalCents: o.totalCents,
        sellerPayoutCents: o.sellerPayoutCents,
        status: o.status,
        escrowStep: o.escrowStep,
        deliveryDeadlineAt: o.deliveryDeadlineAt,
        confirmDeadlineAt: o.confirmDeadlineAt,
        deliveredAt: o.deliveredAt,
        confirmedAt: o.confirmedAt,
        createdAt: o.createdAt,
        buyer: publicUserSummary(o.buyer),
        seller: publicUserSummary(o.seller),
        listing: o.listing,
      })),
      page,
      limit,
      total,
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
