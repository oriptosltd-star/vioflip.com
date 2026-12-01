import { prisma } from "@/lib/admin";
import { formatUSD, formatDateTime } from "../_components/format";
import { WalletAdjustForm } from "../_components/forms";
import { ActionButton } from "../_components/actions";
import { Badge, EmptyState } from "@/components/ui";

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
  searchParams: Promise<{ userId?: string; type?: string; view?: string }>;
}) {
  const sp = await searchParams;
  const view = sp.view === "withdrawals" ? "withdrawals" : "ledger";
  const where: Record<string, unknown> = {};
  if (sp.userId) where.userId = sp.userId;
  if (sp.type) where.type = sp.type;

  const [txs, pending] = await Promise.all([
    prisma.walletTransaction.findMany({
      where: where as never,
      include: {
        user: { select: { username: true } },
        order: { select: { dealNumber: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.walletTransaction.findMany({
      where: { type: "withdraw", status: "pending" },
      include: { user: { select: { username: true } } },
      orderBy: { createdAt: "asc" },
      take: 50,
    }),
  ]);

  const qs = new URLSearchParams();
  if (sp.userId) qs.set("userId", sp.userId);
  if (sp.type) qs.set("type", sp.type);
  const exportHref = `/api/v1/admin/wallet/export${qs.toString() ? `?${qs}` : ""}`;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-semibold">Wallet</h2>
          <p className="mt-1 text-sm text-ink/55">
            Every movement of money, with a payout queue and a CSV export.
          </p>
        </div>
        <a
          href={exportHref}
          className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white transition hover:bg-ink/85"
        >
          Export CSV
        </a>
      </div>

      <div className="mt-4 flex flex-wrap gap-1">
        <a
          href="/admin/wallet"
          aria-current={view === "ledger" ? "true" : undefined}
          className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
            view === "ledger" ? "bg-brand text-white" : "text-ink/55 hover:bg-brandsoft hover:text-ink"
          }`}
        >
          Ledger
        </a>
        <a
          href="/admin/wallet?view=withdrawals"
          aria-current={view === "withdrawals" ? "true" : undefined}
          className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
            view === "withdrawals" ? "bg-brand text-white" : "text-ink/55 hover:bg-brandsoft hover:text-ink"
          }`}
        >
          Withdrawals{pending.length > 0 ? ` (${pending.length})` : ""}
        </a>
      </div>

      {view === "withdrawals" ? (
        pending.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No pending withdrawals"
              hint="New payout requests will appear here for approval."
            />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-[32px] border border-line bg-white shadow-sm">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase text-ink/50">
                  <th className="px-4 py-3 pr-2">User</th>
                  <th className="px-2 py-3">Amount</th>
                  <th className="px-2 py-3">Method</th>
                  <th className="px-2 py-3">Requested</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pending.map((t) => (
                  <tr key={t.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 pr-2 font-bold text-ink">{t.user.username}</td>
                    <td className="px-2 py-3 font-bold text-ink">{formatUSD(Math.abs(t.amountCents))}</td>
                    <td className="px-2 py-3">{t.method}</td>
                    <td className="px-2 py-3">{formatDateTime(t.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1">
                        <ActionButton
                          label="Approve"
                          url={`/api/v1/admin/wallet/withdrawals/${t.id}/approve`}
                          confirmText="Mark as paid?"
                        />
                        <ActionButton
                          label="Reject + refund"
                          url={`/api/v1/admin/wallet/withdrawals/${t.id}/reject`}
                          danger
                          confirmText="Reject and refund the user?"
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <>
          <div className="mt-4">
            <WalletAdjustForm />
          </div>
          <form method="get" className="mt-4 flex flex-wrap gap-2">
            <input
              name="userId"
              defaultValue={sp.userId ?? ""}
              placeholder="User ID"
              className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
            />
            <select
              name="type"
              defaultValue={sp.type ?? ""}
              className="rounded-full border border-line bg-white px-4 py-2 text-sm outline-none focus:border-brand"
            >
              <option value="">All types</option>
              {TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <button className="rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0063d6]">
              Filter
            </button>
          </form>

          {txs.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="No transactions found" hint="Try a different filter." />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto rounded-[32px] border border-line bg-white shadow-sm">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase text-ink/50">
                    <th className="px-4 py-3 pr-2">User</th>
                    <th className="px-2 py-3">Deal</th>
                    <th className="px-2 py-3">Type</th>
                    <th className="px-2 py-3">Amount</th>
                    <th className="px-2 py-3">Balance after</th>
                    <th className="px-2 py-3">Method</th>
                    <th className="px-2 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.map((t) => (
                    <tr key={t.id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3 pr-2 font-semibold text-ink">{t.user.username}</td>
                      <td className="px-2 py-3">{t.order ? `#${t.order.dealNumber}` : "—"}</td>
                      <td className="px-2 py-3">{t.type}</td>
                      <td className="px-2 py-3 font-bold">{formatUSD(t.amountCents)}</td>
                      <td className="px-2 py-3">{formatUSD(t.balanceAfterCents)}</td>
                      <td className="px-2 py-3">{t.method}</td>
                      <td className="px-2 py-3">
                        <Badge
                          tone={
                            t.status === "completed"
                              ? "green"
                              : t.status === "failed"
                                ? "coral"
                                : "blue"
                          }
                        >
                          {t.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">{formatDateTime(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
