// GET /api/v1/orders/[id]/handover — buyer + support/admin only.
// Decrypts and returns the handover payload. Never returned to the seller,
// never logged.

import { NextRequest } from "next/server";
import { prisma } from "../../../../../../lib/prisma";
import { currentUser, err, isStaff, ok } from "../../../../../../lib/http";
import { decryptHandover } from "../../../../../../lib/crypto";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { handover: true },
  });
  if (!order) return err("not_found", "Order not found", 404);
  if (order.buyerId !== user.id && !isStaff(user)) {
    return err("forbidden", "Handover is only visible to the buyer", 403);
  }
  if (!order.handover) {
    return err("not_found", "No handover yet", 404);
  }

  let payload: string;
  try {
    payload = decryptHandover(order.handover.payloadEncrypted);
  } catch {
    return err(
      "config_error",
      "Handover cannot be decrypted (key misconfigured)",
      500,
    );
  }

  return ok({
    data: {
      orderId: id,
      handoverType: order.handover.handoverType,
      payload,
      proofScreenshots: order.handover.proofScreenshots,
      deliveredAt: order.handover.deliveredAt,
    },
  });
}
