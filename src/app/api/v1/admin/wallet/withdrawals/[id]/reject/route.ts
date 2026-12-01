// POST /api/v1/admin/wallet/withdrawals/[id]/reject — { reason? }.
// Rejects a pending withdrawal: the payout is NOT sent and the debited
// amount is refunded to the user's wallet in the same transaction, so the
// ledger always reconciles to the balance.
import { z } from "zod";
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";
import { creditWallet } from "@/lib/wallet";

const Body = z.object({ reason: z.string().trim().max(500).optional() });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();
  const { id } = await params;

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);

  const tx = await prisma.walletTransaction.findUnique({ where: { id } });
  if (!tx) return notFound("Transaction not found");
  if (tx.type !== "withdraw" || tx.status !== "pending")
    return errResponse(
      "invalid_state",
      "Only a pending withdrawal can be rejected",
      409,
    );

  const refundCents = Math.abs(tx.amountCents);
  const updated = await prisma.$transaction(async (t) => {
    const failed = await t.walletTransaction.update({
      where: { id },
      data: {
        status: "failed",
        meta: {
          ...((tx.meta as Record<string, unknown> | null) ?? {}),
          rejectedBy: admin.id,
          rejectReason: parsed.data.reason ?? null,
        },
      },
    });
    await creditWallet(
      tx.userId,
      refundCents,
      "refund",
      tx.method,
      { reversalOf: id, reason: parsed.data.reason ?? "withdrawal rejected" },
      t,
    );
    return failed;
  });

  await audit("wallet.withdrawal.reject", admin.id, "wallet_transaction", id, {
    userId: tx.userId,
    amountCents: tx.amountCents,
    reason: parsed.data.reason ?? undefined,
  });
  return Response.json({ data: updated });
}
