// GET /api/v1/admin/wallet/export?userId&type&status — wallet ledger as CSV.
// Same filters as the ledger list. Admin-only. Capped at 1,000 rows.
import { adminOrNull, forbidden, prisma } from "@/lib/admin";
import { buildWalletCsv } from "@/lib/admin-ops";

export async function GET(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const sp = new URL(req.url).searchParams;
  const where: Record<string, unknown> = {};
  if (sp.get("userId")) where.userId = sp.get("userId");
  if (sp.get("type")) where.type = sp.get("type");
  if (sp.get("status")) where.status = sp.get("status");

  const rows = await prisma.walletTransaction.findMany({
    where: where as never,
    include: {
      user: { select: { username: true } },
      order: { select: { dealNumber: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 1000,
  });

  const csv = buildWalletCsv(
    rows.map((t) => ({
      id: t.id,
      createdAt: t.createdAt,
      username: t.user.username,
      type: t.type,
      amountCents: t.amountCents,
      balanceAfterCents: t.balanceAfterCents,
      method: t.method,
      status: t.status,
      dealNumber: t.order?.dealNumber ?? null,
    })),
  );

  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="vioflip-wallet-${stamp}.csv"`,
    },
  });
}
