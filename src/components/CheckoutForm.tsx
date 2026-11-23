"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { formatUSD } from "@/lib/format";

export interface PaymentMethodOption {
  id: string;
  label: string;
  note: string;
  enabled: boolean;
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  { id: "usdt_bep20", label: "USDT (BEP20)", note: "Primary. 1 USDT = $1.", enabled: true },
  { id: "easypaisa", label: "Easypaisa", note: "Pakistan. Tops up wallet first.", enabled: false },
  { id: "asaanpay", label: "AsaanPay", note: "Pakistan. Tops up wallet first.", enabled: false },
  { id: "stripe", label: "Stripe (UK)", note: "Card. Tops up wallet first.", enabled: false },
  { id: "paypal", label: "PayPal (USA)", note: "Tops up wallet first.", enabled: false },
  { id: "bank_transfer", label: "Bank transfer", note: "Manual. Proof required.", enabled: true },
];

export default function CheckoutForm({
  listingId,
  priceCents,
  buyerFeeCents,
  totalCents,
  buyerLevel,
}: {
  listingId: string;
  priceCents: number;
  buyerFeeCents: number;
  totalCents: number;
  buyerLevel: string;
}) {
  const router = useRouter();
  const [promoCode, setPromoCode] = useState("");
  const [method, setMethod] = useState("usdt_bep20");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buy = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/listings/${listingId}/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promoCode: promoCode.trim() || undefined, paymentMethod: method }),
      });
      const json = (await res.json()) as {
        data?: { id?: string };
        error?: { code?: string; message?: string };
      };
      if (res.status === 402) {
        router.push("/wallet?topup=1");
        return;
      }
      if (!res.ok) throw new Error(json.error?.message ?? "Could not create order");
      const orderId = json.data?.id;
      router.push(orderId ? `/orders/${orderId}` : "/orders");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create order");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <h2 className="text-xl">Order summary</h2>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between"><dt className="text-gray-500">Price</dt><dd className="font-bold">{formatUSD(priceCents)}</dd></div>
        <div className="flex justify-between"><dt className="text-gray-500">Buyer fee ({buyerLevel})</dt><dd className="font-bold">{formatUSD(buyerFeeCents)}</dd></div>
        <div className="flex justify-between border-t border-gray-100 pt-2"><dt className="font-bold">Total</dt><dd className="text-lg font-black text-brand">{formatUSD(totalCents)}</dd></div>
      </dl>
      <label className="mt-5 block text-sm font-bold text-ink">
        Promo code
        <span className="mt-1 flex gap-2">
          <input
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
            placeholder="FLIP10"
            className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2.5 text-sm uppercase outline-none focus:border-brand"
          />
        </span>
      </label>
      <p className="mt-1 text-xs text-gray-500">FLIP10 −10%, FIRST5 −5%. Applied at buy.</p>

      <p className="mt-6 text-sm font-bold text-ink">Payment method</p>
      <div className="mt-2 space-y-2">
        {PAYMENT_METHODS.map((m) => (
          <label
            key={m.id}
            className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 ${method === m.id ? "border-brand bg-brandsoft" : "border-gray-200"}`}
          >
            <span className="flex items-center gap-3">
              <input
                type="radio"
                name="method"
                checked={method === m.id}
                onChange={() => setMethod(m.id)}
                className="h-4 w-4 accent-[#0077FE]"
              />
              <span>
                <span className="block text-sm font-bold text-ink">{m.label}</span>
                <span className="block text-xs text-gray-500">{m.note}</span>
              </span>
            </span>
            {!m.enabled ? <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-500">Soon</span> : null}
          </label>
        ))}
      </div>
      <p className="mt-2 text-xs text-gray-500">Escrow is funded from your wallet. Card and local methods top up the wallet first.</p>
      {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
      <div className="mt-5">
        <Button onClick={buy} disabled={busy} className="w-full">
          {busy ? "Processing…" : `Pay ${formatUSD(totalCents)}`}
        </Button>
      </div>
    </div>
  );
}
