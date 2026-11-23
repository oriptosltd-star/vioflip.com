// POST /api/v1/listings/[id]/verify-ownership — owner only.
// The seller pastes the one-time ownership code into the account bio;
// the code must match the server-issued code. Sets ownership_verified.
// NOTE: v1 checks the code only. Live bio scraping is not implemented.
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, ok, parseBody, parseIdParam, toErrorResponse } from "@/lib/validate";
import { z } from "zod";
import { publicListing } from "../../../_shared";

const bodySchema = z.object({ code: z.string().min(1).max(32) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const body = await parseBody(req, bodySchema);
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new ApiError(404, "listing_not_found", "Listing not found");
    if (listing.sellerId !== user.id) {
      throw new ApiError(403, "forbidden", "Only the seller can verify this listing");
    }
    if (listing.ownershipVerified) {
      throw new ApiError(409, "already_verified", "Ownership is already verified");
    }
    if (!listing.ownershipCode || listing.ownershipCode.trim().toUpperCase() !== body.code.trim().toUpperCase()) {
      throw new ApiError(422, "invalid_code", "Ownership code does not match");
    }
    const updated = await prisma.listing.update({
      where: { id },
      data: {
        ownershipVerified: true,
        ownershipVerifiedAt: new Date(),
        ownershipCode: null,
      },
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
