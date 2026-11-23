"use client";

import { signIn } from "next-auth/react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui";

export default function SignUpPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    try {
      // Registration endpoint owned by Module 4 (auth). Assumed shape:
      // POST /api/v1/auth/register { username, email, password } -> 201.
      // If Module 4 uses a different path, update this call.
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: fd.get("username"),
          email: fd.get("email"),
          password: fd.get("password"),
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message ?? "Could not create account");
      await signIn("credentials", {
        email: fd.get("email"),
        password: fd.get("password"),
        callbackUrl: "/dashboard",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create account");
    } finally {
      setBusy(false);
    }
  };

  const inputCls = "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-ink outline-none focus:border-brand";
  return (
    <div className="mx-auto max-w-md space-y-6 pt-6">
      <h1 className="text-3xl">Sign up</h1>
      <Button
        variant="dark"
        className="w-full"
        onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
      >
        Continue with Google
      </Button>
      <div className="flex items-center gap-3 text-xs font-bold text-gray-400">
        <span className="h-px flex-1 bg-gray-200" />
        OR
        <span className="h-px flex-1 bg-gray-200" />
      </div>
      <form onSubmit={submit} className="space-y-3 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <label className="block text-sm font-bold text-ink">
          Username
          <input name="username" required minLength={3} maxLength={30} className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Email
          <input name="email" type="email" required className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Password
          <input name="password" type="password" required minLength={8} className={`${inputCls} mt-1`} />
        </label>
        {error ? <p className="text-sm text-coral">{error}</p> : null}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Creating…" : "Create account"}
        </Button>
      </form>
      <p className="text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/auth/signin" className="font-bold">Sign in</Link>
      </p>
    </div>
  );
}
