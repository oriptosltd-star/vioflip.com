"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";

export interface OrderView {
  id: string;
  dealNumber: number;
  status: string;
  escrowStep: string;
  disputeStatus: string;
  disputeReason: string | null;
  isYouTube: boolean;
  hasReview: boolean;
}

async function post(path: string, body: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { error?: { message?: string } };
  if (!res.ok) throw new Error(json.error?.message ?? "Request failed");
}

export default function OrderActions({
  order,
  role,
}: {
  order: OrderView;
  role: "buyer" | "seller" | "other";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDeliver, setShowDeliver] = useState(false);
  const [showProblem, setShowProblem] = useState(false);
  const [showReview, setShowReview] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setBusy(false);
    }
  };

  const deliver = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const proofScreenshots = String(fd.get("proofScreenshots") ?? "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    await run(() =>
      post(`/api/v1/orders/${order.id}/deliver`, {
        handoverType: fd.get("handoverType"),
        payload: fd.get("payload"),
        proofScreenshots,
      }),
    );
  };

  const review = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await run(() =>
      post(`/api/v1/orders/${order.id}/review`, {
        rating: Number(fd.get("rating")),
        comment: fd.get("comment") || undefined,
      }),
    );
  };

  const report = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await run(() =>
      post(`/api/v1/orders/${order.id}/report-problem`, { reason: fd.get("reason") }),
    );
  };

  const inputCls = "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-ink outline-none focus:border-brand";
  const isSeller = role === "seller";
  const isBuyer = role === "buyer";
  const canDeliver = isSeller && (order.escrowStep === "paid" || order.escrowStep === "delivering");
  const canConfirm = isBuyer && order.escrowStep === "confirming";
  const canReport = isBuyer && order.escrowStep !== "paid_out" && order.disputeStatus !== "open";
  const canReview = isBuyer && order.status === "completed" && !order.hasReview;

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <h2 className="text-xl">Deal #{order.dealNumber}</h2>
      {order.disputeStatus === "open" ? (
        <p className="mt-2 rounded-lg bg-[#FDECEA] px-3 py-2 text-sm font-bold text-coral">
          Dispute open{order.disputeReason ? `: ${order.disputeReason}` : ""}. Funds locked.
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {canDeliver ? <Button onClick={() => setShowDeliver(!showDeliver)}>Deliver</Button> : null}
        {canConfirm ? <Button onClick={() => run(() => post(`/api/v1/orders/${order.id}/confirm`, {}))} disabled={busy}>Yes, I got it</Button> : null}
        {canReport ? <Button variant="coral" onClick={() => setShowProblem(!showProblem)}>Report a problem</Button> : null}
        {canReview ? <Button variant="outline" onClick={() => setShowReview(!showReview)}>Leave review</Button> : null}
        {role === "other" ? <p className="text-sm text-gray-500">You are not part of this deal.</p> : null}
      </div>
      {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}

      {showDeliver && canDeliver ? (
        <form onSubmit={deliver} className="mt-5 space-y-3 border-t border-gray-100 pt-4">
          <p className="text-sm font-bold">Secure handover — never in chat</p>
          <label className="block text-sm font-bold text-ink">
            Handover type
            <select name="handoverType" className={`${inputCls} mt-1`}>
              <option value="login">Login details</option>
              <option value="admin_invite">Admin invite</option>
              <option value="owner_transfer">Owner transfer{order.isYouTube ? " (YouTube)" : ""}</option>
            </select>
          </label>
          <label className="block text-sm font-bold text-ink">
            Credentials
            <textarea name="payload" required rows={3} placeholder="Login / admin-access details" className={`${inputCls} mt-1`} />
          </label>
          <label className="block text-sm font-bold text-ink">
            Proof screenshots (one URL per line)
            <textarea name="proofScreenshots" rows={2} placeholder="https://…" className={`${inputCls} mt-1`} />
          </label>
          <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Submit delivery"}</Button>
        </form>
      ) : null}

      {showProblem && canReport ? (
        <form onSubmit={report} className="mt-5 space-y-3 border-t border-gray-100 pt-4">
          <label className="block text-sm font-bold text-ink">
            What is wrong?
            <textarea name="reason" required rows={3} placeholder="Never delivered / no access / not as described" className={`${inputCls} mt-1`} />
          </label>
          <Button type="submit" variant="coral" disabled={busy}>{busy ? "Sending…" : "Open dispute"}</Button>
        </form>
      ) : null}

      {showReview && canReview ? (
        <form onSubmit={review} className="mt-5 space-y-3 border-t border-gray-100 pt-4">
          <label className="block text-sm font-bold text-ink">
            Rating
            <select name="rating" className={`${inputCls} mt-1`}>
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>{r} stars</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-bold text-ink">
            Comment
            <textarea name="comment" rows={2} maxLength={300} className={`${inputCls} mt-1`} />
          </label>
          <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Submit review"}</Button>
        </form>
      ) : null}
    </div>
  );
}
