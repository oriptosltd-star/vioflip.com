"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Category, Listing, User } from "@prisma/client";
import { formatCompact, formatUSD, categoryIcon } from "@/lib/format";
import TrustBadge from "@/components/TrustBadge";
import { Badge } from "@/components/ui";

export type ListingCardData = Listing & { seller: User; category: Category };

export default function ListingCard({ listing }: { listing: ListingCardData }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    try {
      const favs: string[] = JSON.parse(localStorage.getItem("vf:favs") ?? "[]");
      setSaved(favs.includes(listing.id));
    } catch {
      setSaved(false);
    }
  }, [listing.id]);

  const toggleFav = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const favs: string[] = JSON.parse(localStorage.getItem("vf:favs") ?? "[]");
      const next = saved ? favs.filter((id) => id !== listing.id) : [...favs, listing.id];
      localStorage.setItem("vf:favs", JSON.stringify(next));
      setSaved(!saved);
    } catch {
      /* storage unavailable */
    }
  };

  const img = listing.screenshots?.[0] ?? categoryIcon(listing.category.slug);
  return (
    <Link
      href={`/listing/${listing.id}`}
      className="group overflow-hidden rounded-[32px] border border-line bg-white transition hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(27,37,48,0.10)]"
    >
      <div className="relative aspect-[16/10] bg-brandsoft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img} alt={listing.title} className="h-full w-full object-cover" loading="lazy" />
        <button
          onClick={toggleFav}
          aria-label={saved ? "Remove favourite" : "Save favourite"}
          className="absolute right-2 top-2 rounded-full bg-white/90 p-2 shadow"
        >
          <svg viewBox="0 0 24 24" className={`h-4 w-4 ${saved ? "fill-coral text-coral" : "fill-none stroke-ink"}`} strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-7.5-4.9-9.7-9.2C.7 8.6 2.6 5 6.1 5c2 0 3.4 1.1 4.2 2.3h3.4C14.5 6.1 15.9 5 17.9 5c3.5 0 5.4 3.6 3.8 6.8C19.5 16.1 12 21 12 21z" transform="scale(0.92) translate(1,1)" />
          </svg>
        </button>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold normal-case not-italic tracking-normal">{listing.title}</h3>
          <span className="shrink-0 text-lg font-semibold text-brand">{formatUSD(listing.priceCents)}</span>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          {listing.category.name} · {formatCompact(listing.followers)} followers
          {listing.niche ? ` · ${listing.niche}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {listing.isMonetized ? <Badge tone="green">Monetised</Badge> : null}
          {listing.ownershipVerified ? <Badge>Ownership verified</Badge> : null}
          {listing.monthlyIncomeCents ? (
            <Badge tone="gray">{formatUSD(listing.monthlyIncomeCents)}/mo</Badge>
          ) : null}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <span className="text-sm font-semibold text-ink">{listing.seller.username}</span>
          <TrustBadge level={listing.seller.trustLevel} />
        </div>
      </div>
    </Link>
  );
}
