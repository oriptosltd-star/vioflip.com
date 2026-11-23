import Link from "next/link";
import { getPrisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import TrustBadge from "@/components/TrustBadge";
import { Badge, EmptyState } from "@/components/ui";
import { formatUSD } from "@/lib/format";

export const dynamic = "force-dynamic";

const RANGES: { value: string; days: number; label: string }[] = [
  { value: "7d", days: 7, label: "7 days" },
  { value: "30d", days: 30, label: "30 days" },
  { value: "90d", days: 90, label: "90 days" },
];

export default async function DashboardPage(props: {
  searchParams: Promise<{ range?: string }>;
}) {
  const sp = await props.searchParams;
  const range = RANGES.find((r) => r.value === sp.range) ?? RANGES[1];
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="pt-6">
        <h1 className="mb-6 text-3xl">Dashboard</h1>
        <EmptyState title="Sign in to see your dashboard" actionHref="/auth/signin" actionLabel="Sign in" />
      </div>
    );
  }
  const db = getPrisma();
  let me: Awaited<ReturnType<NonNullable<typeof db>["user"]["findUnique"]>> = null;
  let myListings: Awaited<ReturnType<NonNullable<typeof db>["listing"]["findMany"]>> = [];
  let sales: Awaited<ReturnType<NonNullable<typeof db>["order"]["findMany"]>> = [];
  if (db) {
    try {
      const since = new Date();
      since.setDate(since.getDate() - range.days);
      [me, myListings, sales] = await Promise.all([
        db.user.findUnique({ where: { id: user.id } }),
        db.listing.findMany({ where: { sellerId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
        db.order.findMany({
          where: { sellerId: user.id, createdAt: { gte: since } },
          orderBy: { createdAt: "desc" },
        }),
      ]);
    } catch {
      myListings = [];
      sales = [];
    }
  }
  if (!me) {
    return (
      <div className="pt-6">
        <h1 className="mb-6 text-3xl">Dashboard</h1>
        <EmptyState title="Profile not found" hint="Your account record is missing." />
      </div>
    );
  }

  const completed = sales.filter((o) => o.status === "completed");
  const earnings = completed.reduce((sum, o) => sum + o.sellerPayoutCents, 0);
  const views = myListings.reduce((sum, l) => sum + l.views, 0);
  const chats = myListings.reduce((sum, l) => sum + l.chatCount, 0);

  return (
    <div className="space-y-6 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">Dashboard</h1>
        <Link href="/sell" className="rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0063d6]">
          + New listing
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Sales ({range.label})</p>
          <p className="mt-1 text-2xl font-black">{formatUSD(earnings)}</p>
          <p className="text-sm text-gray-500">{completed.length} completed deals</p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Wallet</p>
          <p className="mt-1 text-2xl font-black text-brand">{formatUSD(me.walletBalanceCents)}</p>
          <Link href="/wallet" className="text-sm font-bold">Top up</Link>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Trust level</p>
          <div className="mt-2"><TrustBadge level={me.trustLevel} /></div>
          <p className="mt-1 text-sm text-gray-500">{me.completedDeals} deals · {me.ratingAvg ? `${Number(me.ratingAvg.toString()).toFixed(1)}★` : "no rating"}</p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Shop insights ({range.label})</p>
          <p className="mt-1 text-2xl font-black">{views} views</p>
          <p className="text-sm text-gray-500">{chats} chats · {sales.length} orders</p>
        </div>
      </div>

      <div className="flex gap-2">
        {RANGES.map((r) => (
          <Link
            key={r.value}
            href={`/dashboard?range=${r.value}`}
            className={`rounded-lg px-3 py-2 text-sm font-bold ${r.value === range.value ? "bg-brand text-white" : "bg-gray-100 text-ink"}`}
          >
            {r.label}
          </Link>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-xl">My listings</h2>
        {myListings.length === 0 ? (
          <EmptyState title="No listings yet" actionHref="/sell" actionLabel="Create a listing" />
        ) : (
          <ul className="divide-y divide-gray-100">
            {myListings.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <Link href={`/listing/${l.id}`} className="font-bold text-ink">{l.title}</Link>
                <span className="flex items-center gap-2">
                  <Badge tone={l.status === "live" ? "green" : "gray"}>{l.status}</Badge>
                  <span className="font-black text-brand">{formatUSD(l.priceCents)}</span>
                  <span className="text-sm text-gray-500">{l.views} views</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
