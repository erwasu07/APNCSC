#!/usr/bin/env node
/**
 * CSCDost Hostinger Cron / CLI Trigger Script
 *
 * Hostinger hPanel Cron Job Schedule (UTC -> IST 8:00 AM, 2:00 PM, 8:00 PM):
 *   30 2,8,14 * * * /usr/bin/node /home/YOUR_USER/domains/cscdost.com/nodejs/scripts/run-daily-sync.mjs
 *
 * Safely loads environment variables regardless of Cron working directory (`cwd`):
 *   1. CSC_ENV_FILE (if explicitly set in cron/host environment)
 *   2. <appRoot>/.env (resolved relative to this script's location)
 *   3. <CSC_DATA_DIR>/.env (if persistent data directory is configured)
 *
 * Required environment variable:
 *   AUTO_SYNC_CRON_SECRET=<strong-random-secret>
 * Optional environment variables:
 *   APP_BASE_URL=https://www.cscdost.com (defaults to http://127.0.0.1:${PORT || 3000})
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, '..');

function applyEnvFile(envPath) {
  const parsed = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
  for (const [key, val] of Object.entries(parsed)) {
    if (!(process.env[key] || '').trim() && String(val || '').trim()) {
      process.env[key] = val;
    }
  }
}

function loadCronEnvironment() {
  const loadedFrom = [];
  const candidates = [];

  if (process.env.CSC_ENV_FILE) {
    candidates.push(path.resolve(process.env.CSC_ENV_FILE));
  }
  candidates.push(path.join(appRoot, '.env'));
  candidates.push(path.join(appRoot, '.env.production'));

  for (const envPath of candidates) {
    if (fs.existsSync(envPath)) {
      applyEnvFile(envPath);
      loadedFrom.push(envPath);
    }
  }

  // Also check persistent CSC_DATA_DIR/.env if CSC_DATA_DIR was just loaded
  if (process.env.CSC_DATA_DIR) {
    const persistentEnv = path.join(path.resolve(process.env.CSC_DATA_DIR), '.env');
    if (fs.existsSync(persistentEnv) && !loadedFrom.includes(persistentEnv)) {
      applyEnvFile(persistentEnv);
      loadedFrom.push(persistentEnv);
    }
  }

  return loadedFrom;
}

const loadedEnvFiles = loadCronEnvironment();
const baseUrl = (process.env.APP_BASE_URL || `http://127.0.0.1:${process.env.PORT || 3000}`).replace(/\/+$/, '');
const secret = (process.env.AUTO_SYNC_CRON_SECRET || '').trim();
const dryRun = process.argv.includes('--dry-run');
const checkEnvOnly = process.argv.includes('--check-env');

if (checkEnvOnly) {
  console.log(
    JSON.stringify(
      {
        ok: Boolean(secret),
        appRoot,
        cwd: process.cwd(),
        envFilesLoaded: loadedEnvFiles,
        baseUrl,
        cronSecretConfigured: Boolean(secret),
        persistentDataDirConfigured: Boolean((process.env.CSC_DATA_DIR || '').trim()),
      },
      null,
      2
    )
  );
  process.exit(secret ? 0 : 1);
}

if (!secret) {
  console.error(
    `[CSCDost Cron] AUTO_SYNC_CRON_SECRET is not set (checked env files: ${loadedEnvFiles.join(', ') || 'none'}). Aborting trigger.`
  );
  process.exit(1);
}

const endpoint = `${baseUrl}/api/cron/daily-content-sync`;

try {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${secret}`,
      'X-Cron-Secret': secret,
    },
    body: JSON.stringify({ dryRun }),
  });

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawBody = await res.text();
  let data = {};
  if (contentType.includes('application/json')) {
    try {
      data = JSON.parse(rawBody);
    } catch {
      data = { error: 'Malformed JSON returned by server' };
    }
  } else {
    data = {
      error: `Non-JSON response from server (HTTP ${res.status}, content-type=${contentType || 'unknown'})`,
    };
  }

  if (!res.ok) {
    console.error(`[CSCDost Cron] Trigger failed (HTTP ${res.status}):`, JSON.stringify(data));
    process.exit(1);
  }

  if (data.jobId || data.job) {
    const job = data.job || {};
    console.log(
      `[CSCDost Cron] Background sync job ${data.jobId || job.jobId} accepted ` +
        `(alreadyRunning=${Boolean(data.alreadyRunning)}, dryRun=${Boolean(job.dryRun)}, ` +
        `portals=${job.totalPortals ?? 49}, scanned=${job.scannedPortals ?? 0})`
    );
    process.exit(0);
  }

  const run = data.run || {};
  console.log(
    `[CSCDost Cron] Sync ${run.status || 'ok'} (dryRun=${Boolean(run.dryRun)}): ` +
      `checked=${run.sourcesChecked ?? 0}, published=${run.publishedCount ?? 0}, ` +
      `updated=${run.updatedCount ?? 0}, drafts=${run.draftsCount ?? 0}, ` +
      `duplicates=${run.duplicatesSkippedCount ?? 0}, failed=${run.sourcesFailed ?? 0}, ` +
      `brokenLinks=${Array.isArray(run.brokenLinks) ? run.brokenLinks.length : 0}`
  );
  process.exit(0);
} catch (err) {
  console.error('[CSCDost Cron] Network error:', err?.message || err);
  process.exit(1);
}
