// Payment methods catalogue. Source: docs/escrow-payments.md,
// docs/api-data-model.md §2.5/§3.6, CONTRACTS.md §3.
// USDT BEP20 is live (primary rail); Easypaisa, AsaanPay, Stripe, PayPal
// are configurable (off until env keys are set); bank transfer is manual
// (on by default). Enabled flags are read from env at call time so a
// restart picks up key changes; per-site overrides live in SiteSetting
// (Module 2 model) — see listPaymentMethods().

import { isUsdtConfigured } from "./usdt";
import { isConfigured as isStripeConfigured } from "./stripe";
import { isConfigured as isPayPalConfigured } from "./paypal";
import { isConfigured as isEasypaisaConfigured } from "./easypaisa";
import { isConfigured as isAsaanPayConfigured } from "./asaanpay";

export type PaymentMethod =
  | "usdt_bep20"
  | "stripe"
  | "paypal"
  | "easypaisa"
  | "asaanpay"
  | "bank_transfer";

export interface PaymentMethodInfo {
  id: PaymentMethod;
  label: string;
  enabled: boolean;
  status: "live" | "configurable" | "manual";
  currency: string;
}

export const PAYMENT_METHODS: PaymentMethodInfo[] = [
  { id: "usdt_bep20", label: "USDT (BEP20)", enabled: isUsdtConfigured(), status: "live", currency: "USD" },
  { id: "stripe", label: "Stripe (card)", enabled: isStripeConfigured(), status: "configurable", currency: "USD" },
  { id: "paypal", label: "PayPal", enabled: isPayPalConfigured(), status: "configurable", currency: "USD" },
  { id: "easypaisa", label: "Easypaisa", enabled: isEasypaisaConfigured(), status: "configurable", currency: "PKR" },
  { id: "asaanpay", label: "AsaanPay", enabled: isAsaanPayConfigured(), status: "configurable", currency: "PKR" },
  { id: "bank_transfer", label: "Bank transfer", enabled: true, status: "manual", currency: "USD" },
];

// Fresh read (env may change between deploys/restarts). SiteSetting
// overrides (key `payment:<method>:enabled`) win over env when present;
// the SiteSetting model is added by Module 2 — cast until regenerated.
export async function listPaymentMethods(): Promise<PaymentMethodInfo[]> {
  let overrides: Record<string, boolean> = {};
  try {
    const { prisma } = await import("../prisma");
    const rows = await (prisma as any).siteSetting.findMany({
      where: { key: { startsWith: "payment:" } },
    });
    for (const row of rows as { key: string; value: string }[]) {
      const m = row.key.match(/^payment:([a-z_]+):enabled$/);
      if (m) overrides[m[1]] = row.value === "true";
    }
  } catch {
    // SiteSetting not available yet (Module 2) — env-only list.
  }
  return PAYMENT_METHODS.map((m) => ({
    ...m,
    enabled: overrides[m.id] ?? m.enabled,
  }));
}

export function isMethodEnabled(method: PaymentMethod): boolean {
  return PAYMENT_METHODS.find((m) => m.id === method)?.enabled ?? false;
}
