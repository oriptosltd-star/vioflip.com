// GET /api/v1/listings (public browse + filters) and POST /api/v1/listings (auth).
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import {
  ApiError,
  ok,
  paginated,
  parseBody,
  parsePagination,
  toErrorResponse,
} from "@/lib/validate";
import { z } from "zod";
import {
  computeStrengthScore,
  generateOwnershipCode,
  publicListing,
} from "../_shared";

const assetTypes = ["page", "channel", "account", "group", "subscription", "service"] as const;

const createListingSchema = z.object({
  categoryId: z.string().uuid().optional(),
  categorySlug: z.string().min(1).max(64).optional(),
  platform: z.string().min(1).max(64),
  assetType: z.enum(assetTypes),
  title: z.string().min(3).max(120),
  publicUrl: z.string().url().max(500),
  priceCents: z.number().int().positive(),
  followers: z.number().int().min(0).default(0),
  monthlyIncomeCents: z.number().int().min(0).optional(),
  audienceCountries: z.array(z.string().min(2).max(10)).max(5).default([]),
  niche: z.string().max(80).optional(),
  isMonetized: z.boolean().default(false),
  monetizationNote: z.string().max(120).optional(),
  description: z.string().max(1000).optional(),
  screenshots: z.array(z.string().url().max(500)).max(10).default([]),
});

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const sp = url.searchParams;
    const { page, limit } = parsePagination(sp);

    const categoryParam = sp.get("category");
    const platform = sp.get("platform");
    const q = sp.get("q");
    const minPrice = sp.get("min_price");
    const maxPrice = sp.get("max_price");
    const minFollowers = sp.get("min_followers");
    const monetizedOnly = sp.get("monetized_only") === "true" || sp.get("monetized_only") === "1";
    const ownershipVerifiedOnly =
      sp.get("ownership_verified_only") === "true" || sp.get("ownership_verified_only") === "1";
    const sort = sp.get("sort") ?? "newest";
    if (!["price_asc", "price_desc", "newest", "followers_desc"].includes(sort)) {
      throw new ApiError(400, "invalid_sort", "sort must be price_asc, price_desc, newest or followers_desc");
    }

    let categoryId: string | undefined;
    if (categoryParam) {
      const category = await prisma.category.findFirst({
        where: { OR: [{ slug: categoryParam }, { id: categoryParam }] },
        select: { id: true },
      });
      if (!category) return paginated([], page, limit, 0);
      categoryId = category.id;
    }

    const where: Record<string, unknown> = { status: "live" };
    if (categoryId) where.categoryId = categoryId;
    if (platform) where.platform = platform;
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { niche: { contains: q, mode: "insensitive" } },
        { platform: { contains: q, mode: "insensitive" } },
      ];
    }
    if (minPrice !== null || maxPrice !== null) {
      const price: Record<string, number> = {};
      if (minPrice !== null) {
        const v = Number(minPrice);
        if (!Number.isInteger(v) || v < 0) throw new ApiError(400, "invalid_price", "min_price must be a non-negative integer (cents)");
        price.gte = v;
      }
      if (maxPrice !== null) {
        const v = Number(maxPrice);
        if (!Number.isInteger(v) || v < 0) throw new ApiError(400, "invalid_price", "max_price must be a non-negative integer (cents)");
        price.lte = v;
      }
      where.priceCents = price;
    }
    if (minFollowers !== null) {
      const v = Number(minFollowers);
      if (!Number.isInteger(v) || v < 0) throw new ApiError(400, "invalid_followers", "min_followers must be a non-negative integer");
      where.followers = { gte: v };
    }
    if (monetizedOnly) where.isMonetized = true;
    if (ownershipVerifiedOnly) where.ownershipVerified = true;

    const orderBy =
      sort === "price_asc"
        ? { priceCents: "asc" as const }
        : sort === "price_desc"
          ? { priceCents: "desc" as const }
          : sort === "followers_desc"
            ? { followers: "desc" as const }
            : { createdAt: "desc" as const };

    const [listings, total] = await Promise.all([
      prisma.listing.findMany({
        where: where as never,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          seller: {
            select: {
              id: true, username: true, avatarUrl: true, trustLevel: true,
              ratingAvg: true, ratingCount: true, completedDeals: true, lastOnlineAt: true,
            },
          },
          category: { select: { id: true, slug: true, name: true, icon: true } },
        },
      }),
      prisma.listing.count({ where: where as never }),
    ]);
    return paginated(listings.map((l) => publicListing(l as never)), page, limit, total);
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await parseBody(req, createListingSchema);
    if (!body.categoryId && !body.categorySlug) {
      throw new ApiError(422, "validation_error", "categoryId or categorySlug is required");
    }
    const category = await prisma.category.findFirst({
      where: body.categoryId
        ? { id: body.categoryId }
        : { slug: body.categorySlug as string },
      select: { id: true, isActive: true },
    });
    if (!category || !category.isActive) {
      throw new ApiError(404, "category_not_found", "Category not found");
    }
    const seller = await prisma.user.findUnique({
      where: { id: user.id },
      select: { idVerified: true },
    });
    if (!seller) throw new ApiError(404, "user_not_found", "User not found");

    const strengthScore = computeStrengthScore(body);
    const ownershipCode = generateOwnershipCode();
    // Verified sellers go live immediately; others wait for review.
    const status = seller.idVerified ? "live" : "pending_review";
    const listing = await prisma.listing.create({
      data: {
        sellerId: user.id,
        categoryId: category.id,
        platform: body.platform,
        assetType: body.assetType,
        title: body.title,
        publicUrl: body.publicUrl,
        priceCents: body.priceCents,
        followers: body.followers,
        monthlyIncomeCents: body.monthlyIncomeCents ?? null,
        audienceCountries: body.audienceCountries,
        niche: body.niche ?? null,
        isMonetized: body.isMonetized,
        monetizationNote: body.monetizationNote ?? null,
        description: body.description ?? null,
        screenshots: body.screenshots,
        status,
        strengthScore,
        ownershipCode,
        publishedAt: status === "live" ? new Date() : null,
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
    // ownershipCode is returned ONLY here, to the creating seller.
    return ok({ ...publicListing(listing as never), ownershipCode }, 201);
  } catch (err) {
    return toErrorResponse(err);
  }
}
