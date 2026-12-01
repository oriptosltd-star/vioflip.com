import Link from "next/link";
import { prisma } from "@/lib/admin";
import { formatUSD, formatDate } from "../_components/format";
import { ActionButton } from "../_components/actions";

const STATUSES = [
  "escrow_paid",
  "delivering",
  "awaiting_confirmation",
  "safety_review",
  "completed",
  "refunded",
  "disputed",
  "cancelled",
];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; dispute?: string }>;
}) {
  const sp = await searchParams;
  const where: Record<string, unknown> = {};
  if (sp.status) where.status = sp.status;
  if (sp.dispute === "open") where.disputeStatus = "open";
  if (sp.dispute === "resolved")
    where.disputeStatus = { in: ["resolved_refund", "resolved_release"] };

  const orders = await prisma.order.findMany({
    where: where as never,
    include: {
      listing: { select: { title: true } },
      buyer: { select: { username: true } },
      seller: { select: { username: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h2 className="text-2xl font-semibold">Orders</h2>
      <form method="get" className="mt-4 flex flex-wrap gap-2">
        <select
          name="status"
          defaultValue={sp.status ?? ""}
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          name="dispute"
          defaultValue={sp.dispute ?? ""}
          className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
        >
          <option value="">All disputes</option>
          <option value="open">Open disputes</option>
          <option value="resolved">Resolved disputes</option>
        </select>
        <button className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0063d6]">
          Filter
        </button>
      </form>

      {orders.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No orders found.</p>
      ) : (
        <div className="overflow-x-auto rounded-[32px] border border-line bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">Deal</th>
              <th className="py-2 pr-2">Listing</th>
              <th className="py-2 pr-2">Buyer</th>
              <th className="py-2 pr-2">Seller</th>
              <th className="py-2 pr-2">Total</th>
              <th className="py-2 pr-2">Status</th>
              <th className="py-2 pr-2">Dispute</th>
              <th className="py-2 pr-2">Created</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-b">
                <td className="py-2 pr-2 font-bold">
                  <Link href={`/admin/orders/${o.id}`} className="text-[#0077FE]">
                    #{o.dealNumber}
                  </Link>
                </td>
                <td className="py-2 pr-2">{o.listing.title}</td>
                <td className="py-2 pr-2">{o.buyer.username}</td>
                <td className="py-2 pr-2">{o.seller.username}</td>
                <td className="py-2 pr-2">{formatUSD(o.totalCents)}</td>
                <td className="py-2 pr-2">{o.status}</td>
                <td className="py-2 pr-2">{o.disputeStatus}</td>
                <td className="py-2 pr-2">{formatDate(o.createdAt)}</td>
                <td className="py-2">
                  <span className="flex flex-wrap gap-1">
                    {o.disputeStatus === "open" && (
                      <>
                        <ActionButton
                          label="Refund"
                          url={`/api/v1/admin/disputes/${o.id}/resolve`}
                          body={{ outcome: "refund" }}
                          danger
                          confirmText="Refund buyer?"
                        />
                        <ActionButton
                          label="Release"
                          url={`/api/v1/admin/disputes/${o.id}/resolve`}
                          body={{ outcome: "release" }}
                          confirmText="Release to seller?"
                        />
                      </>
                    )}
                    {o.status !== "completed" &&
                      o.status !== "refunded" &&
                      o.status !== "cancelled" && (
                        <ActionButton
                          label="Cancel"
                          url={`/api/v1/admin/orders/${o.id}/cancel`}
                          danger
                          confirmText="Cancel order and refund buyer?"
                        />
                      )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
