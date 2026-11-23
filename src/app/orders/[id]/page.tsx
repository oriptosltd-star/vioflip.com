import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import EscrowSteps from "@/components/EscrowSteps";
import OrderActions, { type OrderView } from "@/components/OrderActions";
import { Badge, EmptyState } from "@/components/ui";
import { formatUSD, timeLeft } from "@/lib/format";
import type { EscrowStep } from "@/lib/escrow";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const db = getPrisma();
  if (!db) return <EmptyState title="Order unavailable" hint="Database not connected." />;
  let order: Prisma.OrderGetPayload<{
    include: { listing: true; buyer: true; seller: true; review: true };
  }> | null = null;
  try {
    order = await db.order.findUnique({
      where: { id },
      include: { listing: true, buyer: true, seller: true, review: true },
    });
  } catch {
    return <EmptyState title="Order unavailable" hint="Could not load this order." />;
  }
  if (!order) notFound();

  const user = await getCurrentUser();
  const role: "buyer" | "seller" | "other" =
    user?.id === order.buyerId ? "buyer" : user?.id === order.sellerId ? "seller" : "other";

  const view: OrderView = {
    id: order.id,
    dealNumber: order.dealNumber,
    status: order.status,
    escrowStep: order.escrowStep,
    disputeStatus: order.disputeStatus,
    disputeReason: order.disputeReason,
    isYouTube: order.listing.platform === "youtube",
    hasReview: order.review !== null,
  };

  const deliveryLeft = timeLeft(order.deliveryDeadlineAt);
  const confirmLeft = timeLeft(order.confirmDeadlineAt);
  const holdLeft = timeLeft(order.youtubeHoldUntilAt);

  return (
    <div className="space-y-6 pt-6">
      <div>
        <h1 className="text-3xl">Deal #{order.dealNumber}</h1>
        <p className="mt-1 text-sm text-gray-500">
          {order.listing.title} · {order.listing.platform}
        </p>
      </div>

      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <EscrowSteps current={order.escrowStep as EscrowStep} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="gray">{order.status.replaceAll("_", " ")}</Badge>
          {deliveryLeft && order.escrowStep !== "paid_out" ? <Badge tone="blue">Delivery: {deliveryLeft}</Badge> : null}
          {confirmLeft && order.escrowStep === "confirming" ? <Badge tone="blue">Check: {confirmLeft}</Badge> : null}
          {holdLeft && order.listing.platform === "youtube" && order.youtubeHoldUntilAt ? (
            <Badge tone="gray">YouTube hold: {holdLeft}</Badge>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Price</p>
          <p className="mt-1 text-xl font-black">{formatUSD(order.priceCents)}</p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total paid</p>
          <p className="mt-1 text-xl font-black">{formatUSD(order.totalCents)}</p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Seller payout</p>
          <p className="mt-1 text-xl font-black text-brand">{formatUSD(order.sellerPayoutCents)}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-bold text-gray-500">Buyer</p>
          <p className="mt-1 font-bold">{order.buyer.username}</p>
        </div>
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-bold text-gray-500">Seller</p>
          <p className="mt-1 font-bold">{order.seller.username}</p>
        </div>
      </div>

      {order.review ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-bold text-gray-500">Review</p>
          <p className="mt-1 font-bold">{order.review.rating}★</p>
          {order.review.comment ? <p className="mt-1 text-sm">{order.review.comment}</p> : null}
        </div>
      ) : null}

      <OrderActions order={view} role={role} />
    </div>
  );
}
