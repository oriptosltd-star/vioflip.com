// GET /api/v1/admin/users — paged list with search + role/banned filters.
import { adminOrNull, forbidden, paged, parsePagination, prisma } from "@/lib/admin";

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const q = sp.get("q")?.trim() || undefined;
  const role = sp.get("role") ?? undefined;
  const banned = sp.get("banned");

  const where: Record<string, unknown> = {};
  if (role) where.role = role;
  if (banned === "true") where.isBanned = true;
  if (banned === "false") where.isBanned = false;
  if (q) {
    where.OR = [
      { username: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
    ];
  }

  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where: where as never,
      select: {
        id: true, username: true, email: true, role: true, trustLevel: true,
        emailVerified: true, idVerified: true, completedDeals: true,
        totalSalesCents: true, ratingAvg: true, walletBalanceCents: true,
        isBanned: true, createdAt: true, lastOnlineAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.user.count({ where: where as never }),
  ]);

  return paged(rows, total, page, limit);
}
