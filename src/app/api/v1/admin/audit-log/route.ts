// GET /api/v1/admin/audit-log — activity list, action/actor filters.
import { adminOrNull, forbidden, paged, parsePagination, prisma } from "@/lib/admin";

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const { page, limit, skip } = parsePagination(sp);
  const action = sp.get("action") ?? undefined;
  const actorId = sp.get("actorId") ?? undefined;

  const where: Record<string, unknown> = {};
  if (action) where.action = { contains: action };
  if (actorId) where.actorId = actorId;

  const [rows, total] = await Promise.all([
    (prisma as any).auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    (prisma as any).auditLog.count({ where }),
  ]);
  return paged(rows, total, page, limit);
}
