// GET /api/v1/categories — public. Active categories with live listing counts.
import { prisma } from "@/lib/prisma";
import { ok, toErrorResponse } from "@/lib/validate";

export async function GET() {
  try {
    const [categories, liveCounts] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          slug: true,
          name: true,
          icon: true,
          listingCount: true,
        },
      }),
      prisma.listing.groupBy({
        by: ["categoryId"],
        where: { status: "live" },
        _count: { _all: true },
      }),
    ]);
    const liveByCategory = new Map(liveCounts.map((c) => [c.categoryId, c._count._all]));
    return ok(
      categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        icon: c.icon,
        listingCount: liveByCategory.get(c.id) ?? 0,
      })),
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
