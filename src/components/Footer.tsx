import Link from "next/link";
import { getPrisma, withDbTimeout } from "@/lib/db";

const MARQUEE = ["buy", "sell", "flip", "escrow protected", "3-day delivery", "14-day cover"];

const COLUMNS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Marketplace",
    links: [
      { href: "/marketplace", label: "Browse" },
      { href: "/marketplace?platform=facebook", label: "Facebook" },
      { href: "/marketplace?platform=youtube", label: "YouTube" },
      { href: "/marketplace?platform=tiktok", label: "TikTok" },
      { href: "/marketplace?platform=instagram", label: "Instagram" },
    ],
  },
  {
    title: "Sell",
    links: [
      { href: "/sell", label: "Sell an account" },
      { href: "/fees", label: "Fees" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/help", label: "Help" },
      { href: "/orders", label: "Orders" },
      { href: "/wallet", label: "Wallet" },
      { href: "/messages", label: "Messages" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/terms", label: "Terms" },
      { href: "/privacy", label: "Privacy" },
      { href: "/fees", label: "Fees" },
    ],
  },
];

const SOCIALS = [
  { href: "https://x.com/vioflip", label: "X" },
  { href: "https://www.instagram.com/vioflip", label: "Instagram" },
  { href: "https://www.youtube.com/@vioflip", label: "YouTube" },
  { href: "https://t.me/vioflip", label: "Telegram" },
];

/** Flexy-style rich footer: marquee strip, big CTA block, blue→red gradient
    email line, escrow-trust card (replaces Flexy's Clutch card) with REAL
    counts from the DB, link columns, social text links, bottom bar. */
export default async function Footer() {
  // Real counts only; no DB (or a timeout) means no numbers are shown —
  // never invented stats.
  let liveListings: number | null = null;
  let completedDeals: number | null = null;
  const db = getPrisma();
  if (db) {
    try {
      await withDbTimeout(
        (async () => {
          [liveListings, completedDeals] = await Promise.all([
            db.listing.count({ where: { status: "live" } }),
            db.order.count({ where: { status: "completed" } }),
          ]);
        })(),
        3000
      );
    } catch {
      liveListings = null;
      completedDeals = null;
    }
  }

  const marqueeRow = [...MARQUEE, ...MARQUEE, ...MARQUEE];

  return (
    <footer className="w-full">
      {/* Marquee strip — marketplace version of Flexy's "work with us" strip. */}
      <div className="overflow-hidden border-y border-line bg-white py-4" aria-hidden="true">
        <div className="vf-marquee items-center gap-8">
          {[0, 1].map((half) => (
            <span key={half} className="flex items-center gap-8">
              {marqueeRow.map((word, i) => (
                <span key={`${half}-${i}`} className="flex items-center gap-8 whitespace-nowrap text-lg font-medium text-ink/60">
                  {word}
                  <span className="text-coral">•</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="vf-dark">
        <div className="mx-auto w-full max-w-[1360px] px-4 py-16 sm:px-6 lg:px-8">
          {/* Big CTA block */}
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <h2 className="max-w-xl !text-white">
              <span className="text-white/50">Ready to flip?</span> List it. Sell it. Get paid.
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/sell" className="rounded-full bg-white px-7 py-4 text-lg font-medium text-ink transition hover:bg-brandsoft">
                Start selling
              </Link>
              <Link href="/marketplace" aria-label="Browse marketplace" className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/10">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
                  <path d="M4 12h16m-6-6 6 6-6 6" />
                </svg>
              </Link>
            </div>
          </div>

          {/* Gradient email line */}
          <a href="mailto:support@vioflip.com" className="vf-gradient-text mt-10 inline-block break-all text-3xl font-medium tracking-[-0.02em] underline decoration-white/20 underline-offset-8 sm:text-5xl">
            support@vioflip.com
          </a>

          {/* Escrow-trust card (replaces Flexy's Clutch card) */}
          <div className="mt-10 rounded-[32px] bg-white/10 p-6 sm:p-8">
            <p className="text-lg font-medium text-white">Escrow protected · 3-day delivery · 14-day cover</p>
            <p className="mt-2 max-w-2xl text-base text-white/70">
              Your money stays in escrow until you confirm the account is yours. No delivery, no payment — automatic refund.
            </p>
            <p className="mt-4 text-base font-semibold text-white">
              {liveListings !== null && completedDeals !== null
                ? `${liveListings} live listings · ${completedDeals} deals completed`
                : "Live counts load from the marketplace — no invented numbers here."}
            </p>
          </div>

          {/* Link columns */}
          <div className="mt-14 grid grid-cols-2 gap-8 md:grid-cols-4">
            {COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="mb-4 text-base font-semibold text-white">{col.title}</p>
                <ul className="space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} className="text-base text-white/60 transition hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Social text links */}
          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-2">
            {SOCIALS.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="text-base text-white/60 transition hover:text-white">
                {s.label}
              </a>
            ))}
          </div>

          {/* Bottom bar */}
          <div className="mt-12 border-t border-white/10 pt-6">
            <p className="text-sm text-white/50">© 2026 Vio Flip. Escrow protected. Disputes handled 24/7.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
