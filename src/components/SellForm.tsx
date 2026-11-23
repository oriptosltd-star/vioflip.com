"use client";

import { useState } from "react";
import { Button, Badge } from "@/components/ui";
import { dollarsToCents } from "@/lib/format";

const PLATFORMS = [
  "facebook",
  "youtube",
  "tiktok",
  "instagram",
  "x",
  "telegram",
  "gmail",
  "chatgpt",
  "claude",
  "grok",
  "other",
];

interface CreatedListing {
  id: string;
  strengthScore?: number;
  ownershipCode?: string;
}

export default function SellForm({
  categories,
}: {
  categories: { id: string; slug: string; name: string }[];
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedListing | null>(null);
  const [verified, setVerified] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const price = Number(fd.get("price"));
    const followers = Number(fd.get("followers"));
    const income = fd.get("monthlyIncome") ? Number(fd.get("monthlyIncome")) : undefined;
    const screenshots = String(fd.get("screenshots") ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const res = await fetch("/api/v1/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: fd.get("categoryId"),
          platform: fd.get("platform"),
          title: fd.get("title"),
          publicUrl: fd.get("publicUrl"),
          priceCents: dollarsToCents(price),
          followers: Number.isFinite(followers) ? followers : 0,
          niche: fd.get("niche") || undefined,
          isMonetized: fd.get("isMonetized") === "on",
          monthlyIncomeCents: income !== undefined ? dollarsToCents(income) : undefined,
          description: fd.get("description") || undefined,
          screenshots,
        }),
      });
      const json = (await res.json()) as {
        data?: CreatedListing;
        error?: { message?: string };
      };
      if (!res.ok) throw new Error(json.error?.message ?? "Could not create listing");
      const d = json.data;
      if (!d?.id) throw new Error("Unexpected response");
      setCreated(d);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create listing");
    } finally {
      setBusy(false);
    }
  };

  const verifyOwnership = async () => {
    if (!created) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/listings/${created.id}/verify-ownership`, { method: "POST" });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message ?? "Verification failed");
      setVerified(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  };

  if (created) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <h2 className="text-xl">Listing created</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="blue">Strength: {created.strengthScore ?? 0}/100</Badge>
          {verified ? <Badge tone="green">Ownership verified</Badge> : null}
        </div>
        {created.ownershipCode && !verified ? (
          <div className="mt-4 rounded-xl bg-brandsoft p-4">
            <p className="text-sm font-bold text-ink">Ownership code</p>
            <p className="mt-1 text-2xl font-black tracking-widest text-brand">{created.ownershipCode}</p>
            <p className="mt-1 text-sm text-gray-600">Paste this code in the account bio or description, then verify.</p>
            <div className="mt-3">
              <Button onClick={verifyOwnership} disabled={busy}>
                {busy ? "Checking…" : "Verify ownership"}
              </Button>
            </div>
          </div>
        ) : null}
        <div className="mt-4 flex gap-2">
          <Button href={`/listing/${created.id}`} variant="outline">View listing</Button>
          <Button href="/dashboard" variant="dark">Dashboard</Button>
        </div>
        {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
      </div>
    );
  }

  const inputCls = "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-ink outline-none focus:border-brand";
  return (
    <form onSubmit={submit} className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold text-ink">
          Category
          <select name="categoryId" required className={`${inputCls} mt-1`} defaultValue={categories[0]?.id ?? ""}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-bold text-ink">
          Platform
          <select name="platform" required className={`${inputCls} mt-1`}>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-bold text-ink sm:col-span-2">
          Title
          <input name="title" required maxLength={120} placeholder="e.g. Gaming Facebook Page" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink sm:col-span-2">
          Public URL
          <input name="publicUrl" required type="url" placeholder="https://…" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Price (USD)
          <input name="price" required type="number" min="1" step="0.01" placeholder="100" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Followers
          <input name="followers" type="number" min="0" step="1" placeholder="10000" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Niche
          <input name="niche" maxLength={60} placeholder="Gaming" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Monthly income (USD)
          <input name="monthlyIncome" type="number" min="0" step="0.01" placeholder="Optional" className={`${inputCls} mt-1`} />
        </label>
        <label className="flex items-center gap-2 text-sm font-bold text-ink sm:col-span-2">
          <input name="isMonetized" type="checkbox" className="h-4 w-4 accent-[#0077FE]" />
          Monetised
        </label>
        <label className="block text-sm font-bold text-ink sm:col-span-2">
          Description
          <textarea name="description" rows={3} maxLength={500} placeholder="What is included + handover method" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink sm:col-span-2">
          Screenshots (one URL per line)
          <textarea name="screenshots" rows={3} placeholder="https://…" className={`${inputCls} mt-1`} />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
      <div className="mt-5">
        <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create listing"}</Button>
      </div>
      <p className="mt-2 text-xs text-gray-500">Listing is free. Fee only when a deal completes.</p>
    </form>
  );
}
