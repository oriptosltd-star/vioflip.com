"use client";

import { useState } from "react";
import { Button, Badge } from "@/components/ui";

export function ProfileForm({
  username,
  avatarUrl,
}: {
  username: string;
  avatarUrl?: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(false);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/v1/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: fd.get("username"), avatarUrl: fd.get("avatarUrl") || undefined }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message ?? "Could not save profile");
      setOk(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile");
    } finally {
      setBusy(false);
    }
  };

  const inputCls = "w-full rounded-full border border-gray-200 px-3 py-2.5 text-sm text-ink outline-none focus:border-brand";
  return (
    <form onSubmit={submit} className="rounded-[32px] border border-line bg-white p-6 shadow-sm">
      <h2 className="text-xl">Profile</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-bold text-ink">
          Username
          <input name="username" required defaultValue={username} className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Avatar URL
          <input name="avatarUrl" defaultValue={avatarUrl ?? ""} placeholder="https://…" className={`${inputCls} mt-1`} />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
      {ok ? <p className="mt-3 text-sm font-bold text-green-700">Saved.</p> : null}
      <div className="mt-4">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}

export function KycCard({
  idVerified,
  idVerificationStatus,
  diditStatus,
}: {
  idVerified: boolean;
  idVerificationStatus: string;
  diditStatus?: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/me/verify-id", { method: "POST" });
      const json = (await res.json()) as {
        data?: { url?: string };
        url?: string;
        error?: { message?: string };
      };
      if (!res.ok) throw new Error(json.error?.message ?? "Could not start verification");
      const url = json.data?.url ?? json.url;
      if (!url) throw new Error("No verification URL returned");
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start verification");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-[32px] border border-line bg-white p-6 shadow-sm">
      <h2 className="text-xl">ID verification — Didit</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {idVerified ? (
          <Badge tone="green">ID verified</Badge>
        ) : (
          <Badge tone="gray">Status: {diditStatus ?? idVerificationStatus}</Badge>
        )}
      </div>
      <p className="mt-3 text-sm text-gray-600">ID + liveness + face match. Free — ~30 checks/month on Didit free credit.</p>
      {!idVerified ? (
        <div className="mt-4">
          <Button onClick={start} disabled={busy}>{busy ? "Starting…" : "Verify my ID"}</Button>
        </div>
      ) : null}
      {error ? <p className="mt-3 text-sm text-coral">{error}</p> : null}
    </div>
  );
}
