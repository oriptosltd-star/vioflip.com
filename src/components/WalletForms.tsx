"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { dollarsToCents, formatUSD } from "@/lib/format";

interface TopupResult {
  address?: string;
  exactAmountCents?: number;
}

function parseTopup(json: unknown): TopupResult | null {
  if (typeof json !== "object" || json === null) return null;
  const data = (json as { data?: unknown }).data ?? json;
  if (typeof data !== "object" || data === null) return null;
  const d = data as { address?: unknown; exactAmountCents?: unknown; depositAddress?: unknown };
  const address = typeof d.address === "string" ? d.address : typeof d.depositAddress === "string" ? d.depositAddress : undefined;
  const exactAmountCents = typeof d.exactAmountCents === "number" ? d.exactAmountCents : undefined;
  return { address, exactAmountCents };
}

export default function WalletForms() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [topup, setTopup] = useState<TopupResult | null>(null);

  const call = async (path: string, body: unknown, success: string) => {
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message ?? "Request failed");
      setOk(success);
      return json;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const topupSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const json = await call(
      "/api/v1/me/wallet/topup",
      { amountCents: dollarsToCents(Number(fd.get("amount"))), method: "usdt_bep20" },
      "Deposit details ready.",
    );
    if (json) setTopup(parseTopup(json));
  };

  const txidSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await call("/api/v1/me/wallet/topup/verify-txid", { txid: fd.get("txid") }, "TXID submitted. Credit after safety wait.");
  };

  const withdrawSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await call(
      "/api/v1/me/wallet/withdraw",
      { amountCents: dollarsToCents(Number(fd.get("amount"))), address: fd.get("address"), method: "usdt_bep20" },
      "Withdraw requested. Team payout + notification.",
    );
  };

  const inputCls = "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-ink outline-none focus:border-brand";
  return (
    <div className="space-y-4">
      <form onSubmit={topupSubmit} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl">Top up — USDT (BEP20)</h2>
        <label className="mt-4 block text-sm font-bold text-ink">
          Amount (USD)
          <input name="amount" type="number" min="1" step="0.01" required placeholder="100" className={`${inputCls} mt-1`} />
        </label>
        <div className="mt-4">
          <Button type="submit" disabled={busy}>{busy ? "Working…" : "Get deposit address"}</Button>
        </div>
        {topup?.address ? (
          <div className="mt-4 rounded-xl bg-brandsoft p-4">
            <p className="text-sm font-bold">Send exactly {topup.exactAmountCents !== undefined ? formatUSD(topup.exactAmountCents) : ""} to:</p>
            <p className="mt-1 break-all font-mono text-sm text-brand">{topup.address}</p>
            <p className="mt-2 text-xs text-gray-600">USDT only, BEP20 only. Extra cents are the payment ID. Credit ~1 min after confirmation.</p>
          </div>
        ) : null}
      </form>

      <form onSubmit={txidSubmit} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl">Wrong amount? Paste TXID</h2>
        <label className="mt-4 block text-sm font-bold text-ink">
          Transaction ID
          <input name="txid" required placeholder="0x…" className={`${inputCls} mt-1`} />
        </label>
        <div className="mt-4">
          <Button type="submit" variant="outline" disabled={busy}>{busy ? "Working…" : "Verify TXID"}</Button>
        </div>
      </form>

      <form onSubmit={withdrawSubmit} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl">Withdraw — free</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-bold text-ink">
            Amount (USD)
            <input name="amount" type="number" min="1" step="0.01" required placeholder="50" className={`${inputCls} mt-1`} />
          </label>
          <label className="block text-sm font-bold text-ink">
            Your USDT (BEP20) address
            <input name="address" required placeholder="0x…" className={`${inputCls} mt-1`} />
          </label>
        </div>
        <div className="mt-4">
          <Button type="submit" variant="dark" disabled={busy}>{busy ? "Working…" : "Request withdraw"}</Button>
        </div>
      </form>
      {error ? <p className="text-sm text-coral">{error}</p> : null}
      {ok ? <p className="text-sm font-bold text-green-700">{ok}</p> : null}
    </div>
  );
}
