"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";

const NAV = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/sell", label: "Sell" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/fees", label: "Fees" },
  { href: "/help", label: "Help" },
];

export default function Header() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const username =
    (session?.user as { name?: string | null } | undefined)?.name ?? null;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="Vio Flip home">
          <Image src="/logo-vio-flip-light.png" alt="Vio Flip" width={150} height={40} className="h-9 w-auto" priority />
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm font-semibold text-ink hover:text-brand">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {session ? (
            <>
              <Link href="/wallet" className="rounded-lg px-3 py-2 text-sm font-bold text-ink hover:bg-gray-100">
                Wallet
              </Link>
              <Link href="/orders" className="rounded-lg px-3 py-2 text-sm font-bold text-ink hover:bg-gray-100">
                Orders
              </Link>
              <Link href="/dashboard" className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-[#0063d6]">
                {username ?? "Dashboard"}
              </Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="rounded-lg px-3 py-2 text-sm font-bold text-gray-500 hover:bg-gray-100">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/auth/signin" className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white hover:bg-[#0063d6]">
              Sign in
            </Link>
          )}
        </div>
        <button
          className="rounded-lg px-3 py-2 text-xl font-bold text-ink md:hidden"
          onClick={() => setOpen(!open)}
          aria-label="Menu"
        >
          ☰
        </button>
      </div>
      {open ? (
        <nav className="border-t border-gray-100 bg-white px-4 py-3 md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100"
            >
              {item.label}
            </Link>
          ))}
          {session ? (
            <>
              <Link href="/dashboard" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100">Dashboard</Link>
              <Link href="/wallet" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100">Wallet</Link>
              <Link href="/orders" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100">Orders</Link>
              <Link href="/messages" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100">Messages</Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-gray-500 hover:bg-gray-100">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/auth/signin" onClick={() => setOpen(false)} className="mt-1 block rounded-lg bg-brand px-3 py-2 text-center text-sm font-bold text-white">
              Sign in
            </Link>
          )}
        </nav>
      ) : null}
    </header>
  );
}
