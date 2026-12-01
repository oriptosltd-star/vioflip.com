import Link from "next/link";
import { prisma } from "@/lib/admin";
import { formatUSD, formatDate } from "./_components/format";
import { StatCard } from "./_components/stat-card";
import { AreaChart, RangeTabs } from "./_components/charts";
import { Badge, EmptyState } from "@/components/ui";
import {
  bucketSums,
  chartBuckets,
  chartRangeStart,
  cumulativeSeries,
  type ChartRange,
} from "@/lib/admin-ops";
import {
  IconAlert,
  IconCheck,
  IconDollar,
  IconEye,
  IconGrid,
  IconReceipt,
  IconShieldCheck,
  IconUsers,
  IconWithdraw,
} from "./_components/icons";

const RANGES: ChartRange[] = ["today", "15d", "6m", "1y"];

function isRange(v: string | undefined): v is ChartRange {
  return (RANGES as string[]).includes(v ?? "");
}

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const sp = await searchParams;
  const range: ChartRange = isRange(sp.range) ? sp.range : "1y";
  const now = new Date();
  const start = chartRangeStart(range, now);
  const buckets = chartBuckets(range, now);

  // Every query is guarded: with a session but no live DB the page shows an
  // honest "database unavailable" state instead of crashing.
  let dbDown = false;
  let volume = 0;
  let fees = 0;
  let userCount = 0;
  let listingCount = 0;
  let orderCount = 0;
  let openDisputes = 0;
  let liveListings = 0;
  let pendingListings = 0;
  let pendingKyc = 0;
  let pendingWithdrawals = 0;
  let userCreatedAt: Date[] = [];
  let usersBefore = 0;
  let salesPoints: { at: Date; value: number }[] = [];
  let topSelling: {
    id: string;
    title: string;
    platform: string;
    priceCents: number;
    sales: number;
    revenueCents: number;
  }[] = [];
  let recentOrders: {
    id: string;
    dealNumber: number;
    listingTitle: string;
    buyer: string;
    seller: string;
    totalCents: number;
    status: string;
    createdAt: Date;
  }[] = [];

  try {
    const [
      volumeAgg,
      feesAgg,
      counts,
      kycCount,
      withdrawCount,
      usersInRange,
      baseUsers,
      completedOrders,
      topGroups,
      recent,
    ] = await Promise.all([
      prisma.order.aggregate({
        _sum: { totalCents: true },
        where: {
          status: {
            in: [
              "escrow_paid",
              "delivering",
              "awaiting_confirmation",
              "safety_review",
              "completed",
              "disputed",
            ] as never,
          },
        },
      }),
      prisma.order.aggregate({
        _sum: { buyerFeeCents: true, sellerFeeCents: true },
        where: { status: "completed" },
      }),
      Promise.all([
        prisma.user.count(),
        prisma.listing.count(),
        prisma.order.count(),
        prisma.order.count({ where: { disputeStatus: "open" } }),
        prisma.listing.count({ where: { status: "live" } }),
        prisma.listing.count({ where: { status: "pending_review" } }),
      ]),
      prisma.user.count({
        where: {
          OR: [{ idVerificationStatus: "pending" }, { diditStatus: "review" }],
        },
      }),
      prisma.walletTransaction.count({
        where: { type: "withdraw", status: "pending" },
      }),
      prisma.user.findMany({
        where: { createdAt: { gte: start } },
        select: { createdAt: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.user.count({ where: { createdAt: { lt: start } } }),
      prisma.order.findMany({
        where: { status: "completed", createdAt: { gte: start } },
        select: { createdAt: true, totalCents: true },
      }),
      prisma.order.groupBy({
        by: ["listingId"],
        where: { status: "completed" },
        _count: { id: true },
        _sum: { sellerPayoutCents: true },
        orderBy: { _count: { id: "desc" } },
        take: 5,
      }),
      prisma.order.findMany({
        include: {
          listing: { select: { title: true } },
          buyer: { select: { username: true } },
          seller: { select: { username: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

    volume = volumeAgg._sum.totalCents ?? 0;
    fees = (feesAgg._sum.buyerFeeCents ?? 0) + (feesAgg._sum.sellerFeeCents ?? 0);
    [userCount, listingCount, orderCount, openDisputes, liveListings, pendingListings] =
      counts;
    pendingKyc = kycCount;
    pendingWithdrawals = withdrawCount;
    userCreatedAt = usersInRange.map((u) => u.createdAt);
    usersBefore = baseUsers;
    salesPoints = completedOrders.map((o) => ({
      at: o.createdAt,
      value: o.totalCents / 100,
    }));

    const topListings = await prisma.listing.findMany({
      where: { id: { in: topGroups.map((g) => g.listingId) } },
      select: { id: true, title: true, platform: true, priceCents: true },
    });
    const byId = new Map(topListings.map((l) => [l.id, l]));
    topSelling = topGroups
      .map((g) => {
        const l = byId.get(g.listingId);
        if (!l) return null;
        return {
          id: l.id,
          title: l.title,
          platform: l.platform,
          priceCents: l.priceCents,
          sales: g._count.id,
          revenueCents: g._sum.sellerPayoutCents ?? 0,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    recentOrders = recent.map((o) => ({
      id: o.id,
      dealNumber: o.dealNumber,
      listingTitle: o.listing.title,
      buyer: o.buyer.username,
      seller: o.seller.username,
      totalCents: o.totalCents,
      status: o.status,
      createdAt: o.createdAt,
    }));
  } catch {
    dbDown = true;
  }

  const userSeries = cumulativeSeries(buckets, userCreatedAt, usersBefore);
  const salesSeries = bucketSums(buckets, salesPoints);
  const labels = buckets.map((b) => b.label);
  const hasUsers = userCount > 0;
  const hasSales = salesSeries.some((v) => v > 0);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-semibold">Dashboard</h2>
          <p className="mt-1 text-sm text-ink/55">
            Marketplace at a glance. All figures are live from the database.
          </p>
        </div>
        <RangeTabs range={range} />
      </div>

      {dbDown ? (
        <div className="mt-4">
          <EmptyState
            title="Database unavailable"
            hint="Connect a database to see live marketplace figures. No figures are shown until then."
          />
        </div>
      ) : null}

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        <StatCard label="Gross volume" value={formatUSD(volume)} sub="All paid deals" tint="blue" icon={<IconDollar className="h-6 w-6" />} href="/admin/orders" />
        <StatCard label="Fees earned" value={formatUSD(fees)} sub="Completed deals" tint="green" icon={<IconCheck className="h-6 w-6" />} href="/admin/orders?status=completed" />
        <StatCard label="Users" value={String(userCount)} sub="Registered accounts" tint="violet" icon={<IconUsers className="h-6 w-6" />} href="/admin/users" />
        <StatCard label="Orders" value={String(orderCount)} sub="All deals" tint="grey" icon={<IconReceipt className="h-6 w-6" />} href="/admin/orders" />
        <StatCard label="Live listings" value={String(liveListings)} sub={`${pendingListings} pending review`} tint="teal" icon={<IconEye className="h-6 w-6" />} href="/admin/listings?status=live" />
        <StatCard label="Pending KYC" value={String(pendingKyc)} sub="Needs manual review" tint="amber" icon={<IconShieldCheck className="h-6 w-6" />} href="/admin/verifications" />
        <StatCard label="Open disputes" value={String(openDisputes)} sub="Needs a decision" tint="coral" icon={<IconAlert className="h-6 w-6" />} href="/admin/orders?dispute=open" />
        <StatCard label="Pending withdrawals" value={String(pendingWithdrawals)} sub="Awaiting payout" tint="pink" icon={<IconWithdraw className="h-6 w-6" />} href="/admin/wallet?view=withdrawals" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="rounded-[32px] border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-lg font-semibold">User Statistics</h3>
            <p className="text-sm text-ink/55">
              <span className="text-xl font-bold text-ink">{userCount.toLocaleString()}</span>{" "}
              Total
            </p>
          </div>
          <div className="mt-4">
            <AreaChart values={userSeries} labels={labels} color="#0077FE" />
          </div>
          {!hasUsers ? (
            <p className="mt-2 text-xs font-semibold text-ink/45">No users yet — the curve starts when the first account registers.</p>
          ) : null}
        </section>

        <section className="rounded-[32px] border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-lg font-semibold">Sales Statistics</h3>
            <p className="text-sm text-ink/55">
              <span className="text-xl font-bold text-ink">{formatUSD(fees)}</span>{" "}
              fees earned
            </p>
          </div>
          <div className="mt-4">
            <AreaChart values={salesSeries} labels={labels} color="#FE5C4A" prefix="$" />
          </div>
          {!hasSales ? (
            <p className="mt-2 text-xs font-semibold text-ink/45">No completed sales in this range yet.</p>
          ) : null}
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="rounded-[32px] border border-line bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h3 className="text-lg font-semibold">Top Selling Listings</h3>
            <Link href="/admin/listings" className="text-sm font-semibold">View all →</Link>
          </div>
          {topSelling.length === 0 ? (
            <EmptyState title="No sales yet" hint="Completed deals will rank listings here." />
          ) : (
            <ul className="divide-y divide-line">
              {topSelling.map((l, i) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brandsoft text-sm font-bold text-brand">
                      {i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-ink">{l.title}</span>
                      <span className="block text-xs text-ink/50">
                        {l.platform} · {formatUSD(l.priceCents)}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block font-bold text-ink">{l.sales} sales</span>
                    <span className="block text-xs text-ink/50">{formatUSD(l.revenueCents)} paid out</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-[32px] border border-line bg-white p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <h3 className="text-lg font-semibold">Recent Orders</h3>
            <Link href="/admin/orders" className="text-sm font-semibold">View all →</Link>
          </div>
          {recentOrders.length === 0 ? (
            <EmptyState title="No orders yet" hint="New deals will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase text-ink/50">
                    <th className="py-2 pr-2">Deal</th>
                    <th className="py-2 pr-2">Listing</th>
                    <th className="py-2 pr-2">Total</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-2">
                        <Link href={`/admin/orders/${o.id}`} className="font-bold">#{o.dealNumber}</Link>
                        <span className="block text-xs text-ink/50">{formatDate(o.createdAt)}</span>
                      </td>
                      <td className="max-w-40 truncate py-2.5 pr-2 font-semibold">{o.listingTitle}</td>
                      <td className="py-2.5 pr-2 font-bold">{formatUSD(o.totalCents)}</td>
                      <td className="py-2.5">
                        <Badge tone={o.status === "completed" ? "green" : o.status === "disputed" ? "coral" : "blue"}>
                          {o.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs font-semibold text-ink/45">
        <IconGrid className="h-4 w-4" /> {listingCount} listings · {userCount} users ·{" "}
        {openDisputes} open disputes
      </p>
    </div>
  );
}
