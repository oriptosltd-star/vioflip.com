// POST /api/v1/orders/[id]/confirm — buyer confirms receipt after delivery.
// Moves the order to safety_review. Payout to the seller wallet happens
// after safety review (Module 3 / admin) — not here.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { currentUser, err, ok } from "../../../../../../lib/http";
import { notify } from "../../../../../../lib/notify";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return err("not_found", "Order not found", 404);
  if (order.buyerId !== user.id) {
    return err("forbidden", "Only the buyer can confirm", 403);
  }
  if (!order.deliveredAt || order.status !== "awaiting_confirmation") {
    return err("conflict", "Order has not been delivered yet", 409);
  }
  if (order.disputeStatus !== "none") {
    return err("conflict", "Order is disputed", 409);
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: "safety_review",
      escrowStep: "safety_review",
      confirmedAt: new Date(),
    },
  });
  await notify(order.sellerId, "order", "Buyer confirmed receipt", "order", id).catch(
    () => undefined,
  );
  return ok({ data: updated });
}
