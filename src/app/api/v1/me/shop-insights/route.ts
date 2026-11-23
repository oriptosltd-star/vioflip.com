// GET /api/v1/me/shop-insights?range=7d|30d|90d — seller dashboard numbers.
// Orders/earnings are per-day from Order.createdAt (completed orders only
// for earnings). Views/chats are lifetime listing counters — there is no
// daily view-event log in v1, so they are reported as totals, not per-day.
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { ApiError, ok, toErrorResponse } from "@/lib/validate";
import { publicListing } from "../../_shared";

const RANGES: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90 };

export async function GET(req: Request) {
  try {
    const user = await requireUser();
    const range = new URL(req.url).searchParams.get("range") ?? "30d";
    if (!(range in RANGES)) {
      throw new ApiError(400, "invalid_range", "range must be 7d, 30d or 90d");
    }
    const days = RANGES[range];
    const from = new Date(Date.now() - days * 86400000);
    from.setUTCHours(0, 0, 0, 0);

    const [listings, orders, completed] = await Promise.all([
      prisma.listing.findMany({
        where: { sellerId: user.id },
        orderBy: { views: "desc" },
        take: 5,
        include: {
          category: { select: { id: true, slug: true, name: true, icon: true } },
        },
      }),
      prisma.order.findMany({
        where: { sellerId: user.id, createdAt: { gte: from } },
        select: { createdAt: true, status: true },
      }),
      prisma.order.findMany({
        where: { sellerId: user.id, status: "completed", createdAt: { gte: from } },
        select: { createdAt: true, sellerPayoutCents: true },
      }),
    ]);

    const totals = await prisma.listing.aggregate({
      where: { sellerId: user.id },
      _sum: { views: true, chatCount: true },
      _count: { _all: true },
    });

    const dayKeys: string[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      dayKeys.push(d.toISOString().slice(0, 10));
    }
    const perDay = new Map(dayKeys.map((k) => [k, { date: k, orders: 0, earningsCents: 0 }]));
    for (const o of orders) {
      const k = o.createdAt.toISOString().slice(0, 10);
      const row = perDay.get(k);
      if (row) row.orders += 1;
    }
    for (const o of completed) {
      const k = o.createdAt.toISOString().slice(0, 10);
      const row = perDay.get(k);
      if (row) row.earningsCents += o.sellerPayoutCents;
    }

    return ok({
      range,
      totals: {
        views: totals._sum.views ?? 0,
        chats: totals._sum.chatCount ?? 0,
        listings: totals._count._all,
        orders: orders.length,
        earningsCents: completed.reduce((s, o) => s + o.sellerPayoutCents, 0),
      },
      days: [...perDay.values()],
      bestListings: listings.map((l) => publicListing(l as never)),
      note: "views and chats are lifetime totals; orders and earnings are per-day for the range",
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
