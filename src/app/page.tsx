import Link from "next/link";
import type { Banner, Category, Prisma } from "@prisma/client";
import { getPrisma, withDbTimeout } from "@/lib/db";
import ListingCard from "@/components/ListingCard";
import CategoryGrid from "@/components/CategoryGrid";
import SearchBar from "@/components/SearchBar";
import EscrowSteps from "@/components/EscrowSteps";
import { EmptyState, SectionTitle } from "@/components/ui";
import { FEES } from "@/lib/fees";

export const dynamic = "force-dynamic";

type ListingWithRelations = Prisma.ListingGetPayload<{
  include: { seller: true; category: true };
}>;

const TRUST_REQUIREMENTS: Record<string, string> = {
  new: "Start here, no ID check yet",
  verified: "Email + ID checked",
  trusted: "5 deals, 14+ days",
  elite: "20 deals, 10+ reviews 4.7+, $10k+ sales",
};

export default async function Home() {
  const db = getPrisma();
  let categories: Category[] = [];
  let listings: ListingWithRelations[] = [];
  let banners: Banner[] = [];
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
        })(),
        8000
      );
    } catch {
      categories = [];
      listings = [];
      banners = [];
    }
  }

  return (
    <div className="space-y-12 pt-6">
      {/* Hero — responsive banner art (desktop 16:9, mobile square) */}
      <section className="overflow-hidden rounded-3xl">
        <picture>
          <source media="(max-width: 639px)" srcSet="/banners/hero-mobile.png" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/banners/hero-desktop.png"
            alt="Vio Flip — Buy, sell, flip social accounts"
            className="aspect-square w-full object-cover sm:aspect-[16/7]"
          />
        </picture>
      </section>

      {/* Hero content */}
      <section className="space-y-4">
        <h1 className="text-4xl leading-tight sm:text-5xl">
          Buy &amp; sell social accounts.
        </h1>
        <p className="text-base font-semibold text-gray-500">
          Escrow protected. 3-day delivery. 14-day cover.
        </p>
        <SearchBar />
        <div className="flex flex-wrap gap-2">
          <Link href="/marketplace" className="rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0063d6]">
            Browse marketplace
          </Link>
          <Link href="/sell" className="rounded-lg bg-white px-4 py-2.5 text-sm font-bold text-ink hover:bg-gray-100">
            Sell an account
          </Link>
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
                  <img src={b.imageUrl} alt={b.title} className="h-40 w-full rounded-2xl object-cover" />
                ) : (
                  <span className="block rounded-2xl bg-brandsoft px-6 py-10 text-lg font-black italic text-brand">{b.title}</span>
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

      {/* Escrow strip */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <SectionTitle title="Escrow — how a deal works" href="/how-it-works" linkLabel="Learn more" />
        <EscrowSteps current="none" />
        <p className="mt-4 text-sm text-gray-500">
          3-day delivery · 3-day buyer check · 7-day YouTube hold · 14-day cover
        </p>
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

      {/* Trust levels */}
      <section>
        <SectionTitle title="Trust levels & fees" href="/fees" linkLabel="Full fee table" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(Object.keys(FEES) as (keyof typeof FEES)[]).map((level) => (
            <div key={level} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <p className="text-lg font-black capitalize italic">{level}</p>
              <p className="mt-1 text-sm text-gray-500">{TRUST_REQUIREMENTS[level]}</p>
              <p className="mt-3 text-sm font-bold text-ink">
                Seller {FEES[level].sellerPct}% · Buyer {FEES[level].buyerPct}%
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
