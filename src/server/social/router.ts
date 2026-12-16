import crypto from 'crypto';
import express, { Request, Response, NextFunction, Router } from 'express';
import {
  escapeCsvCell,
  getSocialEncryptionKeyStatus,
  redactSensitiveText,
} from './crypto';
import { generateSocialCaption } from './aiCaption';
import {
  checkArticleSocialEligibility,
  findLiveArticleById,
  listEligiblePublishedArticles,
  resolveArticleSocialImageUrl,
} from './eligibility';
import {
  createFacebookOAuthStart,
  disconnectFacebookAccount,
  fetchFacebookPostAnalytics,
  finalizeFacebookPageSelection,
  getMetaAppCredentials,
  getMetaGraphVersion,
  getMetaOAuthRedirectUri,
  getPendingPageSelection,
  handleFacebookOAuthCodeExchange,
  parseCookiesHeader,
  renderFacebookOAuthCallbackHtml,
  resolvePublicSiteBaseUrl,
  SOCIAL_OAUTH_STATE_COOKIE,
  testFacebookAccountConnection,
  verifyAndConsumeOAuthState,
} from './metaFacebook';
import { SOCIAL_PLATFORMS_REGISTRY } from './platformsRegistry';
import {
  composeSocialPostJob,
  executeSingleQueueJob,
  getSocialOverviewSummary,
  runSocialQueueWorkerPass,
  sendControlledFacebookTestPost,
} from './scheduler';
import {
  getSocialAccountById,
  getSocialAnalyticsMap,
  getSocialPersistenceStatus,
  getSocialQueueJobById,
  getSocialSettings,
  listPublicSocialAccounts,
  listSocialAccounts,
  listSocialAuditLogs,
  listSocialCategorySettings,
  listSocialPublications,
  listSocialPublishAttempts,
  listSocialQueueJobs,
  listSocialTemplates,
  recordSocialAuditLog,
  toPublicSocialAccountDto,
  updateSocialCategorySetting,
  updateSocialQueueJob,
  updateSocialSettings,
  upsertSocialAnalytics,
  upsertSocialTemplate,
} from './store';

type AuthMiddleware = (req: Request, res: Response, next: NextFunction) => any;

function getActor(req: Request): string {
  const adminUser = (req as any).adminUser;
  return (
    adminUser?.email ||
    adminUser?.username ||
    adminUser?.displayName ||
    'Staff Admin'
  );
}

// Simple per-IP / per-route sliding rate limiter for social endpoints
const socialRateBuckets = new Map<string, number[]>();
function socialRateLimiter(maxPerMin = 40) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = String(req.ip || req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
    const key = `${ip}:${req.path}`;
    const now = Date.now();
    const cutoff = now - 60_000;
    const list = (socialRateBuckets.get(key) || []).filter((ts) => ts > cutoff);
    if (list.length >= maxPerMin) {
      return res.status(429).json({ success: false, error: 'Too many requests. Please wait a moment.' });
    }
    list.push(now);
    socialRateBuckets.set(key, list);
    next();
  };
}

export function createSocialAutomationRouter(authenticateAdmin: AuthMiddleware): Router {
  const router = express.Router();

  // Always enforce no-store & JSON defaults for API responses (except HTML OAuth callback)
  router.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    next();
  });

  // 1. Public-callback endpoint (secured strictly by single-use OAuth state + SameSite=None cookie nonce)
  router.get(['/facebook/callback', '/facebook/callback/'], async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    try {
      const errorParam = String(req.query.error || '').trim();
      const errorDesc = String(req.query.error_description || req.query.error_reason || '').trim();
      if (errorParam) {
        return res.status(200).send(
          renderFacebookOAuthCallbackHtml({
            success: false,
            error: errorDesc || errorParam || 'Facebook login was cancelled.',
          })
        );
      }

      const code = String(req.query.code || '').trim();
      const incomingState = String(req.query.state || '').trim();
      const cookies = parseCookiesHeader(req.headers.cookie);
      const cookieNonce = cookies[SOCIAL_OAUTH_STATE_COOKIE];

      const verifiedState = verifyAndConsumeOAuthState(incomingState, cookieNonce);
      if (!verifiedState) {
        return res.status(400).send(
          renderFacebookOAuthCallbackHtml({
            success: false,
            error: 'Invalid or expired OAuth CSRF state or browser session cookie. Please retry from the Staff Console.',
          })
        );
      }

      if (!code) {
        return res.status(400).send(
          renderFacebookOAuthCallbackHtml({
            success: false,
            error: 'Authorization code was missing from Facebook callback.',
          })
        );
      }

      const exchanged = await handleFacebookOAuthCodeExchange({
        code,
        redirectUri: verifiedState.redirectUri,
        actor: verifiedState.actor,
      });

      return res.status(200).send(
        renderFacebookOAuthCallbackHtml({
          success: true,
          selectionId: exchanged.selectionId,
        })
      );
    } catch (err: any) {
      return res.status(200).send(
        renderFacebookOAuthCallbackHtml({
          success: false,
          error: redactSensitiveText(err?.message || 'Facebook connection could not be completed.'),
        })
      );
    }
  });

  // All remaining endpoints require verified Admin authorization
  router.use(authenticateAdmin);

  // 2. Overview & Platforms
  router.get('/overview', async (_req: Request, res: Response) => {
    try {
      const [overview, queue, publications, auditLogs, accounts] = await Promise.all([
        getSocialOverviewSummary(),
        listSocialQueueJobs(),
        listSocialPublications(),
        listSocialAuditLogs(15),
        listPublicSocialAccounts(false),
      ]);
      const metaCreds = getMetaAppCredentials();
      const encStatus = getSocialEncryptionKeyStatus();
      const persistence = getSocialPersistenceStatus();

      return res.json({
        success: true,
        overview,
        accounts,
        recentQueue: queue.slice(0, 8),
        recentPublications: publications.slice(0, 8),
        recentAudit: auditLogs,
        readiness: {
          metaAppConfigured: metaCreds.configured,
          metaMissing: metaCreds.missing,
          encryptionKeyConfigured: encStatus.configured,
          encryptionKeySource: encStatus.source,
          persistence,
          graphVersion: getMetaGraphVersion(),
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Failed to load overview') });
    }
  });

  router.get('/platforms', (_req: Request, res: Response) => {
    res.json({ success: true, platforms: SOCIAL_PLATFORMS_REGISTRY });
  });

  router.get('/accounts', async (req: Request, res: Response) => {
    try {
      const includeDisconnected = req.query.includeDisconnected === '1';
      const accounts = await listPublicSocialAccounts(includeDisconnected);
      res.json({ success: true, accounts });
    } catch (err: any) {
      res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Failed to list accounts') });
    }
  });

  // 3. Meta OAuth Initiation & Page Selection
  router.post('/facebook/oauth/start', socialRateLimiter(20), (req: Request, res: Response) => {
    try {
      const includeInsights = Boolean(req.body?.includeInsights);
      const start = createFacebookOAuthStart(req, {
        actor: getActor(req),
        includeInsights,
      });
      res.setHeader('Set-Cookie', start.cookieHeaderValue);
      return res.json({
        success: true,
        authorizeUrl: start.authorizeUrl,
        redirectUri: start.redirectUri,
        scopes: start.scopes,
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        error: redactSensitiveText(err?.message || 'Unable to start Facebook OAuth'),
      });
    }
  });

  router.get('/facebook/pending-selection/:selectionId', (req: Request, res: Response) => {
    const sel = getPendingPageSelection(String(req.params.selectionId || ''));
    if (!sel) {
      return res.status(404).json({
        success: false,
        error: 'Facebook Page selection session expired or not found. Please reconnect.',
      });
    }
    return res.json({ success: true, ...sel });
  });

  router.post('/facebook/select-page', socialRateLimiter(20), async (req: Request, res: Response) => {
    try {
      const selectionId = String(req.body?.selectionId || '').trim();
      const pageId = String(req.body?.pageId || '').trim();
      if (!selectionId || !pageId) {
        return res.status(400).json({ success: false, error: 'selectionId and pageId are required.' });
      }
      const saved = await finalizeFacebookPageSelection({
        selectionId,
        pageId,
        actor: getActor(req),
      });
      return res.json({
        success: true,
        account: toPublicSocialAccountDto(saved),
      });
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        error: redactSensitiveText(err?.message || 'Failed to finalize Facebook Page connection'),
      });
    }
  });

  router.post('/accounts/:id/test-connection', socialRateLimiter(20), async (req: Request, res: Response) => {
    try {
      const result = await testFacebookAccountConnection(String(req.params.id), getActor(req));
      return res.json({
        success: true,
        ok: result.ok,
        account: toPublicSocialAccountDto(result.account),
        error: result.error,
        tokenExpiresAt: result.tokenExpiresAt,
      });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: redactSensitiveText(err?.message || 'Connection test failed') });
    }
  });

  router.post('/accounts/:id/test-post', socialRateLimiter(10), async (req: Request, res: Response) => {
    try {
      if (req.body?.confirmTestPost !== true) {
        return res.status(400).json({
          success: false,
          error: 'Explicit administrator confirmation (confirmTestPost: true) is required before sending a test post.',
        });
      }
      const message = String(req.body?.message || '').trim() ||
        'CSC DOST Facebook Page automation connection check from cscdost.com (controlled admin verification test).';
      const linkUrl = String(req.body?.linkUrl || 'https://www.cscdost.com').trim();
      const result = await sendControlledFacebookTestPost({
        accountId: String(req.params.id),
        message,
        linkUrl,
        actor: getActor(req),
      });
      return res.json({ success: result.ok, ...result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: redactSensitiveText(err?.message || 'Test post failed') });
    }
  });

  router.delete('/accounts/:id', async (req: Request, res: Response) => {
    try {
      const cleared = await disconnectFacebookAccount(String(req.params.id), getActor(req));
      return res.json({ success: true, account: toPublicSocialAccountDto(cleared) });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: redactSensitiveText(err?.message || 'Disconnect failed') });
    }
  });

  // 4. Master Settings & Category Preferences & Templates
  router.get('/settings', async (_req: Request, res: Response) => {
    const settings = await getSocialSettings();
    res.json({ success: true, settings });
  });

  router.put('/settings', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const actor = getActor(req);
      const current = await getSocialSettings();
      const enablingAuto =
        (body.masterAutomationEnabled === true || body.facebookAutoPublishEnabled === true) &&
        (!current.masterAutomationEnabled || !current.facebookAutoPublishEnabled);

      if (enablingAuto && body.requireAdminApproval === false && body.confirmedLiveAutoPublish !== true) {
        return res.status(400).json({
          success: false,
          error: 'Explicit confirmation warning acknowledgment is required before enabling unattended live auto-publishing.',
        });
      }

      const updated = await updateSocialSettings(body, actor);
      await recordSocialAuditLog({
        action: 'social_settings_updated',
        actor,
        details: {
          masterAutomationEnabled: updated.masterAutomationEnabled,
          facebookAutoPublishEnabled: updated.facebookAutoPublishEnabled,
          requireAdminApproval: updated.requireAdminApproval,
          dryRunMode: updated.dryRunMode,
        },
      });
      return res.json({ success: true, settings: updated });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: redactSensitiveText(err?.message || 'Failed to update settings') });
    }
  });

  router.get('/categories', async (_req: Request, res: Response) => {
    const categories = await listSocialCategorySettings();
    res.json({ success: true, categories });
  });

  router.put('/categories/:categoryId', async (req: Request, res: Response) => {
    try {
      const updated = await updateSocialCategorySetting(String(req.params.categoryId), req.body || {});
      await recordSocialAuditLog({
        action: 'social_category_updated',
        actor: getActor(req),
        targetId: updated.categoryId,
        details: { enabled: updated.enabled, customScheduleEnabled: updated.customScheduleEnabled },
      });
      return res.json({ success: true, category: updated });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: redactSensitiveText(err?.message || 'Failed to update category') });
    }
  });

  router.get('/templates', async (_req: Request, res: Response) => {
    const templates = await listSocialTemplates();
    res.json({ success: true, templates });
  });

  router.put('/templates/:id', async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const tpl = await upsertSocialTemplate({
        id: String(req.params.id || body.id || `tpl_${Date.now()}`),
        categoryId: String(body.categoryId || 'jobs').toLowerCase(),
        language: body.language || 'en',
        style: body.style || 'professional',
        headlinePrefix: String(body.headlinePrefix || '📢'),
        templateBody: String(body.templateBody || ''),
        ctaText: String(body.ctaText || '👇 Check complete details and official notification'),
        defaultHashtags: Array.isArray(body.defaultHashtags) ? body.defaultHashtags.map(String) : ['#CSCDost'],
        isActive: body.isActive !== false,
        updatedBy: getActor(req),
      });
      return res.json({ success: true, template: tpl });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: redactSensitiveText(err?.message || 'Template save failed') });
    }
  });

  // 5. Eligible Articles & AI Caption Generator & Composer
  router.get('/articles/eligible', async (_req: Request, res: Response) => {
    try {
      const settings = await getSocialSettings();
      const base = resolvePublicSiteBaseUrl();
      const items = listEligiblePublishedArticles(150).map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        postDate: a.postDate,
        lastDate: a.lastDate,
        totalPosts: a.totalPosts,
        eligibility: a.eligibility,
        shortInfo: a.shortInfo,
        canonicalUrl: `${base}/post/${encodeURIComponent(a.id)}`,
        shareUrl: settings.utmTrackingEnabled
          ? `${base}/post/${encodeURIComponent(a.id)}?utm_source=facebook&utm_medium=social&utm_campaign=${encodeURIComponent(settings.utmCampaign || 'auto_publish')}`
          : `${base}/post/${encodeURIComponent(a.id)}`,
        featuredImageUrl: resolveArticleSocialImageUrl(a),
      }));
      res.json({ success: true, articles: items });
    } catch (err: any) {
      res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Failed to load eligible articles') });
    }
  });

  router.post('/captions/generate', socialRateLimiter(25), async (req: Request, res: Response) => {
    try {
      const articleId = String(req.body?.articleId || '').trim();
      const article = findLiveArticleById(articleId);
      if (!article) {
        return res.status(404).json({ success: false, error: 'Published article not found.' });
      }
      const settings = await getSocialSettings();
      const elig = await checkArticleSocialEligibility({
        article,
        publishMode: 'manual',
        triggerSource: 'composer',
      });
      if (!elig.eligible) {
        return res.status(400).json({ success: false, error: elig.reason || 'Article not eligible.' });
      }
      const result = await generateSocialCaption({
        article,
        canonicalUrl: elig.canonicalUrl,
        shareUrl: elig.shareUrl,
        language: req.body?.language || settings.defaultLanguage,
        style: req.body?.style || settings.defaultStyle,
        includeHashtags: req.body?.includeHashtags ?? settings.automaticHashtags,
        includeWebsiteLink: req.body?.includeWebsiteLink ?? settings.includeWebsiteLink,
        useAi: req.body?.useAi ?? settings.aiCaptionGeneration,
      });
      return res.json({
        success: true,
        ...result,
        canonicalUrl: elig.canonicalUrl,
        shareUrl: elig.shareUrl,
        featuredImageUrl: elig.featuredImageUrl,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Caption generation failed') });
    }
  });

  router.post('/compose', socialRateLimiter(20), async (req: Request, res: Response) => {
    try {
      const body = req.body || {};
      const result = await composeSocialPostJob({
        articleId: String(body.articleId || ''),
        accountId: String(body.accountId || ''),
        format: body.format,
        captionText: String(body.captionText || ''),
        captionLanguage: body.captionLanguage,
        captionStyle: body.captionStyle,
        mode: body.mode || 'draft',
        scheduledForIso: body.scheduledForIso,
        actor: getActor(req),
      });
      return res.json({ success: true, ...result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: redactSensitiveText(err?.message || 'Failed to compose post') });
    }
  });

  // 6. Queue Controls (Scheduled, Pending, Failed, Reconciliation)
  router.get('/queue', async (req: Request, res: Response) => {
    try {
      const statusFilter = String(req.query.status || '').trim();
      let queue = await listSocialQueueJobs();
      if (statusFilter) {
        const wanted = new Set(statusFilter.split(',').map((s) => s.trim()));
        queue = queue.filter((q) => wanted.has(q.status));
      }
      const accounts = await listPublicSocialAccounts(true);
      const acctMap = new Map(accounts.map((a) => [a.id, a]));
      res.json({
        success: true,
        queue: queue.map((q) => ({
          ...q,
          accountName: acctMap.get(q.connectedAccountId)?.accountName || q.connectedAccountId,
        })),
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Failed to load queue') });
    }
  });

  router.post('/queue/:jobId/action', socialRateLimiter(30), async (req: Request, res: Response) => {
    try {
      const jobId = String(req.params.jobId || '');
      const action = String(req.body?.action || '').trim();
      const actor = getActor(req);
      const job = await getSocialQueueJobById(jobId);
      if (!job) {
        return res.status(404).json({ success: false, error: 'Queue job not found.' });
      }

      if (action === 'pause') {
        const updated = await updateSocialQueueJob(job.id, { status: 'paused', lockedBy: null, lockedAt: null });
        await recordSocialAuditLog({ action: 'queue_pause', actor, targetId: job.id });
        return res.json({ success: true, job: updated });
      }
      if (action === 'resume') {
        const updated = await updateSocialQueueJob(job.id, { status: 'scheduled', lockedBy: null, lockedAt: null });
        await recordSocialAuditLog({ action: 'queue_resume', actor, targetId: job.id });
        return res.json({ success: true, job: updated });
      }
      if (action === 'cancel') {
        const updated = await updateSocialQueueJob(job.id, { status: 'cancelled', lockedBy: null, lockedAt: null });
        await recordSocialAuditLog({ action: 'queue_cancel', actor, targetId: job.id });
        return res.json({ success: true, job: updated });
      }
      if (action === 'reject') {
        const updated = await updateSocialQueueJob(job.id, { status: 'rejected', lockedBy: null, lockedAt: null });
        await recordSocialAuditLog({ action: 'queue_reject', actor, targetId: job.id });
        return res.json({ success: true, job: updated });
      }
      if (action === 'reschedule') {
        const scheduledFor = String(req.body?.scheduledForIso || '').trim();
        if (!scheduledFor || Number.isNaN(Date.parse(scheduledFor))) {
          return res.status(400).json({ success: false, error: 'Valid scheduledForIso timestamp is required.' });
        }
        const updated = await updateSocialQueueJob(job.id, {
          status: 'scheduled',
          scheduledFor: new Date(scheduledFor).toISOString(),
          lockedBy: null,
          lockedAt: null,
        });
        await recordSocialAuditLog({ action: 'queue_reschedule', actor, targetId: job.id, details: { scheduledFor } });
        return res.json({ success: true, job: updated });
      }
      if (action === 'edit') {
        const captionText = String(req.body?.captionText || '').trim();
        if (!captionText) {
          return res.status(400).json({ success: false, error: 'Caption cannot be empty.' });
        }
        const updated = await updateSocialQueueJob(job.id, {
          captionText,
          postFormat: req.body?.postFormat || job.postFormat,
          aiFactConflict: false,
          aiConflictReason: undefined,
        });
        await recordSocialAuditLog({ action: 'queue_edit', actor, targetId: job.id });
        return res.json({ success: true, job: updated });
      }
      if (action === 'approve') {
        const nowIso = new Date().toISOString();
        const updated = await updateSocialQueueJob(job.id, {
          status: 'scheduled',
          approvedBy: actor,
          approvedAt: nowIso,
          aiFactConflict: false,
        });
        await recordSocialAuditLog({ action: 'queue_approve', actor, targetId: job.id });
        return res.json({ success: true, job: updated });
      }
      if (action === 'publish_now' || action === 'retry' || action === 'reconcile') {
        if (action === 'retry' && job.status === 'reconciliation_required') {
          return res.status(400).json({
            success: false,
            error: 'Ambiguous job requires Reconciliation first so no duplicate Facebook post is created.',
          });
        }
        if (action === 'retry') {
          await updateSocialQueueJob(job.id, { status: 'scheduled', nextRetryAt: null, lockedBy: null, lockedAt: null });
        }
        const execRes = await executeSingleQueueJob(job.id, {
          workerId: `admin_action:${actor}`,
          bypassAutomationToggles: true,
          bypassScheduleGuards: true,
          actor,
        });
        const latest = await getSocialQueueJobById(job.id);
        return res.json({ success: execRes.published || execRes.status === 'retry_scheduled', result: execRes, job: latest });
      }

      return res.status(400).json({ success: false, error: `Unknown queue action "${action}".` });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Queue action failed') });
    }
  });

  // 7. Publishing History & CSV Export (Formula-Safe, Zero Secrets)
  router.get('/history', async (req: Request, res: Response) => {
    try {
      const pubs = await listSocialPublications();
      const analyticsMap = await getSocialAnalyticsMap();
      const filtered = filterPublications(pubs, req.query);
      const page = Math.max(1, Number(req.query.page || 1));
      const limit = Math.max(1, Math.min(100, Number(req.query.limit || 25)));
      const start = (page - 1) * limit;
      const sliced = filtered.slice(start, start + limit).map((p) => ({
        ...p,
        analytics: analyticsMap[p.id] || null,
      }));
      res.json({
        success: true,
        total: filtered.length,
        page,
        limit,
        items: sliced,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Failed to load history') });
    }
  });

  router.get('/history/export.csv', async (req: Request, res: Response) => {
    try {
      const pubs = filterPublications(await listSocialPublications(), req.query);
      const analyticsMap = await getSocialAnalyticsMap();

      const header = [
        'Publication ID',
        'Platform',
        'Facebook Page',
        'Article Title',
        'Category',
        'Canonical URL',
        'Mode',
        'Format',
        'Facebook Post ID',
        'Permalink',
        'Published At (IST)',
        'Reconciled',
        'Reach',
        'Engagement',
        'Reactions',
        'Comments',
        'Shares',
        'Link Clicks',
      ];
      const rows = [header.map(escapeCsvCell).join(',')];

      for (const p of pubs) {
        const a = analyticsMap[p.id];
        const istFormatted = new Date(Date.parse(p.publishedAt) + 19_800_000)
          .toISOString()
          .replace('T', ' ')
          .slice(0, 19) + ' IST';
        rows.push(
          [
            p.id,
            p.platform,
            p.accountName,
            p.articleTitle,
            p.articleCategory,
            p.canonicalUrl,
            p.publishMode,
            p.postFormat,
            p.externalPostId || 'N/A',
            p.externalPermalink || 'N/A',
            istFormatted,
            p.reconciledFromTimeout ? 'Yes' : 'No',
            a?.reach ?? 'Unavailable',
            a?.engagement ?? 'Unavailable',
            a?.reactions ?? 'Unavailable',
            a?.comments ?? 'Unavailable',
            a?.shares ?? 'Unavailable',
            a?.linkClicks ?? 'Unavailable',
          ]
            .map(escapeCsvCell)
            .join(',')
        );
      }

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="cscdost-social-publishing-history.csv"');
      return res.send(rows.join('\n'));
    } catch (err: any) {
      return res.status(500).json({ success: false, error: 'Failed to export CSV.' });
    }
  });

  // 8. Analytics & Live Sync
  router.get('/analytics', async (_req: Request, res: Response) => {
    try {
      const [pubs, queue, analyticsMap, accounts] = await Promise.all([
        listSocialPublications(),
        listSocialQueueJobs(),
        getSocialAnalyticsMap(),
        listPublicSocialAccounts(false),
      ]);

      const nonTestPubs = pubs.filter((p) => !p.isTestPost);
      const dayBuckets = new Map<string, { date: string; published: number; failed: number; engagement: number }>();

      for (let i = 13; i >= 0; i--) {
        const dIst = new Date(Date.now() + 19_800_000 - i * 86_400_000);
        const key = dIst.toISOString().slice(0, 10);
        dayBuckets.set(key, { date: key, published: 0, failed: 0, engagement: 0 });
      }

      const categoryStats = new Map<string, { category: string; count: number; engagement: number }>();
      for (const p of nonTestPubs) {
        const dayKey = new Date(Date.parse(p.publishedAt) + 19_800_000).toISOString().slice(0, 10);
        const bucket = dayBuckets.get(dayKey);
        const a = analyticsMap[p.id];
        const eng = typeof a?.engagement === 'number' ? a.engagement : 0;
        if (bucket) {
          bucket.published++;
          bucket.engagement += eng;
        }
        const cs = categoryStats.get(p.articleCategory) || { category: p.articleCategory, count: 0, engagement: 0 };
        cs.count++;
        cs.engagement += eng;
        categoryStats.set(p.articleCategory, cs);
      }

      for (const q of queue) {
        if (q.status === 'failed' || q.status === 'reconciliation_required') {
          const dayKey = new Date(Date.parse(q.updatedAt) + 19_800_000).toISOString().slice(0, 10);
          const bucket = dayBuckets.get(dayKey);
          if (bucket) bucket.failed++;
        }
      }

      const totalFailed = queue.filter((q) => q.status === 'failed' || q.status === 'reconciliation_required').length;
      const totalAttempts = nonTestPubs.length + totalFailed;
      const successRate = totalAttempts > 0 ? Math.round((nonTestPubs.length / totalAttempts) * 100) : null;

      const topArticles = nonTestPubs
        .map((p) => ({
          id: p.id,
          title: p.articleTitle,
          category: p.articleCategory,
          publishedAt: p.publishedAt,
          externalPermalink: p.externalPermalink,
          reach: analyticsMap[p.id]?.reach ?? null,
          engagement: analyticsMap[p.id]?.engagement ?? null,
          linkClicks: analyticsMap[p.id]?.linkClicks ?? null,
        }))
        .sort((a, b) => (b.engagement ?? -1) - (a.engagement ?? -1))
        .slice(0, 10);

      res.json({
        success: true,
        insightsScopeEnabled: accounts.some((a) => a.insightsPermitted),
        successRate,
        totalPublished: nonTestPubs.length,
        totalFailed,
        dailySeries: Array.from(dayBuckets.values()),
        topCategories: Array.from(categoryStats.values()).sort((a, b) => b.count - a.count),
        topArticles,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Analytics query failed') });
    }
  });

  router.post('/analytics/sync', socialRateLimiter(10), async (_req: Request, res: Response) => {
    try {
      const pubs = (await listSocialPublications()).filter((p) => !p.isTestPost && p.externalPostId).slice(0, 20);
      const acctCache = new Map<string, any>();
      let synced = 0;

      for (const p of pubs) {
        let acct = acctCache.get(p.connectedAccountId);
        if (acct === undefined) {
          acct = (await getSocialAccountById(p.connectedAccountId)) || null;
          acctCache.set(p.connectedAccountId, acct);
        }
        if (!acct || acct.status !== 'active') continue;
        const rec = await fetchFacebookPostAnalytics({
          account: acct,
          publicationId: p.id,
          externalPostId: p.externalPostId!,
        });
        await upsertSocialAnalytics(rec);
        synced++;
      }

      res.json({ success: true, synced });
    } catch (err: any) {
      res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Analytics sync failed') });
    }
  });

  // 9. Failed Posts & Audit Logs & Diagnostics
  router.get('/failed', async (_req: Request, res: Response) => {
    try {
      const [queue, attempts, accounts] = await Promise.all([
        listSocialQueueJobs(),
        listSocialPublishAttempts(),
        listPublicSocialAccounts(true),
      ]);
      const acctMap = new Map(accounts.map((a) => [a.id, a]));
      const failedItems = queue
        .filter((q) => q.status === 'failed' || q.status === 'reconciliation_required' || q.status === 'retry_scheduled')
        .map((q) => ({
          ...q,
          accountName: acctMap.get(q.connectedAccountId)?.accountName || q.connectedAccountId,
          accountStatus: acctMap.get(q.connectedAccountId)?.status || 'unknown',
          attempts: attempts.filter((a) => a.queueItemId === q.id).slice(0, 5),
        }));
      res.json({ success: true, items: failedItems });
    } catch (err: any) {
      res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Failed posts lookup failed') });
    }
  });

  router.get('/audit-logs', async (req: Request, res: Response) => {
    const limit = Math.max(10, Math.min(200, Number(req.query.limit || 80)));
    const logs = await listSocialAuditLogs(limit);
    res.json({ success: true, logs });
  });

  router.get('/diagnostics', async (req: Request, res: Response) => {
    const meta = getMetaAppCredentials();
    const enc = getSocialEncryptionKeyStatus();
    const persistence = getSocialPersistenceStatus();
    const accounts = await listSocialAccounts(false);
    const siteBase = resolvePublicSiteBaseUrl();
    const cronSecretConfigured = Boolean(
      (process.env.SOCIAL_CRON_SECRET || process.env.AUTO_SYNC_CRON_SECRET || '').trim()
    );

    res.json({
      success: true,
      diagnostics: {
        graphVersion: getMetaGraphVersion(),
        metaAppConfigured: meta.configured,
        metaMissing: meta.missing,
        oauthCallbackUrl: getMetaOAuthRedirectUri(req),
        encryptionKeyConfigured: enc.configured,
        encryptionKeySource: enc.source,
        cronSecretConfigured,
        cronEndpointUrl: `${siteBase}/api/cron/social-publish`,
        recommendedCronFrequency: 'Every 5 minutes (*/5 * * * *)',
        persistence,
        activeAccountsCount: accounts.filter((a) => a.status === 'active').length,
      },
    });
  });

  router.post('/worker/run-now', socialRateLimiter(12), async (req: Request, res: Response) => {
    try {
      const result = await runSocialQueueWorkerPass({
        workerId: `manual_trigger:${getActor(req)}`,
        limit: 5,
      });
      res.json({ success: true, ...result });
    } catch (err: any) {
      res.status(500).json({ success: false, error: redactSensitiveText(err?.message || 'Worker trigger failed') });
    }
  });

  return router;
}

export function verifySocialCronRequest(req: Request): { ok: boolean; status: number; error?: string } {
  const secret = (
    process.env.SOCIAL_CRON_SECRET ||
    process.env.AUTO_SYNC_CRON_SECRET ||
    ''
  ).trim();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: 'SOCIAL_CRON_SECRET (or AUTO_SYNC_CRON_SECRET) is not configured on the server.',
    };
  }
  const authHeader = String(req.headers.authorization || '').trim();
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const headerSecret = String(req.headers['x-cron-secret'] || '').trim();
  const provided = bearer || headerSecret;
  if (!provided) {
    return { ok: false, status: 401, error: 'Missing social cron authorization token.' };
  }
  const expectedBuf = Buffer.from(secret, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return { ok: false, status: 401, error: 'Invalid social cron authorization token.' };
  }
  return { ok: true, status: 200 };
}

function filterPublications(pubs: any[], query: Record<string, any>) {
  const range = String(query.range || 'all').toLowerCase();
  const category = String(query.category || '').trim().toLowerCase();
  const platform = String(query.platform || '').trim().toLowerCase();
  const q = String(query.q || '').trim().toLowerCase();
  const fromRaw = String(query.from || '').trim();
  const toRaw = String(query.to || '').trim();

  const istOffsetMs = 19_800_000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  const todayIstStr = nowIst.toISOString().slice(0, 10);
  const yesterdayIstStr = new Date(nowIst.getTime() - 86_400_000).toISOString().slice(0, 10);

  return pubs.filter((p) => {
    if (category && String(p.articleCategory || '').toLowerCase() !== category) return false;
    if (platform && String(p.platform || '').toLowerCase() !== platform) return false;
    if (q) {
      const hay = `${p.articleTitle || ''} ${p.websiteArticleId || ''} ${p.externalPostId || ''} ${p.accountName || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    const pMs = Date.parse(p.publishedAt) || 0;
    const pIstStr = new Date(pMs + istOffsetMs).toISOString().slice(0, 10);

    if (range === 'today' && pIstStr !== todayIstStr) return false;
    if (range === 'yesterday' && pIstStr !== yesterdayIstStr) return false;
    if (range === '7d' && pMs < Date.now() - 7 * 86_400_000) return false;
    if (range === '30d' && pMs < Date.now() - 30 * 86_400_000) return false;
    if (range === 'custom') {
      if (fromRaw && pIstStr < fromRaw) return false;
      if (toRaw && pIstStr > toRaw) return false;
    }

    return true;
  });
}
