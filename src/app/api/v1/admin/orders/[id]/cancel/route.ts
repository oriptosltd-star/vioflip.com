// POST /api/v1/admin/orders/[id]/cancel — admin cancel + auto-refund to buyer.
// Refund uses Module 3's shared refundEscrow helper (src/lib/wallet.ts).
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";
import { refundEscrow } from "@/lib/wallet";

const REFUNDABLE = ["escrow_paid", "delivering", "awaiting_confirmation", "disputed"];

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return notFound("Order not found");
  if (order.status === "completed" || order.status === "refunded" || order.status === "cancelled") {
    return errResponse("conflict", `Order already ${order.status}`, 409);
  }

  const updated = await prisma.$transaction(async (tx: any) => {
    if (REFUNDABLE.includes(order.status)) {
      await refundEscrow(order.buyerId, order.totalCents, order.id, "local", tx);
    }
    return tx.order.update({
      where: { id },
      data: { status: "cancelled", disputeStatus: "none" },
    });
  });

  await audit("order.cancel", admin.id, "order", id, {
    refundedCents: REFUNDABLE.includes(order.status) ? order.totalCents : 0,
  });
  return Response.json({ data: updated });
}
