# CSC Dost • staging handoff

**Keep the production release in place.** This is a partial implementation against the uploaded export, not an automatic production upgrade. The export contains 234 static articles and 76 service IDs. A later dashboard showed 256 static articles. Compare source, post IDs, current pricing and deployment history against the latest GitHub/Hostinger version. Merge the changes into the newest version. Do not replace the live catalog with this snapshot. No live database was included. Keep the original export private.

## Immediate priorities

1. The original source included fallback staff passwords and static tokens. Treat these as exposed. Rotate existing credentials, invalidate sessions, check access logs and remove fallback authentication from the currently deployed branch. Changing environment variables alone cannot remove a compiled fallback. Never upload production secrets to chat.
2. The supplied SQL allowed broad payment table access. A database administrator should check which grants and policies actually exist. Prepare a schema and data backup with a tested recovery path. Review data/migrations/03_payu_private.sql on staging first. It revokes direct table access from public, anonymous and authenticated clients. Confirm all legitimate access uses the authorized backend service role. The updated 01 migration is for fresh installations. Do not replay it on production. Also audit applications, uploads and Firebase rules independently.
3. The original event stream exposed staff updates to public subscribers. The patch requires a staff session and uses an authenticated browser stream. Check any additional integrations that previously consumed this stream.
4. Staff login now requires ADMIN_USER, ADMIN_PASS and ADMIN_TOKEN on the server. Use a new random password and a separate random signing secret of at least 32 characters. Sessions expire after eight hours. Firebase anonymous sign-in no longer grants dashboard access. Migrate staff who relied on fallback logins before cutover. Supabase bearer users require an admin role in trusted app_metadata. Validate staff permissions and rate limiting behind the hosting proxy.

## What changed

- Responsive homepage with search, application shortcuts, feed counts in place of fixed marketing numbers, tighter recruitment filtering, a redesigned article header, collapsible summary, source navigation, printing and revised staff styling. Counts reflect loaded lists and may differ from full catalog totals.
- AdSense & SEO in Operations provides a searchable original-content and metadata screening list, source warnings from recent history, effective title and description previews and local JSON size. Individual warnings require human review. The ad loader is limited to the homepage and post paths with page reloads across its eligibility boundary. Check navigation, consent, Auto Ads, print and private routes before launch.
- PayU transactions in Operations and a shortcut from Payment Records. Staff can inspect references, search attempts, recheck against PayU and download a PDF for a verified live capture. QR codes use opaque references and consult local payment records. Capture does not establish settlement. The transaction ledger uses local persistent records. Server events refresh the visible ledger with a 15-second polling fallback. A sync warning indicates a failed remote write.
- Hosted checkout accepts either application ID field and requires an existing matching local service and phone. Missing credentials disable checkout. Test captures cannot issue paid receipts. The new callback checks request signatures and reconciles expected amounts, identifiers and captured status. Review ambiguous transactions manually. No automatic refund requests. Monitor older attempts and duplicate payment attempts carefully.
- Removed the unused local Vercel CLI and redundant JSZip type stub. Pinned the gRPC dependency range through npm overrides. Use package-lock.json with npm. The obsolete Bun lock, AI Studio workspace history, previous deploy bundles, local data, dependencies and generated output were omitted. The public assets and service, pricing and article data source files were kept.

## Local validation

Original and updated production builds completed. TypeScript, the catalog checks, 14 payment assertions and 16 existing updater checks ran locally. A simulated gateway test covered pending receipt refusal, capture, repeat verification, PDF generation and QR token lookup. No funds moved. Five privileged routes including the stream rejected an anonymous request with HTTP 401. Chromium checks used isolated sample data and blocked external browser requests at 390 and 1400 px. See the included logs.

The original npm resolution reported 42 audit findings. The clean staging npm install reported zero at test time. This result covers the resolved dependency tree only. Recheck both npm and hosting reports. Vite still warns about large chunks.

| Aggregate client build | Before | Staging |
|---|---:|---:|
| JavaScript bytes | 4,791,367 | 4,786,820 |
| CSS bytes | 252,205 | 256,477 |
| JS and CSS gzip bytes | 1,338,910 | 1,341,234 |

The smaller ZIP primarily saves storage. Compressed assets across all routes grew by 2,324 bytes. These totals include lazy chunks and do not measure per-page speed. No live Core Web Vitals, Search Console, Lighthouse or Google approval results were measured.

## Test and release checklist

1. Work in a separate staging project. Review hardcoded public project identifiers and configure isolated Supabase and Firebase projects before browsing. Supply the server service role, public Supabase URL and publishable key, scoped Firebase settings and the admin secrets through environment settings. Set CSC_DATA_DIR to an isolated persistent directory. Keep real customer data, cron and external notifications disconnected.
2. Use a supported Node release such as Node 22.14+ within the 22 branch. Run npm ci, npm run lint, npm run build, then npm start with NODE_ENV=production. Run node --import tsx scripts/check-payment.ts and node --import tsx scripts/check-catalog.ts. Run node --import tsx scripts/test-autosync-regressions.ts only in an isolated copy with a disposable CSC_DATA_DIR. The catalog test asserts the 76-service baseline.
3. Configure PAYU_ENV=test, PayU India sandbox credentials and APP_BASE_URL for an HTTPS staging domain. Verify the callback at /api/payu/response and payment webhook at /api/payu/webhook. Use sandbox scenarios for authorization, capture, timeout, mismatched amounts, duplicate callbacks and failed attempts. Confirm the current PayU response format, status vocabulary and fee handling. Validate Supabase writes against the real staging schema. The simulator in the previous checkout was removed. Do not connect live keys until merchant acceptance testing is complete.
4. PAYU_RECONCILE defaults to off. Setting it to 1 on one persistent process schedules up to five recent pending or unsynced checks every two minutes within 72 hours. It is not a distributed queue. The app uses file-backed local records and separate remote writes. Test restart recovery, concurrent attempts, delayed events and out-of-order sync. Do not run multiple writers until database-level consistency is implemented. Manually reconcile refunds, partial refunds and disputes in the merchant dashboard. Existing remote-only transactions require a separate reconciliation pass.
5. Check existing Hostinger cron times and secret in the latest production branch, retain Draft Only until editorial review and confirm candidate notices in dry run. Compare published routes, redirects, feeds and 76 final prices. Test full checkout including retry and tracking, and verify no customer state is lost during navigation. Test regional-language PDF text. The current built-in PDF font substitutes unsupported characters.
6. Before any approved deployment, snapshot the current Git commit, build, environment configuration, persistent data and current SQL grants. Record new payment attempts during cutover. Roll back code via the previous secure release and restore only reviewed schema changes. Preserve intervening financial records and never restore public payment permissions or built-in passwords.

## Remaining scope

This staging patch does not complete the full 20-phase roadmap. Remaining work includes complete cross-route design and accessibility review, multiple staff role migration, automatic refund and settlement feeds, historical payment imports, durable multi-process payment handling, a scored monetization audit with rendered ad-placement and privacy checks, a full SEO editor and Search Console integration, storage retention controls, legacy revision review changes, and live third-party acceptance testing. Existing updater, service facts and publishing controls were retained. No production backup, remote migration, deployment or payment was performed.
