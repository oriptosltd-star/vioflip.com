// POST /api/v1/me/wallet/topup — { amountCents, method }.
// usdt_bep20: returns the platform deposit address + exact amount (extra
// cents = payment ID) and records a pending top-up for the watcher.
// Other methods: no auto top-up in v1 — creates a support-ticket-style
// pending record and returns instructions.
// Source: docs/api-data-model.md §2.5/§3.6, docs/escrow-payments.md.
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "../../../../../../lib/prisma";
import { requireUser } from "../../../../../../lib/auth";
import { errorJson, recordPendingTopup } from "../../../../../../lib/wallet";
import {
  depositAddressFor,
  isUsdtConfigured,
  MAX_TOPUP_CENTS,
  MIN_TOPUP_CENTS,
  USDT_NETWORK,
} from "../../../../../../lib/payments/usdt";
import { PAYMENT_METHODS } from "../../../../../../lib/payments/index";
import type { PaymentMethod } from "../../../../../../lib/payments/index";

const bodySchema = z.object({
  amountCents: z.number().int().min(MIN_TOPUP_CENTS).max(MAX_TOPUP_CENTS),
  method: z.enum([
    "usdt_bep20",
    "stripe",
    "paypal",
    "easypaisa",
    "asaanpay",
    "bank_transfer",
  ] as const),
});

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = bodySchema.safeParse(await req.json());
    if (!body.success) {
      return errorJson("invalid_body", "amountCents and method are required.", 422);
    }
    const { amountCents, method } = body.data;

    if (method === "usdt_bep20") {
      if (!isUsdtConfigured()) {
        return errorJson("usdt_not_configured", "USDT top-up is not configured.", 503);
      }
      const { address, exactAmountCents } = depositAddressFor(user.id, amountCents);
      const pending = await recordPendingTopup(
        user.id,
        amountCents,
        exactAmountCents,
        address,
      );
      return NextResponse.json({
        method: "usdt_bep20",
        network: USDT_NETWORK,
        address,
        amountCents,
        exactAmountCents,
        topupId: pending.id,
        status: "pending",
        note: "Send exactly the shown amount, USDT only, BEP20 only. Credit is automatic, about 1 minute after payment.",
      });
    }

    // Non-USDT methods: no auto top-up in v1. Record a support ticket so
    // the team can help with a local method (SupportTicket added by Module 2).
    const label =
      PAYMENT_METHODS.find((m) => m.id === (method as PaymentMethod))?.label ??
      method;
    const ticket = await (prisma as any).supportTicket.create({
      data: {
        userId: user.id,
        subject: `Top-up help: ${label}`,
        message: `Top-up request: ${amountCents} cents via ${label}.`,
        status: "open",
      },
    });
    return NextResponse.json({
      method,
      status: "pending_support",
      ticketId: ticket.id,
      message: `Top-up via ${label} is handled by support. Ticket ${ticket.id} created — the team will share payment instructions.`,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "unauthorized") {
      return errorJson("unauthorized", "Sign in required.", 401);
    }
    return errorJson("internal", "Could not create top-up.", 500);
  }
}
