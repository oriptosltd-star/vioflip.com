// POST /api/v1/admin/disputes/[orderId]/resolve — refund buyer or release to seller.
// Ledger moves use Module 3's shared helpers (refundEscrow / releaseEscrow
// from src/lib/wallet.ts), run inside the same $transaction as the order
// status update so the deal and the ledger stay in sync.
import { z } from "zod";
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";
import { refundEscrow, releaseEscrow } from "@/lib/wallet";

const Body = z.object({
  outcome: z.enum(["refund", "release"]),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ orderId: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { orderId } = await params;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return notFound("Order not found");
  if (order.disputeStatus !== "open")
    return errResponse("conflict", "No open dispute on this order", 409);

  const updated = await prisma.$transaction(async (tx: any) => {
    if (parsed.data.outcome === "refund") {
      await refundEscrow(order.buyerId, order.totalCents, order.id, "local", tx);
      return tx.order.update({
        where: { id: orderId },
        data: { status: "refunded", disputeStatus: "resolved_refund" },
      });
    }
    await releaseEscrow(order.sellerId, order.sellerPayoutCents, order.id, "local", tx);
    return tx.order.update({
      where: { id: orderId },
      data: {
        status: "completed",
        disputeStatus: "resolved_release",
        escrowStep: "paid_out",
        paidOutAt: new Date(),
      },
    });
  });

  await audit("dispute.resolve", admin.id, "order", orderId, {
    outcome: parsed.data.outcome,
  });
  return Response.json({ data: updated });
}
