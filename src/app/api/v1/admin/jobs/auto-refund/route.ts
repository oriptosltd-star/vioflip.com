// POST /api/v1/admin/jobs/auto-refund — run the overdue auto-refund sweep.
// Calls Module 6's autoRefundOverdueOrders(): undelivered orders past the
// 3-day delivery deadline are refunded to the buyer wallet.
// (Coordinator addition: the lib function had no caller. Wire this to a
// cron/scheduler in production, e.g. every hour with an admin API key.)
import { adminOrNull, audit, forbidden } from "@/lib/admin";
import { autoRefundOverdueOrders } from "@/lib/dispute";

export async function POST(_req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const result = await autoRefundOverdueOrders();
  await audit("jobs.auto_refund", admin.id, "job", "auto-refund", {
    checked: result.checked,
    refunded: result.refunded.length,
    orderIds: result.refunded.map((r) => r.orderId),
  });
  return Response.json({ data: result });
}
