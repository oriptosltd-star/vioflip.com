// Client action buttons for admin tables: POST/PATCH/DELETE then refresh.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  label: string;
  url: string;
  method?: "POST" | "PATCH" | "DELETE";
  body?: Record<string, unknown>;
  confirmText?: string;
  danger?: boolean;
  disabled?: boolean;
};

export function ActionButton({
  label,
  url,
  method = "POST",
  body,
  confirmText,
  danger,
  disabled,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error?.message ?? `Failed (${res.status})`);
        return;
      }
      router.refresh();
    } catch {
      setError("Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={run}
        disabled={busy || disabled}
        className={`rounded-md px-2.5 py-1 text-xs font-bold ${
          danger
            ? "bg-[#FE5C4A] text-white"
            : "bg-[#0077FE] text-white"
        } disabled:opacity-50`}
      >
        {busy ? "…" : label}
      </button>
      {error && <span className="text-xs text-[#FE5C4A]">{error}</span>}
    </span>
  );
}
