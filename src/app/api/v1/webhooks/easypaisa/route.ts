// POST /api/v1/webhooks/easypaisa — Easypaisa merchant webhook.
// Verifies the provider signature with EASYPAISA_WEBHOOK_SECRET when set.
// Exact payload shape is TO-CONFIGURE from the official Easypaisa merchant
// docs; extraction below tries the common field names defensively.
// Credits the wallet exactly once per transaction reference. Never crashes
// on unknown payloads.
import { NextResponse } from "next/server";
import { applyIncomingTopup } from "../../../../../lib/wallet";
import {
  isConfigured,
  verifyWebhookSignature,
} from "../../../../../lib/payments/easypaisa";

export async function POST(req: Request) {
  try {
    if (!isConfigured()) {
      return NextResponse.json({ ok: true, configured: false });
    }
    const raw = await req.text();
    const signature =
      req.headers.get("x-easypaisa-signature") ??
      req.headers.get("x-signature");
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
    const status = String(
      event?.status ?? event?.payment_status ?? event?.result ?? "",
    ).toLowerCase();
    if (status && !["success", "successful", "completed", "paid"].includes(status)) {
      return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
    }
    const amountCents =
      typeof event?.amount_cents === "number"
        ? event.amount_cents
        : typeof event?.amount === "number"
          ? Math.round(event.amount * 100)
          : null;
    const txid =
      event?.txid ?? event?.transaction_id ?? event?.reference ?? undefined;
    if (!amountCents || amountCents <= 0) {
      return NextResponse.json({ ok: true, credited: false, reason: "ignored" });
    }
    const result = await applyIncomingTopup({
      txid: typeof txid === "string" ? txid : undefined,
      amountCents,
      method: "easypaisa",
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
