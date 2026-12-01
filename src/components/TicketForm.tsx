"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export default function TicketForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/me/support-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: fd.get("subject"), message: fd.get("message") }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message ?? "Could not send ticket");
      setDone(true);
      e.currentTarget.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send ticket");
    } finally {
      setBusy(false);
    }
  };

  const inputCls = "w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm text-ink outline-none focus:border-brand";
  return (
    <form onSubmit={submit} className="rounded-[32px] border border-line bg-white p-6 shadow-sm">
      <h2 className="text-xl">Support ticket</h2>
      <div className="mt-4 space-y-3">
        <label className="block text-sm font-bold text-ink">
          Subject
          <input name="subject" required maxLength={120} placeholder="Order / payment / account" className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Message
          <textarea name="message" required rows={4} maxLength={1000} className={`${inputCls} mt-1`} />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
      {done ? <p className="mt-3 text-sm font-bold text-green-700">Ticket sent. Support replies 24/7.</p> : null}
      <div className="mt-4">
        <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send ticket"}</Button>
      </div>
    </form>
  );
}
