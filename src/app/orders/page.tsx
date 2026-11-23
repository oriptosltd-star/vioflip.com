import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import EscrowSteps from "@/components/EscrowSteps";
import { Badge, EmptyState } from "@/components/ui";
import { formatUSD, timeLeft } from "@/lib/format";
import type { EscrowStep } from "@/lib/escrow";

export const dynamic = "force-dynamic";

export default async function OrdersPage(props: {
  searchParams: Promise<{ type?: string }>;
}) {
  const sp = await props.searchParams;
  const type = sp.type === "selling" ? "selling" : "buying";
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="pt-6">
        <h1 className="mb-6 text-3xl">Orders</h1>
        <EmptyState title="Sign in to see orders" actionHref="/auth/signin" actionLabel="Sign in" />
      </div>
    );
  }
  const db = getPrisma();
  let orders: Prisma.OrderGetPayload<{
    include: { listing: true; buyer: true; seller: true };
  }>[] = [];
  if (db) {
    try {
      orders = await db.order.findMany({
        where: type === "buying" ? { buyerId: user.id } : { sellerId: user.id },
        include: { listing: true, buyer: true, seller: true },
        orderBy: { createdAt: "desc" },
        take: 50,
      });
    } catch {
      orders = [];
    }
  }

  return (
    <div className="space-y-6 pt-6">
      <h1 className="text-3xl">Orders</h1>
      <div className="flex gap-2">
        <Link
          href="/orders?type=buying"
          className={`rounded-lg px-4 py-2 text-sm font-bold ${type === "buying" ? "bg-brand text-white" : "bg-gray-100 text-ink"}`}
        >
          Buying
        </Link>
        <Link
          href="/orders?type=selling"
          className={`rounded-lg px-4 py-2 text-sm font-bold ${type === "selling" ? "bg-brand text-white" : "bg-gray-100 text-ink"}`}
        >
          Selling
        </Link>
      </div>
      {orders.length === 0 ? (
        <EmptyState title="No orders yet" hint={type === "buying" ? "Buy a listing to start a deal." : "Sell a listing to start a deal."} actionHref="/marketplace" actionLabel="Browse marketplace" />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => {
            const left = timeLeft(o.escrowStep === "confirming" ? o.confirmDeadlineAt : o.deliveryDeadlineAt);
            return (
              <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-2xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-ink">Deal #{o.dealNumber} — {o.listing.title}</p>
                  <span className="font-black text-brand">{formatUSD(o.totalCents)}</span>
                </div>
                <div className="mt-3">
                  <EscrowSteps current={o.escrowStep as EscrowStep} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone="gray">{o.status.replaceAll("_", " ")}</Badge>
                  {o.disputeStatus === "open" ? <Badge tone="coral">Dispute open</Badge> : null}
                  {left && o.status !== "completed" && o.status !== "refunded" && o.status !== "cancelled" ? (
                    <Badge tone="blue">{left}</Badge>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
