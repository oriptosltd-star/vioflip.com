// GET /api/v1/users/[id]/public — public seller profile.
// Trust level, completed deals, last online, rating, recent reviews.
// Never exposes email, wallet balance, or verification internals.
import { prisma } from "@/lib/prisma";
import { ApiError, ok, parseIdParam, toErrorResponse } from "@/lib/validate";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = parseIdParam((await params).id);
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        avatarUrl: true,
        trustLevel: true,
        idVerified: true,
        lastOnlineAt: true,
        completedDeals: true,
        totalSalesCents: true,
        ratingAvg: true,
        ratingCount: true,
        createdAt: true,
      },
    });
    if (!user) throw new ApiError(404, "user_not_found", "User not found");
    const reviews = await prisma.review.findMany({
      where: { sellerId: id },
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        reviewer: { select: { id: true, username: true, avatarUrl: true } },
      },
    });
    return ok({
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      trustLevel: user.trustLevel,
      idVerified: user.idVerified,
      lastOnlineAt: user.lastOnlineAt,
      completedDeals: user.completedDeals,
      totalSalesCents: user.totalSalesCents,
      ratingAvg: user.ratingAvg === null ? null : Number(user.ratingAvg),
      ratingCount: user.ratingCount,
      memberSince: user.createdAt,
      reviews,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
