// Bulk actions for the listings table. Checkboxes live in the server
// table (input[data-bulk-id]); this bar collects the checked ids and posts
// one bulk request, then refreshes. Nothing is selected → the bar is idle.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { BulkAction } from "@/lib/admin-ops";

const ACTIONS: { value: BulkAction; label: string; danger?: boolean }[] = [
  { value: "approve", label: "Approve" },
  { value: "reject", label: "Reject", danger: true },
  { value: "feature", label: "Feature" },
  { value: "unfeature", label: "Unfeature" },
  { value: "pause", label: "Pause" },
];

export function BulkBar() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function selectedIds(): string[] {
    return Array.from(
      document.querySelectorAll<HTMLInputElement>("input[data-bulk-id]:checked"),
    ).map((el) => el.value);
  }

  async function run(action: BulkAction) {
    const ids = selectedIds();
    if (ids.length === 0) {
      setError("Select at least one listing.");
      setNote(null);
      return;
    }
    setBusy(true);
    setError(null);
    setNote(null);
    try {
      const res = await fetch("/api/v1/admin/listings/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error?.message ?? `Failed (${res.status})`);
        return;
      }
      setNote(
        `${action}: ${data.data.updated} updated, ${data.data.skipped} skipped.`,
      );
      document
        .querySelectorAll<HTMLInputElement>("input[data-bulk-id]:checked")
        .forEach((el) => {
          el.checked = false;
        });
      router.refresh();
    } catch {
      setError("Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 rounded-[32px] border border-line bg-white p-3">
      <span className="text-sm font-bold text-ink">Bulk actions</span>
      {ACTIONS.map((a) => (
        <button
          key={a.value}
          type="button"
          disabled={busy}
          onClick={() => run(a.value)}
          className={`rounded-full px-3 py-1.5 text-xs font-bold text-white transition disabled:opacity-50 ${
            a.danger ? "bg-coral hover:bg-[#e84a38]" : "bg-brand hover:bg-[#0063d6]"
          }`}
        >
          {a.label}
        </button>
      ))}
      {note && <span className="text-xs font-semibold text-green-700">{note}</span>}
      {error && <span className="text-xs font-semibold text-coral">{error}</span>}
    </div>
  );
}
