// GET /api/v1/admin/reviews — paged list.
import { adminOrNull, forbidden, paged, parsePagination, prisma } from "@/lib/admin";

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      include: {
        reviewer: { select: { id: true, username: true } },
        seller: { select: { id: true, username: true } },
        order: { select: { id: true, dealNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.review.count(),
  ]);
  return paged(rows, total, page, limit);
}
