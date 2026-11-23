// POST /api/v1/admin/wallet/adjust — admin credit/debit with a ledger row.
// Uses Module 3's shared wallet helpers (src/lib/wallet.ts).
import { z } from "zod";
import {
  adminOrNull,
  audit,
  errResponse,
  forbidden,
  notFound,
  prisma,
} from "@/lib/admin";
import { creditWallet, debitWallet } from "@/lib/wallet";

const Body = z.object({
  userId: z.string().min(1),
  amountCents: z.number().int().refine((n) => n !== 0, "Amount cannot be 0"),
  reason: z.string().min(1).max(300),
});

export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return forbidden();

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return errResponse("validation", "Invalid body", 422);
  const { userId, amountCents, reason } = parsed.data;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return notFound("User not found");

  try {
    const tx =
      amountCents > 0
        ? await creditWallet(userId, amountCents, "topup", "local", {
            reason,
            adminId: admin.id,
            adjustment: true,
          })
        : await debitWallet(userId, -amountCents, "withdraw", "local", {
            reason,
            adminId: admin.id,
            adjustment: true,
          });

    await audit("wallet.adjust", admin.id, "user", userId, {
      amountCents,
      reason,
    });
    return Response.json({ data: tx }, { status: 201 });
  } catch (e) {
    if (e instanceof Error && e.message === "insufficient_balance")
      return errResponse("conflict", "Insufficient balance", 409);
    throw e;
  }
}
