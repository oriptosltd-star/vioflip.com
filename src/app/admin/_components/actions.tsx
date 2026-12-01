// Client action buttons for admin tables: POST/PATCH/DELETE then refresh.
// Two-step inline confirm (click once to arm, again to confirm) instead of
// the native window.confirm dialog, per the themed-UI rule.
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
  const [armed, setArmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (confirmText && !armed) {
      setArmed(true);
      return;
    }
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
        setArmed(false);
        return;
      }
      router.refresh();
    } catch {
      setError("Request failed");
      setArmed(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={run}
        onBlur={() => setArmed(false)}
        disabled={busy || disabled}
        className={`rounded-full px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
          armed
            ? "bg-ink text-white"
            : danger
              ? "bg-coral text-white hover:bg-[#e84a38]"
              : "bg-brand text-white hover:bg-[#0063d6]"
        }`}
      >
        {busy ? "…" : armed ? (confirmText ?? "Confirm?") : label}
      </button>
      {error && <span className="text-xs font-semibold text-coral">{error}</span>}
    </span>
  );
}
