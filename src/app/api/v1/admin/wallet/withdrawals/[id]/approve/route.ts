// POST /api/v1/admin/wallet/withdrawals/[id]/approve — { txid? }.
// The user's balance was already debited when they requested the payout
// (status pending). Approving marks it completed: the team has sent the
// funds off-platform. Only a pending withdraw can be approved.
import { z } from "zod";
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";

const Body = z.object({ txid: z.string().trim().max(128).optional() });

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
      "Only a pending withdrawal can be approved",
      409,
    );

  const updated = await prisma.walletTransaction.update({
    where: { id },
    data: { status: "completed", txid: parsed.data.txid ?? tx.txid },
  });
  await audit("wallet.withdrawal.approve", admin.id, "wallet_transaction", id, {
    userId: tx.userId,
    amountCents: tx.amountCents,
    txid: parsed.data.txid ?? undefined,
  });
  return Response.json({ data: updated });
}
