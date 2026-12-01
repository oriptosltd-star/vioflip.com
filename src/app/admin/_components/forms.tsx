// Client forms for admin create/edit actions.
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const inputCls =
  "w-full rounded-full border border-line bg-white px-4 py-2 text-sm text-ink outline-none focus:border-brand";
const btnCls =
  "rounded-full bg-brand px-5 py-2 text-sm font-bold text-white transition hover:bg-[#0063d6] disabled:opacity-50";

function useSubmit(url: string, method: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error?.message ?? `Failed (${res.status})`);
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("Request failed");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { submit, busy, error };
}

export function CategoryForm() {
  const { submit, busy, error } = useSubmit("/api/v1/admin/categories", "POST");
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (await submit({ slug, name, icon })) {
      setSlug("");
      setName("");
      setIcon("");
    }
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
      <input className={inputCls} style={{ width: 180 }} placeholder="Slug" value={slug} onChange={(e) => setSlug(e.target.value)} required />
      <input className={inputCls} style={{ width: 180 }} placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
      <input className={inputCls} style={{ width: 140 }} placeholder="Icon key" value={icon} onChange={(e) => setIcon(e.target.value)} required />
      <button className={btnCls} disabled={busy}>Add</button>
      {error && <span className="text-xs text-[#FE5C4A]">{error}</span>}
    </form>
  );
}

export function PromoForm() {
  const { submit, busy, error } = useSubmit("/api/v1/admin/promo-codes", "POST");
  const [code, setCode] = useState("");
  const [percentOff, setPercentOff] = useState("10");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (await submit({ code, percentOff: Number(percentOff) })) {
      setCode("");
      setPercentOff("10");
    }
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
      <input className={inputCls} style={{ width: 140 }} placeholder="Code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required />
      <input className={inputCls} style={{ width: 100 }} type="number" min={1} max={100} placeholder="% off" value={percentOff} onChange={(e) => setPercentOff(e.target.value)} required />
      <button className={btnCls} disabled={busy}>Add</button>
      {error && <span className="text-xs text-[#FE5C4A]">{error}</span>}
    </form>
  );
}

export function BannerForm() {
  const { submit, busy, error } = useSubmit("/api/v1/admin/banners", "POST");
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (await submit({ title, imageUrl: imageUrl || null, linkUrl: linkUrl || null })) {
      setTitle("");
      setImageUrl("");
      setLinkUrl("");
    }
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
      <input className={inputCls} style={{ width: 200 }} placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
      <input className={inputCls} style={{ width: 260 }} placeholder="Image URL" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
      <input className={inputCls} style={{ width: 220 }} placeholder="Link URL" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
      <button className={btnCls} disabled={busy}>Add</button>
      {error && <span className="text-xs text-[#FE5C4A]">{error}</span>}
    </form>
  );
}

export function WalletAdjustForm() {
  const { submit, busy, error } = useSubmit("/api/v1/admin/wallet/adjust", "POST");
  const [userId, setUserId] = useState("");
  const [amountCents, setAmountCents] = useState("");
  const [reason, setReason] = useState("");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (await submit({ userId, amountCents: Number(amountCents), reason })) {
      setUserId("");
      setAmountCents("");
      setReason("");
    }
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-end gap-2">
      <input className={inputCls} style={{ width: 260 }} placeholder="User ID" value={userId} onChange={(e) => setUserId(e.target.value)} required />
      <input className={inputCls} style={{ width: 140 }} type="number" placeholder="Cents (+/-)" value={amountCents} onChange={(e) => setAmountCents(e.target.value)} required />
      <input className={inputCls} style={{ width: 220 }} placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} required />
      <button className={btnCls} disabled={busy}>Adjust</button>
      {error && <span className="text-xs text-[#FE5C4A]">{error}</span>}
    </form>
  );
}

export function ReplyForm({ ticketId }: { ticketId: string }) {
  const { submit, busy, error } = useSubmit(
    `/api/v1/admin/tickets/${ticketId}/reply`,
    "POST",
  );
  const [reply, setReply] = useState("");
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (await submit({ reply })) setReply("");
  }
  return (
    <form onSubmit={onSubmit} className="flex items-start gap-2">
      <input className={inputCls} placeholder="Reply" value={reply} onChange={(e) => setReply(e.target.value)} required />
      <button className={btnCls} disabled={busy}>Send</button>
      {error && <span className="text-xs text-[#FE5C4A]">{error}</span>}
    </form>
  );
}

export function UserRoleForm({
  userId,
  role,
  trustLevel,
}: {
  userId: string;
  role: string;
  trustLevel: string;
}) {
  const { submit, busy, error } = useSubmit(`/api/v1/admin/users/${userId}`, "PATCH");
  const [nextRole, setNextRole] = useState(role);
  const [nextTrust, setNextTrust] = useState(trustLevel);
  const changed = nextRole !== role || nextTrust !== trustLevel;
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!changed) return;
    await submit({ role: nextRole, trustLevel: nextTrust });
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-wrap items-center gap-1.5">
      <select
        aria-label="Role"
        className="rounded-full border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-brand"
        value={nextRole}
        onChange={(e) => setNextRole(e.target.value)}
      >
        {["buyer", "seller", "both", "admin", "support"].map((r) => (
          <option key={r} value={r}>{r}</option>
        ))}
      </select>
      <select
        aria-label="Trust level"
        className="rounded-full border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-brand"
        value={nextTrust}
        onChange={(e) => setNextTrust(e.target.value)}
      >
        {["new", "verified", "trusted", "elite"].map((t) => (
          <option key={t} value={t}>{t}</option>
        ))}
      </select>
      <button className={btnCls} disabled={busy || !changed} type="submit">
        Save
      </button>
      {error && <span className="text-xs font-semibold text-coral">{error}</span>}
    </form>
  );
}

export type SettingsShape = {
  maintenance_mode: string;
  delivery_days: string;
  buyer_check_days: string;
  youtube_hold_days: string;
  cover_days: string;
  dispute_sla: string;
  fee_new_seller_pct: string;
  fee_new_buyer_pct: string;
  fee_verified_seller_pct: string;
  fee_verified_buyer_pct: string;
  fee_trusted_seller_pct: string;
  fee_trusted_buyer_pct: string;
  fee_elite_seller_pct: string;
  fee_elite_buyer_pct: string;
};

export function SettingsForm({ initial }: { initial: SettingsShape }) {
  const { submit, busy, error } = useSubmit("/api/v1/admin/settings", "PATCH");
  const [form, setForm] = useState<SettingsShape>(initial);
  const set = (key: keyof SettingsShape) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    await submit({
      maintenance_mode: form.maintenance_mode === "true",
      delivery_days: Number(form.delivery_days),
      buyer_check_days: Number(form.buyer_check_days),
      youtube_hold_days: Number(form.youtube_hold_days),
      cover_days: Number(form.cover_days),
      dispute_sla: form.dispute_sla,
      fees: {
        fee_new_seller_pct: Number(form.fee_new_seller_pct),
        fee_new_buyer_pct: Number(form.fee_new_buyer_pct),
        fee_verified_seller_pct: Number(form.fee_verified_seller_pct),
        fee_verified_buyer_pct: Number(form.fee_verified_buyer_pct),
        fee_trusted_seller_pct: Number(form.fee_trusted_seller_pct),
        fee_trusted_buyer_pct: Number(form.fee_trusted_buyer_pct),
        fee_elite_seller_pct: Number(form.fee_elite_seller_pct),
        fee_elite_buyer_pct: Number(form.fee_elite_buyer_pct),
      },
    });
  }

  const num = (key: keyof SettingsShape, label: string) => (
    <label className="block text-xs font-bold text-[#1B2530]/70">
      {label}
      <input type="number" className={inputCls} value={form[key]} onChange={set(key)} />
    </label>
  );

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex items-center gap-2 text-sm font-bold text-[#1B2530]">
        <input
          type="checkbox"
          checked={form.maintenance_mode === "true"}
          onChange={(e) =>
            setForm((f) => ({ ...f, maintenance_mode: e.target.checked ? "true" : "false" }))
          }
        />
        Maintenance mode (checkout paused)
      </label>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {num("delivery_days", "Delivery days")}
        {num("buyer_check_days", "Buyer check days")}
        {num("youtube_hold_days", "YouTube hold days")}
        {num("cover_days", "Cover days")}
      </div>
      <label className="block text-xs font-bold text-[#1B2530]/70">
        Dispute SLA
        <input className={inputCls} value={form.dispute_sla} onChange={set("dispute_sla")} />
      </label>
      <div>
        <h3 className="mb-2 text-sm font-bold italic text-[#1B2530]">Fees %</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {num("fee_new_seller_pct", "New seller")}
          {num("fee_new_buyer_pct", "New buyer")}
          {num("fee_verified_seller_pct", "Verified seller")}
          {num("fee_verified_buyer_pct", "Verified buyer")}
          {num("fee_trusted_seller_pct", "Trusted seller")}
          {num("fee_trusted_buyer_pct", "Trusted buyer")}
          {num("fee_elite_seller_pct", "Elite seller")}
          {num("fee_elite_buyer_pct", "Elite buyer")}
        </div>
      </div>
      <div>
        <button className={btnCls} disabled={busy}>Save settings</button>
        {error && <span className="ml-2 text-xs text-[#FE5C4A]">{error}</span>}
      </div>
    </form>
  );
}
