// GET /api/v1/listings/[id] (public), PATCH (owner), DELETE (owner, draft only).
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  ok,
  parseBody,
  parseIdParam,
  toErrorResponse,
} from "@/lib/validate";
import { z } from "zod";
import {
  ACTIVE_ORDER_STATUSES,
  computeStrengthScore,
  publicListing,
} from "../../_shared";

const listingInclude = {
  seller: {
    select: {
      id: true, username: true, avatarUrl: true, trustLevel: true,
      ratingAvg: true, ratingCount: true, completedDeals: true, lastOnlineAt: true,
    },
  },
  category: { select: { id: true, slug: true, name: true, icon: true } },
} as const;

const patchSchema = z.object({
  categoryId: z.string().uuid().optional(),
  platform: z.string().min(1).max(64).optional(),
  assetType: z.enum(["page", "channel", "account", "group", "subscription", "service"]).optional(),
  title: z.string().min(3).max(120).optional(),
  publicUrl: z.string().url().max(500).optional(),
  priceCents: z.number().int().positive().optional(),
  followers: z.number().int().min(0).optional(),
  monthlyIncomeCents: z.number().int().min(0).nullable().optional(),
  audienceCountries: z.array(z.string().min(2).max(10)).max(5).optional(),
  niche: z.string().max(80).nullable().optional(),
  isMonetized: z.boolean().optional(),
  monetizationNote: z.string().max(120).nullable().optional(),
  description: z.string().max(1000).nullable().optional(),
  screenshots: z.array(z.string().url().max(500)).max(10).optional(),
});

async function findListing(id: string) {
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: listingInclude,
  });
  if (!listing) throw new ApiError(404, "listing_not_found", "Listing not found");
  return listing;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = parseIdParam((await params).id);
    const listing = await findListing(id);
    // Views counter for shop insights.
    await prisma.listing.update({ where: { id }, data: { views: { increment: 1 } } });
    return ok(publicListing({ ...listing, views: listing.views + 1 } as never));
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const body = await parseBody(req, patchSchema);
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new ApiError(404, "listing_not_found", "Listing not found");
    if (listing.sellerId !== user.id) {
      throw new ApiError(403, "forbidden", "Only the seller can edit this listing");
    }
    if (listing.status === "sold" || listing.status === "reserved") {
      throw new ApiError(409, "listing_locked", "Listing cannot be edited in its current status");
    }
    const activeOrder = await prisma.order.findFirst({
      where: { listingId: id, status: { in: [...ACTIVE_ORDER_STATUSES] } },
      select: { id: true },
    });
    if (activeOrder) {
      throw new ApiError(409, "listing_locked", "Listing has an active order");
    }
    if (body.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: body.categoryId },
        select: { isActive: true },
      });
      if (!category || !category.isActive) {
        throw new ApiError(404, "category_not_found", "Category not found");
      }
    }
    const merged = { ...listing, ...body };
    const strengthScore = computeStrengthScore(merged);
    const updated = await prisma.listing.update({
      where: { id },
      data: { ...body, strengthScore },
      include: listingInclude,
    });
    return ok(publicListing(updated as never));
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const id = parseIdParam((await params).id);
    const listing = await prisma.listing.findUnique({ where: { id } });
    if (!listing) throw new ApiError(404, "listing_not_found", "Listing not found");
    if (listing.sellerId !== user.id) {
      throw new ApiError(403, "forbidden", "Only the seller can delete this listing");
    }
    if (listing.status !== "draft" && listing.status !== "rejected") {
      throw new ApiError(409, "listing_not_deletable", "Only draft listings can be deleted");
    }
    const activeOrder = await prisma.order.findFirst({
      where: { listingId: id, status: { in: [...ACTIVE_ORDER_STATUSES] } },
      select: { id: true },
    });
    if (activeOrder) {
      throw new ApiError(409, "listing_locked", "Listing has an active order");
    }
    await prisma.listing.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
