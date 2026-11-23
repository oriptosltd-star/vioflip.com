// POST /api/v1/orders/[id]/review (buyer, after completion, one per order)
// and PATCH /api/v1/orders/[id]/review (buyer edits own review).
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, ok, parseBody, parseIdParam, toErrorResponse } from "@/lib/validate";
import { z } from "zod";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
});

async function refreshSellerRating(sellerId: string) {
  const agg = await prisma.review.aggregate({
    where: { sellerId },
    _avg: { rating: true },
    _count: { _all: true },
  });
  const avg = agg._avg.rating;
  await prisma.user.update({
    where: { id: sellerId },
    data: {
      ratingAvg: avg === null ? null : Math.round(avg * 10) / 10,
      ratingCount: agg._count._all,
    },
  });
}

async function loadOrderForReview(orderId: string, userId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { review: true },
  });
  if (!order) throw new ApiError(404, "order_not_found", "Order not found");
  if (order.buyerId !== userId) {
    throw new ApiError(403, "forbidden", "Only the buyer can review this order");
  }
  return order;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const body = await parseBody(req, reviewSchema);
    const order = await loadOrderForReview(id, user.id);
    if (order.status !== "completed") {
      throw new ApiError(409, "order_not_completed", "Only completed orders can be reviewed");
    }
    if (order.review) {
      throw new ApiError(409, "review_exists", "This order already has a review");
    }
    const review = await prisma.review.create({
      data: {
        orderId: order.id,
        reviewerId: user.id,
        sellerId: order.sellerId,
        rating: body.rating,
        comment: body.comment ?? null,
      },
    });
    await refreshSellerRating(order.sellerId);
    return ok(review, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const body = await parseBody(req, reviewSchema);
    const order = await loadOrderForReview(id, user.id);
    if (!order.review) {
      throw new ApiError(404, "review_not_found", "This order has no review yet");
    }
    const review = await prisma.review.update({
      where: { id: order.review.id },
      data: { rating: body.rating, comment: body.comment ?? null },
    });
    await refreshSellerRating(order.sellerId);
    return ok(review);
  } catch (err) {
    return toErrorResponse(err);
  }
}
