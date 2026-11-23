import { notFound } from "next/navigation";
import type { Prisma, User } from "@prisma/client";
import { getPrisma } from "@/lib/db";
import ListingCard from "@/components/ListingCard";
import TrustBadge from "@/components/TrustBadge";
import { Badge, EmptyState } from "@/components/ui";
import { formatUSD } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage(props: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await props.params;
  const db = getPrisma();
  if (!db) return <EmptyState title="Profile unavailable" hint="Database not connected." />;
  let seller: User | null = null;
  let listings: Prisma.ListingGetPayload<{
    include: { seller: true; category: true };
  }>[] = [];
  let reviews: Prisma.ReviewGetPayload<{ include: { reviewer: true } }>[] = [];
  try {
    seller = await db.user.findUnique({ where: { username: decodeURIComponent(username) } });
    if (seller) {
      [listings, reviews] = await Promise.all([
        db.listing.findMany({
          where: { sellerId: seller.id, status: "live" },
          include: { seller: true, category: true },
          orderBy: { createdAt: "desc" },
          take: 12,
        }),
        db.review.findMany({
          where: { sellerId: seller.id },
          include: { reviewer: true },
          orderBy: { createdAt: "desc" },
          take: 10,
        }),
      ]);
    }
  } catch {
    return <EmptyState title="Profile unavailable" hint="Could not load this profile." />;
  }
  if (!seller) notFound();

  const rating = seller.ratingAvg ? Number(seller.ratingAvg.toString()) : null;
  return (
    <div className="space-y-8 pt-6">
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl">{seller.username}</h1>
          <TrustBadge level={seller.trustLevel} />
          {seller.idVerified ? <Badge tone="green">ID verified</Badge> : <Badge tone="gray">ID not verified</Badge>}
        </div>
        <p className="mt-3 text-sm text-gray-600">
          {seller.completedDeals} deals
          {rating !== null ? ` · ${rating.toFixed(1)}★ (${seller.ratingCount} reviews)` : ""}
          {seller.totalSalesCents > 0 ? ` · ${formatUSD(seller.totalSalesCents)} sold` : ""}
          {seller.lastOnlineAt ? ` · Last online ${new Date(seller.lastOnlineAt).toLocaleDateString()}` : ""}
        </p>
      </div>

      <section>
        <h2 className="mb-4 text-2xl">Listings</h2>
        {listings.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {listings.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        ) : (
          <EmptyState title="No live listings" />
        )}
      </section>

      <section>
        <h2 className="mb-4 text-2xl">Reviews</h2>
        {reviews.length === 0 ? (
          <p className="text-sm text-gray-500">No reviews yet.</p>
        ) : (
          <ul className="space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                <p className="text-sm font-bold">{r.rating}★ · {r.reviewer.username}</p>
                {r.comment ? <p className="mt-1 text-sm text-gray-600">{r.comment}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
