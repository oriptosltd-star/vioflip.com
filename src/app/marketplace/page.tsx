import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { getPrisma, withDbTimeout } from "@/lib/db";
import ListingCard from "@/components/ListingCard";
import SearchBar from "@/components/SearchBar";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

interface SearchParams {
  q?: string;
  category?: string;
  platform?: string;
  minPrice?: string;
  maxPrice?: string;
  minFollowers?: string;
  monetized?: string;
  verified?: string;
  sort?: string;
  page?: string;
}

const PLATFORMS = ["facebook", "youtube", "tiktok", "instagram", "x", "telegram", "gmail", "chatgpt", "claude", "grok", "other"];
const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "followers_desc", label: "Most followers" },
];

function pageHref(sp: SearchParams, page: number): string {
  const p = new URLSearchParams();
  Object.entries(sp).forEach(([k, v]) => {
    if (v !== undefined && v !== "") p.set(k, v);
  });
  p.set("page", String(page));
  return `/marketplace?${p.toString()}`;
}

export default async function MarketplacePage(props: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await props.searchParams;
  const db = getPrisma();
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const limit = 20;

  const where: Prisma.ListingWhereInput = { status: "live" };
  if (sp.q) {
    where.OR = [
      { title: { contains: sp.q, mode: "insensitive" } },
      { niche: { contains: sp.q, mode: "insensitive" } },
      { platform: { contains: sp.q, mode: "insensitive" } },
    ];
  }
  if (sp.platform) where.platform = sp.platform;
  if (sp.minPrice || sp.maxPrice) {
    where.priceCents = {};
    if (sp.minPrice) where.priceCents.gte = Math.round(Number(sp.minPrice) * 100);
    if (sp.maxPrice) where.priceCents.lte = Math.round(Number(sp.maxPrice) * 100);
  }
  if (sp.minFollowers) where.followers = { gte: Number(sp.minFollowers) };
  if (sp.monetized === "1") where.isMonetized = true;
  if (sp.verified === "1") where.ownershipVerified = true;

  let orderBy: Prisma.ListingOrderByWithRelationInput = { createdAt: "desc" };
  if (sp.sort === "price_asc") orderBy = { priceCents: "asc" };
  if (sp.sort === "price_desc") orderBy = { priceCents: "desc" };
  if (sp.sort === "followers_desc") orderBy = { followers: "desc" };

  let categories: { id: string; slug: string; name: string }[] = [];
  let listings: Prisma.ListingGetPayload<{
    include: { seller: true; category: true };
  }>[] = [];
  let total = 0;
  if (db) {
    try {
      // Timeout guard: a hung query engine must never stall the page.
      await withDbTimeout(
        (async () => {
          if (sp.category) {
            const cat = await db.category.findUnique({ where: { slug: sp.category } });
            if (cat) where.categoryId = cat.id;
            else where.categoryId = "__none__";
          }
          categories = await db.category.findMany({ where: { isActive: true }, orderBy: { name: "asc" } });
          [listings, total] = await Promise.all([
            db.listing.findMany({
              where,
              include: { seller: true, category: true },
              orderBy,
              skip: (page - 1) * limit,
              take: limit,
            }),
            db.listing.count({ where }),
          ]);
        })(),
        8000
      );
    } catch {
      listings = [];
      total = 0;
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const inputCls = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-ink outline-none focus:border-brand";

  return (
    <div className="space-y-6 pt-6">
      <h1 className="text-3xl">Marketplace</h1>
      <SearchBar defaultValue={sp.q ?? ""} />

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <form method="get" action="/marketplace" className="h-fit space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <input type="hidden" name="q" value={sp.q ?? ""} />
          <label className="block text-sm font-bold text-ink">
            Category
            <select name="category" defaultValue={sp.category ?? ""} className={`${inputCls} mt-1`}>
              <option value="">All</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-bold text-ink">
            Platform
            <select name="platform" defaultValue={sp.platform ?? ""} className={`${inputCls} mt-1`}>
              <option value="">All</option>
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm font-bold text-ink">
              Min price ($)
              <input name="minPrice" type="number" min="0" step="1" defaultValue={sp.minPrice ?? ""} className={`${inputCls} mt-1`} />
            </label>
            <label className="block text-sm font-bold text-ink">
              Max price ($)
              <input name="maxPrice" type="number" min="0" step="1" defaultValue={sp.maxPrice ?? ""} className={`${inputCls} mt-1`} />
            </label>
          </div>
          <label className="block text-sm font-bold text-ink">
            Min followers
            <input name="minFollowers" type="number" min="0" step="1" defaultValue={sp.minFollowers ?? ""} className={`${inputCls} mt-1`} />
          </label>
          <label className="block text-sm font-bold text-ink">
            Sort
            <select name="sort" defaultValue={sp.sort ?? "newest"} className={`${inputCls} mt-1`}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm font-bold text-ink">
            <input type="checkbox" name="monetized" value="1" defaultChecked={sp.monetized === "1"} className="h-4 w-4 accent-[#0077FE]" />
            Monetised only
          </label>
          <label className="flex items-center gap-2 text-sm font-bold text-ink">
            <input type="checkbox" name="verified" value="1" defaultChecked={sp.verified === "1"} className="h-4 w-4 accent-[#0077FE]" />
            Ownership verified only
          </label>
          <button type="submit" className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0063d6]">
            Apply filters
          </button>
          <Link href="/marketplace" className="block text-center text-sm font-bold">
            Clear all
          </Link>
        </form>

        <div>
          <p className="mb-4 text-sm text-gray-500">
            {total} listing{total === 1 ? "" : "s"} · Page {page} of {totalPages}
          </p>
          {listings.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {listings.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
          ) : (
            <EmptyState title="No listings found" hint="Try different filters." actionHref="/sell" actionLabel="Sell an account" />
          )}
          {totalPages > 1 ? (
            <div className="mt-6 flex items-center justify-center gap-2">
              {page > 1 ? (
                <Link href={pageHref(sp, page - 1)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-bold text-ink">Previous</Link>
              ) : null}
              {page < totalPages ? (
                <Link href={pageHref(sp, page + 1)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-bold text-ink">Next</Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
