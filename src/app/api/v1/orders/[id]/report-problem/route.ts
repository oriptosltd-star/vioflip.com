// POST /api/v1/orders/[id]/report-problem — buyer opens a dispute before
// confirming. Funds stay locked; disputeStatus=open, status=disputed.
// Resolution (POST .../dispute/resolve, refund/release) is Module 5's
// admin route — not built here.

import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import {
  currentUser,
  err,
  ok,
  readJson,
  zodErr,
} from "../../../../../../lib/http";
import { maskContacts } from "../../../../../../lib/mask";
import { notify } from "../../../../../../lib/notify";

const reportSchema = z.object({
  reason: z.string().trim().min(1).max(2000),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return err("unauthorized", "Sign in required", 401);
  const { id } = await params;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return err("not_found", "Order not found", 404);
  if (order.buyerId !== user.id) {
    return err("forbidden", "Only the buyer can report a problem", 403);
  }
  if (!["escrow_paid", "delivering", "awaiting_confirmation"].includes(order.status)) {
    return err("conflict", `Cannot dispute while order is ${order.status}`, 409);
  }
  if (order.disputeStatus !== "none") {
    return err("conflict", "Dispute already open", 409);
  }

  const json = await readJson(req);
  if (json === null) return err("validation", "Invalid JSON body", 400);
  const parsed = reportSchema.safeParse(json);
  if (!parsed.success) return zodErr(parsed.error);

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: "disputed",
      disputeStatus: "open",
      disputeReason: maskContacts(parsed.data.reason),
    },
  });

  const staff = await prisma.user.findMany({
    where: { role: { in: ["support", "admin"] } },
    select: { id: true },
  });
  await notify(order.sellerId, "dispute", "Buyer reported a problem", "order", id).catch(
    () => undefined,
  );
  for (const member of staff) {
    await notify(member.id, "dispute", "New dispute opened", "order", id).catch(
      () => undefined,
    );
  }
  return ok({ data: updated });
}
