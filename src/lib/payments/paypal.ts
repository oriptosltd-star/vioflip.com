// PayPal — USA entity, configurable, OFF by default.
// Source: docs/escrow-payments.md. PayPal receiving/withdrawing in Pakistan
// remains restricted; the entity is USA. v1 status: integration stub (the
// PayPal SDK is not installed in v1, and no live calls are made). This
// module NEVER throws "not implemented": when unconfigured it returns
// { configured: false, message }.
//
// Env: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID.
//
// Documented request/response shape (PayPal docs: developer.paypal.com):
//   createCheckout input:  { userId, amountCents (USD minor units), orderId?,
//                            returnUrl?, cancelUrl? }
//   createCheckout output: { configured, checkoutUrl?, orderId?, message }
//   webhook: PayPal POSTs an event; verify it server-side against
//   PAYPAL_WEBHOOK_ID (PayPal's verify-webhook-signature API —
//   TO-CONFIGURE from PayPal docs). Until wired, the webhook route accepts
//   the event only when verification succeeds.

import { createHmac, timingSafeEqual } from "node:crypto";

export const PAYPAL_CURRENCY = "USD";
export const PAYPAL_ENTITY = "USA";

export function isConfigured(): boolean {
  return Boolean(
    process.env.PAYPAL_CLIENT_ID?.trim() &&
      process.env.PAYPAL_CLIENT_SECRET?.trim(),
  );
}

export interface PayPalCheckoutInput {
  userId: string;
  amountCents: number;
  orderId?: string;
  returnUrl?: string;
  cancelUrl?: string;
}

export interface PayPalCheckoutResult {
  configured: boolean;
  checkoutUrl: string | null;
  orderId: string | null;
  message: string;
}

export async function createCheckout(
  _input: PayPalCheckoutInput,
): Promise<PayPalCheckoutResult> {
  if (!isConfigured()) {
    return {
      configured: false,
      checkoutUrl: null,
      orderId: null,
      message:
        "PayPal is not configured. Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET (USA entity) to enable it, then wire the Orders API call.",
    };
  }
  // Keys present but the live call is not wired in v1 (no PayPal SDK).
  return {
    configured: true,
    checkoutUrl: null,
    orderId: null,
    message:
      "PayPal keys are present, but the live Orders API call is not wired in v1. Wire it per PayPal developer docs.",
  };
}

// PayPal webhook verification is a server-side API call
// (verify-webhook-signature) against PAYPAL_WEBHOOK_ID — TO-CONFIGURE.
// This local fallback only does a constant-time HMAC comparison when a
// shared secret is supplied; it returns false unless both a secret and a
// signature are provided, so the route fails closed until the real
// verification is wired.
export function verifyWebhookSignature(
  rawBody: string | Buffer,
  signature: string | null | undefined,
  secret?: string,
): boolean {
  const effectiveSecret = (secret ?? process.env.PAYPAL_WEBHOOK_ID ?? "").trim();
  if (!effectiveSecret || !signature) return false;
  const body = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");
  const expected = createHmac("sha256", effectiveSecret).update(body).digest("hex");
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature.trim(), "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
