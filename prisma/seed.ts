// Vio Flip seed — categories, sample listings, promo codes, banners, admin.
// Run with: npx tsx prisma/seed.ts
// NOTE: tsx is NOT installed in this workspace yet (checked 2026-11-18).
// The coordinator should add it (`npm i -D tsx --ignore-scripts`) or run
// the seed via a temporary tsx install; do NOT add new deps from this module.
// `npx prisma db seed` also needs a "prisma.seed" key in package.json,
// which Module 2 does not own. The seed itself is plain TypeScript and
// needs no database beyond DATABASE_URL.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const CATEGORIES: { slug: string; name: string; icon: string }[] = [
  { slug: "facebook", name: "Facebook", icon: "facebook" },
  { slug: "youtube", name: "YouTube", icon: "youtube" },
  { slug: "tiktok", name: "TikTok", icon: "tiktok" },
  { slug: "instagram", name: "Instagram", icon: "instagram" },
  { slug: "x", name: "X", icon: "x" },
  { slug: "telegram", name: "Telegram", icon: "telegram" },
  { slug: "gmail", name: "Gmail", icon: "gmail" },
  { slug: "google-services", name: "Google services", icon: "google-services" },
  { slug: "chatgpt", name: "ChatGPT", icon: "chatgpt" },
  { slug: "claude", name: "Claude", icon: "claude" },
  { slug: "grok", name: "Grok", icon: "grok" },
  { slug: "claude-code", name: "Muse", icon: "claude-code" },
  { slug: "hark", name: "Hark", icon: "hark" },
  { slug: "premium-tools", name: "Premium tools", icon: "premium-tools" },
  { slug: "social-media-services", name: "Social media services", icon: "social-media-services" },
  { slug: "freelance-services", name: "Freelance services", icon: "freelance-services" },
  { slug: "other", name: "Other", icon: "other" },
];

interface SampleListing {
  categorySlug: string;
  platform: string;
  assetType: string;
  title: string;
  publicUrl: string;
  priceCents: number;
  followers: number;
  monthlyIncomeCents?: number;
  audienceCountries: string[];
  niche?: string;
  isMonetized: boolean;
  monetizationNote?: string;
  ownershipVerified: boolean;
  strengthScore: number;
}

// All titles carry the [Sample] marker — demo data, not real sales.
const SAMPLE_LISTINGS: SampleListing[] = [
  {
    categorySlug: "facebook", platform: "facebook", assetType: "page",
    title: "[Sample] Cricket News Facebook Page",
    publicUrl: "https://www.facebook.com/sample-cricket-news",
    priceCents: 15000, followers: 45200, monthlyIncomeCents: 20000,
    audienceCountries: ["PK", "IN"], niche: "Cricket news",
    isMonetized: true, monetizationNote: "CM on",
    ownershipVerified: true, strengthScore: 92,
  },
  {
    categorySlug: "youtube", platform: "youtube", assetType: "channel",
    title: "[Sample] Tech Reviews YouTube Channel",
    publicUrl: "https://www.youtube.com/@sample-tech-reviews",
    priceCents: 85000, followers: 128000, monthlyIncomeCents: 120000,
    audienceCountries: ["US", "UK"], niche: "Tech",
    isMonetized: true, monetizationNote: "Monetized",
    ownershipVerified: true, strengthScore: 95,
  },
  {
    categorySlug: "tiktok", platform: "tiktok", assetType: "account",
    title: "[Sample] Pets TikTok Account",
    publicUrl: "https://www.tiktok.com/@sample-pets",
    priceCents: 22000, followers: 89000,
    audienceCountries: ["US"], niche: "Pets",
    isMonetized: true, monetizationNote: "Creator Rewards on",
    ownershipVerified: false, strengthScore: 78,
  },
  {
    categorySlug: "instagram", platform: "instagram", assetType: "account",
    title: "[Sample] Travel Instagram Account",
    publicUrl: "https://www.instagram.com/sample.travel",
    priceCents: 30000, followers: 64000,
    audienceCountries: ["US", "AE"], niche: "Travel",
    isMonetized: false, ownershipVerified: true, strengthScore: 84,
  },
  {
    categorySlug: "x", platform: "x", assetType: "account",
    title: "[Sample] Crypto News X Account",
    publicUrl: "https://x.com/sample_crypto",
    priceCents: 18000, followers: 31000,
    audienceCountries: ["US", "UK"], niche: "Crypto",
    isMonetized: false, ownershipVerified: false, strengthScore: 71,
  },
  {
    categorySlug: "telegram", platform: "telegram", assetType: "group",
    title: "[Sample] Deals Telegram Group",
    publicUrl: "https://t.me/sample_deals",
    priceCents: 12000, followers: 15000,
    audienceCountries: ["PK"], niche: "Deals",
    isMonetized: false, ownershipVerified: false, strengthScore: 68,
  },
  {
    categorySlug: "gmail", platform: "gmail", assetType: "account",
    title: "[Sample] Aged Gmail Account (2019)",
    publicUrl: "https://mail.google.com/",
    priceCents: 2500, followers: 0,
    audienceCountries: ["US"], niche: "Aged account",
    isMonetized: false, ownershipVerified: true, strengthScore: 74,
  },
  {
    categorySlug: "chatgpt", platform: "chatgpt", assetType: "subscription",
    title: "[Sample] ChatGPT Plus Subscription",
    publicUrl: "https://chatgpt.com/",
    priceCents: 1500, followers: 0,
    audienceCountries: ["US"], niche: "AI tools",
    isMonetized: false, ownershipVerified: false, strengthScore: 66,
  },
  {
    categorySlug: "premium-tools", platform: "premium-tools", assetType: "subscription",
    title: "[Sample] Premium Tools Bundle",
    publicUrl: "https://example.com/sample-tools",
    priceCents: 4500, followers: 0,
    audienceCountries: ["US"], niche: "Software",
    isMonetized: false, ownershipVerified: false, strengthScore: 70,
  },
];

async function main() {
  for (const c of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon, isActive: true },
      create: { slug: c.slug, name: c.name, icon: c.icon },
    });
  }
  console.log(`Seeded ${CATEGORIES.length} categories`);

  // Sample seller for the demo listings.
  const seller = await prisma.user.upsert({
    where: { email: "sample-seller@vioflip.local" },
    update: {},
    create: {
      username: "sample_seller",
      email: "sample-seller@vioflip.local",
      role: "seller",
      trustLevel: "verified",
      emailVerified: true,
      idVerified: true,
      idVerificationStatus: "approved",
      completedDeals: 12,
      ratingAvg: 4.8,
      ratingCount: 9,
    },
  });

  const existingSamples = await prisma.listing.count({
    where: { sellerId: seller.id, title: { startsWith: "[Sample]" } },
  });
  if (existingSamples === 0) {
    for (const s of SAMPLE_LISTINGS) {
      const category = await prisma.category.findUniqueOrThrow({
        where: { slug: s.categorySlug },
      });
      await prisma.listing.create({
        data: {
          sellerId: seller.id,
          categoryId: category.id,
          platform: s.platform,
          assetType: s.assetType,
          title: s.title,
          publicUrl: s.publicUrl,
          priceCents: s.priceCents,
          followers: s.followers,
          monthlyIncomeCents: s.monthlyIncomeCents ?? null,
          audienceCountries: s.audienceCountries,
          niche: s.niche ?? null,
          isMonetized: s.isMonetized,
          monetizationNote: s.monetizationNote ?? null,
          ownershipVerified: s.ownershipVerified,
          ownershipVerifiedAt: s.ownershipVerified ? new Date() : null,
          description: "Sample listing — demo data, not a real sale.",
          screenshots: [],
          status: "live",
          strengthScore: s.strengthScore,
          publishedAt: new Date(),
        },
      });
    }
    console.log(`Seeded ${SAMPLE_LISTINGS.length} sample listings`);
  } else {
    console.log(`Skipped sample listings (${existingSamples} already exist)`);
  }

  await prisma.promoCode.upsert({
    where: { code: "FLIP10" },
    update: { percentOff: 10, active: true },
    create: { code: "FLIP10", percentOff: 10, active: true },
  });
  await prisma.promoCode.upsert({
    where: { code: "FIRST5" },
    update: { percentOff: 5, active: true },
    create: { code: "FIRST5", percentOff: 5, active: true },
  });
  console.log("Seeded promo codes FLIP10 (-10%), FIRST5 (-5%)");

  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    await prisma.banner.createMany({
      data: [
        {
          title: "Sell your accounts",
          imageUrl: "/social-banner.png",
          linkUrl: "/marketplace",
          active: true,
          sortOrder: 1,
        },
        {
          title: "Buy verified accounts",
          imageUrl: "/social-banner.png",
          linkUrl: "/marketplace",
          active: true,
          sortOrder: 2,
        },
      ],
    });
    console.log("Seeded 2 banners");
  } else {
    console.log(`Skipped banners (${bannerCount} already exist)`);
  }

  // Admin user — password ONLY from env, never hardcoded.
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    console.warn(
      "SEED_ADMIN_PASSWORD is not set — skipping admin user creation. " +
        "Set it in the environment and re-run the seed to create admin@vioflip.local.",
    );
  } else {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.upsert({
      where: { email: "admin@vioflip.local" },
      update: { passwordHash, role: "admin" },
      create: {
        username: "admin",
        email: "admin@vioflip.local",
        passwordHash,
        role: "admin",
        trustLevel: "elite",
        emailVerified: true,
      },
    });
    console.log("Seeded admin user admin@vioflip.local");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
