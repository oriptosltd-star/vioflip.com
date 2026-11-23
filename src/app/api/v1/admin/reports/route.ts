// GET /api/v1/admin/reports — paged list, status filter.
import { adminOrNull, forbidden, paged, parsePagination, prisma } from "@/lib/admin";

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const status = sp.get("status") ?? undefined;

  const where = status ? { status } : {};
  const [rows, total] = await Promise.all([
    (prisma as any).report.findMany({
      where,
      include: {
        reporter: { select: { id: true, username: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    (prisma as any).report.count({ where }),
  ]);
  return paged(rows, total, page, limit);
}
