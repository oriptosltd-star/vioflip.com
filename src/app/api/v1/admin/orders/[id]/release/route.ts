// POST /api/v1/admin/orders/[id]/release — safety review complete:
// release escrow to the seller. This is the normal payout path:
// buyer confirms -> safety_review -> (admin release, after the YouTube
// 7-day hold when applicable) -> paid_out / completed.
// (Coordinator addition: no module owned the safety_review -> paid_out step.)
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";
import { releaseEscrow } from "@/lib/wallet";
import { notify } from "@/lib/notify";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: { listing: { select: { platform: true } } },
  });
  if (!order) return notFound("Order not found");
  if (order.escrowStep !== "safety_review" || order.status !== "safety_review")
    return errResponse(
      "conflict",
      "Order is not awaiting safety review",
      409,
    );
  if (order.disputeStatus === "open")
    return errResponse("conflict", "Dispute is open on this order", 409);
  if (
    order.youtubeHoldUntilAt &&
    order.youtubeHoldUntilAt.getTime() > Date.now()
  )
    return errResponse(
      "conflict",
      "YouTube 7-day hold has not passed yet",
      409,
    );

  const updated = await prisma.$transaction(async (tx: any) => {
    await releaseEscrow(
      order.sellerId,
      order.sellerPayoutCents,
      order.id,
      "local",
      tx,
    );
    return tx.order.update({
      where: { id },
      data: {
        status: "completed",
        escrowStep: "paid_out",
        paidOutAt: new Date(),
      },
    });
  });

  await audit("order.release", admin.id, "order", id, {
    payoutCents: order.sellerPayoutCents,
  });
  await notify(
    order.sellerId,
    "payment",
    "Payout released",
    "order",
    id,
  ).catch(() => undefined);
  await notify(order.buyerId, "order", "Deal completed", "order", id).catch(
    () => undefined,
  );
  return Response.json({ data: updated });
}
