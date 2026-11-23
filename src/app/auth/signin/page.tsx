"use client";

import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";

function SignInForm() {
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    const res = await signIn("credentials", {
      email: fd.get("email"),
      password: fd.get("password"),
      callbackUrl: "/dashboard",
      redirect: false,
    });
    setBusy(false);
    if (res?.error) setFormError("Invalid email or password.");
    else if (res?.url) window.location.href = res.url;
  };

  const inputCls = "w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-ink outline-none focus:border-brand";
  return (
    <div className="mx-auto max-w-md space-y-6 pt-6">
      <h1 className="text-3xl">Sign in</h1>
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
          Email
          <input name="email" type="email" required className={`${inputCls} mt-1`} />
        </label>
        <label className="block text-sm font-bold text-ink">
          Password
          <input name="password" type="password" required className={`${inputCls} mt-1`} />
        </label>
        {error || formError ? (
          <p className="text-sm text-coral">{formError ?? "Sign-in failed. Try again."}</p>
        ) : null}
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="text-center text-sm text-gray-500">
        No account?{" "}
        <Link href="/auth/signup" className="font-bold">Sign up</Link>
      </p>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
