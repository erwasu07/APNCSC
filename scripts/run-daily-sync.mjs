#!/usr/bin/env node
/**
 * CSCDost Hostinger Cron / CLI Trigger Script
 *
 * Hostinger hPanel Cron Job Schedule (UTC -> IST 8:00 AM, 2:00 PM, 8:00 PM):
 *   30 2,8,14 * * * /usr/bin/node /home/YOUR_USER/domains/cscdost.com/nodejs/scripts/run-daily-sync.mjs
 *
 * Requires environment variables (loaded from .env or Hostinger env settings):
 *   AUTO_SYNC_CRON_SECRET=<strong-random-secret>
 *   APP_BASE_URL=https://www.cscdost.com (optional, defaults to http://127.0.0.1:3000)
 */
import 'dotenv/config';

const baseUrl = (process.env.APP_BASE_URL || `http://127.0.0.1:${process.env.PORT || 3000}`).replace(/\/+$/, '');
const secret = (process.env.AUTO_SYNC_CRON_SECRET || '').trim();
const dryRun = process.argv.includes('--dry-run');

if (!secret) {
  console.error('[CSCDost Cron] AUTO_SYNC_CRON_SECRET is not set. Aborting trigger.');
  process.exit(1);
}

const endpoint = `${baseUrl}/api/cron/daily-content-sync`;

try {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secret}`,
      'X-Cron-Secret': secret,
    },
    body: JSON.stringify({ dryRun }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`[CSCDost Cron] Trigger failed (${res.status}):`, JSON.stringify(data));
    process.exit(1);
  }

  const run = data.run || {};
  console.log(
    `[CSCDost Cron] Sync ${run.status || 'ok'} (dryRun=${Boolean(run.dryRun)}): ` +
      `checked=${run.sourcesChecked ?? 0}, published=${run.publishedCount ?? 0}, ` +
      `updated=${run.updatedCount ?? 0}, drafts=${run.draftsCount ?? 0}, ` +
      `duplicates=${run.duplicatesSkippedCount ?? 0}, failed=${run.sourcesFailed ?? 0}`
  );
  process.exit(0);
} catch (err) {
  console.error('[CSCDost Cron] Network error:', err?.message || err);
  process.exit(1);
}
