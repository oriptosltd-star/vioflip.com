"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import { IconClose, IconMenu, IconSearch } from "@/components/icons";

const NAV = [
  { href: "/marketplace", label: "Marketplace" },
  { href: "/sell", label: "Sell" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/fees", label: "Fees" },
  { href: "/help", label: "Help" },
];

/** Flexy-style floating pill header, fixed on scroll: white pill, fully
    rounded, logo left, nav centre, search + Sign in + filled blue CTA right.
    Mobile: logo + CTA pill + hamburger; the menu opens with all links. */
export default function Header() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const username =
    (session?.user as { name?: string | null } | undefined)?.name ?? null;

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-4 lg:px-6">
      <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center justify-between gap-2 rounded-full border border-line bg-white/95 px-3 shadow-[0_8px_30px_rgba(27,37,48,0.08)] backdrop-blur sm:px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Vio Flip home">
          <Image src="/logo-vio-flip-light.png" alt="Vio Flip" width={150} height={40} className="h-9 w-auto" priority />
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-full px-3 py-2 text-[15px] font-medium text-ink hover:bg-gray-100 hover:text-brand">
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <Link href="/marketplace" aria-label="Search marketplace" className="hidden h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-gray-100 sm:flex">
            <IconSearch className="h-5 w-5" />
          </Link>
          {session ? (
            <>
              <Link href="/wallet" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100 md:block">
                Wallet
              </Link>
              <Link href="/orders" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100 md:block">
                Orders
              </Link>
              <Link href="/dashboard" className="hidden rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0063d6] sm:block">
                {username ?? "Dashboard"}
              </Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="hidden rounded-full px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 md:block">
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link href="/auth/signin" className="hidden rounded-full px-3 py-2 text-sm font-semibold text-ink hover:bg-gray-100 sm:block">
                Sign in
              </Link>
              <Link href="/auth/signup" className="hidden rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0063d6] sm:block">
                Start selling
              </Link>
              <Link href="/auth/signin" className="rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0063d6] sm:hidden">
                Sign in
              </Link>
            </>
          )}
          <button
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-gray-100 lg:hidden"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <IconClose className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open ? (
        <nav className="mx-auto mt-2 w-full max-w-[1360px] rounded-[32px] border border-line bg-white p-3 shadow-[0_8px_30px_rgba(27,37,48,0.08)] lg:hidden" aria-label="Mobile">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block rounded-full px-4 py-3 text-base font-medium text-ink hover:bg-gray-100"
            >
              {item.label}
            </Link>
          ))}
          {session ? (
            <>
              <Link href="/dashboard" onClick={() => setOpen(false)} className="block rounded-full px-4 py-3 text-base font-medium text-ink hover:bg-gray-100">Dashboard</Link>
              <Link href="/wallet" onClick={() => setOpen(false)} className="block rounded-full px-4 py-3 text-base font-medium text-ink hover:bg-gray-100">Wallet</Link>
              <Link href="/orders" onClick={() => setOpen(false)} className="block rounded-full px-4 py-3 text-base font-medium text-ink hover:bg-gray-100">Orders</Link>
              <Link href="/messages" onClick={() => setOpen(false)} className="block rounded-full px-4 py-3 text-base font-medium text-ink hover:bg-gray-100">Messages</Link>
              <button onClick={() => signOut({ callbackUrl: "/" })} className="block w-full rounded-full px-4 py-3 text-left text-base font-medium text-gray-500 hover:bg-gray-100">
                Sign out
              </button>
            </>
          ) : (
            <Link href="/auth/signup" onClick={() => setOpen(false)} className="mt-1 block rounded-full bg-brand px-4 py-3 text-center text-base font-semibold text-white">
              Start selling
            </Link>
          )}
        </nav>
      ) : null}
    </header>
  );
}
