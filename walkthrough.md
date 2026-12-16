# CSC DOST Production Upgrade Walkthrough

## Implemented & Verified Locally

### Security & Package Hygiene
- Removed hardcoded staff credentials, fallback admin tokens, legacy `/api/payu/mock-gateway`, and unused legacy components/files (`About.tsx`, `Contact.tsx`, `DynamicUpiGateway.tsx`, `Faqs.tsx`, `Hero.tsx`, `Testimonials.tsx`, `TrackApplication.tsx`, `pocketbase.ts`, `razorpay.ts`, etc.).
- Enforced strict server-side operator authentication (`ADMIN_USER`, `ADMIN_PASS`, and `ADMIN_TOKEN` >= 32 characters) with 8-hour HMAC session tokens, per-IP login rate limiting, and authenticated `/api/realtime/stream`.
- Tightened database access with `/firestore.rules` and `/data/migrations/03_payu_private.sql`.
- Upgraded vulnerable dependencies with `"overrides"` in `package.json`; `npm audit --omit=dev` reports **0 vulnerabilities**.
- Added `Content-Security-Policy`, `Cross-Origin-Opener-Policy`, `X-Permitted-Cross-Domain-Policies`, and formula-safe CSV escaping across all staff/report exports.

### Public Receipt Verification & PayU Tracking
- Added `/verify-receipt/:token` (`ReceiptVerificationView.tsx`) displaying privacy-safe masked receipt status (`noindex, nofollow`, QR lookup via `/api/payu/qr/:token`, HTTP 302 browser redirect for HTML scans).
- Enforced live PayU merchant verification and live-capture-only PDF receipt generation via `pdf-lib`.
- Upgraded `AdminPayuTransactionsTab.tsx` with reconciliation previews (`/api/payu/reconciliation-preview`), gateway recheck, sync warning indicators, and printable A4 verified receipts.

### Responsive UI, Theme Persistence & Article Experience
- Persisted `localStorage` `csc_theme` dark/light mode across `index.html`, `App.tsx`, and `Navbar.tsx` (replaced raw emoji buttons with Lucide icons, added mobile drawer navigation and `Track` link).
- Upgraded `PortalHomepage.tsx` with instant search + persisted recent searches, transparent CSC pricing/turnaround metadata, Guides & Schemes cards, and Trust & Transparency block.
- Upgraded `SarkariDedicatedPageView.tsx` with sticky 70/30 desktop Table of Contents + Quick Overview sidebar, official-portal vs. CSC-assisted filing distinction, Report a Correction links, print stylesheet, and `excludeAds` enforcement.

### Admin Console, AdSense Readiness, SEO & System Health
- Redesigned `AdminDashboard.tsx` sidebar (`#0B1F3A`) into collapsible domain groups (`Overview`, `Customer Management`, `Finance`, `Content Management`, `Automation`, `SEO & Monetization`, `Operations`, `System`).
- Added Overview date-range filters (`Today`, `7d`, `30d`, `All`) and real DB-backed Platform & Gateway summary counters (`/api/staff/overview-summary`).
- Upgraded `AdminAdsenseSeoTab.tsx` and `/api/staff/adsense-seo` + `/api/staff/adsense-seo/page-control` with a documented 0–100 Internal Readiness Score (explicitly labeled as an internal assessment, not a guarantee), Technical SEO audit counts, live SERP editor, and persistent `Exclude Ads` / `Mark Reviewed` toggles wired into SSR meta (`<meta name="csc-ad-eligible" content="false" />`) and `index.html`.
- Added `AdminSystemHealthTab.tsx`, `/api/staff/system-health`, and `/api/staff/system-health/cleanup` (requiring exact `CONFIRM CLEANUP` phrase and preserving all articles, 76 services, `db.json`, uploads, and backups).

---

## Security Summary
- **Authentication & Authorization**: Every privileged staff route (`/api/staff/*`, `/api/appointments`, `/api/payu/transactions`, `/api/payu/reconciliation-preview`, `/api/realtime/stream`, `/api/posts`) rejects unauthenticated requests with HTTP `401`. Staff login fails closed with HTTP `503` if `ADMIN_USER`, `ADMIN_PASS`, or a 32+ char `ADMIN_TOKEN` is missing.
- **Secrets & Environment**: No private keys or database service roles are bundled in client code; `/api/staff/system-health` exposes boolean configuration checks only.
- **Public Receipt Privacy**: `/api/payu/qr/:token` masks customer names and omits phone/email/PII. Test-mode and uncaptured transactions return HTTP `403` on `/api/payu/receipt/:txnid`.

## PoC Verification
- `npm audit --omit=dev` -> `found 0 vulnerabilities`
- `npx tsx scripts/check-catalog.ts` -> `4/4 checks passed` (76 unique services, >= 234 static articles, authoritative pricing, procurement filtering)
- `npx tsx scripts/check-payment.ts` -> `10/10 checks passed` (401 auth guards, 503 missing-env guard, 8h HMAC login & SSE handshake, AdSense readiness & `page-control` persistence, overview summary, reconciliation preview, system health & `CONFIRM CLEANUP` guard, tampered signature rejection, test-mode PDF refusal, live-mode `%PDF-` receipt generation, QR JSON + HTML 302 redirect)
- `npx tsx scripts/test-autosync-regressions.ts` -> `21/21 checks passed` (procurement exclusion, cross-store PDF SHA-256 deduplication including `11254.pdf` / `b9ba62e1ba`, consecutive identical scans, strict classification, 5-class auto-publish gate)
- `npm run build` -> Vite client build + CJS server bundle succeeded cleanly
