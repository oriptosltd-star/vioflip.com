// GET /api/v1/admin/overview — gross volume, fees, counts, open queues.
import { adminOrNull, forbidden, prisma } from "@/lib/admin";

export async function GET() {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const activeStatuses = [
    "escrow_paid",
    "delivering",
    "awaiting_confirmation",
    "safety_review",
    "completed",
    "disputed",
  ];
  const [
    volumeAgg,
    feesAgg,
    userCount,
    listingCount,
    orderCount,
    openDisputes,
    openReports,
    openTickets,
    liveListings,
    pendingListings,
  ] = await Promise.all([
    prisma.order.aggregate({
      _sum: { totalCents: true },
      where: { status: { in: activeStatuses as never } },
    }),
    prisma.order.aggregate({
      _sum: { buyerFeeCents: true, sellerFeeCents: true },
      where: { status: "completed" },
    }),
    prisma.user.count(),
    prisma.listing.count(),
    prisma.order.count(),
    prisma.order.count({ where: { disputeStatus: "open" } }),
    (prisma as any).report.count({ where: { status: "open" } }),
    (prisma as any).supportTicket.count({
      where: { status: { in: ["open", "in_progress"] } },
    }),
    prisma.listing.count({ where: { status: "live" } }),
    prisma.listing.count({ where: { status: "pending_review" } }),
  ]);

  return Response.json({
    data: {
      grossVolumeCents: volumeAgg._sum.totalCents ?? 0,
      feesCollectedCents:
        (feesAgg._sum.buyerFeeCents ?? 0) + (feesAgg._sum.sellerFeeCents ?? 0),
      users: userCount,
      listings: listingCount,
      liveListings,
      pendingListings,
      orders: orderCount,
      openDisputes,
      openReports,
      openTickets,
    },
  });
}
