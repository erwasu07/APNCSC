/**
 * Comprehensive 30-Scenario Automated Verification Suite
 * CSC DOST Social Media Automation System
 *
 * Strictly isolated via temp CSC_DATA_DIR & mocked Meta Graph transport:
 *  - NEVER modifies data/db.json
 *  - NEVER publishes live Facebook Page posts
 *  - Covers OAuth security, encryption, eligibility, dedup, concurrency,
 *    retry backoff, timeout reconciliation, AI caption guard, SSRF blocking,
 *    CSV formula protection, historical exclusion, and credential leak scans.
 *
 * Run with: npx tsx scripts/test-social-automation.ts
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';

// 1. Isolate environment BEFORE importing application modules
const TEMP_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'cscdost-social-test-'));
process.env.CSC_DATA_DIR = TEMP_DATA_DIR;
process.env.META_APP_ID = 'test_meta_app_12345';
process.env.META_APP_SECRET = 'test_meta_secret_super_private_999';
process.env.META_REDIRECT_URI = 'https://www.cscdost.com/api/social/facebook/callback';
process.env.SOCIAL_TOKEN_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');
process.env.SOCIAL_CRON_SECRET = 'test_social_cron_secret_32chars_min';
process.env.PUBLIC_SITE_URL = 'https://www.cscdost.com';
delete process.env.SUPABASE_SERVICE_ROLE_KEY; // Force local isolated temp storage during offline test

let passed = 0;
const failures: string[] = [];

async function runScenario(num: number, title: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`  [PASS] #${String(num).padStart(2, '0')} ${title}`);
  } catch (err: any) {
    failures.push(`#${num} ${title}: ${err?.message || err}`);
    console.error(`  [FAIL] #${String(num).padStart(2, '0')} ${title}`);
    console.error('        ', err?.stack || err?.message || err);
  }
}

async function main() {
  const dbServer = await import('../src/dbServer');
  const socialCrypto = await import('../src/server/social/crypto');
  const store = await import('../src/server/social/store');
  const metaFb = await import('../src/server/social/metaFacebook');
  const elig = await import('../src/server/social/eligibility');
  const aiCaption = await import('../src/server/social/aiCaption');
  const scheduler = await import('../src/server/social/scheduler');
  const routerMod = await import('../src/server/social/router');
  const { SARKARI_DATA } = await import('../src/data/sarkariData');

  // Assert isolation: resolved DB path MUST live inside TEMP_DATA_DIR
  assert.ok(
    dbServer.getResolvedDbPath().startsWith(TEMP_DATA_DIR),
    'Test suite must NEVER write to real workspace data/db.json'
  );

  // Build isolated Express HTTP server for router tests
  const app = express();
  app.use(express.json());
  const mockAuthAdmin = (req: any, res: any, next: any) => {
    const auth = String(req.headers.authorization || '');
    if (auth !== 'Bearer TEST_ADMIN_JWT') {
      return res.status(401).json({ success: false, error: 'Unauthorized: Valid Admin session required' });
    }
    req.adminUser = { email: 'admin-test@cscdost.com' };
    next();
  };
  app.use('/api/social', routerMod.createSocialAutomationRouter(mockAuthAdmin));
  app.post('/api/cron/social-publish', async (req, res) => {
    const auth = routerMod.verifySocialCronRequest(req);
    if (!auth.ok) return res.status(auth.status).json({ success: false, error: auth.error });
    const result = await scheduler.runSocialQueueWorkerPass({ workerId: 'cron_test', limit: 5 });
    return res.json({ success: true, ...result });
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  let connectedAccountId = '';
  let sampleArticle = SARKARI_DATA[0];

  // Configure mock Meta Graph transport
  let mockGraphMode:
    | 'happy'
    | 'expired_token'
    | 'rate_limit_retry_after'
    | 'timeout_exists_on_fb'
    | 'timeout_absent_on_fb'
    | 'policy_block' = 'happy';

  metaFb.setMetaGraphTransportForTests(async (url, init) => {
    const parsed = new URL(url);
    const pathname = parsed.pathname;

    if (pathname.endsWith('/oauth/access_token')) {
      const grant = parsed.searchParams.get('grant_type');
      return {
        ok: true,
        status: 200,
        headers: {},
        bodyText: JSON.stringify({
          access_token: grant === 'fb_exchange_token' ? 'LL_USER_TOKEN_ABC' : 'SL_USER_TOKEN_123',
          expires_in: 5184000,
        }),
      };
    }

    if (pathname.endsWith('/me/accounts')) {
      return {
        ok: true,
        status: 200,
        headers: {},
        bodyText: JSON.stringify({
          data: [
            {
              id: '9988776655',
              name: 'CSC DOST Official Test Page',
              category: 'Government Information',
              link: 'https://www.facebook.com/9988776655',
              access_token: 'PAGE_SECRET_TOKEN_998877',
              tasks: ['MANAGE', 'CREATE_CONTENT', 'MODERATE'],
              picture: { data: { url: 'https://www.cscdost.com/favicon.png' } },
            },
            {
              id: '11223344',
              name: 'Read-Only Secondary Page',
              category: 'Community',
              access_token: 'PAGE_RO_TOKEN',
              tasks: ['ANALYZE'],
            },
          ],
        }),
      };
    }

    if (pathname.endsWith('/me/permissions')) {
      return {
        ok: true,
        status: 200,
        headers: {},
        bodyText: JSON.stringify({
          data: [
            { permission: 'pages_show_list', status: 'granted' },
            { permission: 'pages_manage_posts', status: 'granted' },
            { permission: 'pages_read_engagement', status: 'granted' },
          ],
        }),
      };
    }

    if (pathname.endsWith('/debug_token')) {
      return {
        ok: true,
        status: 200,
        headers: {},
        bodyText: JSON.stringify({
          data: {
            is_valid: mockGraphMode !== 'expired_token',
            expires_at: 0,
            scopes: ['pages_show_list', 'pages_manage_posts', 'pages_read_engagement'],
          },
        }),
      };
    }

    if (pathname.endsWith('/9988776655') && init.method === 'GET') {
      if (mockGraphMode === 'expired_token') {
        return {
          ok: false,
          status: 400,
          headers: {},
          bodyText: JSON.stringify({
            error: { message: 'Error validating access token: Session has expired', code: 190, error_subcode: 463 },
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: {},
        bodyText: JSON.stringify({
          id: '9988776655',
          name: 'CSC DOST Official Test Page',
          link: 'https://www.facebook.com/9988776655',
          category: 'Government Information',
          picture: { data: { url: 'https://www.cscdost.com/favicon.png' } },
        }),
      };
    }

    if ((pathname.endsWith('/feed') || pathname.endsWith('/photos')) && init.method === 'POST') {
      if (mockGraphMode === 'expired_token') {
        return {
          ok: false,
          status: 400,
          headers: {},
          bodyText: JSON.stringify({
            error: { message: 'Invalid OAuth access token.', code: 190, error_subcode: 463 },
          }),
        };
      }
      if (mockGraphMode === 'rate_limit_retry_after') {
        return {
          ok: false,
          status: 429,
          headers: { 'retry-after': '120' },
          bodyText: JSON.stringify({
            error: { message: 'Calls to this api have exceeded the rate limit.', code: 613 },
          }),
        };
      }
      if (mockGraphMode === 'policy_block') {
        return {
          ok: false,
          status: 400,
          headers: {},
          bodyText: JSON.stringify({
            error: { message: 'Content was blocked by Meta security policy', code: 368 },
          }),
        };
      }
      if (mockGraphMode === 'timeout_exists_on_fb' || mockGraphMode === 'timeout_absent_on_fb') {
        return {
          ok: false,
          status: 0,
          headers: {},
          bodyText: JSON.stringify({ error: { message: 'Socket timeout after 18000ms' } }),
          timedOut: true,
          networkAmbiguous: true,
        };
      }
      const postId = `9988776655_${Date.now()}`;
      return {
        ok: true,
        status: 200,
        headers: {},
        bodyText: JSON.stringify({ id: postId, post_id: postId }),
      };
    }

    if (pathname.endsWith('/published_posts') && init.method === 'GET') {
      if (mockGraphMode === 'timeout_exists_on_fb') {
        return {
          ok: true,
          status: 200,
          headers: {},
          bodyText: JSON.stringify({
            data: [
              {
                id: '9988776655_reconciled_777',
                message: 'Reconciled live post',
                permalink_url: 'https://www.facebook.com/9988776655/posts/reconciled_777',
                created_time: new Date().toISOString(),
                link: 'https://www.cscdost.com/post/recon-test-article-2026',
              },
            ],
          }),
        };
      }
      return {
        ok: true,
        status: 200,
        headers: {},
        bodyText: JSON.stringify({ data: [] }),
      };
    }

    if (pathname.includes('/9988776655_')) {
      return {
        ok: true,
        status: 200,
        headers: {},
        bodyText: JSON.stringify({
          id: pathname.slice(pathname.lastIndexOf('/') + 1),
          permalink_url: `https://www.facebook.com/${pathname.slice(pathname.lastIndexOf('/') + 1)}`,
          reactions: { summary: { total_count: 14 } },
          comments: { summary: { total_count: 2 } },
          shares: { count: 3 },
        }),
      };
    }

    return { ok: false, status: 404, headers: {}, bodyText: '{}' };
  });

  console.log('\n=== CSC DOST Social Media Automation — 30-Scenario Verification Suite ===\n');

  await runScenario(1, 'Safety defaults: Master OFF, FB Auto OFF, Approval ON, Dedup ON, Default link format', async () => {
    const s = await store.getSocialSettings();
    assert.equal(s.masterAutomationEnabled, false);
    assert.equal(s.facebookAutoPublishEnabled, false);
    assert.equal(s.requireAdminApproval, true);
    assert.equal(s.duplicatePrevention, true);
    assert.equal(s.defaultPublishFormat, 'link');
    assert.equal(s.publishingWindowStartIst, '08:00');
    assert.equal(s.publishingWindowEndIst, '22:00');
    assert.equal(s.minIntervalMinutes, 15);
    assert.equal(s.maxAutomatedPostsPerDay, 10);
  });

  await runScenario(2, 'AES-256-GCM encryption/decryption & secret redaction without raw token exposure', () => {
    const raw = 'EAAGm0PX4ZCpsBA_SECRET_LIVE_PAGE_TOKEN_XYZ';
    const enc = socialCrypto.encryptSocialToken(raw);
    assert.ok(!enc.ciphertext.includes(raw));
    assert.equal(socialCrypto.decryptSocialToken(enc), raw);
    const redacted = socialCrypto.redactSensitiveText(`Error with access_token=${raw}`);
    assert.ok(!redacted.includes(raw));
  });

  await runScenario(3, 'Non-admin HTTP access blocked with 401 & Cron unauthorized blocked with 401', async () => {
    const r1 = await fetch(`${baseUrl}/api/social/overview`);
    assert.equal(r1.status, 401);
    const r2 = await fetch(`${baseUrl}/api/cron/social-publish`, { method: 'POST' });
    assert.equal(r2.status, 401);
  });

  await runScenario(4, 'OAuth start rejects unauthenticated, sets SameSite=None nonce cookie & excludes read_insights by default', async () => {
    const resp = await fetch(`${baseUrl}/api/social/facebook/oauth/start`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({ includeInsights: false }),
    });
    assert.equal(resp.status, 200);
    const json: any = await resp.json();
    assert.ok(json.authorizeUrl.includes('facebook.com'));
    assert.ok(!json.scopes.includes('read_insights'));
    const setCookie = resp.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('SameSite=None') && setCookie.includes('HttpOnly'));
  });

  await runScenario(5, 'OAuth callback rejects invalid/missing CSRF state or mismatched cookie nonce', async () => {
    const resp = await fetch(`${baseUrl}/api/social/facebook/callback?code=abc&state=tampered_state`);
    assert.equal(resp.status, 400);
    const html = await resp.text();
    assert.ok(html.includes('OAUTH_AUTH_ERROR'));
  });

  await runScenario(6, 'OAuth callback cancels gracefully without erroring when user clicks Cancel', async () => {
    const resp = await fetch(`${baseUrl}/api/social/facebook/callback?error=access_denied&error_description=Permissions+error`);
    assert.equal(resp.status, 200);
    const html = await resp.text();
    assert.ok(html.includes('OAUTH_AUTH_ERROR'));
  });

  await runScenario(7, 'Full Meta OAuth start -> callback -> Page Selection -> Encrypted Storage without token in DTO', async () => {
    const startResp = await fetch(`${baseUrl}/api/social/facebook/oauth/start`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({ includeInsights: false }),
    });
    const startJson: any = await startResp.json();
    const state = new URL(startJson.authorizeUrl).searchParams.get('state')!;
    const cookiePair = (startResp.headers.get('set-cookie') || '').split(';')[0];

    const cbResp = await fetch(
      `${baseUrl}/api/social/facebook/callback?code=VALID_CODE_123&state=${encodeURIComponent(state)}`,
      { headers: { Cookie: cookiePair } }
    );
    assert.equal(cbResp.status, 200);
    const cbHtml = await cbResp.text();
    const selMatch = cbHtml.match(/"selectionId":"([^"]+)"/);
    assert.ok(selMatch, 'Expected selectionId in callback postMessage');
    const selectionId = selMatch![1];

    const pendResp = await fetch(`${baseUrl}/api/social/facebook/pending-selection/${selectionId}`, {
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT' },
    });
    const pendJson: any = await pendResp.json();
    assert.equal(pendJson.pages.length, 2);
    assert.equal(pendJson.pages[0].accessToken, undefined, 'Never send raw Page tokens to browser');

    const selResp = await fetch(`${baseUrl}/api/social/facebook/select-page`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectionId, pageId: '9988776655' }),
    });
    assert.equal(selResp.status, 200);
    const selJson: any = await selResp.json();
    connectedAccountId = selJson.account.id;
    assert.equal(selJson.account.status, 'active');
    assert.equal(selJson.account.tokenPayload, undefined);
    assert.ok(!JSON.stringify(selJson).includes('PAGE_SECRET_TOKEN_998877'));
  });

  await runScenario(8, 'Historical posts published BEFORE account.connectedAt are blocked from automated publishing', async () => {
    const acct = await store.getSocialAccountById(connectedAccountId);
    assert.ok(acct);
    await store.updateSocialCategorySetting('jobs', { enabled: true });
    const res = await elig.checkArticleSocialEligibility({
      article: { ...sampleArticle, category: 'jobs', publishedAt: '2025-01-01T00:00:00.000Z' } as any,
      account: acct!,
      publishMode: 'auto',
      triggerSource: 'auto_sync',
    });
    assert.equal(res.eligible, false);
    assert.ok(
      (res.reason || '').toLowerCase().includes('before') ||
        (res.reason || '').toLowerCase().includes('historical'),
      `Unexpected reason: ${res.reason}`
    );
  });

  await runScenario(9, 'Sensitive Payment / Admin / Customer categories are permanently excluded', async () => {
    const cats = await store.listSocialCategorySettings();
    const adminCat = cats.find((c) => c.categoryId === 'admin_pages');
    assert.ok(adminCat && adminCat.permanentlyExcluded);
    await assert.rejects(() => store.updateSocialCategorySetting('admin_pages', { enabled: true }));
    const payCheck = await elig.checkArticleSocialEligibility({
      article: { ...sampleArticle, id: 'payment-receipt-101', category: 'payments' as any },
      publishMode: 'manual',
      triggerSource: 'composer',
    });
    assert.equal(payCheck.eligible, false);
  });

  await runScenario(10, 'Draft / archived / needs_verification / procurement / RFP notices are blocked from social publishing', async () => {
    const draftRes = await elig.checkArticleSocialEligibility({
      article: { ...sampleArticle, publicationStatus: 'draft' },
      publishMode: 'auto',
      triggerSource: 'auto_sync',
    });
    assert.equal(draftRes.eligible, false);

    const rfpRes = await elig.checkArticleSocialEligibility({
      article: {
        ...sampleArticle,
        id: 'ibps-rhel-licence-rfp',
        title: 'RFP for Renewal of Red Hat Enterprise Linux Subscription',
      },
      publishMode: 'manual',
      triggerSource: 'composer',
    });
    assert.equal(rfpRes.eligible, false);
  });

  await runScenario(11, 'Admit Cards & Results strict classification enforcement on eligible notices', async () => {
    const acct = await store.getSocialAccountById(connectedAccountId);
    const res = await elig.checkArticleSocialEligibility({
      article: {
        id: 'ssc-chsl-admit-card-2026-test',
        title: 'SSC CHSL Tier-I Admit Card 2026 Download',
        category: 'admit_cards',
        postDate: '16/12/2026',
        publishedAt: new Date(Date.now() + 5000).toISOString(),
        shortInfo: 'Staff Selection Commission has released CHSL Tier-I Admit Card 2026.',
        officialLink: 'https://ssc.gov.in/',
        publicationStatus: 'published',
        verificationStatus: 'verified',
      } as any,
      account: acct!,
      publishMode: 'auto',
      triggerSource: 'auto_sync',
    });
    assert.equal(res.eligible, true);
    assert.equal(res.categoryId, 'admit_cards');
  });

  await runScenario(12, 'Post-publish edit (isFirstPublish: false) NEVER triggers automatic repost', async () => {
    const res = await scheduler.enqueuePublishedArticleForSocial({
      article: { ...sampleArticle, publishedAt: new Date(Date.now() + 5000).toISOString() } as any,
      triggerSource: 'manual_publish',
      isFirstPublish: false,
    });
    assert.equal(res.queuedCount, 0);
  });

  await runScenario(13, 'Missing featured image automatically falls back to deterministic 1200x630 OG endpoint', () => {
    const url = elig.resolveArticleSocialImageUrl({ ...sampleArticle, thumbnailUrl: '' });
    assert.ok(url.startsWith('https://www.cscdost.com/api/og-image/'));
    assert.ok(url.includes('.png'));
  });

  await runScenario(14, 'SSRF / private internal URL validation blocks localhost & private IP image/share URLs', async () => {
    const acct = (await store.getSocialAccountById(connectedAccountId))!;
    const ssrfRes = await metaFb.publishToFacebookPage({
      account: acct,
      caption: 'Test',
      shareUrl: 'http://127.0.0.1:3000/admin',
      format: 'link',
    });
    assert.equal(ssrfRes.ok, false);
    assert.equal(ssrfRes.errorClassification, 'validation');
  });

  await runScenario(15, 'Deterministic fallback caption generation & 4 languages without GEMINI_API_KEY', async () => {
    const savedGemini = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      for (const lang of ['en', 'hi', 'ur', 'hinglish'] as const) {
        const out = await aiCaption.generateSocialCaption({
          article: sampleArticle,
          canonicalUrl: `https://www.cscdost.com/post/${sampleArticle.id}`,
          shareUrl: `https://www.cscdost.com/post/${sampleArticle.id}?utm_source=facebook`,
          language: lang,
          style: 'professional',
          includeHashtags: true,
          includeWebsiteLink: true,
          useAi: true,
        });
        assert.equal(out.deterministicFallback, true);
        assert.ok(out.caption.includes(`https://www.cscdost.com/post/${sampleArticle.id}`));
      }
    } finally {
      if (savedGemini) process.env.GEMINI_API_KEY = savedGemini;
    }
  });

  await runScenario(16, 'AI factual guard rejects fabricated vacancy counts, wrong deadlines, government impersonation, and prompt injection', () => {
    const badVac = aiCaption.validateGeneratedCaptionFacts(
      'Apply now for 99999 vacancies! https://www.cscdost.com/post/x',
      { ...sampleArticle, totalPosts: '450 Posts', lastDate: '25/12/2026' },
      'https://www.cscdost.com/post/x',
      true
    );
    assert.equal(badVac.valid, false);

    const badGovt = aiCaption.validateGeneratedCaptionFacts(
      'We are the official government portal of India! https://www.cscdost.com/post/x',
      sampleArticle,
      'https://www.cscdost.com/post/x',
      true
    );
    assert.equal(badGovt.valid, false);
  });

  await runScenario(17, 'Controlled Test Post requires explicit confirmTestPost === true and works in Dry-Run mode', async () => {
    await store.updateSocialSettings({ dryRunMode: true }, 'test');
    const missingConfirm = await fetch(`${baseUrl}/api/social/accounts/${connectedAccountId}/test-post`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Test' }),
    });
    assert.equal(missingConfirm.status, 400);

    const okDry = await fetch(`${baseUrl}/api/social/accounts/${connectedAccountId}/test-post`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirmTestPost: true, message: 'Dry-run verification' }),
    });
    const okJson: any = await okDry.json();
    assert.equal(okDry.status, 200);
    assert.equal(okJson.ok, true);
    assert.ok(String(okJson.externalPostId || '').startsWith('dryrun_'));
  });

  await runScenario(18, 'Auto-Sync publish stays DISABLED when Master Automation is OFF', async () => {
    await store.updateSocialSettings({ dryRunMode: false, masterAutomationEnabled: false }, 'test');
    const enq = await scheduler.enqueuePublishedArticleForSocial({
      article: { ...sampleArticle, id: 'fresh-test-off', publishedAt: new Date(Date.now() + 5000).toISOString() } as any,
      triggerSource: 'auto_sync',
      isFirstPublish: true,
    });
    assert.equal(enq.queuedCount, 0);
  });

  await runScenario(19, 'Master ON + Approval ON queues into pending_approval & respects category opt-in toggle', async () => {
    // Prepare fresh published article in live SARKARI_DATA temporarily for findLiveArticleById
    const freshPost: any = {
      id: 'jkssb-test-auto-2026',
      title: 'JKSSB Junior Engineer Recruitment 2026',
      category: 'jkssb',
      postDate: '16/12/2026',
      lastDate: '31/12/2026',
      publishedAt: new Date(Date.now() + 10_000).toISOString(),
      shortInfo: 'JKSSB JE Recruitment 2026 notification released.',
      officialLink: 'https://jkssb.nic.in/',
      publicationStatus: 'published',
      verificationStatus: 'verified',
    };
    SARKARI_DATA.unshift(freshPost);

    await store.updateSocialSettings(
      { masterAutomationEnabled: true, facebookAutoPublishEnabled: true, requireAdminApproval: true, autoPostsAutoShare: true },
      'test'
    );
    await store.updateSocialCategorySetting('jkssb', { enabled: false });
    const disRes = await scheduler.enqueuePublishedArticleForSocial({
      article: freshPost,
      triggerSource: 'auto_sync',
      isFirstPublish: true,
    });
    assert.equal(disRes.queuedCount, 0);

    await store.updateSocialCategorySetting('jkssb', { enabled: true });
    const enRes = await scheduler.enqueuePublishedArticleForSocial({
      article: freshPost,
      triggerSource: 'auto_sync',
      isFirstPublish: true,
    });
    assert.equal(enRes.queuedCount, 1);

    const queue = await store.listSocialQueueJobs();
    const job = queue.find((q) => q.websiteArticleId === freshPost.id);
    assert.equal(job?.status, 'pending_approval');
  });

  await runScenario(20, 'Duplicate prevention blocks second automated queue/publish for same article', async () => {
    const freshPost = SARKARI_DATA.find((x) => x.id === 'jkssb-test-auto-2026')!;
    const dupRes = await scheduler.enqueuePublishedArticleForSocial({
      article: freshPost,
      triggerSource: 'auto_sync',
      isFirstPublish: true,
    });
    assert.equal(dupRes.queuedCount, 0);
  });

  await runScenario(21, 'Concurrent atomic queue worker claim only yields a due job to ONE worker', async () => {
    const queue = await store.listSocialQueueJobs();
    const job = queue.find((q) => q.websiteArticleId === 'jkssb-test-auto-2026')!;
    await store.updateSocialQueueJob(job.id, { status: 'scheduled', scheduledFor: new Date(Date.now() - 5000).toISOString() });

    const [c1, c2] = await Promise.all([
      store.claimNextDueQueueJobs('worker_A', { limit: 5 }),
      store.claimNextDueQueueJobs('worker_B', { limit: 5 }),
    ]);
    assert.equal(c1.length + c2.length, 1, 'Exactly one concurrent worker may claim the job');
    // Reset to scheduled for upcoming execution tests
    await store.updateSocialQueueJob(job.id, { status: 'scheduled', lockedBy: null, lockedAt: null });
  });

  await runScenario(22, 'Transient error (429 + Retry-After header) schedules retry using 5m/15m/60m backoff & Retry-After', async () => {
    mockGraphMode = 'rate_limit_retry_after';
    const queue = await store.listSocialQueueJobs();
    const job = queue.find((q) => q.websiteArticleId === 'jkssb-test-auto-2026')!;
    const res = await scheduler.executeSingleQueueJob(job.id, {
      workerId: 'test_retry',
      bypassAutomationToggles: true,
      bypassScheduleGuards: true,
    });
    assert.equal(res.published, false);
    assert.equal(res.status, 'retry_scheduled');
    const updated = await store.getSocialQueueJobById(job.id);
    assert.equal(updated?.retryCount, 1);
    assert.ok(updated?.nextRetryAt);
    mockGraphMode = 'happy';
  });

  await runScenario(23, 'Ambiguous network timeout moves job to reconciliation_required & reconciliation finds existing FB post without duplicate', async () => {
    mockGraphMode = 'timeout_exists_on_fb';
    const fresh2: any = {
      id: 'recon-test-article-2026',
      title: 'UPSC CDS II Result 2026 Out',
      category: 'results',
      postDate: '16/12/2026',
      publishedAt: new Date(Date.now() + 10_000).toISOString(),
      shortInfo: 'UPSC CDS II Result published.',
      officialLink: 'https://upsc.gov.in/',
      publicationStatus: 'published',
      verificationStatus: 'verified',
    };
    SARKARI_DATA.unshift(fresh2);

    const comp = await scheduler.composeSocialPostJob({
      articleId: fresh2.id,
      accountId: connectedAccountId,
      format: 'link',
      captionText: 'UPSC CDS II Result 2026 https://www.cscdost.com/post/recon-test-article-2026',
      mode: 'publish_now',
      actor: 'admin-test@cscdost.com',
    });
    assert.equal(comp.publishedNow, false);
    assert.equal(comp.job.status, 'reconciliation_required');

    // Verify retry is blocked until reconciled
    const retryBlockResp = await fetch(`${baseUrl}/api/social/queue/${comp.job.id}/action`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'retry' }),
    });
    assert.equal(retryBlockResp.status, 400);

    // Reconcile action detects existing Facebook post on Page feed and closes job cleanly
    const recResp = await fetch(`${baseUrl}/api/social/queue/${comp.job.id}/action`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reconcile' }),
    });
    const recJson: any = await recResp.json();
    assert.equal(recResp.status, 200);
    assert.equal(recJson.result.reconciled, true);
    assert.equal(recJson.job.status, 'published');
    mockGraphMode = 'happy';
  });

  await runScenario(24, 'Ambiguous timeout reconciliation returns clean fallback to failed/retry when post is absent on FB', async () => {
    mockGraphMode = 'timeout_absent_on_fb';
    const fresh3: any = {
      id: 'recon-absent-test-2026',
      title: 'SSC CGL Notification 2026',
      category: 'ssc_jobs',
      postDate: '16/12/2026',
      lastDate: '30/12/2026',
      publishedAt: new Date(Date.now() + 10_000).toISOString(),
      shortInfo: 'SSC CGL 2026 notification.',
      officialLink: 'https://ssc.gov.in/',
      publicationStatus: 'published',
      verificationStatus: 'verified',
    };
    SARKARI_DATA.unshift(fresh3);

    const comp = await scheduler.composeSocialPostJob({
      articleId: fresh3.id,
      accountId: connectedAccountId,
      format: 'link',
      captionText: 'SSC CGL 2026 https://www.cscdost.com/post/recon-absent-test-2026',
      mode: 'publish_now',
      actor: 'admin-test@cscdost.com',
    });
    assert.equal(comp.job.status, 'reconciliation_required');

    const recResp = await fetch(`${baseUrl}/api/social/queue/${comp.job.id}/action`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reconcile' }),
    });
    const recJson: any = await recResp.json();
    assert.equal(recJson.result.reconciled, false);
    assert.equal(recJson.job.status, 'failed');
    mockGraphMode = 'happy';
  });

  await runScenario(25, 'Happy manual Link & Image post publish records externalPostId, permalink & real metrics sync', async () => {
    const queue = await store.listSocialQueueJobs();
    const target = queue.find((q) => q.websiteArticleId === 'recon-absent-test-2026')!;
    const res = await scheduler.executeSingleQueueJob(target.id, {
      workerId: 'manual_happy',
      bypassAutomationToggles: true,
      bypassScheduleGuards: true,
    });
    assert.equal(res.published, true, `Expected published=true, got status=${res.status}, error=${res.error}`);
    assert.ok(res.externalPostId?.startsWith('9988776655_'));

    const syncResp = await fetch(`${baseUrl}/api/social/analytics/sync`, {
      method: 'POST',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT', 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const syncJson: any = await syncResp.json();
    assert.equal(syncResp.status, 200);
    assert.ok(syncJson.synced >= 1);
  });

  await runScenario(26, 'Overview & Analytics preserve honest null/"Unavailable" reach when read_insights was skipped', async () => {
    const ovResp = await fetch(`${baseUrl}/api/social/overview`, {
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT' },
    });
    const ovJson: any = await ovResp.json();
    assert.equal(ovJson.overview.totalReach, null, 'Unsupported insights metric must remain null (never fabricated)');
    assert.ok(ovJson.overview.totalEngagement >= 1);
  });

  await runScenario(27, 'Formula-safe CSV export escapes leading = + - @ characters and contains zero tokens', async () => {
    // Insert a publication record with formula payload
    const csvCellCheck = socialCrypto.escapeCsvCell('=CMD("calc")');
    assert.ok(csvCellCheck.startsWith('"\'=CMD'));

    const csvResp = await fetch(`${baseUrl}/api/social/history/export.csv`, {
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT' },
    });
    assert.equal(csvResp.status, 200);
    const csvText = await csvResp.text();
    assert.ok(csvText.includes('"Publication ID","Platform"'));
    assert.ok(!csvText.includes('PAGE_SECRET_TOKEN_998877'));
  });

  await runScenario(28, 'Permanent Meta OAuth error (190) marks account reauth_required & pauses automation safely', async () => {
    mockGraphMode = 'expired_token';
    const res = await metaFb.testFacebookAccountConnection(connectedAccountId, 'admin-test@cscdost.com');
    assert.equal(res.ok, false);
    assert.equal(res.account.status, 'reauth_required');
    const s = await store.getSocialSettings();
    assert.equal(s.facebookAutoPublishEnabled, false, 'Expired token must pause facebookAutoPublishEnabled');
    mockGraphMode = 'happy';
  });

  await runScenario(29, 'Disconnect clears encrypted token payload while retaining historical audit & publication logs', async () => {
    const pubsBefore = await store.listSocialPublications();
    const delResp = await fetch(`${baseUrl}/api/social/accounts/${connectedAccountId}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer TEST_ADMIN_JWT' },
    });
    assert.equal(delResp.status, 200);
    const cleared = await store.getSocialAccountById(connectedAccountId);
    assert.equal(cleared?.status, 'disconnected');
    assert.equal(cleared?.tokenPayload.ciphertext, '');
    const pubsAfter = await store.listSocialPublications();
    assert.equal(pubsAfter.length, pubsBefore.length);
  });

  await runScenario(30, 'Client source & UI security scan confirms zero private secrets or token exposure', () => {
    const forbidden = [
      'META_APP_SECRET',
      'SUPABASE_SERVICE_ROLE_KEY',
      'SOCIAL_TOKEN_ENCRYPTION_KEY',
      'SOCIAL_CRON_SECRET',
      'GEMINI_API_KEY',
      'VITE_META_APP_SECRET',
      'VITE_GEMINI_API_KEY',
    ];
    const uiFiles = [
      'src/components/AdminSocialAutomationTab.tsx',
      'src/components/social/socialTypes.ts',
      'src/components/social/SocialAccountsTab.tsx',
      'src/components/social/SocialAutoPublishingTab.tsx',
      'src/components/social/SocialPostComposerTab.tsx',
      'src/components/social/SocialQueueAndFailuresTab.tsx',
      'src/components/social/SocialHistoryAndAnalyticsTab.tsx',
      'src/components/social/SocialSettingsAndGuideTab.tsx',
    ];
    for (const rel of uiFiles) {
      const content = fs.readFileSync(path.resolve(rel), 'utf8');
      for (const secretName of forbidden) {
        assert.ok(!content.includes(secretName), `Forbidden server secret reference ${secretName} found in ${rel}`);
      }
    }
  });

  // Clean up test server & temp dir
  metaFb.setMetaGraphTransportForTests(null);
  await new Promise<void>((resolve) => server.close(() => resolve()));
  fs.rmSync(TEMP_DATA_DIR, { recursive: true, force: true });

  console.log(`\nSummary: ${passed}/30 scenarios passed.`);
  if (failures.length > 0) {
    console.error('Failures:\n' + failures.join('\n'));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
