// Shared helpers for Module 2 routes: serializers, strength score,
// ownership codes.
// NOTE: trust-level derivation lives in src/lib/fees.ts (trustLevelFor,
// Module 3) — do not duplicate it here.
import { randomBytes } from "crypto";

export interface UserLike {
  id: string;
  username: string;
  avatarUrl: string | null;
  trustLevel: string;
  ratingAvg: unknown;
  ratingCount: number;
  completedDeals: number;
  lastOnlineAt: Date | null;
}

export function ratingNumber(v: unknown): number | null {
  if (v === null || v === undefined) return null;
  return Number(v);
}

export function publicUserSummary(u: UserLike) {
  return {
    id: u.id,
    username: u.username,
    avatarUrl: u.avatarUrl,
    trustLevel: u.trustLevel,
    ratingAvg: ratingNumber(u.ratingAvg),
    ratingCount: u.ratingCount,
    completedDeals: u.completedDeals,
    lastOnlineAt: u.lastOnlineAt,
  };
}

export interface ListingLike {
  id: string;
  sellerId: string;
  categoryId: string;
  platform: string;
  assetType: string;
  title: string;
  publicUrl: string;
  priceCents: number;
  followers: number;
  monthlyIncomeCents: number | null;
  audienceCountries: string[];
  niche: string | null;
  isMonetized: boolean;
  monetizationNote: string | null;
  ownershipVerified: boolean;
  ownershipVerifiedAt: Date | null;
  description: string | null;
  screenshots: string[];
  status: string;
  views: number;
  chatCount: number;
  strengthScore: number;
  publishedAt: Date | null;
  soldAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  seller?: UserLike;
  category?: { id: string; slug: string; name: string; icon: string };
}

/** Public listing shape — never includes ownershipCode. */
export function publicListing(l: ListingLike) {
  const { seller, category, ...rest } = l as ListingLike & {
    ownershipCode?: string | null;
  };
  void rest;
  return {
    id: l.id,
    sellerId: l.sellerId,
    categoryId: l.categoryId,
    platform: l.platform,
    assetType: l.assetType,
    title: l.title,
    publicUrl: l.publicUrl,
    priceCents: l.priceCents,
    followers: l.followers,
    monthlyIncomeCents: l.monthlyIncomeCents,
    audienceCountries: l.audienceCountries,
    niche: l.niche,
    isMonetized: l.isMonetized,
    monetizationNote: l.monetizationNote,
    ownershipVerified: l.ownershipVerified,
    ownershipVerifiedAt: l.ownershipVerifiedAt,
    description: l.description,
    screenshots: l.screenshots,
    status: l.status,
    views: l.views,
    chatCount: l.chatCount,
    strengthScore: l.strengthScore,
    publishedAt: l.publishedAt,
    soldAt: l.soldAt,
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
    seller: seller ? publicUserSummary(seller) : undefined,
    category: category
      ? { id: category.id, slug: category.slug, name: category.name, icon: category.icon }
      : undefined,
  };
}

/** 0–100 listing-strength meter from completeness of the listing. */
export function computeStrengthScore(input: {
  title?: string | null;
  description?: string | null;
  screenshots?: string[];
  followers?: number;
  monthlyIncomeCents?: number | null;
  audienceCountries?: string[];
  niche?: string | null;
  isMonetized?: boolean;
  monetizationNote?: string | null;
}): number {
  let score = 20;
  if (input.title && input.title.trim().length >= 10) score += 10;
  if (input.description && input.description.trim().length >= 20) score += 15;
  const shots = input.screenshots?.length ?? 0;
  if (shots >= 1) score += 15;
  if (shots >= 3) score += 10;
  if ((input.followers ?? 0) > 0) score += 10;
  if (input.monthlyIncomeCents) score += 5;
  if ((input.audienceCountries?.length ?? 0) >= 1) score += 5;
  if (input.niche) score += 5;
  if (input.isMonetized || input.monetizationNote) score += 5;
  return Math.min(100, score);
}

/** One-time ownership code the seller pastes into the account bio. */
export function generateOwnershipCode(): string {
  return `VF-${randomBytes(4).toString("hex").toUpperCase()}`;
}

/** Order statuses that block listing edits / deletion. */
export const ACTIVE_ORDER_STATUSES = [
  "escrow_paid",
  "delivering",
  "awaiting_confirmation",
  "safety_review",
  "disputed",
] as const;
