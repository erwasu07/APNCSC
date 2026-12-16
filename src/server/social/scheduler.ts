import crypto from 'crypto';
import type { SarkariItem } from '../../data/sarkariMeta';
import { computeArticleContentFingerprint } from './crypto';
import {
  checkArticleSocialEligibility,
  findLiveArticleById,
} from './eligibility';
import { generateSocialCaption } from './aiCaption';
import {
  publishToFacebookPage,
  reconcileFacebookPagePost,
} from './metaFacebook';
import {
  claimNextDueQueueJobs,
  enqueueSocialJobAtomic,
  getAutomatedPostsCountTodayIst,
  getLastAutoPublishTimestampMs,
  getSocialAccountById,
  getSocialCategorySetting,
  getSocialQueueJobById,
  getSocialSettings,
  hasAutoDuplicateForArticle,
  listSocialAccounts,
  listSocialQueueJobs,
  recordPublicationAndCompleteJob,
  recordPublishAttempt,
  recordSocialAuditLog,
  updateSocialQueueJob,
  upsertSocialAccount,
} from './store';
import type {
  SocialCaptionLanguage,
  SocialCaptionStyle,
  SocialPublishFormat,
  SocialPublishQueueJob,
  SocialTriggerSource,
} from './types';

const RETRY_DELAY_MINUTES = [5, 15, 60] as const;
const IST_OFFSET_MS = 19_800_000;

let workerRunning = false;

function parseHhMmMinutes(hhmm: string, fallbackMins: number): number {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return fallbackMins;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return fallbackMins;
  return h * 60 + min;
}

export function getIstClockInfo(nowMs = Date.now()): {
  minutesSinceMidnight: number;
  hhmm: string;
  dateKey: string;
} {
  const ist = new Date(nowMs + IST_OFFSET_MS);
  const h = ist.getUTCHours();
  const m = ist.getUTCMinutes();
  const y = ist.getUTCFullYear();
  const mo = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return {
    minutesSinceMidnight: h * 60 + m,
    hhmm: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    dateKey: `${y}-${mo}-${d}`,
  };
}

export function isWithinIstPublishingWindow(
  startHhMm: string,
  endHhMm: string,
  nowMs = Date.now()
): boolean {
  const start = parseHhMmMinutes(startHhMm, 8 * 60);
  const end = parseHhMmMinutes(endHhMm, 22 * 60);
  const { minutesSinceMidnight } = getIstClockInfo(nowMs);
  if (start <= end) {
    return minutesSinceMidnight >= start && minutesSinceMidnight <= end;
  }
  // Overnight window support if ever configured
  return minutesSinceMidnight >= start || minutesSinceMidnight <= end;
}

export function computeNextAutoScheduledIso(options: {
  baseNowMs?: number;
  windowStartIst: string;
  windowEndIst: string;
  minIntervalMinutes: number;
  preferredSlotsIst?: string[];
  isUrgent?: boolean;
  breakingNewsPriority?: boolean;
}): string {
  const nowMs = options.baseNowMs ?? Date.now();
  if (options.isUrgent && options.breakingNewsPriority) {
    return new Date(nowMs).toISOString();
  }

  // Respect preferred category time slots if enabled
  if (Array.isArray(options.preferredSlotsIst) && options.preferredSlotsIst.length > 0) {
    const { minutesSinceMidnight } = getIstClockInfo(nowMs);
    const parsedSlots = options.preferredSlotsIst
      .map((s) => parseHhMmMinutes(s, -1))
      .filter((m) => m >= 0)
      .sort((a, b) => a - b);

    if (parsedSlots.length > 0) {
      const nextSameDay = parsedSlots.find((m) => m > minutesSinceMidnight + 1);
      if (nextSameDay !== undefined) {
        const diffMs = (nextSameDay - minutesSinceMidnight) * 60_000;
        return new Date(nowMs + diffMs).toISOString();
      }
      const diffTomorrowMs = (24 * 60 - minutesSinceMidnight + parsedSlots[0]) * 60_000;
      return new Date(nowMs + diffTomorrowMs).toISOString();
    }
  }

  // Respect active IST window
  const startMins = parseHhMmMinutes(options.windowStartIst, 8 * 60);
  const endMins = parseHhMmMinutes(options.windowEndIst, 22 * 60);
  const { minutesSinceMidnight } = getIstClockInfo(nowMs);

  if (minutesSinceMidnight < startMins) {
    return new Date(nowMs + (startMins - minutesSinceMidnight) * 60_000).toISOString();
  }
  if (minutesSinceMidnight > endMins) {
    const waitToNextMorningMs = (24 * 60 - minutesSinceMidnight + startMins) * 60_000;
    return new Date(nowMs + waitToNextMorningMs).toISOString();
  }
  return new Date(nowMs).toISOString();
}

/**
 * Non-blocking integration hook triggered ONLY after an article has been
 * successfully committed as 'published' on the website.
 * Safe to invoke asynchronously; never throws or blocks website publishing.
 */
export async function enqueuePublishedArticleForSocial(params: {
  article: SarkariItem;
  triggerSource: Extract<SocialTriggerSource, 'auto_sync' | 'manual_publish' | 'draft_approved'>;
  isFirstPublish: boolean;
  actor?: string;
}): Promise<{ queuedCount: number; skippedReasons: string[] }> {
  const skippedReasons: string[] = [];
  let queuedCount = 0;

  try {
    if (!params.isFirstPublish) {
      return { queuedCount: 0, skippedReasons: ['Article update/edit is excluded from automatic social reposting.'] };
    }

    const settings = await getSocialSettings();
    if (!settings.masterAutomationEnabled || !settings.facebookAutoPublishEnabled) {
      return {
        queuedCount: 0,
        skippedReasons: ['Master Automation or Facebook Auto Publish is disabled.'],
      };
    }

    if (params.triggerSource === 'auto_sync' && !settings.autoPostsAutoShare) {
      return { queuedCount: 0, skippedReasons: ['Automated Website Posts Auto Share is disabled.'] };
    }

    if (
      (params.triggerSource === 'manual_publish' || params.triggerSource === 'draft_approved') &&
      !settings.manualPostsAutoShare
    ) {
      return { queuedCount: 0, skippedReasons: ['Manual Website Posts Auto Share is disabled.'] };
    }

    const activeAccounts = (await listSocialAccounts(false)).filter(
      (a) => a.platform === 'facebook' && a.status === 'active' && a.supportsPublishing
    );
    if (activeAccounts.length === 0) {
      return { queuedCount: 0, skippedReasons: ['No active connected Facebook Page found.'] };
    }

    for (const account of activeAccounts) {
      const elig = await checkArticleSocialEligibility({
        article: params.article,
        account,
        publishMode: 'auto',
        triggerSource: params.triggerSource,
      });
      if (!elig.eligible) {
        if (elig.reason) skippedReasons.push(`${account.accountName}: ${elig.reason}`);
        continue;
      }

      const catPref = await getSocialCategorySetting(elig.categoryId);
      const lang = (catPref?.defaultLanguage || settings.defaultLanguage) as SocialCaptionLanguage;
      const style = (catPref?.defaultStyle || settings.defaultStyle) as SocialCaptionStyle;

      const captionRes = await generateSocialCaption({
        article: params.article,
        canonicalUrl: elig.canonicalUrl,
        shareUrl: elig.shareUrl,
        language: lang,
        style,
        includeHashtags: settings.automaticHashtags,
        includeWebsiteLink: settings.includeWebsiteLink,
        useAi: settings.aiCaptionGeneration,
      });

      const needsManualReview =
        settings.requireAdminApproval || captionRes.factConflict;

      const scheduledFor = settings.scheduledPublishing
        ? computeNextAutoScheduledIso({
            windowStartIst: settings.publishingWindowStartIst,
            windowEndIst: settings.publishingWindowEndIst,
            minIntervalMinutes: settings.minIntervalMinutes,
            preferredSlotsIst: catPref?.customScheduleEnabled ? catPref.preferredSlotsIst : undefined,
            isUrgent: elig.isUrgent,
            breakingNewsPriority: settings.breakingNewsPriority,
          })
        : new Date().toISOString();

      const nowIso = new Date().toISOString();
      const job: SocialPublishQueueJob = {
        id: `sjob_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`,
        jobId: `fb_auto_${params.article.id}_${account.externalAccountId}_${Date.now()}`,
        websiteArticleId: params.article.id,
        articleTitle: params.article.title,
        articleCategory: elig.categoryId,
        articlePublishedAt: elig.articlePublishedAtIso,
        connectedAccountId: account.id,
        platform: 'facebook',
        publishMode: 'auto',
        triggerSource: params.triggerSource,
        canonicalUrl: elig.canonicalUrl,
        shareUrl: elig.shareUrl,
        featuredImageUrl: elig.featuredImageUrl || undefined,
        postFormat: settings.defaultPublishFormat,
        captionText: captionRes.caption,
        captionLanguage: lang,
        captionStyle: style,
        aiGenerated: captionRes.aiGenerated,
        aiFactConflict: captionRes.factConflict,
        aiConflictReason: captionRes.conflictReason,
        contentFingerprint: computeArticleContentFingerprint({
          articleId: params.article.id,
          canonicalUrl: elig.canonicalUrl,
          title: params.article.title,
          category: elig.categoryId,
        }),
        isUrgent: elig.isUrgent,
        status: needsManualReview ? 'pending_approval' : 'scheduled',
        scheduledFor,
        retryCount: 0,
        maxRetries: 3,
        createdBy: params.actor || 'System Auto-Publisher',
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const enq = await enqueueSocialJobAtomic(job);
      if (enq.enqueued) {
        queuedCount++;
        await recordSocialAuditLog({
          action: 'social_auto_job_queued',
          actor: params.actor || 'System',
          targetId: job.id,
          details: {
            articleId: params.article.id,
            pageName: account.accountName,
            status: job.status,
            aiFactConflict: job.aiFactConflict,
          },
        });
      } else if (enq.reason) {
        skippedReasons.push(enq.reason);
      }
    }
  } catch (err: any) {
    console.warn('[SocialAuto] Non-blocking enqueue notice:', err?.message || err);
    skippedReasons.push(err?.message || 'Social enqueue warning');
  }

  return { queuedCount, skippedReasons };
}

/**
 * Manual Post Composer action: Save Draft (pending_approval/paused), Schedule, or Publish Now.
 */
export async function composeSocialPostJob(params: {
  articleId: string;
  accountId: string;
  format?: SocialPublishFormat;
  captionText: string;
  captionLanguage?: SocialCaptionLanguage;
  captionStyle?: SocialCaptionStyle;
  mode: 'draft' | 'schedule' | 'publish_now';
  scheduledForIso?: string;
  actor: string;
}): Promise<{ job: SocialPublishQueueJob; publishedNow?: boolean; error?: string }> {
  const article = findLiveArticleById(params.articleId);
  if (!article) {
    throw new Error('Selected website article was not found or is not available.');
  }

  const account = await getSocialAccountById(params.accountId);
  if (!account || account.status === 'disconnected') {
    throw new Error('Selected Facebook Page is not connected.');
  }

  const elig = await checkArticleSocialEligibility({
    article,
    account,
    publishMode: 'manual',
    triggerSource: 'composer',
  });
  if (!elig.eligible) {
    throw new Error(elig.reason || 'This article is not eligible for social publishing.');
  }

  const cleanCaption = String(params.captionText || '').trim();
  if (!cleanCaption) {
    throw new Error('Post caption cannot be empty.');
  }

  const settings = await getSocialSettings();
  const chosenFormat = params.format || settings.defaultPublishFormat;
  const nowIso = new Date().toISOString();
  const scheduledFor =
    params.mode === 'schedule' && params.scheduledForIso && !Number.isNaN(Date.parse(params.scheduledForIso))
      ? new Date(params.scheduledForIso).toISOString()
      : nowIso;

  const job: SocialPublishQueueJob = {
    id: `sjob_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`,
    jobId: `fb_manual_${article.id}_${account.externalAccountId}_${Date.now()}`,
    websiteArticleId: article.id,
    articleTitle: article.title,
    articleCategory: elig.categoryId,
    articlePublishedAt: elig.articlePublishedAtIso,
    connectedAccountId: account.id,
    platform: 'facebook',
    publishMode: 'manual',
    triggerSource: 'composer',
    canonicalUrl: elig.canonicalUrl,
    shareUrl: elig.shareUrl,
    featuredImageUrl: elig.featuredImageUrl || undefined,
    postFormat: chosenFormat,
    captionText: cleanCaption,
    captionLanguage: params.captionLanguage || settings.defaultLanguage,
    captionStyle: params.captionStyle || settings.defaultStyle,
    aiGenerated: false,
    aiFactConflict: false,
    contentFingerprint: computeArticleContentFingerprint({
      articleId: article.id,
      canonicalUrl: elig.canonicalUrl,
      title: article.title,
      category: elig.categoryId,
    }),
    isUrgent: elig.isUrgent,
    status: params.mode === 'draft' ? 'paused' : 'scheduled',
    scheduledFor,
    approvedBy: params.mode === 'draft' ? undefined : params.actor,
    approvedAt: params.mode === 'draft' ? undefined : nowIso,
    retryCount: 0,
    maxRetries: 3,
    createdBy: params.actor,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const enq = await enqueueSocialJobAtomic(job);
  if (!enq.enqueued || !enq.job) {
    throw new Error(enq.reason || 'Could not queue composed post.');
  }

  await recordSocialAuditLog({
    action: `social_composer_${params.mode}`,
    actor: params.actor,
    targetId: job.id,
    details: { articleId: article.id, pageName: account.accountName, format: chosenFormat },
  });

  if (params.mode === 'publish_now') {
    const execRes = await executeSingleQueueJob(enq.job.id, {
      workerId: `admin_manual:${params.actor}`,
      bypassAutomationToggles: true,
      bypassScheduleGuards: true,
      actor: params.actor,
    });
    const latest = (await getSocialQueueJobById(enq.job.id)) || enq.job;
    return {
      job: latest,
      publishedNow: execRes.published,
      error: execRes.error,
    };
  }

  return { job: enq.job };
}

/**
 * Controlled Test Post with explicit admin confirmation. Never triggered automatically.
 */
export async function sendControlledFacebookTestPost(params: {
  accountId: string;
  message: string;
  linkUrl?: string;
  actor: string;
}): Promise<{ ok: boolean; externalPostId?: string; externalPermalink?: string; error?: string }> {
  const account = await getSocialAccountById(params.accountId);
  if (!account || account.status !== 'active') {
    throw new Error('Connected Facebook Page must be active to send a test post.');
  }
  const settings = await getSocialSettings();
  const targetUrl = (params.linkUrl || 'https://www.cscdost.com').trim();
  const res = await publishToFacebookPage({
    account,
    format: 'link',
    caption: params.message,
    shareUrl: targetUrl,
    dryRun: settings.dryRunMode,
  });

  if (!res.ok) {
    if (res.shouldPauseAccount) {
      await upsertSocialAccount({
        ...account,
        status: 'reauth_required',
        pauseReason: res.errorMessage || 'Authorization error during test post.',
        updatedAt: new Date().toISOString(),
      });
    }
    return { ok: false, error: res.errorMessage || 'Test post failed.' };
  }

  const nowIso = new Date().toISOString();
  await recordPublicationAndCompleteJob({
    id: `spub_test_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    queueItemId: null,
    jobId: `fb_test_${account.externalAccountId}_${Date.now()}`,
    websiteArticleId: '__controlled_test_post__',
    articleTitle: 'Controlled Connection Test Post',
    articleCategory: 'general_pages',
    canonicalUrl: targetUrl,
    shareUrl: targetUrl,
    connectedAccountId: account.id,
    accountName: account.accountName,
    platform: 'facebook',
    publishMode: 'manual',
    postFormat: 'link',
    captionSnapshot: params.message,
    contentFingerprint: `test_${Date.now()}`,
    externalPostId: res.externalPostId || null,
    externalPermalink: res.externalPermalink || null,
    reconciledFromTimeout: false,
    isTestPost: true,
    publishedBy: params.actor,
    publishedAt: nowIso,
    createdAt: nowIso,
  });

  await recordSocialAuditLog({
    action: 'facebook_controlled_test_post',
    actor: params.actor,
    targetId: account.id,
    details: { externalPostId: res.externalPostId, dryRun: settings.dryRunMode },
  });

  return {
    ok: true,
    externalPostId: res.externalPostId,
    externalPermalink: res.externalPermalink,
  };
}

/**
 * Executes a single queue job safely with all pre-send validation,
 * remote timeout reconciliation, duplicate blocking, and retry/pause recovery.
 */
export async function executeSingleQueueJob(
  queueJobId: string,
  options: {
    workerId: string;
    bypassAutomationToggles?: boolean;
    bypassScheduleGuards?: boolean;
    actor?: string;
  }
): Promise<{
  published: boolean;
  reconciled?: boolean;
  status: string;
  externalPostId?: string;
  externalPermalink?: string;
  error?: string;
}> {
  const job = await getSocialQueueJobById(queueJobId);
  if (!job) {
    return { published: false, status: 'not_found', error: 'Queue job not found.' };
  }

  const settings = await getSocialSettings();
  const account = await getSocialAccountById(job.connectedAccountId);
  const nowIso = new Date().toISOString();

  // Check if job is in reconciliation_required state first -> MUST verify remotely before ever reposting!
  if (job.status === 'reconciliation_required') {
    if (!account) {
      await updateSocialQueueJob(job.id, {
        status: 'failed',
        lockedBy: null,
        lockedAt: null,
        lastErrorMessage: 'Account missing during reconciliation.',
      });
      return { published: false, status: 'failed', error: 'Account missing.' };
    }
    const rec = await reconcileFacebookPagePost({
      account,
      canonicalUrl: job.canonicalUrl,
      shareUrl: job.shareUrl,
      articleTitle: job.articleTitle,
    });

    if (rec.found && rec.externalPostId) {
      await recordPublishAttempt({
        id: `satt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        queueItemId: job.id,
        attemptNumber: job.retryCount + 1,
        workerId: options.workerId,
        httpStatus: 200,
        errorClassification: 'success',
        outcome: 'reconciled_existing',
        attemptedAt: nowIso,
      });

      await recordPublicationAndCompleteJob(
        {
          id: `spub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
          queueItemId: job.id,
          jobId: job.jobId,
          websiteArticleId: job.websiteArticleId,
          articleTitle: job.articleTitle,
          articleCategory: job.articleCategory,
          canonicalUrl: job.canonicalUrl,
          shareUrl: job.shareUrl,
          featuredImageUrl: job.featuredImageUrl,
          connectedAccountId: account.id,
          accountName: account.accountName,
          platform: job.platform,
          publishMode: job.publishMode,
          postFormat: job.postFormat,
          captionSnapshot: job.captionText,
          contentFingerprint: job.contentFingerprint,
          externalPostId: rec.externalPostId,
          externalPermalink: rec.externalPermalink || null,
          reconciledFromTimeout: true,
          isTestPost: false,
          publishedBy: options.actor || 'Reconciler',
          publishedAt: nowIso,
          createdAt: nowIso,
        },
        job.id
      );
      return { published: true, reconciled: true, status: 'published' };
    }

    // Not found on remote Page -> move to failed for admin visibility or manual retry (never auto-double-post)
    await updateSocialQueueJob(job.id, {
      status: 'failed',
      lockedBy: null,
      lockedAt: null,
      lastErrorCode: 'RECONCILED_NOT_FOUND',
      lastErrorMessage: rec.error || 'Remote Page verification did not find this post after ambiguous timeout.',
      recommendedFix: 'Verify your Page timeline directly. If absent, click Retry to submit again.',
    });
    return {
      published: false,
      reconciled: false,
      status: 'failed',
      error: rec.error || 'Post not found during reconciliation.',
    };
  }

  // Automation toggle enforcement for automated jobs
  if (!options.bypassAutomationToggles && job.publishMode === 'auto') {
    if (!settings.masterAutomationEnabled || !settings.facebookAutoPublishEnabled) {
      await updateSocialQueueJob(job.id, {
        status: 'scheduled',
        lockedBy: null,
        lockedAt: null,
      });
      return { published: false, status: 'paused_by_master', error: 'Automation is currently turned off.' };
    }
  }

  if (!account || account.status !== 'active' || !account.supportsPublishing) {
    const errMsg = !account
      ? 'Facebook Page account was disconnected.'
      : `Facebook Page "${account.accountName}" is currently "${account.status}".`;
    await updateSocialQueueJob(job.id, {
      status: 'paused',
      lockedBy: null,
      lockedAt: null,
      lastErrorCode: 'ACCOUNT_PAUSED',
      lastErrorMessage: errMsg,
      recommendedFix: 'Verify or reconnect your Facebook Page in Connected Accounts.',
    });
    return { published: false, status: 'paused', error: errMsg };
  }

  // Recheck live article eligibility immediately before sending
  const liveArticle = findLiveArticleById(job.websiteArticleId);
  if (!liveArticle) {
    await updateSocialQueueJob(job.id, {
      status: 'cancelled',
      lockedBy: null,
      lockedAt: null,
      lastErrorCode: 'ARTICLE_NOT_LIVE',
      lastErrorMessage: 'Article was deleted, drafted, or unpublished before social dispatch.',
    });
    return { published: false, status: 'cancelled', error: 'Article is no longer published.' };
  }

  const preSendElig = await checkArticleSocialEligibility({
    article: liveArticle,
    account,
    publishMode: job.publishMode,
    triggerSource: job.triggerSource,
  });

  if (!preSendElig.eligible) {
    // Wait — for auto jobs already in queue, duplicate check finds THIS job in queue!
    // Check specifically if an already-published record exists rather than self-blocking:
    const dupPubOnly = await hasAutoDuplicateForArticle(job.websiteArticleId, account.id, job.platform);
    const blockedBySelf = dupPubOnly.duplicate && dupPubOnly.existingId === job.id;
    if (!blockedBySelf) {
      await updateSocialQueueJob(job.id, {
        status: 'cancelled',
        lockedBy: null,
        lockedAt: null,
        lastErrorCode: 'ELIGIBILITY_REVOKED',
        lastErrorMessage: preSendElig.reason || 'Article became ineligible before publishing.',
      });
      return { published: false, status: 'cancelled', error: preSendElig.reason };
    }
  }

  // Enforce daily quota & interval spacing for scheduled automated posts
  if (!options.bypassScheduleGuards && job.publishMode === 'auto') {
    const todayCount = getAutomatedPostsCountTodayIst(account.id);
    if (todayCount >= settings.maxAutomatedPostsPerDay) {
      const tomorrowWindow = computeNextAutoScheduledIso({
        baseNowMs: Date.now() + 8 * 60 * 60_000,
        windowStartIst: settings.publishingWindowStartIst,
        windowEndIst: settings.publishingWindowEndIst,
        minIntervalMinutes: settings.minIntervalMinutes,
      });
      await updateSocialQueueJob(job.id, {
        status: 'scheduled',
        lockedBy: null,
        lockedAt: null,
        scheduledFor: tomorrowWindow,
        lastErrorMessage: `Daily cap (${settings.maxAutomatedPostsPerDay}/day) reached; deferred safely.`,
      });
      return { published: false, status: 'deferred_daily_cap' };
    }

    if (!job.isUrgent && !isWithinIstPublishingWindow(settings.publishingWindowStartIst, settings.publishingWindowEndIst)) {
      const nextWindow = computeNextAutoScheduledIso({
        windowStartIst: settings.publishingWindowStartIst,
        windowEndIst: settings.publishingWindowEndIst,
        minIntervalMinutes: settings.minIntervalMinutes,
      });
      await updateSocialQueueJob(job.id, {
        status: 'scheduled',
        lockedBy: null,
        lockedAt: null,
        scheduledFor: nextWindow,
      });
      return { published: false, status: 'deferred_window' };
    }

    const lastPubMs = getLastAutoPublishTimestampMs(account.id);
    const elapsedMs = Date.now() - lastPubMs;
    const minSpacingMs = settings.minIntervalMinutes * 60_000;
    if (!job.isUrgent && lastPubMs > 0 && elapsedMs < minSpacingMs) {
      await updateSocialQueueJob(job.id, {
        status: 'scheduled',
        lockedBy: null,
        lockedAt: null,
        scheduledFor: new Date(lastPubMs + minSpacingMs).toISOString(),
      });
      return { published: false, status: 'deferred_interval' };
    }
  }

  // Dispatch to Meta Graph API
  const attemptNo = job.retryCount + 1;
  const pubRes = await publishToFacebookPage({
    account,
    format: job.postFormat,
    caption: job.captionText,
    shareUrl: job.shareUrl,
    imageUrl: job.featuredImageUrl,
    dryRun: settings.dryRunMode,
  });

  if (pubRes.ok && pubRes.externalPostId) {
    await recordPublishAttempt({
      id: `satt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      queueItemId: job.id,
      attemptNumber: attemptNo,
      workerId: options.workerId,
      httpStatus: pubRes.httpStatus,
      errorClassification: 'success',
      outcome: 'succeeded',
      attemptedAt: nowIso,
    });

    await recordPublicationAndCompleteJob(
      {
        id: `spub_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        queueItemId: job.id,
        jobId: job.jobId,
        websiteArticleId: job.websiteArticleId,
        articleTitle: job.articleTitle,
        articleCategory: job.articleCategory,
        canonicalUrl: job.canonicalUrl,
        shareUrl: job.shareUrl,
        featuredImageUrl: job.featuredImageUrl,
        connectedAccountId: account.id,
        accountName: account.accountName,
        platform: job.platform,
        publishMode: job.publishMode,
        postFormat: job.postFormat,
        captionSnapshot: job.captionText,
        contentFingerprint: job.contentFingerprint,
        externalPostId: pubRes.externalPostId,
        externalPermalink: pubRes.externalPermalink || null,
        reconciledFromTimeout: false,
        isTestPost: false,
        publishedBy: options.actor || job.createdBy || 'Background Worker',
        publishedAt: nowIso,
        createdAt: nowIso,
      },
      job.id
    );

    await recordSocialAuditLog({
      action: 'social_post_published',
      actor: options.actor || 'Background Worker',
      targetId: job.id,
      details: {
        articleId: job.websiteArticleId,
        externalPostId: pubRes.externalPostId,
        dryRun: settings.dryRunMode,
      },
    });

    return {
      published: true,
      status: 'published',
      externalPostId: pubRes.externalPostId,
      externalPermalink: pubRes.externalPermalink,
    };
  }

  // Handle Failure Recovery Modes
  if (pubRes.errorClassification === 'ambiguous_timeout') {
    await recordPublishAttempt({
      id: `satt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      queueItemId: job.id,
      attemptNumber: attemptNo,
      workerId: options.workerId,
      httpStatus: pubRes.httpStatus,
      platformErrorCode: pubRes.errorCode,
      errorClassification: 'ambiguous_timeout',
      outcome: 'reconciliation_required',
      errorMessage: pubRes.errorMessage,
      attemptedAt: nowIso,
    });

    await updateSocialQueueJob(job.id, {
      status: 'reconciliation_required',
      lockedBy: null,
      lockedAt: null,
      retryCount: attemptNo,
      lastErrorCode: pubRes.errorCode || 'TIMEOUT_AMBIGUOUS',
      lastErrorMessage: pubRes.errorMessage,
      lastErrorClassification: 'ambiguous_timeout',
      recommendedFix: pubRes.recommendedFix,
    });
    return { published: false, status: 'reconciliation_required', error: pubRes.errorMessage };
  }

  await recordPublishAttempt({
    id: `satt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    queueItemId: job.id,
    attemptNumber: attemptNo,
    workerId: options.workerId,
    httpStatus: pubRes.httpStatus,
    platformErrorCode: pubRes.errorCode,
    platformErrorSubcode: pubRes.errorSubcode,
    errorClassification: pubRes.errorClassification,
    retryAfterSeconds: pubRes.retryAfterSeconds ?? null,
    outcome: 'failed',
    errorMessage: pubRes.errorMessage,
    attemptedAt: nowIso,
  });

  // Pause account automatically on permanent auth / token revocation errors
  if (pubRes.errorClassification === 'permanent_auth' && pubRes.shouldPauseAccount) {
    await upsertSocialAccount({
      ...account,
      status: 'reauth_required',
      pauseReason: pubRes.errorMessage || 'Facebook token expired or permissions revoked.',
      updatedAt: nowIso,
    });
    await recordSocialAuditLog({
      action: 'facebook_account_auto_paused',
      actor: 'Failure Recovery Engine',
      targetId: account.id,
      details: { errorCode: pubRes.errorCode, reason: pubRes.errorMessage },
    });
  }

  // Confirmed transient failures eligible for 5m -> 15m -> 60m automatic backoff
  const canAutoRetry =
    settings.automaticRetry &&
    pubRes.errorClassification === 'transient' &&
    attemptNo <= RETRY_DELAY_MINUTES.length;

  if (canAutoRetry) {
    const baseDelaySec = RETRY_DELAY_MINUTES[attemptNo - 1] * 60;
    const effectiveDelaySec = Math.max(baseDelaySec, pubRes.retryAfterSeconds || 0);
    const nextRetryAt = new Date(Date.now() + effectiveDelaySec * 1000).toISOString();

    await updateSocialQueueJob(job.id, {
      status: 'retry_scheduled',
      lockedBy: null,
      lockedAt: null,
      retryCount: attemptNo,
      nextRetryAt,
      lastErrorCode: pubRes.errorCode,
      lastErrorMessage: pubRes.errorMessage,
      lastErrorClassification: pubRes.errorClassification,
      recommendedFix: pubRes.recommendedFix,
    });
    return { published: false, status: 'retry_scheduled', error: pubRes.errorMessage };
  }

  await updateSocialQueueJob(job.id, {
    status: 'failed',
    lockedBy: null,
    lockedAt: null,
    retryCount: attemptNo,
    nextRetryAt: null,
    lastErrorCode: pubRes.errorCode,
    lastErrorMessage: pubRes.errorMessage,
    lastErrorClassification: pubRes.errorClassification,
    recommendedFix: pubRes.recommendedFix,
  });
  return { published: false, status: 'failed', error: pubRes.errorMessage };
}

/**
 * Runs one atomic queue sweep (invoked by Hostinger cron or background interval).
 */
export async function runSocialQueueWorkerPass(options: {
  workerId?: string;
  limit?: number;
} = {}): Promise<{
  ran: boolean;
  claimedCount: number;
  publishedCount: number;
  reconciledCount: number;
  failedCount: number;
  skippedReason?: string;
}> {
  if (workerRunning) {
    return {
      ran: false,
      claimedCount: 0,
      publishedCount: 0,
      reconciledCount: 0,
      failedCount: 0,
      skippedReason: 'Social worker pass already in progress.',
    };
  }
  workerRunning = true;
  try {
    const workerId = options.workerId || `worker_${process.pid}_${Date.now()}`;
    const settings = await getSocialSettings();

    // First always reconcile any pending ambiguous jobs safely, plus process manual scheduled posts even when Master Auto is off
    const dueJobs = await claimNextDueQueueJobs(workerId, {
      limit: options.limit ?? 4,
      includeReconciliation: true,
    });

    if (dueJobs.length === 0) {
      return { ran: true, claimedCount: 0, publishedCount: 0, reconciledCount: 0, failedCount: 0 };
    }

    let publishedCount = 0;
    let reconciledCount = 0;
    let failedCount = 0;

    for (const job of dueJobs) {
      // If job is auto & automation paused/disabled, unlock cleanly without publishing
      if (
        job.publishMode === 'auto' &&
        job.status !== 'reconciliation_required' &&
        (!settings.masterAutomationEnabled || !settings.facebookAutoPublishEnabled)
      ) {
        await updateSocialQueueJob(job.id, {
          status: 'scheduled',
          lockedBy: null,
          lockedAt: null,
        });
        continue;
      }

      const res = await executeSingleQueueJob(job.id, {
        workerId,
        bypassAutomationToggles: job.publishMode === 'manual',
        bypassScheduleGuards: job.publishMode === 'manual',
      });
      if (res.published) {
        publishedCount++;
        if (res.reconciled) reconciledCount++;
      } else if (res.status === 'failed' || res.status === 'reconciliation_required') {
        failedCount++;
      }
    }

    return {
      ran: true,
      claimedCount: dueJobs.length,
      publishedCount,
      reconciledCount,
      failedCount,
    };
  } finally {
    workerRunning = false;
  }
}

export function startSocialQueueScheduler() {
  const g = globalThis as typeof globalThis & { __cscSocialSchedulerStarted?: boolean };
  if (g.__cscSocialSchedulerStarted || process.env.NODE_ENV === 'test') return;
  g.__cscSocialSchedulerStarted = true;

  // Lightweight background interval every 60 seconds (zero conflict with 8am/2pm/8pm Auto-Sync)
  const timer = setInterval(() => {
    runSocialQueueWorkerPass({ workerId: `interval_${process.pid}`, limit: 3 }).catch((err) => {
      console.warn('[SocialScheduler] Background tick warning:', err?.message || err);
    });
  }, 60_000);
  timer.unref();
}

export async function getSocialOverviewSummary() {
  const [accounts, settings, queue, publications, analyticsMap] = await Promise.all([
    listSocialAccounts(false),
    getSocialSettings(),
    listSocialQueueJobs(),
    import('./store').then((m) => m.listSocialPublications()),
    import('./store').then((m) => m.getSocialAnalyticsMap()),
  ]);

  const nowMs = Date.now();
  const istNow = new Date(nowMs + IST_OFFSET_MS);
  const y = istNow.getUTCFullYear();
  const m = istNow.getUTCMonth();
  const d = istNow.getUTCDate();
  const weekCutoffMs = nowMs - 7 * 86_400_000;

  let publishedToday = 0;
  let publishedThisWeek = 0;
  let lastSuccessfulPublishAt: string | null = null;

  let reachSum = 0;
  let reachHasAny = false;
  let engSum = 0;
  let engHasAny = false;
  let clicksSum = 0;
  let clicksHasAny = false;

  for (const p of publications) {
    if (p.isTestPost) continue;
    const pMs = Date.parse(p.publishedAt) || 0;
    if (!lastSuccessfulPublishAt || pMs > Date.parse(lastSuccessfulPublishAt)) {
      lastSuccessfulPublishAt = p.publishedAt;
    }
    const pIst = new Date(pMs + IST_OFFSET_MS);
    if (pIst.getUTCFullYear() === y && pIst.getUTCMonth() === m && pIst.getUTCDate() === d) {
      publishedToday++;
    }
    if (pMs >= weekCutoffMs) {
      publishedThisWeek++;
    }

    const a = analyticsMap[p.id];
    if (a) {
      if (typeof a.reach === 'number') {
        reachSum += a.reach;
        reachHasAny = true;
      }
      if (typeof a.engagement === 'number') {
        engSum += a.engagement;
        engHasAny = true;
      }
      if (typeof a.linkClicks === 'number') {
        clicksSum += a.linkClicks;
        clicksHasAny = true;
      }
    }
  }

  const activeConnected = accounts.filter((a) => a.status === 'active').length;
  const scheduledPosts = queue.filter((q) => q.status === 'scheduled' || q.status === 'retry_scheduled').length;
  const pendingPosts = queue.filter((q) => q.status === 'pending_approval' || q.status === 'paused').length;
  const failedPosts = queue.filter((q) => q.status === 'failed' || q.status === 'reconciliation_required').length;

  return {
    connectedAccounts: activeConnected,
    totalAccounts: accounts.length,
    publishedToday,
    publishedThisWeek,
    scheduledPosts,
    pendingPosts,
    failedPosts,
    totalReach: reachHasAny ? reachSum : null,
    totalEngagement: engHasAny ? engSum : null,
    websiteLinkClicks: clicksHasAny ? clicksSum : null,
    lastSuccessfulPublish: lastSuccessfulPublishAt,
    masterAutomationEnabled: settings.masterAutomationEnabled,
    facebookAutoPublishEnabled: settings.facebookAutoPublishEnabled,
    dryRunMode: settings.dryRunMode,
    dailyQuotaUsed: getAutomatedPostsCountTodayIst(),
    dailyQuotaLimit: settings.maxAutomatedPostsPerDay,
  };
}
