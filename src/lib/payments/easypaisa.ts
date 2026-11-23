// Easypaisa (official merchant API) — Pakistan payments, configurable, OFF by
// default. Source: docs/escrow-payments.md (decided 2026-11-18: Easypaisa
// official + AsaanPay; NOT Kpaisa/Flux Pay/ZurvaPay).
// v1 status: integration stub. No live calls are made: env keys are absent
// in v1, and the provider endpoint URLs / request signing scheme are
// TO-CONFIGURE from the official Easypaisa merchant documentation before
// wiring createCheckout / verifyWebhookSignature to the live API.
// This module NEVER throws "not implemented": when unconfigured it returns
// { configured: false, message }.
//
// Env: EASYPAISA_MERCHANT_ID, EASYPAISA_API_KEY, EASYPAISA_WEBHOOK_SECRET.
//
// Documented request/response shape (to confirm against provider docs):
//   createCheckout input:  { userId, amountCents (PKR minor units), orderId?,
//                            returnUrl?, cancelUrl? }
//   createCheckout output: { configured, checkoutUrl?, reference?, message }
//   webhook: provider POSTs a payment notification; verify with
//   EASYPAISA_WEBHOOK_SECRET (scheme per provider docs — TO-CONFIGURE).

import { createHmac, timingSafeEqual } from "node:crypto";

export const EASYPAISA_CURRENCY = "PKR";

export function isConfigured(): boolean {
  return Boolean(
    process.env.EASYPAISA_MERCHANT_ID?.trim() &&
      process.env.EASYPAISA_API_KEY?.trim(),
  );
}

export interface EasypaisaCheckoutInput {
  userId: string;
  amountCents: number;
  orderId?: string;
  returnUrl?: string;
  cancelUrl?: string;
}

export interface EasypaisaCheckoutResult {
  configured: boolean;
  checkoutUrl: string | null;
  reference: string | null;
  message: string;
}

export async function createCheckout(
  _input: EasypaisaCheckoutInput,
): Promise<EasypaisaCheckoutResult> {
  if (!isConfigured()) {
    return {
      configured: false,
      checkoutUrl: null,
      reference: null,
      message:
        "Easypaisa is not configured. Set EASYPAISA_MERCHANT_ID and EASYPAISA_API_KEY, then wire the checkout call from the official Easypaisa merchant docs.",
    };
  }
  // Keys present but the live endpoint is TO-CONFIGURE from provider docs.
  return {
    configured: true,
    checkoutUrl: null,
    reference: null,
    message:
      "Easypaisa keys are present, but the live checkout endpoint is not wired in v1. See the official Easypaisa merchant docs to configure the endpoint and request signing.",
  };
}

// Generic constant-time HMAC-SHA256 comparison. The exact Easypaisa webhook
// signature scheme (header name, payload canonicalisation) is TO-CONFIGURE
// from the provider docs; until then a missing secret or signature fails
// closed (returns false).
export function verifyWebhookSignature(
  rawBody: string | Buffer,
  signature: string | null | undefined,
): boolean {
  const secret = process.env.EASYPAISA_WEBHOOK_SECRET?.trim();
  if (!secret || !signature) return false;
  const body = typeof rawBody === "string" ? rawBody : rawBody.toString("utf8");
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  try {
    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(signature.trim(), "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}
