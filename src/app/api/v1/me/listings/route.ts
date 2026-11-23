// GET /api/v1/me/listings — seller's own listings + status.
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, paginated, parsePagination, toErrorResponse } from "@/lib/validate";
import { publicListing } from "../../_shared";

const STATUSES = ["draft", "pending_review", "live", "reserved", "sold", "paused", "rejected"];

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const sp = new URL(req.url).searchParams;
    const { page, limit } = parsePagination(sp);
    const status = sp.get("status");
    if (status && !STATUSES.includes(status)) {
      throw new ApiError(400, "invalid_status", `status must be one of ${STATUSES.join(", ")}`);
    }
    const where = { sellerId: user.id, ...(status ? { status: status as never } : {}) };
    const [listings, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: { select: { id: true, slug: true, name: true, icon: true } },
        },
      }),
      prisma.listing.count({ where }),
    ]);
    return paginated(listings.map((l) => publicListing(l as never)), page, limit, total);
  } catch (err) {
    return toErrorResponse(err);
  }
}
