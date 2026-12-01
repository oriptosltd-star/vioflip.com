# Vio Flip — Completeness Check (2026-11-18)

Checked live on 2026-11-18 after the admin-panel edit (artifact v2).

## Done and verified

- Branding — final logo (blue squircle, two profile cards, red flip arrow), colours #0077FE / #FE5C4A / #1B2530 / #FFFFFF, font Urbanist Black Italic (900) headings, Urbanist body. No old gradient.
- Homepage + marketplace — hero, search, categories, featured, trust levels; Marketplace browse/filter/sort/favourites; 9 demo listings.
- All pages — Listing detail, Checkout, Orders/Escrow tracker, Sell/Create listing, Merchant Dashboard, Wallet, Settings/Integrations, Profile/Trust, Sign in/up, Chat (contact masking), Help/Guide.
- Escrow — 5 steps, 3-day delivery, 3-day buyer check (confirmed by deep audit), 7-day YouTube hold, 14-day cover (G2G-attributed), dispute flow, fees seller 3–5% / buyer 3–4%.
- Admin panel — 13 tabs: Overview, Listings, Orders, Users, Categories, Reviews, Reports, Promo codes (FLIP10, FIRST5), Banners, Support tickets, Wallet ledger, Site Settings, Activity audit log. Verified live: 9 users, 9 listings, 2 reviews, 2 promos, 2 open tickets.
- Specs — github-scaffold.md, escrow-payments.md, api-data-model.md (8 entities, ~40 endpoints /api/v1). All audited, no secrets, no lorem.
- Deep audit — VerifiedFlip, 443 listings, 17 categories, no public API, report page built (artifact verifiedflip-deep-audit).
- Brand assets — 51 files, 3.7 MB in workspace/vio-flip/assets/ (logos, app icons, favicons, 7 category icons, 10 UI icons, social banner, Urbanist fonts).
- Professional README — in repo and in workspace/vio-flip/github-push/README.md.
- GitHub — head is ca9f8727 on main (round 5, decided settings); full system audit-passed in supervisor round 6, 2026-11-18 and staged (239 files) but NOT pushed yet — push is pending GitHub write approval, https://github.com/zulfiqarali2990-cpu/vioflip.com.

## Not in the GitHub repo yet

- Admin-panel artifact code (lives in the web artifact, not in github-push/).
- Brand assets — binary PNG/ICO/TTF cannot go in a snapshot push; text assets (SVG icons, brand-colours.md, fonts.md) can go in a follow-up push.
- Logo PNG — binary, needs a file upload, not a snapshot push.

## Decisions (decided by user, 2026-11-18)

- KYC: Didit (didit.me) — Free plan $0/month, $10 free credit/month, full KYC $0.33/check (ID $0.15 + passive liveness $0.10 + face match $0.05), ~30 free full checks/month. Integration via Didit workflow/session API + webhook; API key and workflow ID from env vars only, never hardcoded. Admin manual review queue for Didit REVIEW/flagged cases — team approves/rejects those.
- Pakistan payments: Easypaisa official + AsaanPay (not Kpaisa / Flux Pay / ZurvaPay).
- Stripe/PayPal entity: UK and USA.
- Dispute SLA: 24/7 — disputes handled round the clock.

## System build (full app code, 2026-11-18)

Built in workspace/vio-flip/system/ by 6 parallel module agents + coordinator
verification. Supervisor round 6 (2026-11-18) re-ran the audit independently:
`npx tsc --noEmit` exit 0, `npx vitest run` 41/41 passed, `npx next build`
compiled, smoke test HTTP 200 on /, /marketplace, /fees, /terms,
/how-it-works. Audit fixed one real bug before pushing: the Didit API host
was the undocumented https://api.didit.me/v2 — corrected to the documented
https://verification.didit.me/v3. Ready to push to GitHub main in round 6 —
supervisor audit passed; push is pending GitHub write approval.

- Stack: Next.js 15.1 App Router + TypeScript (strict) + Tailwind 3.4 +
  Prisma 6.19.3 + NextAuth v4 + Pusher + Zod + Vitest.
- Verification (coordinator, 2026-11-18): `npx tsc --noEmit` exit 0 (zero
  errors); `npx vitest run` 34/34 passed; `npx next build` compiled
  successfully (1 benign webpack warning: dynamic import in
  src/lib/session.ts); production smoke test on port 3100: /fees, /terms,
  /how-it-works, /marketplace, / all HTTP 200 (pages degrade to empty
  states with no live DB).
- Files: 168 source files — 33 pages, 83 API route files.
- Decided settings applied: KYC Didit (didit.me, free plan, ~30 free
  checks/month, $0.33/check after; admin review for flagged cases);
  Easypaisa official + AsaanPay; Stripe UK / PayPal USA (off by default);
  dispute SLA 24/7; escrow 3/3/7/14-day timers; fees by trust tier;
  USDT BEP20 primary; promos FLIP10 −10%, FIRST5 −5%.
- Toolchain notes: plain `npm install` fails (Prisma engines postinstall
  ECONNRESET from Node fetch); use `npm install --ignore-scripts` and
  regenerate the client via the local mirror
  `PRISMA_ENGINES_MIRROR=http://127.0.0.1:8765
  PRISMA_ENGINES_CHECKSUM_IGNORE_MISSING=1 npx prisma generate`
  (mirror dir /tmp/prisma-mirror; restart it if the VM restarts).
- Seed: `npm run db:seed` (tsx) with DATABASE_URL + SEED_ADMIN_PASSWORD.
  Not run yet — no live database exists in this workspace.

## Production hardening — 2026-12-01
- 504 root cause (evidence): Nov 23 evening the account's LVE process
  limit was exhausted (SSH dead 30 tries / 37 min, `fork: retry: Resource
  temporarily unavailable`); Passenger could not spawn the app, nginx 504.
  NOT the missing DATABASE_URL: pages render fast with no DB (verified
  2026-12-01: homepage 200 in 0.03s, empty states).
- Fix: `src/lib/db.ts` — getPrisma() returns null when DATABASE_URL is
  unset (no Prisma engine spawn at all); new withDbTimeout() (8s) wraps
  homepage + marketplace queries; all 11 DB-backed pages already guard
  null (early EmptyState or `if (db)`). Maintenance mode now enforced in
  `src/app/layout.tsx` (setting existed but nothing checked it; admins
  bypass, no-DB means off). No static export.
- Local smoke test (no DB): / 200 0.26s, /marketplace 200 0.09s,
  /fees 200, /how-it-works 200, /listing/does-not-exist 200 (EmptyState),
  /admin 307 (sign-in redirect), /no-such-page 404. tsc 0, next build 0.

## Responsive + full-width — 2026-12-01
- Root layout `main`, Header, Footer, admin layout: `max-w-7xl`/`max-w-6xl`
  caps removed — full viewport width with `px-4 sm:px-6 lg:px-8`.
- Fees/Help/How-it-works/Sell/Profile/Checkout + admin settings: `max-w-2xl`
  removed (full width). Terms/Privacy widened to `max-w-4xl` (long legal
  text — readability exception). Auth forms stay `max-w-md` (centered forms).
- Grids scale up: featured `2xl:grid-cols-5`, categories `xl:grid-cols-6`,
  marketplace `2xl:grid-cols-4`; listing thumbnails `grid-cols-2 sm:grid-cols-4`.
- All 12 `<table>`s (11 admin + fees) wrapped in `overflow-x-auto` with
  `min-w-[720px]` (fees `min-w-[560px]`) — no page-level horizontal overflow.
- Hero now uses the responsive banner art: `<picture>` serves
  `public/banners/hero-mobile.png` under 640px, `hero-desktop.png` above
  (aspect-square mobile, `aspect-[16/7]` desktop, object-cover).
- `globals.css`: `overflow-x: clip` on html/body as a safety net (keeps
  `position: sticky` working).
- Verified headless Chrome (puppeteer-core): 30 checks — 10 pages x 390/768/
  1440px, scrollWidth == innerWidth everywhere, no overflow; mobile menu
  opens with all links. tsc 0, next build 0 (51 routes).
