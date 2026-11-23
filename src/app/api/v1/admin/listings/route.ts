// GET /api/v1/admin/listings — paged list with status + search filters.
import { adminOrNull, forbidden, paged, parsePagination, prisma } from "@/lib/admin";

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const status = sp.get("status") ?? undefined;
  const q = sp.get("q")?.trim() || undefined;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (q) where.title = { contains: q, mode: "insensitive" };

  const [rows, total] = await Promise.all([
    prisma.listing.findMany({
      where: where as never,
      include: {
        seller: { select: { id: true, username: true, email: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.listing.count({ where: where as never }),
  ]);

  return paged(rows, total, page, limit);
}
