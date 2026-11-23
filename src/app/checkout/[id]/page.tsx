import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import CheckoutForm from "@/components/CheckoutForm";
import { EmptyState } from "@/components/ui";
import { FEES, buyerTotalCents, type TrustLevel } from "@/lib/fees";
import { formatUSD } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CheckoutPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const db = getPrisma();
  if (!db) return <EmptyState title="Checkout unavailable" hint="Database not connected." />;
  let listing: Prisma.ListingGetPayload<{
    include: { seller: true; category: true };
  }> | null = null;
  try {
    listing = await db.listing.findUnique({
      where: { id },
      include: { seller: true, category: true },
    });
  } catch {
    return <EmptyState title="Checkout unavailable" hint="Could not load this listing." />;
  }
  if (!listing || listing.status !== "live") notFound();

  const user = await getCurrentUser();
  let buyerLevel: TrustLevel = "new";
  if (db && user) {
    try {
      const me = await db.user.findUnique({ where: { id: user.id }, select: { trustLevel: true } });
      if (me) buyerLevel = me.trustLevel as TrustLevel;
    } catch {
      /* default level */
    }
  }
  const buyerFeeCents = Math.round((listing.priceCents * FEES[buyerLevel].buyerPct) / 100);
  const totalCents = buyerTotalCents(listing.priceCents, buyerLevel);

  return (
    <div className="mx-auto max-w-2xl space-y-6 pt-6">
      <h1 className="text-3xl">Checkout</h1>
      <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <p className="text-lg font-bold">{listing.title}</p>
        <p className="mt-1 text-sm text-gray-500">
          {listing.category.name} · {listing.seller.username}
        </p>
        <p className="mt-2 text-2xl font-black text-brand">{formatUSD(listing.priceCents)}</p>
      </div>
      {!user ? (
        <p className="rounded-xl bg-brandsoft px-4 py-3 text-sm font-bold text-brand">
          Sign in to buy. Fees shown for New level — your level may be lower.
        </p>
      ) : null}
      <CheckoutForm
        listingId={listing.id}
        priceCents={listing.priceCents}
        buyerFeeCents={buyerFeeCents}
        totalCents={totalCents}
        buyerLevel={buyerLevel}
      />
    </div>
  );
}
