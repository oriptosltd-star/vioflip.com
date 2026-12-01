// Full deal view: handover meta only — never the decrypted payload.
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/admin";
import { formatUSD, formatDateTime } from "../../_components/format";
import { ActionButton } from "../../_components/actions";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      listing: true,
      buyer: { select: { id: true, username: true, email: true, trustLevel: true } },
      seller: { select: { id: true, username: true, email: true, trustLevel: true } },
      handover: true,
      walletTransactions: { orderBy: { createdAt: "asc" } },
      review: true,
    },
  });
  if (!order) notFound();

  return (
    <div>
      <Link href="/admin/orders" className="text-sm font-bold text-[#0077FE]">
        ← Orders
      </Link>
      <h2 className="mt-2 text-2xl font-black italic">Deal #{order.dealNumber}</h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[#1B2530]/10 p-4">
          <h3 className="text-sm font-black italic">Deal</h3>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Status</dt><dd className="font-bold">{order.status}</dd></div>
            <div className="flex justify-between"><dt>Escrow step</dt><dd className="font-bold">{order.escrowStep}</dd></div>
            <div className="flex justify-between"><dt>Price</dt><dd>{formatUSD(order.priceCents)}</dd></div>
            <div className="flex justify-between"><dt>Buyer fee</dt><dd>{formatUSD(order.buyerFeeCents)}</dd></div>
            <div className="flex justify-between"><dt>Seller fee</dt><dd>{formatUSD(order.sellerFeeCents)}</dd></div>
            <div className="flex justify-between"><dt>Total paid</dt><dd className="font-bold">{formatUSD(order.totalCents)}</dd></div>
            <div className="flex justify-between"><dt>Seller payout</dt><dd>{formatUSD(order.sellerPayoutCents)}</dd></div>
            <div className="flex justify-between"><dt>Dispute</dt><dd className="font-bold">{order.disputeStatus}</dd></div>
            {order.disputeReason && (
              <div className="flex justify-between"><dt>Dispute reason</dt><dd>{order.disputeReason}</dd></div>
            )}
            <div className="flex justify-between"><dt>Delivery deadline</dt><dd>{formatDateTime(order.deliveryDeadlineAt)}</dd></div>
            <div className="flex justify-between"><dt>Confirm deadline</dt><dd>{formatDateTime(order.confirmDeadlineAt)}</dd></div>
            <div className="flex justify-between"><dt>YouTube hold until</dt><dd>{formatDateTime(order.youtubeHoldUntilAt)}</dd></div>
          </dl>
        </div>

        <div className="rounded-lg border border-[#1B2530]/10 p-4">
          <h3 className="text-sm font-black italic">Listing</h3>
          <dl className="mt-2 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Title</dt><dd className="font-bold">{order.listing.title}</dd></div>
            <div className="flex justify-between"><dt>Platform</dt><dd>{order.listing.platform}</dd></div>
            <div className="flex justify-between"><dt>Status</dt><dd>{order.listing.status}</dd></div>
            <div className="flex justify-between"><dt>Buyer</dt><dd>{order.buyer.username} ({order.buyer.trustLevel})</dd></div>
            <div className="flex justify-between"><dt>Seller</dt><dd>{order.seller.username} ({order.seller.trustLevel})</dd></div>
          </dl>
          <h3 className="mt-4 text-sm font-black italic">Handover</h3>
          {order.handover ? (
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex justify-between"><dt>Type</dt><dd className="font-bold">{order.handover.handoverType}</dd></div>
              <div className="flex justify-between"><dt>Delivered</dt><dd>{formatDateTime(order.handover.deliveredAt)}</dd></div>
              <div className="flex justify-between"><dt>Proof shots</dt><dd>{order.handover.proofScreenshots.length}</dd></div>
            </dl>
          ) : (
            <p className="mt-2 text-sm text-[#1B2530]/60">Not delivered yet.</p>
          )}
          {order.review && (
            <>
              <h3 className="mt-4 text-sm font-black italic">Review</h3>
              <p className="mt-1 text-sm">
                {order.review.rating}/5 — {order.review.comment ?? "No comment"}
              </p>
            </>
          )}
        </div>
      </div>

      <h3 className="mt-6 text-sm font-black italic">Wallet ledger</h3>
      {order.walletTransactions.length === 0 ? (
        <p className="mt-2 text-sm text-[#1B2530]/60">No transactions.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-2 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Type</th>
              <th className="py-2 pr-2">Amount</th>
              <th className="py-2 pr-2">Balance after</th>
              <th className="py-2 pr-2">Status</th>
              <th className="py-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {order.walletTransactions.map((t) => (
              <tr key={t.id} className="border-b">
                <td className="py-2 pr-2">{t.type}</td>
                <td className="py-2 pr-2">{formatUSD(t.amountCents)}</td>
                <td className="py-2 pr-2">{formatUSD(t.balanceAfterCents)}</td>
                <td className="py-2 pr-2">{t.status}</td>
                <td className="py-2">{formatDateTime(t.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {order.disputeStatus === "open" && (
          <>
            <ActionButton
              label="Refund buyer"
              url={`/api/v1/admin/disputes/${order.id}/resolve`}
              body={{ outcome: "refund" }}
              danger
              confirmText="Refund buyer?"
            />
            <ActionButton
              label="Release to seller"
              url={`/api/v1/admin/disputes/${order.id}/resolve`}
              body={{ outcome: "release" }}
              confirmText="Release to seller?"
            />
          </>
        )}
        {order.status !== "completed" &&
          order.status !== "refunded" &&
          order.status !== "cancelled" && (
            <ActionButton
              label="Cancel order"
              url={`/api/v1/admin/orders/${order.id}/cancel`}
              danger
              confirmText="Cancel order and refund buyer?"
            />
          )}
      </div>
    </div>
  );
}
