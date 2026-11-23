// GET /api/v1/listings/[id]/similar — public. Same category, excluding self.
import { prisma } from "@/lib/prisma";
import { ok, parseIdParam, parsePagination, toErrorResponse } from "@/lib/validate";
import { publicListing } from "../../../_shared";
import { ApiError } from "@/lib/validate";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = parseIdParam((await params).id);
    const { limit } = parsePagination(new URL(req.url).searchParams);
    const listing = await prisma.listing.findUnique({
      where: { id },
      select: { categoryId: true },
    });
    if (!listing) throw new ApiError(404, "listing_not_found", "Listing not found");
    const similar = await prisma.listing.findMany({
      where: { categoryId: listing.categoryId, status: "live", id: { not: id } },
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 8),
      include: {
        seller: {
          select: {
            id: true, username: true, avatarUrl: true, trustLevel: true,
            ratingAvg: true, ratingCount: true, completedDeals: true, lastOnlineAt: true,
          },
        },
        category: { select: { id: true, slug: true, name: true, icon: true } },
      },
    });
    return ok(similar.map((l) => publicListing(l as never)));
  } catch (err) {
    return toErrorResponse(err);
  }
}
