// Stripe — UK entity, configurable, OFF by default.
// Source: docs/escrow-payments.md. Stripe does not operate in Pakistan; the
// entity is UK. v1 status: integration stub (the Stripe SDK is not installed
// in v1, and no live calls are made). This module NEVER throws
// "not implemented": when unconfigured it returns { configured: false, message }.
//
// Env: STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET.
//
// Documented request/response shape (Stripe docs: stripe.com/docs):
//   createCheckout input:  { userId, amountCents (USD minor units), orderId?,
//                            successUrl?, cancelUrl? }
//   createCheckout output: { configured, checkoutUrl?, sessionId?, message }
//   webhook: Stripe POSTs an event; verify the `stripe-signature` header
//   with STRIPE_WEBHOOK_SECRET (HMAC-SHA256 over `timestamp.payload`,
//   scheme "v1" — see Stripe docs). Until the SDK/live call is wired, the
//   webhook route accepts the event only when the signature verifies.

import { createHmac, timingSafeEqual } from "node:crypto";

export const STRIPE_CURRENCY = "USD";
export const STRIPE_ENTITY = "UK";

export function isConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export interface StripeCheckoutInput {
  userId: string;
  amountCents: number;
  orderId?: string;
  successUrl?: string;
  cancelUrl?: string;
}

export interface StripeCheckoutResult {
  configured: boolean;
  checkoutUrl: string | null;
  sessionId: string | null;
  message: string;
}

export async function createCheckout(
  _input: StripeCheckoutInput,
): Promise<StripeCheckoutResult> {
  if (!isConfigured()) {
    return {
      configured: false,
      checkoutUrl: null,
      sessionId: null,
      message:
        "Stripe is not configured. Set STRIPE_SECRET_KEY (UK entity) to enable it, then wire the Checkout Session call.",
    };
  }
  // Keys present but the live call is not wired in v1 (no Stripe SDK).
  return {
    configured: true,
    checkoutUrl: null,
    sessionId: null,
    message:
      "Stripe keys are present, but the live Checkout Session call is not wired in v1. Install the Stripe SDK and create the session per Stripe docs.",
  };
}

// Stripe webhook signature: header `stripe-signature` is
// `t=<timestamp>,v1=<hmac>` where hmac = HMAC-SHA256(secret, `${t}.${payload}`).
// Verifies the v1 scheme; fails closed when secret/signature are missing.
// Note: Stripe tolerates ~5 min clock skew — the route should also reject
// stale timestamps; see the webhook route.
export function verifyWebhookSignature(
  rawBody: string | Buffer,
  signatureHeader: string | null | undefined,
): boolean {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;
  const body = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const [k, ...rest] = p.split("=");
      return [k.trim(), rest.join("=").trim()];
    }),
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;
  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${body}`)
    .digest("hex");
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(v1, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
