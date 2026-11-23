// GET /api/v1/admin/orders — paged list with status / dispute filters.
import { adminOrNull, forbidden, paged, parsePagination, prisma } from "@/lib/admin";

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const status = sp.get("status") ?? undefined;
  const dispute = sp.get("dispute") ?? undefined; // open | resolved | all

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (dispute === "open") where.disputeStatus = "open";
  if (dispute === "resolved")
    where.disputeStatus = { in: ["resolved_refund", "resolved_release"] };

  const [rows, total] = await Promise.all([
    prisma.order.findMany({
      where: where as never,
      include: {
        listing: { select: { id: true, title: true, platform: true } },
        buyer: { select: { id: true, username: true, email: true } },
        seller: { select: { id: true, username: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.order.count({ where: where as never }),
  ]);

  return paged(rows, total, page, limit);
}
