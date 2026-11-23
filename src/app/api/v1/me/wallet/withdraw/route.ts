// POST /api/v1/me/wallet/withdraw — { amountCents, address, method }.
// Free. Debits the wallet into a pending payout; the team sends the funds
// and the user is notified. Ownership: only the caller's own wallet.
// Source: docs/api-data-model.md §2.5/§3.6, docs/escrow-payments.md.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import { requireUser } from "../../../../../../lib/auth";
import { debitWallet, errorJson } from "../../../../../../lib/wallet";
import { isValidBep20Address } from "../../../../../../lib/payments/usdt";

const bodySchema = z.object({
  amountCents: z.number().int().positive().max(1_000_000_000),
  address: z.string().trim().min(10).max(128),
  method: z.literal("usdt_bep20"),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = bodySchema.safeParse(await req.json());
    if (!body.success) {
      return errorJson(
        "invalid_body",
        "amountCents, a valid BEP20 address and method usdt_bep20 are required.",
        422,
      );
    }
    const { amountCents, address, method } = body.data;
    if (!isValidBep20Address(address)) {
      return errorJson("invalid_address", "Not a valid USDT BEP20 address.", 422);
    }
    let payout;
    try {
      payout = await debitWallet(user.id, amountCents, "withdraw", method, {
        address,
        network: "BEP20",
      }, undefined, { status: "pending" });
    } catch (e) {
      if (e instanceof Error && e.message === "insufficient_balance") {
        return errorJson("insufficient_balance", "Wallet balance is too low.", 402);
      }
      throw e;
    }
    // Notification: Module 6's notify() (src/lib/notify.ts) is not in place
    // yet — write the Notification row directly until then (see report).
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: "payment",
        title: "Withdrawal requested",
        refType: "wallet_transaction",
        refId: payout.id,
      },
    });
    return NextResponse.json({
      status: "pending",
      transactionId: payout.id,
      amountCents,
      address,
      method,
      message: "Withdrawal requested. The team will send the funds.",
    });
  } catch (e) {
    if (e instanceof Error && e.message === "unauthorized") {
      return errorJson("unauthorized", "Sign in required.", 401);
    }
    return errorJson("internal", "Could not create withdrawal.", 500);
  }
}
