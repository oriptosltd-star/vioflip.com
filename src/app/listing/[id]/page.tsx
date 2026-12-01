import Link from "next/link";
import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import BuyActions from "@/components/BuyActions";
import ListingCard from "@/components/ListingCard";
import TrustBadge from "@/components/TrustBadge";
import { Badge, EmptyState } from "@/components/ui";
import { formatCompact, formatUSD } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const db = getPrisma();
  if (!db) return <EmptyState title="Listing unavailable" hint="Database not connected." />;
  let listing: Prisma.ListingGetPayload<{
    include: { seller: true; category: true };
  }> | null = null;
  let similar: Prisma.ListingGetPayload<{
    include: { seller: true; category: true };
  }>[] = [];
  try {
    listing = await db.listing.findUnique({
      where: { id },
      include: { seller: true, category: true },
    });
    if (listing) {
      similar = await db.listing.findMany({
        where: { categoryId: listing.categoryId, status: "live", id: { not: id } },
        include: { seller: true, category: true },
        orderBy: { createdAt: "desc" },
        take: 4,
      });
    }
  } catch {
    return <EmptyState title="Listing unavailable" hint="Could not load this listing." />;
  }
  if (!listing) notFound();

  const user = await getCurrentUser();
  const isOwner = user?.id === listing.sellerId;
  const rating = listing.seller.ratingAvg ? Number(listing.seller.ratingAvg.toString()) : null;

  return (
    <div className="space-y-8 pt-6">
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-brandsoft">
            {listing.screenshots?.[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={listing.screenshots[0]} alt={listing.title} className="aspect-[16/9] w-full object-cover" />
            ) : (
              <div className="flex aspect-[16/9] items-center justify-center">
                <span className="text-2xl font-black italic text-brand">{listing.category.name}</span>
              </div>
            )}
          </div>
          {listing.screenshots.length > 1 ? (
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {listing.screenshots.slice(1, 5).map((s, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={s} alt={`Screenshot ${i + 2}`} className="aspect-[4/3] w-full rounded-xl object-cover" loading="lazy" />
              ))}
            </div>
          ) : null}
          <h1 className="mt-6 text-3xl">{listing.title}</h1>
          <p className="mt-2 text-sm text-gray-500">
            {listing.category.name} · {formatCompact(listing.followers)} followers
            {listing.niche ? ` · ${listing.niche}` : ""}
            {listing.audienceCountries.length > 0 ? ` · ${listing.audienceCountries.join(", ")}` : ""}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {listing.isMonetized ? <Badge tone="green">Monetised{listing.monetizationNote ? ` — ${listing.monetizationNote}` : ""}</Badge> : null}
            {listing.ownershipVerified ? <Badge>Ownership verified</Badge> : null}
            {listing.monthlyIncomeCents ? <Badge tone="gray">Income {formatUSD(listing.monthlyIncomeCents)}/mo</Badge> : null}
            <Badge tone="gray">{listing.views} views</Badge>
          </div>
          {listing.description ? (
            <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-ink">{listing.description}</p>
          ) : null}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-3xl font-black text-brand">{formatUSD(listing.priceCents)}</p>
            <p className="mt-1 text-xs text-gray-500">Buyer fee added at checkout. Escrow protected.</p>
            <div className="mt-4">
              <BuyActions listingId={listing.id} isOwner={isOwner} />
            </div>
          </div>
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm font-bold text-gray-500">Seller</p>
            <Link href={`/profile/${encodeURIComponent(listing.seller.username)}`} className="mt-1 block text-lg font-bold text-ink">
              {listing.seller.username}
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <TrustBadge level={listing.seller.trustLevel} />
              {listing.seller.idVerified ? <Badge tone="green">ID verified</Badge> : null}
            </div>
            <p className="mt-3 text-sm text-gray-600">
              {listing.seller.completedDeals} deals
              {rating !== null ? ` · ${rating.toFixed(1)}★ (${listing.seller.ratingCount} reviews)` : ""}
            </p>
          </div>
        </div>
      </div>

      {similar.length > 0 ? (
        <section>
          <h2 className="mb-4 text-2xl">Similar listings</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
