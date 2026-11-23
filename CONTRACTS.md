# Vio Flip — Module Contracts (read first, all modules)

Shared rules for the 6 parallel module builds. Do NOT edit files outside
your owned area (see §1). Do NOT edit `package.json`, `.env.example`,
`prisma/schema.prisma` (except Module 2), or `CONTRACTS.md`.

## 0. Ground rules

- Next.js 15 App Router + TypeScript (strict) + Tailwind 3.4. React 19.
- Brand: bright blue `#0077FE`, red/coral `#FE5C4A`, dark charcoal `#1B2530`,
  white. Headings: Urbanist Black Italic 900 (`font-black italic`,
  loaded from Google Fonts in the root layout; local TTFs in `public/fonts/`
  as fallback). Logo: `public/logo-vio-flip-light.png` (light bg),
  `public/logo-vio-flip-dark.png` (dark bg). Supplied icon SVGs in
  `public/icons/category/` and `public/icons/ui/`.
- Minimal text everywhere: short labels, headings, buttons only. No lorem,
  no placeholder copy, no long descriptions. No VerifiedFlip logo/name/content.
- Money: integer cents everywhere (`priceCents`). 1 USDT = $1.
- Secrets ONLY from env vars (see `.env.example`). Never hardcode keys.
  Never commit `.env`.
- All API routes: `/api/v1/...`, JSON only, error shape
  `{ "error": { "code": "string", "message": "string" } }`,
  pagination `?page&limit` (default 20, max 100) →
  `{ "data": [...], "page": number, "limit": number, "total": number }`.
- Auth: NextAuth v4, `getServerSession(authOptions)`. Session user id is
  `session.user.id`. Every mutating route checks ownership server-side:
  a user may only read/mutate their own orders, wallet, chats, listings.
  Admin routes require `user.role === "admin"` (support: `"support"` for
  disputes/tickets only).
- Validation: Zod schemas in each route file (or `src/lib/validate.ts`).

## 1. Ownership map (who writes what)

| Module | Owns (only these paths) |
|---|---|
| 1 Frontend | `src/app/layout.tsx`, `src/app/globals.css`, `tailwind.config.ts`, `next.config.mjs`, `tsconfig.json`, `src/app/page.tsx`, `src/app/marketplace/`, `src/app/listing/`, `src/app/sell/`, `src/app/checkout/`, `src/app/orders/`, `src/app/wallet/`, `src/app/dashboard/`, `src/app/profile/`, `src/app/auth/`, `src/app/help/`, `src/app/fees/`, `src/app/how-it-works/`, `src/app/terms/`, `src/app/privacy/`, `src/app/messages/` (UI shell only, data via Module 6 routes), `src/components/` (shared UI only: Header, Footer, ListingCard, EscrowSteps, TrustBadge, CategoryGrid, SearchBar, buttons) |
| 2 API + data | `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/prisma.ts`, `src/lib/auth.ts` (session helpers only), `src/lib/validate.ts`, `src/app/api/v1/categories/`, `src/app/api/v1/listings/`, `src/app/api/v1/orders/` (buy/get/list/review/cancel only — deliver/confirm/dispute live in Module 6 routes), `src/app/api/v1/me/` (profile, listings, orders, shop-insights — NOT wallet, NOT verification), `src/app/api/v1/users/` |
| 3 Escrow/wallet/payments | `src/lib/fees.ts` (extend), `src/lib/escrow.ts` (extend), `src/lib/payments/` (`usdt.ts`, `stripe.ts`, `paypal.ts`, `easypaisa.ts`, `asaanpay.ts`, `promo.ts`, `index.ts`), `src/lib/wallet.ts`, `src/app/api/v1/me/wallet/` (topup, topup/verify-txid, withdraw, transactions, balance), `src/app/api/v1/webhooks/usdt/`, `src/app/api/v1/webhooks/stripe/`, `src/app/api/v1/webhooks/paypal/`, `src/app/api/v1/webhooks/easypaisa/`, `src/app/api/v1/webhooks/asaanpay/`, `src/lib/__tests__/fees.test.ts`, `src/lib/__tests__/escrow.test.ts` |
| 4 Auth + KYC | `src/lib/auth-options.ts` (NextAuth config), `src/app/api/auth/[...nextauth]/route.ts`, `src/lib/didit.ts`, `src/app/api/v1/me/verify-id/`, `src/app/api/v1/me/verification/`, `src/app/api/v1/webhooks/didit/`, `src/app/api/v1/admin/verifications/` |
| 5 Admin panel | `src/app/admin/` (all 13 tabs), `src/app/api/v1/admin/` (all admin routes EXCEPT `verifications/` which is Module 4), `src/lib/admin.ts` |
| 6 Chat/handover/notify | `src/lib/crypto.ts` (AES-256-GCM), `src/lib/pusher.ts`, `src/lib/notify.ts`, `src/lib/mask.ts` (contact masking), `src/app/api/v1/chats/`, `src/app/api/v1/orders/[id]/deliver/`, `src/app/api/v1/orders/[id]/confirm/`, `src/app/api/v1/orders/[id]/report-problem/`, `src/app/api/v1/orders/[id]/dispute/`, `src/app/api/v1/me/notifications/`, `src/app/api/v1/me/chats/` |

If your module needs a file another module owns, DO NOT edit it — write the
needed function/type in your own file and list the integration point in your
final report.

## 2. Prisma schema additions (Module 2 implements; others read)

Existing models: User, Category, Listing, Order, WalletTransaction, Review,
Chat, ChatMessage, Handover, Notification (see `prisma/schema.prisma`).
Module 2 ADDS:
- `User.passwordHash String?`, `User.diditSessionId String?`,
  `User.diditStatus String?` (`none|pending|approved|rejected|review`),
  `User.diditVerifiedAt DateTime?`, `User.kycProvider String? @default("didit")`.
  Note: spec's `idVerificationStatus` enum stays; Didit maps to it.
- New models: `PromoCode` (code unique, percentOff Int, active Boolean,
  expiresAt DateTime?, usedCount Int, createdAt, updatedAt),
  `Banner` (id, title, imageUrl String?, linkUrl String?, active Boolean,
  sortOrder Int, createdAt, updatedAt),
  `SupportTicket` (id, userId FK User, subject, message, status
  `open|in_progress|closed`, createdAt, updatedAt),
  `Report` (id, reporterId FK User, listingId String?, orderId String?,
  reason String, status `open|resolved|dismissed`, createdAt, updatedAt),
  `SiteSetting` (key String @unique, value String, updatedAt),
  `AuditLog` (id, actorId String?, action String, targetType String?,
  targetId String?, meta Json?, createdAt).
- Seed: 17 categories (Facebook, YouTube, TikTok, Instagram, X, Telegram,
  Gmail, Google services, ChatGPT, Claude, Grok, Muse, Premium tools,
  Social media services, Freelance services, Other + one more), 9 sample
  listings (clearly marked sample data), 2 promo codes (FLIP10 −10%,
  FIRST5 −5%), 2 banners, 1 admin user (email `admin@vioflip.local`,
  password from env `SEED_ADMIN_PASSWORD`, never a hardcoded password).

## 3. Shared lib APIs (exact signatures — implement these)

```ts
// src/lib/fees.ts (Module 3, extends existing)
export type TrustLevel = "new" | "verified" | "trusted" | "elite";
export const FEES: Record<TrustLevel, { sellerPct: number; buyerPct: number }>;
export function buyerTotalCents(priceCents: number, level: TrustLevel): number;
export function sellerPayoutCents(priceCents: number, level: TrustLevel): number;
export function trustLevelFor(user: { completedDeals: number; ratingAvg: number | null; ratingCount: number; totalSalesCents: number; idVerified: boolean; createdAt: Date }): TrustLevel;

// src/lib/escrow.ts (Module 3, extends existing)
export type EscrowStep = "paid" | "delivering" | "confirming" | "safety_review" | "paid_out";
export const ESCROW_STEPS: EscrowStep[];
export function nextStep(step: EscrowStep): EscrowStep | null;
export const DELIVERY_DAYS = 3, BUYER_CHECK_DAYS = 3, YOUTUBE_HOLD_DAYS = 7, COVER_DAYS = 14;
export function deliveryDeadline(from: Date): Date;
export function confirmDeadline(deliveredAt: Date): Date;
export function youtubeHoldUntil(deliveredAt: Date): Date;

// src/lib/prisma.ts (Module 2)
import { PrismaClient } from "@prisma/client";
export const prisma: PrismaClient; // global singleton

// src/lib/auth.ts (Module 2) — session helpers, imports authOptions from Module 4
export async function requireUser(): Promise<{ id: string; role: string; email: string }>;
export async function requireAdmin(): Promise<{ id: string; role: string; email: string }>;

// src/lib/didit.ts (Module 4)
export type DiditStatus = "approved" | "rejected" | "review" | "pending" | "abandoned";
export interface DiditSession { sessionId: string; url: string; }
export async function createDiditSession(userId: string): Promise<DiditSession>;
export async function getDiditSessionStatus(sessionId: string): Promise<DiditStatus>;
export function mapDiditStatus(s: DiditStatus): "approved" | "rejected" | "pending"; // review/abandoned -> pending
export const DIDIT_FULL_KYC_CENTS = 33; // $0.33/check; free credit $10/month ≈ 30 checks

// src/lib/crypto.ts (Module 6)
export function encryptHandover(plaintext: string): string; // AES-256-GCM, key from HANDOVER_ENCRYPTION_KEY, format iv:ciphertext:tag (base64)
export function decryptHandover(payload: string): string;

// src/lib/mask.ts (Module 6)
export function maskContacts(body: string): string; // strip phone numbers, emails, messenger handles, wallet addresses, payment links

// src/lib/notify.ts (Module 6)
export async function notify(userId: string, type: string, title: string, refType?: string, refId?: string): Promise<void>;

// src/lib/pusher.ts (Module 6)
export function pusherServer(): Pusher | null; // null when env missing (dev-safe)

// src/lib/payments/index.ts (Module 3)
export type PaymentMethod = "usdt_bep20" | "stripe" | "paypal" | "easypaisa" | "asaanpay" | "bank_transfer";
export const PAYMENT_METHODS: { id: PaymentMethod; label: string; enabled: boolean }[];
// usdt.ts: export function depositAddressFor(userId: string, amountCents: number): { address: string; exactAmountCents: number };
// promo.ts: export function applyPromo(code: string, priceCents: number): { discountCents: number; totalCents: number } | null; // DB lookup via prisma, FLIP10/FIRST5 seeded
```

## 4. Decided settings (authoritative, 2026-11-18)

- KYC: Didit (didit.me) — Free plan $0/month, $10 free credit/month,
  full KYC $0.33/check (ID $0.15 + passive liveness $0.10 + face match
  $0.05), ~30 free full checks/month. API key + workflow ID from env only.
  Admin manual review queue for Didit REVIEW/flagged cases.
- Pakistan payments: Easypaisa official + AsaanPay (NOT Kpaisa/Flux Pay/ZurvaPay).
- Stripe entity UK, PayPal entity USA — configurable, off by default.
- Dispute SLA: 24/7.
- Escrow: 5 steps; 3-day delivery, 3-day buyer check, 7-day YouTube hold,
  14-day cover; auto-refund on non-delivery.
- Fees: seller 3–5%, buyer 3–4% by trust tier (New 5%/4%, Verified 4%/4%,
  Trusted 3.5%/3.5%, Elite 3%/3%).
- Wallet: USDT BEP20 primary, 1 USDT = $1, exact-amount deposit matching
  + TXID fallback; bank transfer manual.
- Promo codes: FLIP10 −10%, FIRST5 −5%.

## 5. Toolchain notes (important — read)

- `npm install` is DONE (227 packages). Do NOT run it again — plain
  `npm install` fails: the `@prisma/engines` postinstall download gets
  ECONNRESET from Node's fetch (curl works). If you must reinstall, use
  `npm install --ignore-scripts`.
- A local Prisma engines mirror is running at `http://127.0.0.1:8765`
  (python http.server, dir `/tmp/prisma-mirror`, started with nohup).
  Do NOT stop it. Regenerate the client ONLY as:
  `PRISMA_ENGINES_MIRROR=http://127.0.0.1:8765 PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1 npx prisma generate`
  If the mirror is down, restart it with:
  `(cd /tmp/prisma-mirror && nohup python3 -m http.server 8765 --bind 127.0.0.1 > /tmp/mirror.log 2>&1 &)`
  and re-download the binaries with curl if `/tmp/prisma-mirror` is gone
  (query-engine.gz, schema-engine.gz, prisma-fmt.gz,
  libquery_engine.so.node.gz from
  `https://binaries.prisma.sh/all_commits/c2990dca591cba766e3b7ef5d9e8a84796e47ab7/debian-openssl-3.0.x/`).
- Parallel-work rule: the generated Prisma client currently matches the
  ORIGINAL schema (10 models). Module 2 extends it. Until Module 2 lands
  and the client is regenerated, use `(prisma as any).<newModel>` /
  `(prisma as any)` casts for NEW models/fields (PromoCode, Banner,
  SupportTicket, Report, SiteSetting, AuditLog, `User.passwordHash`,
  `User.diditSessionId`, `User.diditStatus`, `User.diditVerifiedAt`,
  `User.kycProvider`), with a `// added by Module 2 schema` comment.
  This keeps `tsc` green now and works at runtime after regeneration.

## 6. Verification (coordinator runs after all modules)

`npm install` + `npx tsc --noEmit` must pass. No secrets, no lorem, no
missing imports. Each module: write real code, no stubs that throw
"not implemented" (integration stubs that return a clear
`{ configured: false }` response when env keys are missing are OK for
Stripe/PayPal/Easypaisa/AsaanPay — they are configurable, off by default).
