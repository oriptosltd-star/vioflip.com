// GET /api/v1/admin/orders/[id] — full deal view.
// Handover meta only (type, deliveredAt, proof count) — NEVER the decrypted
// payload; decryption is Module 6.
import { adminOrNull, forbidden, notFound, prisma } from "@/lib/admin";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      listing: true,
      buyer: {
        select: {
          id: true, username: true, email: true, trustLevel: true,
          completedDeals: true, ratingAvg: true, isBanned: true,
        },
      },
      seller: {
        select: {
          id: true, username: true, email: true, trustLevel: true,
          completedDeals: true, ratingAvg: true, isBanned: true,
        },
      },
      handover: true,
      walletTransactions: { orderBy: { createdAt: "asc" } },
      review: true,
    },
  });
  if (!order) return notFound("Order not found");

  const { handover, ...rest } = order;
  return Response.json({
    data: {
      ...rest,
      handover: handover
        ? {
            id: handover.id,
            handoverType: handover.handoverType,
            deliveredAt: handover.deliveredAt,
            proofScreenshots: handover.proofScreenshots,
            createdAt: handover.createdAt,
          }
        : null,
    },
  });
}
