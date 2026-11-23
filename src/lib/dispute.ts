// Dispute auto-refund. Source: docs/api-data-model.md §2.4/§3.4,
// docs/escrow-payments.md (3-day delivery, auto-refund on non-delivery).
// Designed to be called from a cron / scheduled route handler (owned by
// Module 5's admin area or the coordinator's cron) — this module exposes
// only the lib function, no admin route. Funds stay locked while a dispute
// is open, so disputed orders are never auto-refunded here.

import { prisma } from "./prisma";
import { refundEscrow } from "./wallet";
import { notify } from "./notify";

export interface AutoRefundResult {
  checked: number;
  refunded: { orderId: string; buyerId: string; amountCents: number }[];
}

export async function autoRefundOverdueOrders(): Promise<AutoRefundResult> {
  const now = new Date();
  const overdue = await prisma.order.findMany({
    where: {
      deliveredAt: null,
      deliveryDeadlineAt: { lt: now },
      disputeStatus: "none",
      status: { in: ["escrow_paid", "delivering"] },
    },
    select: { id: true, buyerId: true, sellerId: true, totalCents: true },
  });

  const refunded: AutoRefundResult["refunded"] = [];
  for (const order of overdue) {
    await prisma.$transaction(async (tx) => {
      await refundEscrow(order.buyerId, order.totalCents, order.id, "usdt_bep20", tx);
      await tx.order.update({
        where: { id: order.id },
        data: { status: "refunded" },
      });
    });
    refunded.push({
      orderId: order.id,
      buyerId: order.buyerId,
      amountCents: order.totalCents,
    });
    await notify(
      order.buyerId,
      "payment",
      "Refunded — seller did not deliver in time",
      "order",
      order.id,
    ).catch(() => undefined);
    await notify(
      order.sellerId,
      "order",
      "Order refunded — delivery deadline missed",
      "order",
      order.id,
    ).catch(() => undefined);
  }

  return { checked: overdue.length, refunded };
}
