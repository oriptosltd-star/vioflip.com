// POST /api/v1/listings/[id]/resume — owner only, paused -> live.
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, ok, parseIdParam, toErrorResponse } from "@/lib/validate";
import { publicListing } from "../../../_shared";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new ApiError(404, "listing_not_found", "Listing not found");
    if (listing.sellerId !== user.id) {
      throw new ApiError(403, "forbidden", "Only the seller can resume this listing");
    }
    if (listing.status !== "paused") {
      throw new ApiError(409, "invalid_status", "Only a paused listing can be resumed");
    }
    const updated = await prisma.listing.update({
      where: { id },
      data: { status: "live", publishedAt: new Date() },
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
    return ok(publicListing(updated as never));
  } catch (err) {
    return toErrorResponse(err);
  }
}
