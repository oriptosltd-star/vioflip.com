// POST /api/v1/webhooks/stripe — Stripe webhook (UK entity).
// Verifies the `stripe-signature` header when STRIPE_WEBHOOK_SECRET is set.
// Credits the wallet exactly once per payment-intent id. Never crashes on
// unknown payloads: unparseable/unmatched events return 200 { ok: true }.
import { NextResponse } from "next/server";
import { applyIncomingTopup } from "../../../../../lib/wallet";
import {
  isConfigured,
  verifyWebhookSignature,
} from "../../../../../lib/payments/stripe";

export async function POST(req: Request) {
  try {
    if (!isConfigured()) {
      return NextResponse.json({ ok: true, configured: false });
    }
    const raw = await req.text();
    const signature = req.headers.get("stripe-signature");
    if (!verifyWebhookSignature(raw, signature)) {
      return NextResponse.json(
        { error: { code: "bad_signature", message: "Invalid signature." } },
        { status: 401 },
      );
    }
    let event: any;
    try {
      event = JSON.parse(raw);
    } catch {
      return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
    }
    // Only payment completions credit the wallet.
    if (
      event?.type !== "checkout.session.completed" &&
      event?.type !== "payment_intent.succeeded"
    ) {
      return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
    }
    const obj = event?.data?.object ?? {};
    const amountCents =
      typeof obj.amount_total === "number"
        ? obj.amount_total
        : typeof obj.amount === "number"
          ? obj.amount
          : null;
    const txid =
      typeof obj.payment_intent === "string"
        ? obj.payment_intent
        : typeof obj.id === "string"
          ? obj.id
          : undefined;
    if (!amountCents || amountCents <= 0) {
      return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
    }
    const result = await applyIncomingTopup({
      txid,
      amountCents,
      method: "stripe",
    });
    return NextResponse.json({
      ok: true,
      credited: result.credited,
      transactionId: result.transaction?.id ?? null,
    });
  } catch {
    return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
  }
}
