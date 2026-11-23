// GET /api/v1/admin/wallet — ledger list + filters (user, type, order).
import { adminOrNull, forbidden, paged, parsePagination, prisma } from "@/lib/admin";

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const userId = sp.get("userId") ?? undefined;
  const type = sp.get("type") ?? undefined;
  const orderId = sp.get("orderId") ?? undefined;

  const where: Record<string, unknown> = {};
  if (userId) where.userId = userId;
  if (type) where.type = type;
  if (orderId) where.orderId = orderId;

  const [rows, total] = await Promise.all([
    prisma.walletTransaction.findMany({
      where: where as never,
      include: {
        user: { select: { id: true, username: true, email: true } },
        order: { select: { id: true, dealNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.walletTransaction.count({ where: where as never }),
  ]);
  return paged(rows, total, page, limit);
}
