// POST /api/v1/me/wallet/topup/verify-txid — { txid, amountCents? }.
// Fallback when a different amount arrived: the TXID is recorded for
// manual safety-wait credit. Never auto-credits (no live chain RPC in v1).
// Source: docs/api-data-model.md §2.5, docs/escrow-payments.md.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../../lib/prisma";
import { requireUser } from "../../../../../../../lib/auth";
import { errorJson } from "../../../../../../../lib/wallet";
import { verifyTxid } from "../../../../../../../lib/payments/usdt";

const bodySchema = z.object({
  txid: z.string().trim().min(10).max(128),
  amountCents: z.number().int().positive().optional(),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = bodySchema.safeParse(await req.json());
    if (!body.success) {
      return errorJson("invalid_body", "txid is required.", 422);
    }
    const { txid, amountCents } = body.data;

    // Already credited under this TXID? Report it, don't double-credit.
    const existing = await prisma.walletTransaction.findFirst({
      where: { userId: user.id, txid, type: "topup", status: "completed" },
    });
    if (existing) {
      return NextResponse.json({
        status: "already_credited",
        transactionId: existing.id,
        amountCents: existing.amountCents,
        message: "This TXID was already credited.",
      });
    }

    const result = verifyTxid(txid);
    const record = await prisma.walletTransaction.create({
      data: {
        userId: user.id,
        type: "topup",
        amountCents: amountCents ?? 0,
        balanceAfterCents: 0, // pending: balance unchanged until credited
        method: "usdt_bep20",
        txid,
        status: "pending",
        meta: {
          needsReview: true,
          reviewStatus: result.status,
          note: result.message,
        },
      },
    });
    return NextResponse.json({
      status: result.status,
      transactionId: record.id,
      txid: result.txid,
      message: result.message,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "unauthorized") {
      return errorJson("unauthorized", "Sign in required.", 401);
    }
    return errorJson("internal", "Could not record TXID.", 500);
  }
}
