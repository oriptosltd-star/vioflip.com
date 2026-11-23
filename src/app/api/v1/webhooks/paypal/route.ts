// POST /api/v1/webhooks/paypal — PayPal webhook (USA entity).
// Verification is via PayPal's verify-webhook-signature API against
// PAYPAL_WEBHOOK_ID (TO-CONFIGURE — see lib/payments/paypal.ts); until it
// is wired, verifyWebhookSignature fails closed and events are rejected
// with 401. Credits the wallet exactly once per capture/order id. Never
// crashes on unknown payloads.
import { NextResponse } from "next/server";
import { applyIncomingTopup } from "../../../../../lib/wallet";
import {
  isConfigured,
  verifyWebhookSignature,
} from "../../../../../lib/payments/paypal";

export async function POST(req: Request) {
  try {
    if (!isConfigured()) {
      return NextResponse.json({ ok: true, configured: false });
    }
    const raw = await req.text();
    // PayPal sends transmission headers; the local verifier uses the raw
    // body + webhook id until the API verification is wired.
    const signature = req.headers.get("paypal-transmission-sig");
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
    if (
      event?.event_type !== "CHECKOUT.ORDER.APPROVED" &&
      event?.event_type !== "PAYMENT.CAPTURE.COMPLETED"
    ) {
      return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
    }
    const resource = event?.resource ?? {};
    const value = resource?.amount?.value ?? resource?.purchase_units?.[0]?.amount?.value;
    const amountCents =
      value !== undefined ? Math.round(Number(value) * 100) : null;
    const txid =
      typeof resource?.id === "string" ? resource.id : undefined;
    if (!amountCents || amountCents <= 0) {
      return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
    }
    const result = await applyIncomingTopup({
      txid,
      amountCents,
      method: "paypal",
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
