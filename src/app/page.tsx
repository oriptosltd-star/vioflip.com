import Link from "next/link";
import type { Banner, Category, Prisma } from "@prisma/client";
import { getPrisma, withDbTimeout } from "@/lib/db";
import ListingCard from "@/components/ListingCard";
import CategoryGrid from "@/components/CategoryGrid";
import SearchBar from "@/components/SearchBar";
import EscrowSteps from "@/components/EscrowSteps";
import { EmptyState, SectionTitle } from "@/components/ui";
import { IconArrowRight } from "@/components/icons";
import { FEES } from "@/lib/fees";

export const dynamic = "force-dynamic";

type ListingWithRelations = Prisma.ListingGetPayload<{
  include: { seller: true, category: true };
}>;

const TRUST_REQUIREMENTS: Record<string, string> = {
  new: "Start here, no ID check yet",
  verified: "Email + ID checked",
  trusted: "5 deals, 14+ days",
  elite: "20 deals, 10+ reviews 4.7+, $10k+ sales",
};

const PROCESS: { num: string; title: string; text: string }[] = [
  { num: "01", title: "Pay", text: "Buyer pays price + buyer fee into escrow. The seller sees the funds but cannot touch them." },
  { num: "02", title: "Deliver", text: "Seller hands over credentials in the Secure Handover box — never in chat. 3 days." },
  { num: "03", title: "Confirm", text: "Buyer logs in, changes password and recovery details, checks control. 3 days." },
  { num: "04", title: "Review", text: "Vio Flip runs a final safety review after confirmation." },
  { num: "05", title: "Paid", text: "Released to the seller wallet. YouTube: +7 day hold for primary-owner transfer." },
];

const WHY: { title: string; text: string }[] = [
  { title: "Escrow on every deal", text: "Money stays locked until the buyer confirms. No delivery, no payment." },
  { title: "Fees only on completion", text: "Listing, top up and withdraw are free. You pay only when a deal completes." },
  { title: "KYC trust levels", text: "Verified sellers, reviewed deals, visible trust levels on every listing." },
  { title: "Support, 24/7", text: "Disputes handled around the clock, with evidence — not vibes." },
  { title: "Wallet payouts", text: "Seller funds land in the Vio Flip wallet, ready to withdraw." },
  { title: "14-day cover", text: "Claims in window only, with evidence. No delivery means an automatic refund." },
];

const PLATFORMS = ["Facebook", "YouTube", "TikTok", "Instagram", "X", "Telegram", "Gmail"];

export default async function Home() {
  const db = getPrisma();
  let categories: Category[] = [];
  let listings: ListingWithRelations[] = [];
  let banners: Banner[] = [];
  let liveCount: number | null = null;
  let dealsCount: number | null = null;
  if (db) {
    try {
      // Timeout guard: a hung query engine must never stall the page.
      // withDbTimeout resolves null on timeout; already-loaded data stays.
      await withDbTimeout(
        (async () => {
          categories = await db.category.findMany({
            where: { isActive: true },
            orderBy: { listingCount: "desc" },
            take: 12,
          });
          listings = await db.listing.findMany({
            where: { status: "live" },
            include: { seller: true, category: true },
            orderBy: { createdAt: "desc" },
            take: 8,
          });
          banners = await db.banner.findMany({
            where: { active: true },
            orderBy: { sortOrder: "asc" },
          });
          [liveCount, dealsCount] = await Promise.all([
            db.listing.count({ where: { status: "live" } }),
            db.order.count({ where: { status: "completed" } }),
          ]);
        })(),
        8000
      );
    } catch {
      categories = [];
      listings = [];
      banners = [];
      liveCount = null;
      dealsCount = null;
    }
  }

  return (
    <div className="space-y-24 pt-2 sm:space-y-28">
      {/* Dark hero — charcoal + blue/red aurora (Vio Flip colours, CSS only). */}
      <section className="vf-full vf-aurora vf-reveal overflow-hidden py-16 sm:py-24">
        <div className="mx-auto max-w-[1360px]">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1.5 text-sm font-medium text-white/80">
            <span className="h-2 w-2 rounded-full bg-coral" aria-hidden />
            Escrow protected marketplace
          </p>
          <h1 className="mt-6 max-w-4xl !text-white">
            <span className="text-white/50">Buy &amp; sell</span> social accounts.{" "}
            <span className="text-white/50">Flip them</span> with confidence.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-[27px] text-white/70">
            Escrow protected. 3-day delivery. 14-day cover.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/marketplace" className="rounded-full bg-white px-7 py-4 text-lg font-medium text-ink transition hover:bg-brandsoft">
              Browse marketplace
            </Link>
            <Link href="/marketplace" aria-label="Browse marketplace" className="flex h-14 w-14 items-center justify-center rounded-full border border-white/30 text-white transition hover:bg-white/10">
              <IconArrowRight className="h-6 w-6" />
            </Link>
            <Link href="/sell" className="rounded-full border border-white/30 px-7 py-4 text-lg font-medium text-white transition hover:bg-white/10">
              Sell an account
            </Link>
          </div>
          <div className="mt-10 max-w-2xl">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Trust strip — marquee of platforms + escrow stats. */}
      <section aria-label="Platforms" className="overflow-hidden">
        <div className="vf-marquee items-center gap-10">
          {[0, 1].map((half) => (
            <span key={half} className="flex items-center gap-10">
              {[...PLATFORMS, "Escrow protected", "3-day delivery", "14-day cover"].map((word, i) => (
                <span key={`${half}-${i}`} className="flex items-center gap-10 whitespace-nowrap text-xl font-medium text-ink/40">
                  {word}
                  <span className="text-brand" aria-hidden>•</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </section>

      {/* Banners */}
      {banners.length > 0 ? (
        <section className="grid gap-4 sm:grid-cols-2">
          {banners.map((b) => {
            const inner = (
              <>
                {b.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={b.imageUrl} alt={b.title} className="h-40 w-full rounded-[32px] object-cover" />
                ) : (
                  <span className="block rounded-[32px] bg-brandsoft px-6 py-10 text-lg font-semibold text-brand">{b.title}</span>
                )}
              </>
            );
            return b.linkUrl ? (
              <Link key={b.id} href={b.linkUrl}>{inner}</Link>
            ) : (
              <div key={b.id}>{inner}</div>
            );
          })}
        </section>
      ) : null}

      {/* Categories */}
      <section>
        <SectionTitle title="Categories" href="/marketplace" linkLabel="View all" />
        {categories.length > 0 ? (
          <CategoryGrid categories={categories} />
        ) : (
          <EmptyState title="No categories yet" hint="Categories appear once the catalogue is seeded." />
        )}
      </section>

      {/* Escrow process — dark numbered 01–05 panel. */}
      <section className="vf-full vf-dark rounded-[48px] py-16 sm:py-20">
        <div className="mx-auto max-w-[1360px]">
          <h2 className="!text-white">
            <span className="text-white/50">How a deal works.</span> Five steps, zero risk.
          </h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-5 lg:gap-6">
            {PROCESS.map((s) => (
              <li key={s.num} className="border-t border-white/15 pt-5">
                <p className="text-5xl font-medium tracking-[-0.02em] text-white/30">{s.num}</p>
                <p className="mt-4 text-xl font-semibold text-white">{s.title}</p>
                <p className="mt-2 text-base leading-relaxed text-white/60">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-12 text-base text-white/60">
            3-day delivery · 3-day buyer check · 7-day YouTube hold · 14-day cover
          </p>
        </div>
      </section>

      {/* Why Vio Flip works — 6 cards. */}
      <section>
        <SectionTitle title="Why Vio Flip works" href="/how-it-works" linkLabel="How it works" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((c) => (
            <article key={c.title} className="vf-card p-7 transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(27,37,48,0.10)]">
              <h3 className="!text-[1.35rem] font-semibold normal-case not-italic tracking-[-0.02em]">{c.title}</h3>
              <p className="mt-2 text-base leading-relaxed text-gray-500">{c.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Stats strip — REAL numbers only from the DB. */}
      <section className="vf-card !rounded-[32px] p-8 sm:p-10">
        {liveCount !== null && dealsCount !== null ? (
          <div className="grid gap-8 text-center sm:grid-cols-3">
            <div>
              <p className="text-5xl font-medium tracking-[-0.02em] text-ink sm:text-6xl">{liveCount}</p>
              <p className="mt-2 text-base text-gray-500">live listings</p>
            </div>
            <div>
              <p className="text-5xl font-medium tracking-[-0.02em] text-ink sm:text-6xl">{dealsCount}</p>
              <p className="mt-2 text-base text-gray-500">deals completed</p>
            </div>
            <div>
              <p className="text-5xl font-medium tracking-[-0.02em] text-ink sm:text-6xl">{categories.length}</p>
              <p className="mt-2 text-base text-gray-500">categories</p>
            </div>
          </div>
        ) : (
          <div className="text-center">
            <p className="text-5xl font-medium tracking-[-0.02em] text-ink sm:text-6xl">0 yet</p>
            <p className="mt-2 text-base text-gray-500">
              No deals completed yet — be the first. Stats here always come from the live marketplace, never invented.
            </p>
          </div>
        )}
      </section>

      {/* Featured listings */}
      <section>
        <SectionTitle title="Featured listings" href="/marketplace" linkLabel="View all" />
        {listings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        ) : (
          <EmptyState title="No live listings yet" hint="Be the first to list an account." actionHref="/sell" actionLabel="Sell an account" />
        )}
      </section>

      {/* Escrow promise statement */}
      <section className="text-center">
        <h2 className="mx-auto max-w-3xl">
          <span className="text-ink/40">Your money stays in escrow</span> until the account is yours.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg text-gray-500">
          3-day delivery · 3-day check · 7-day hold · 14-day cover. Disputes handled 24/7.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/marketplace" className="rounded-full bg-brand px-7 py-4 text-lg font-medium text-white transition hover:bg-[#0063d6]">
            Browse marketplace
          </Link>
          <Link href="/sell" className="rounded-full border border-line px-7 py-4 text-lg font-medium text-ink transition hover:bg-gray-100">
            Sell an account
          </Link>
        </div>
      </section>

      {/* Trust levels */}
      <section>
        <SectionTitle title="Trust levels & fees" href="/fees" linkLabel="Full fee table" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(FEES) as (keyof typeof FEES)[]).map((level) => (
            <div key={level} className="vf-card p-6">
              <p className="text-xl font-semibold capitalize text-ink">{level}</p>
              <p className="mt-1 text-base text-gray-500">{TRUST_REQUIREMENTS[level]}</p>
              <p className="mt-4 text-base font-semibold text-ink">
                Seller {FEES[level].sellerPct}% · Buyer {FEES[level].buyerPct}%
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Escrow strip (compact tracker) */}
      <section className="vf-card p-6 sm:p-8">
        <SectionTitle title="Escrow — how a deal works" href="/how-it-works" linkLabel="Learn more" />
        <EscrowSteps current="none" />
      </section>
    </div>
  );
}
