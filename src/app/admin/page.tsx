import Link from "next/link";
import { prisma } from "@/lib/admin";
import { formatUSD } from "./_components/format";

function Card({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href?: string;
}) {
  const inner = (
    <>
      <div className="text-xs font-bold uppercase tracking-wide text-[#1B2530]/60">
        {label}
      </div>
      <div className="mt-1 text-2xl font-black italic text-[#1B2530]">{value}</div>
    </>
  );
  return (
    <div className="rounded-lg border border-[#1B2530]/10 bg-white p-4 shadow-sm">
      {href ? <Link href={href}>{inner}</Link> : inner}
    </div>
  );
}

export default async function AdminOverviewPage() {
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

  return (
    <div>
      <h2 className="text-2xl font-black italic">Overview</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <Card label="Gross volume" value={formatUSD(volumeAgg._sum.totalCents ?? 0)} />
        <Card
          label="Fees collected"
          value={formatUSD(
            (feesAgg._sum.buyerFeeCents ?? 0) + (feesAgg._sum.sellerFeeCents ?? 0),
          )}
        />
        <Card label="Users" value={String(userCount)} href="/admin/users" />
        <Card label="Listings" value={String(listingCount)} href="/admin/listings" />
        <Card label="Live listings" value={String(liveListings)} href="/admin/listings?status=live" />
        <Card
          label="Pending review"
          value={String(pendingListings)}
          href="/admin/listings?status=pending_review"
        />
        <Card label="Orders" value={String(orderCount)} href="/admin/orders" />
        <Card
          label="Open disputes"
          value={String(openDisputes)}
          href="/admin/orders?dispute=open"
        />
        <Card label="Open reports" value={String(openReports)} href="/admin/reports?status=open" />
        <Card label="Open tickets" value={String(openTickets)} href="/admin/tickets?status=open" />
      </div>
    </div>
  );
}
