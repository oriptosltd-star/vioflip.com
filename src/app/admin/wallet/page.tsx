import { prisma } from "@/lib/admin";
import { formatUSD, formatDateTime } from "../_components/format";
import { WalletAdjustForm } from "../_components/forms";

const TYPES = [
  "topup",
  "escrow_hold",
  "escrow_release",
  "payout",
  "withdraw",
  "refund",
  "fee",
];

export default async function AdminWalletPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string; type?: string }>;
}) {
  const sp = await searchParams;
  const where: Record<string, unknown> = {};
  if (sp.userId) where.userId = sp.userId;
  if (sp.type) where.type = sp.type;

  const txs = await prisma.walletTransaction.findMany({
    where: where as never,
    include: {
      user: { select: { username: true } },
      order: { select: { dealNumber: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <div>
      <h2 className="text-2xl font-black italic">Wallet ledger</h2>
      <div className="mt-4">
        <WalletAdjustForm />
      </div>
      <form method="get" className="mt-4 flex flex-wrap gap-2">
        <input
          name="userId"
          defaultValue={sp.userId ?? ""}
          placeholder="User ID"
          className="rounded-md border border-[#1B2530]/20 px-3 py-2 text-sm"
        />
        <select
          name="type"
          defaultValue={sp.type ?? ""}
          className="rounded-md border border-[#1B2530]/20 px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <button className="rounded-md bg-[#0077FE] px-4 py-2 text-sm font-bold text-white">
          Filter
        </button>
      </form>

      {txs.length === 0 ? (
        <p className="mt-6 text-sm text-[#1B2530]/60">No transactions found.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
        <table className="mt-4 w-full min-w-[720px] text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase text-[#1B2530]/60">
              <th className="py-2 pr-2">User</th>
              <th className="py-2 pr-2">Deal</th>
              <th className="py-2 pr-2">Type</th>
              <th className="py-2 pr-2">Amount</th>
              <th className="py-2 pr-2">Balance after</th>
              <th className="py-2 pr-2">Method</th>
              <th className="py-2 pr-2">Status</th>
              <th className="py-2">Date</th>
            </tr>
          </thead>
          <tbody>
            {txs.map((t) => (
              <tr key={t.id} className="border-b">
                <td className="py-2 pr-2">{t.user.username}</td>
                <td className="py-2 pr-2">{t.order ? `#${t.order.dealNumber}` : "—"}</td>
                <td className="py-2 pr-2">{t.type}</td>
                <td className="py-2 pr-2 font-bold">{formatUSD(t.amountCents)}</td>
                <td className="py-2 pr-2">{formatUSD(t.balanceAfterCents)}</td>
                <td className="py-2 pr-2">{t.method}</td>
                <td className="py-2 pr-2">{t.status}</td>
                <td className="py-2">{formatDateTime(t.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
