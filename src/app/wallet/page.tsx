import { getPrisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import WalletForms from "@/components/WalletForms";
import { EmptyState } from "@/components/ui";
import { formatUSD } from "@/lib/format";

export const dynamic = "force-dynamic";

const TYPE_LABELS: Record<string, string> = {
  topup: "Top up",
  escrow_hold: "Escrow hold",
  escrow_release: "Escrow release",
  payout: "Payout",
  withdraw: "Withdraw",
  refund: "Refund",
  fee: "Fee",
};

export default async function WalletPage(props: {
  searchParams: Promise<{ topup?: string }>;
}) {
  await props.searchParams;
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="pt-6">
        <h1 className="mb-6 text-3xl">Wallet</h1>
        <EmptyState title="Sign in to see your wallet" actionHref="/auth/signin" actionLabel="Sign in" />
      </div>
    );
  }
  const db = getPrisma();
  let balance = 0;
  let txs: Awaited<ReturnType<NonNullable<typeof db>["walletTransaction"]["findMany"]>> = [];
  if (db) {
    try {
      const me = await db.user.findUnique({ where: { id: user.id }, select: { walletBalanceCents: true } });
      balance = me?.walletBalanceCents ?? 0;
      txs = await db.walletTransaction.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      });
    } catch {
      txs = [];
    }
  }

  return (
    <div className="space-y-6 pt-6">
      <h1 className="text-3xl">Wallet</h1>
      <div className="rounded-2xl bg-ink p-6 text-white">
        <p className="text-sm font-bold text-gray-400">Balance</p>
        <p className="mt-1 text-4xl font-black">{formatUSD(balance)}</p>
        <p className="mt-1 text-sm text-gray-400">1 USDT = $1 · Top up and withdraw are free.</p>
      </div>
      <WalletForms />
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-xl">Transactions</h2>
        {txs.length === 0 ? (
          <p className="text-sm text-gray-500">No transactions yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {txs.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-3">
                <span>
                  <span className="block text-sm font-bold text-ink">{TYPE_LABELS[t.type] ?? t.type}</span>
                  <span className="block text-xs text-gray-500">
                    {new Date(t.createdAt).toLocaleDateString()} · {t.status}
                    {t.txid ? ` · ${t.txid.slice(0, 12)}…` : ""}
                  </span>
                </span>
                <span className={`text-sm font-black ${t.amountCents >= 0 ? "text-green-700" : "text-coral"}`}>
                  {t.amountCents >= 0 ? "+" : ""}
                  {formatUSD(t.amountCents)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
