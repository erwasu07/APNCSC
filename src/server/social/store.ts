import crypto from 'crypto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getDb, saveDb, getCustomSarkariPosts } from '../../dbServer';
import { SARKARI_CATEGORIES } from '../../data/sarkariMeta';
import { redactSensitiveText } from './crypto';
import type {
  PublicSocialAccountDto,
  SocialAccountRecord,
  SocialAnalyticsRecord,
  SocialAuditLogRecord,
  SocialAutomationLocalState,
  SocialCategorySettingRecord,
  SocialPlatformId,
  SocialPostTemplateRecord,
  SocialPublicationRecord,
  SocialPublishAttemptRecord,
  SocialPublishQueueJob,
  SocialSettingsRecord,
} from './types';

const DEFAULT_SUPABASE_URL = 'https://yvxqyczeavhfwxxjxwgl.supabase.co';
const STALE_LOCK_MS = 10 * 60 * 1000; // 10 minutes stale worker lock reclamation
const MAX_ATTEMPTS_STORED = 800;
const MAX_AUDIT_LOGS_STORED = 600;

let socialServiceSupabase: SupabaseClient | null = null;
let supabaseSchemaReadyState: 'unknown' | 'ready' | 'migration_pending' | 'unconfigured' = 'unknown';
let lastSupabaseSyncError: string | null = null;

// In-process async lock serialization to prevent concurrent read-modify-write races
let storeQueuePromise: Promise<any> = Promise.resolve();
function withStoreLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const next = storeQueuePromise.then(() => fn(), () => fn());
  storeQueuePromise = next.catch(() => undefined);
  return next;
}

export function getSocialSupabaseServiceClient(): SupabaseClient | null {
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  ).trim();
  if (!serviceRoleKey || !url) {
    supabaseSchemaReadyState = 'unconfigured';
    return null;
  }
  if (!socialServiceSupabase) {
    try {
      socialServiceSupabase = createClient(url, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    } catch (err: any) {
      lastSupabaseSyncError = err?.message || 'Failed to init Supabase service client';
      return null;
    }
  }
  return socialServiceSupabase;
}

export function getSocialPersistenceStatus() {
  const hasServiceRole = Boolean((process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim());
  return {
    mode: hasServiceRole ? 'supabase_primary_with_encrypted_fallback' : 'encrypted_local_fallback',
    supabaseServiceRoleConfigured: hasServiceRole,
    supabaseSchemaStatus: hasServiceRole ? supabaseSchemaReadyState : 'unconfigured',
    lastSupabaseSyncError: redactSensitiveText(lastSupabaseSyncError || '') || null,
  };
}

function handleSupabaseError(op: string, error: any) {
  if (!error) return;
  const msg = String(error.message || error.code || 'Unknown Supabase error');
  if (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  ) {
    supabaseSchemaReadyState = 'migration_pending';
  }
  lastSupabaseSyncError = `${op}: ${msg}`;
}

export function createDefaultSocialSettings(): SocialSettingsRecord {
  const now = new Date().toISOString();
  return {
    id: 'default',
    masterAutomationEnabled: false,
    facebookAutoPublishEnabled: false,
    manualPostsAutoShare: false,
    autoPostsAutoShare: false,
    aiCaptionGeneration: true,
    automaticHashtags: true,
    includeFeaturedImage: true,
    includeWebsiteLink: true,
    automaticRetry: true,
    requireAdminApproval: true,
    scheduledPublishing: true,
    breakingNewsPriority: true,
    duplicatePrevention: true,
    defaultLanguage: 'en',
    defaultStyle: 'professional',
    defaultPublishFormat: 'link',
    utmTrackingEnabled: true,
    utmCampaign: 'auto_publish',
    publishingWindowStartIst: '08:00',
    publishingWindowEndIst: '22:00',
    minIntervalMinutes: 15,
    maxAutomatedPostsPerDay: 10,
    logRetentionDays: 90,
    dryRunMode: false,
    createdAt: now,
    updatedAt: now,
  };
}

interface CategoryRuleMeta {
  categoryId: string;
  label: string;
  defaultEnabled: boolean;
  permanentlyExcluded?: boolean;
  exclusionReason?: string;
}

const KNOWN_CATEGORY_DEFAULTS: Record<string, { defaultEnabled: boolean; label?: string }> = {
  jobs: { defaultEnabled: true, label: 'Latest Jobs' },
  jkssb: { defaultEnabled: true, label: 'JKSSB Updates' },
  admit_cards: { defaultEnabled: true, label: 'Admit Cards' },
  results: { defaultEnabled: true, label: 'Results' },
  scholarships: { defaultEnabled: true, label: 'Scholarships' },
  govt_schemes: { defaultEnabled: true, label: 'Government Schemes' },
  admissions: { defaultEnabled: true, label: 'University Admissions' },
  exam_forms: { defaultEnabled: true, label: 'Examination Notices' },
  cluster_univ: { defaultEnabled: true, label: 'Cluster University Updates' },
  ignou: { defaultEnabled: true, label: 'IGNOU Updates' },
  nta: { defaultEnabled: true, label: 'NTA Exam Updates' },
  ssc_jobs: { defaultEnabled: true, label: 'SSC Jobs' },
  rrb_jobs: { defaultEnabled: true, label: 'RRB Jobs' },
  army_jobs: { defaultEnabled: true, label: 'Indian Army Jobs' },
  banking_jobs: { defaultEnabled: true, label: 'Banking Jobs' },
  answer_keys: { defaultEnabled: true, label: 'Important Notifications & Answer Keys' },
  syllabus: { defaultEnabled: false, label: 'Syllabus' },
  csc_services: { defaultEnabled: false, label: 'CSC Services' },
  general_pages: { defaultEnabled: false, label: 'General Pages' },
};

const PERMANENTLY_EXCLUDED_CATEGORIES: CategoryRuleMeta[] = [
  {
    categoryId: 'payment_pages',
    label: 'Payment Pages & Gateways',
    defaultEnabled: false,
    permanentlyExcluded: true,
    exclusionReason: 'Financial & checkout records are permanently excluded from social sharing.',
  },
  {
    categoryId: 'admin_pages',
    label: 'Admin & Staff Pages',
    defaultEnabled: false,
    permanentlyExcluded: true,
    exclusionReason: 'Staff administrative routes are permanently excluded from social sharing.',
  },
  {
    categoryId: 'customer_records',
    label: 'Customer Records & Applications',
    defaultEnabled: false,
    permanentlyExcluded: true,
    exclusionReason: 'Private citizen records and uploaded documents are permanently excluded.',
  },
];

function ensureLocalStateInitialized(): SocialAutomationLocalState {
  const db = getDb();
  const raw = (db.socialAutomation || {}) as Partial<SocialAutomationLocalState>;
  const now = new Date().toISOString();

  const normalized: SocialAutomationLocalState = {
    accounts: Array.isArray(raw.accounts) ? raw.accounts : [],
    settings: {
      ...createDefaultSocialSettings(),
      ...(raw.settings || {}),
      id: 'default',
      duplicatePrevention: true,
    },
    categorySettings:
      raw.categorySettings && typeof raw.categorySettings === 'object' ? raw.categorySettings : {},
    templates: Array.isArray(raw.templates) ? raw.templates : [],
    queue: Array.isArray(raw.queue) ? raw.queue : [],
    publications: Array.isArray(raw.publications) ? raw.publications : [],
    attempts: Array.isArray(raw.attempts) ? raw.attempts : [],
    analytics: raw.analytics && typeof raw.analytics === 'object' ? raw.analytics : {},
    auditLogs: Array.isArray(raw.auditLogs) ? raw.auditLogs : [],
  };

  let mutated = !db.socialAutomation || Object.keys(db.socialAutomation).length === 0;

  // Dynamic category discovery from SARKARI_CATEGORIES + custom posts + reserved exclusions
  const discovered: CategoryRuleMeta[] = [];
  const seen = new Set<string>();

  for (const [catId, meta] of Object.entries(SARKARI_CATEGORIES)) {
    const cleanId = catId.trim().toLowerCase();
    if (!cleanId || seen.has(cleanId)) continue;
    seen.add(cleanId);
    const known = KNOWN_CATEGORY_DEFAULTS[cleanId];
    discovered.push({
      categoryId: cleanId,
      label: known?.label || meta.label || cleanId,
      defaultEnabled: known ? known.defaultEnabled : false,
    });
  }

  for (const extraId of ['csc_services', 'general_pages']) {
    if (!seen.has(extraId)) {
      seen.add(extraId);
      const known = KNOWN_CATEGORY_DEFAULTS[extraId];
      discovered.push({
        categoryId: extraId,
        label: known?.label || extraId,
        defaultEnabled: false,
      });
    }
  }

  for (const excluded of PERMANENTLY_EXCLUDED_CATEGORIES) {
    if (!seen.has(excluded.categoryId)) {
      seen.add(excluded.categoryId);
      discovered.push(excluded);
    }
  }

  try {
    const customPosts = getCustomSarkariPosts();
    for (const p of customPosts) {
      const cid = String(p?.category || '').trim().toLowerCase();
      if (cid && !seen.has(cid)) {
        seen.add(cid);
        const isSysExcluded = /^(admin|payment|customer|private|receipt|track)/i.test(cid);
        discovered.push({
          categoryId: cid,
          label: cid.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          defaultEnabled: false, // Newly created unknown categories disabled by default
          permanentlyExcluded: isSysExcluded,
          exclusionReason: isSysExcluded
            ? 'Restricted category permanently excluded from social sharing.'
            : undefined,
        });
      }
    }
  } catch {}

  for (const cat of discovered) {
    const existing = normalized.categorySettings[cat.categoryId];
    if (!existing) {
      normalized.categorySettings[cat.categoryId] = {
        categoryId: cat.categoryId,
        categoryLabel: cat.label,
        enabled: cat.permanentlyExcluded ? false : cat.defaultEnabled,
        permanentlyExcluded: Boolean(cat.permanentlyExcluded),
        exclusionReason: cat.exclusionReason,
        customScheduleEnabled: false,
        preferredSlotsIst: [],
        isSystemDiscovered: true,
        createdAt: now,
        updatedAt: now,
      };
      mutated = true;
    } else if (cat.permanentlyExcluded && (!existing.permanentlyExcluded || existing.enabled)) {
      normalized.categorySettings[cat.categoryId] = {
        ...existing,
        permanentlyExcluded: true,
        enabled: false,
        exclusionReason: cat.exclusionReason || existing.exclusionReason,
        updatedAt: now,
      };
      mutated = true;
    }
  }

  if (mutated) {
    db.socialAutomation = normalized;
    saveDb(db);
  }
  return normalized;
}

function commitLocalState(state: SocialAutomationLocalState) {
  const db = getDb();
  // Enforce retention caps to avoid bloating db.json
  const retentionMs = Math.max(7, state.settings.logRetentionDays || 90) * 86_400_000;
  const cutoff = Date.now() - retentionMs;

  if (state.attempts.length > MAX_ATTEMPTS_STORED) {
    state.attempts = state.attempts
      .filter((a) => Date.parse(a.attemptedAt) >= cutoff)
      .slice(-MAX_ATTEMPTS_STORED);
  }
  if (state.auditLogs.length > MAX_AUDIT_LOGS_STORED) {
    state.auditLogs = state.auditLogs
      .filter((l) => Date.parse(l.createdAt) >= cutoff)
      .slice(-MAX_AUDIT_LOGS_STORED);
  }

  db.socialAutomation = state;
  saveDb(db);
}

export function toPublicSocialAccountDto(acct: SocialAccountRecord): PublicSocialAccountDto {
  return {
    id: acct.id,
    platform: acct.platform,
    externalAccountId: acct.externalAccountId,
    accountName: acct.accountName,
    accountUsername: acct.accountUsername,
    accountUrl: acct.accountUrl,
    pictureUrl: acct.pictureUrl,
    categoryLabel: acct.categoryLabel,
    grantedScopes: acct.grantedScopes || [],
    pageTasks: acct.pageTasks || [],
    supportsPublishing: Boolean(acct.supportsPublishing),
    status: acct.status,
    pauseReason: acct.pauseReason,
    tokenFingerprint: acct.tokenPayload?.fingerprint || 'none',
    tokenExpiresAt: acct.tokenExpiresAt || null,
    tokenLastVerifiedAt: acct.tokenLastVerifiedAt || null,
    lastConnectionCheckAt: acct.lastConnectionCheckAt || null,
    lastSuccessfulPublishAt: acct.lastSuccessfulPublishAt || null,
    connectedBy: acct.connectedBy,
    connectedAt: acct.connectedAt,
    updatedAt: acct.updatedAt,
    insightsPermitted: (acct.grantedScopes || []).includes('read_insights'),
  };
}

// ---------------- ACCOUNT OPERATIONS ----------------

export async function listSocialAccounts(includeDisconnected = false): Promise<SocialAccountRecord[]> {
  const state = ensureLocalStateInitialized();
  return state.accounts.filter((a) => !a.deletedAt && (includeDisconnected || a.status !== 'disconnected'));
}

export async function listPublicSocialAccounts(includeDisconnected = false): Promise<PublicSocialAccountDto[]> {
  const list = await listSocialAccounts(includeDisconnected);
  return list.map(toPublicSocialAccountDto);
}

export async function getSocialAccountById(id: string): Promise<SocialAccountRecord | null> {
  const state = ensureLocalStateInitialized();
  return state.accounts.find((a) => a.id === id && !a.deletedAt) || null;
}

export async function upsertSocialAccount(record: SocialAccountRecord): Promise<SocialAccountRecord> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const idx = state.accounts.findIndex(
      (a) =>
        a.id === record.id ||
        (a.platform === record.platform && a.externalAccountId === record.externalAccountId && !a.deletedAt)
    );
    if (idx >= 0) {
      state.accounts[idx] = record;
    } else {
      state.accounts.unshift(record);
    }
    commitLocalState(state);

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        const { error } = await sb.from('social_accounts').upsert({
          id: record.id,
          platform: record.platform,
          external_account_id: record.externalAccountId,
          account_name: record.accountName,
          account_username: record.accountUsername || null,
          account_url: record.accountUrl || null,
          picture_url: record.pictureUrl || null,
          category_label: record.categoryLabel || null,
          granted_scopes: record.grantedScopes,
          page_tasks: record.pageTasks,
          supports_publishing: record.supportsPublishing,
          status: record.status,
          pause_reason: record.pauseReason || null,
          encrypted_token: record.tokenPayload.ciphertext,
          token_iv: record.tokenPayload.iv,
          token_auth_tag: record.tokenPayload.authTag,
          token_key_version: record.tokenPayload.keyVersion,
          token_fingerprint: record.tokenPayload.fingerprint,
          token_expires_at: record.tokenExpiresAt || null,
          token_last_verified_at: record.tokenLastVerifiedAt || null,
          last_connection_check_at: record.lastConnectionCheckAt || null,
          last_successful_publish_at: record.lastSuccessfulPublishAt || null,
          connected_by: record.connectedBy || null,
          connected_at: record.connectedAt,
          updated_at: record.updatedAt,
          deleted_at: record.deletedAt || null,
        });
        if (error) handleSupabaseError('upsertSocialAccount', error);
        else supabaseSchemaReadyState = 'ready';
      } catch (err) {
        handleSupabaseError('upsertSocialAccount', err);
      }
    }
    return record;
  });
}

// ---------------- SETTINGS & CATEGORIES ----------------

export async function getSocialSettings(): Promise<SocialSettingsRecord> {
  const state = ensureLocalStateInitialized();
  return { ...state.settings, duplicatePrevention: true };
}

export async function updateSocialSettings(
  patch: Partial<SocialSettingsRecord>,
  actor: string
): Promise<SocialSettingsRecord> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const now = new Date().toISOString();
    const next: SocialSettingsRecord = {
      ...state.settings,
      ...patch,
      id: 'default',
      duplicatePrevention: true, // Always enforced
      minIntervalMinutes: Math.max(1, Math.min(240, Number(patch.minIntervalMinutes ?? state.settings.minIntervalMinutes) || 15)),
      maxAutomatedPostsPerDay: Math.max(
        1,
        Math.min(100, Number(patch.maxAutomatedPostsPerDay ?? state.settings.maxAutomatedPostsPerDay) || 10)
      ),
      logRetentionDays: Math.max(7, Math.min(365, Number(patch.logRetentionDays ?? state.settings.logRetentionDays) || 90)),
      updatedBy: actor,
      updatedAt: now,
    };
    state.settings = next;
    commitLocalState(state);

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        const { error } = await sb.from('social_settings').upsert({
          id: 'default',
          master_automation_enabled: next.masterAutomationEnabled,
          facebook_auto_publish_enabled: next.facebookAutoPublishEnabled,
          manual_posts_auto_share: next.manualPostsAutoShare,
          auto_posts_auto_share: next.autoPostsAutoShare,
          ai_caption_generation: next.aiCaptionGeneration,
          automatic_hashtags: next.automaticHashtags,
          include_featured_image: next.includeFeaturedImage,
          include_website_link: next.includeWebsiteLink,
          automatic_retry: next.automaticRetry,
          require_admin_approval: next.requireAdminApproval,
          scheduled_publishing: next.scheduledPublishing,
          breaking_news_priority: next.breakingNewsPriority,
          duplicate_prevention: true,
          default_language: next.defaultLanguage,
          default_style: next.defaultStyle,
          default_publish_format: next.defaultPublishFormat,
          utm_tracking_enabled: next.utmTrackingEnabled,
          utm_campaign: next.utmCampaign,
          publishing_window_start_ist: next.publishingWindowStartIst,
          publishing_window_end_ist: next.publishingWindowEndIst,
          min_interval_minutes: next.minIntervalMinutes,
          max_automated_posts_per_day: next.maxAutomatedPostsPerDay,
          log_retention_days: next.logRetentionDays,
          dry_run_mode: next.dryRunMode,
          updated_by: actor,
          updated_at: now,
        });
        if (error) handleSupabaseError('updateSocialSettings', error);
        else supabaseSchemaReadyState = 'ready';
      } catch (err) {
        handleSupabaseError('updateSocialSettings', err);
      }
    }
    return next;
  });
}

export async function listSocialCategorySettings(): Promise<SocialCategorySettingRecord[]> {
  const state = ensureLocalStateInitialized();
  return Object.values(state.categorySettings).sort((a, b) => {
    if (a.permanentlyExcluded !== b.permanentlyExcluded) return a.permanentlyExcluded ? 1 : -1;
    return a.categoryLabel.localeCompare(b.categoryLabel);
  });
}

export async function getSocialCategorySetting(categoryId: string): Promise<SocialCategorySettingRecord | null> {
  const state = ensureLocalStateInitialized();
  const clean = String(categoryId || '').trim().toLowerCase();
  return state.categorySettings[clean] || null;
}

export async function updateSocialCategorySetting(
  categoryId: string,
  patch: Partial<SocialCategorySettingRecord>
): Promise<SocialCategorySettingRecord> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const cleanId = String(categoryId || '').trim().toLowerCase();
    const current = state.categorySettings[cleanId];
    if (!current) {
      throw new Error(`Category "${categoryId}" does not exist.`);
    }
    if (current.permanentlyExcluded && patch.enabled === true) {
      throw new Error(`Category "${current.categoryLabel}" is permanently excluded for security and privacy.`);
    }
    const now = new Date().toISOString();
    const updated: SocialCategorySettingRecord = {
      ...current,
      ...patch,
      categoryId: cleanId,
      permanentlyExcluded: current.permanentlyExcluded,
      enabled: current.permanentlyExcluded ? false : Boolean(patch.enabled ?? current.enabled),
      updatedAt: now,
    };
    state.categorySettings[cleanId] = updated;
    commitLocalState(state);

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        const { error } = await sb.from('social_category_settings').upsert({
          category_id: updated.categoryId,
          category_label: updated.categoryLabel,
          enabled: updated.enabled,
          permanently_excluded: updated.permanentlyExcluded,
          exclusion_reason: updated.exclusionReason || null,
          custom_schedule_enabled: updated.customScheduleEnabled,
          preferred_slots_ist: updated.preferredSlotsIst,
          default_language: updated.defaultLanguage || null,
          default_style: updated.defaultStyle || null,
          is_system_discovered: updated.isSystemDiscovered,
          updated_at: now,
        });
        if (error) handleSupabaseError('updateSocialCategorySetting', error);
      } catch (err) {
        handleSupabaseError('updateSocialCategorySetting', err);
      }
    }
    return updated;
  });
}

// ---------------- CAPTION TEMPLATES ----------------

export async function listSocialTemplates(): Promise<SocialPostTemplateRecord[]> {
  const state = ensureLocalStateInitialized();
  return state.templates;
}

export async function upsertSocialTemplate(
  tpl: Omit<SocialPostTemplateRecord, 'createdAt' | 'updatedAt'> & { createdAt?: string; updatedAt?: string }
): Promise<SocialPostTemplateRecord> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const now = new Date().toISOString();
    const idx = state.templates.findIndex(
      (t) => t.id === tpl.id || (t.categoryId === tpl.categoryId && t.language === tpl.language)
    );
    const full: SocialPostTemplateRecord = {
      ...tpl,
      createdAt: tpl.createdAt || (idx >= 0 ? state.templates[idx].createdAt : now),
      updatedAt: now,
    };
    if (idx >= 0) state.templates[idx] = full;
    else state.templates.unshift(full);
    commitLocalState(state);

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        await sb.from('social_post_templates').upsert({
          id: full.id,
          category_id: full.categoryId,
          language: full.language,
          style: full.style,
          headline_prefix: full.headlinePrefix,
          template_body: full.templateBody,
          cta_text: full.ctaText,
          default_hashtags: full.defaultHashtags,
          is_active: full.isActive,
          updated_by: full.updatedBy || null,
          updated_at: now,
        });
      } catch (err) {
        handleSupabaseError('upsertSocialTemplate', err);
      }
    }
    return full;
  });
}

// ---------------- QUEUE, DUPLICATE PREVENTION & WORKER LOCKING ----------------

export async function listSocialQueueJobs(): Promise<SocialPublishQueueJob[]> {
  const state = ensureLocalStateInitialized();
  return [...state.queue].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export async function getSocialQueueJobById(idOrJobId: string): Promise<SocialPublishQueueJob | null> {
  const state = ensureLocalStateInitialized();
  return (
    state.queue.find((q) => q.id === idOrJobId || q.jobId === idOrJobId) || null
  );
}

export async function hasAutoDuplicateForArticle(
  articleId: string,
  accountId: string,
  platform: SocialPlatformId
): Promise<{ duplicate: boolean; reason?: string; existingId?: string }> {
  const state = ensureLocalStateInitialized();
  const existingPub = state.publications.find(
    (p) =>
      !p.deletedAt &&
      !p.isTestPost &&
      p.publishMode === 'auto' &&
      p.websiteArticleId === articleId &&
      p.connectedAccountId === accountId &&
      p.platform === platform
  );
  if (existingPub) {
    return {
      duplicate: true,
      reason: `Already published automatically to ${existingPub.accountName} (Post ID: ${existingPub.externalPostId || existingPub.id}).`,
      existingId: existingPub.id,
    };
  }
  const activeJob = state.queue.find(
    (q) =>
      q.publishMode === 'auto' &&
      q.websiteArticleId === articleId &&
      q.connectedAccountId === accountId &&
      q.platform === platform &&
      q.status !== 'cancelled' &&
      q.status !== 'rejected'
  );
  if (activeJob) {
    return {
      duplicate: true,
      reason: `Already queued in status "${activeJob.status}" for this account (Job ${activeJob.jobId}).`,
      existingId: activeJob.id,
    };
  }
  return { duplicate: false };
}

export async function enqueueSocialJobAtomic(
  job: SocialPublishQueueJob
): Promise<{ enqueued: boolean; job?: SocialPublishQueueJob; reason?: string }> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    if (job.publishMode === 'auto') {
      const dup = await hasAutoDuplicateForArticle(
        job.websiteArticleId,
        job.connectedAccountId,
        job.platform
      );
      if (dup.duplicate) {
        return { enqueued: false, reason: dup.reason };
      }
    }

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        const { error } = await sb.from('social_publish_queue').insert({
          id: job.id,
          job_id: job.jobId,
          website_article_id: job.websiteArticleId,
          article_title: job.articleTitle,
          article_category: job.articleCategory,
          article_published_at: job.articlePublishedAt || null,
          connected_account_id: job.connectedAccountId,
          platform: job.platform,
          publish_mode: job.publishMode,
          trigger_source: job.triggerSource,
          canonical_url: job.canonicalUrl,
          share_url: job.shareUrl,
          featured_image_url: job.featuredImageUrl || null,
          post_format: job.postFormat,
          caption_text: job.captionText,
          caption_language: job.captionLanguage,
          caption_style: job.captionStyle,
          ai_generated: job.aiGenerated,
          ai_fact_conflict: job.aiFactConflict,
          ai_conflict_reason: job.aiConflictReason || null,
          content_fingerprint: job.contentFingerprint,
          is_urgent: job.isUrgent,
          status: job.status,
          scheduled_for: job.scheduledFor,
          retry_count: job.retryCount,
          max_retries: job.maxRetries,
          created_by: job.createdBy || null,
          created_at: job.createdAt,
          updated_at: job.updatedAt,
        });
        if (error) {
          if (error.code === '23505') {
            return { enqueued: false, reason: 'Unique database constraint prevented duplicate automatic enqueue.' };
          }
          handleSupabaseError('enqueueSocialJobAtomic', error);
        } else {
          supabaseSchemaReadyState = 'ready';
        }
      } catch (err) {
        handleSupabaseError('enqueueSocialJobAtomic', err);
      }
    }

    state.queue.unshift(job);
    commitLocalState(state);
    return { enqueued: true, job };
  });
}

export async function updateSocialQueueJob(
  id: string,
  patch: Partial<SocialPublishQueueJob>
): Promise<SocialPublishQueueJob | null> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const idx = state.queue.findIndex((q) => q.id === id || q.jobId === id);
    if (idx < 0) return null;
    const updated: SocialPublishQueueJob = {
      ...state.queue[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    state.queue[idx] = updated;
    commitLocalState(state);

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        await sb
          .from('social_publish_queue')
          .update({
            caption_text: updated.captionText,
            post_format: updated.postFormat,
            featured_image_url: updated.featuredImageUrl || null,
            share_url: updated.shareUrl,
            status: updated.status,
            scheduled_for: updated.scheduledFor,
            locked_by: updated.lockedBy ?? null,
            locked_at: updated.lockedAt ?? null,
            retry_count: updated.retryCount,
            next_retry_at: updated.nextRetryAt ?? null,
            last_error_code: updated.lastErrorCode ?? null,
            last_error_message: updated.lastErrorMessage ? redactSensitiveText(updated.lastErrorMessage) : null,
            last_error_classification: updated.lastErrorClassification ?? null,
            recommended_fix: updated.recommendedFix ?? null,
            approved_by: updated.approvedBy ?? null,
            approved_at: updated.approvedAt ?? null,
            updated_at: updated.updatedAt,
          })
          .eq('id', updated.id);
      } catch (err) {
        handleSupabaseError('updateSocialQueueJob', err);
      }
    }
    return updated;
  });
}

/**
 * Atomically claims due queue jobs (`scheduled`, `retry_scheduled`, `reconciliation_required`)
 * with lock ownership `workerId`, reclaiming stale locks older than 10 minutes.
 */
export async function claimNextDueQueueJobs(
  workerId: string,
  options: { limit?: number; includeReconciliation?: boolean; bypassPausedAutomationCheck?: boolean } = {}
): Promise<SocialPublishQueueJob[]> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const limit = Math.max(1, Math.min(10, options.limit ?? 3));

    // Reclaim stale locks (> 10 minutes) first
    for (let i = 0; i < state.queue.length; i++) {
      const q = state.queue[i];
      if (q.status === 'processing' && q.lockedAt) {
        const lockAge = nowMs - Date.parse(q.lockedAt);
        if (lockAge > STALE_LOCK_MS) {
          state.queue[i] = {
            ...q,
            status: 'reconciliation_required',
            lockedBy: null,
            lockedAt: null,
            lastErrorCode: 'WORKER_STALE_LOCK',
            lastErrorMessage: 'Previous worker lock expired mid-flight; reconciliation required before retry.',
            lastErrorClassification: 'ambiguous_timeout',
            recommendedFix: 'Verify on Facebook Page whether the post appeared, then reconcile or cancel.',
            updatedAt: nowIso,
          };
        }
      }
    }

    const dueStatuses = new Set(['scheduled', 'retry_scheduled']);
    if (options.includeReconciliation) dueStatuses.add('reconciliation_required');

    const candidates = state.queue
      .filter((q) => {
        if (!dueStatuses.has(q.status)) return false;
        if (q.lockedBy) return false;
        const targetTime = q.status === 'retry_scheduled' && q.nextRetryAt ? Date.parse(q.nextRetryAt) : Date.parse(q.scheduledFor);
        return targetTime <= nowMs;
      })
      .sort((a, b) => {
        if (a.isUrgent !== b.isUrgent) return a.isUrgent ? -1 : 1;
        return Date.parse(a.scheduledFor) - Date.parse(b.scheduledFor);
      })
      .slice(0, limit);

    const claimed: SocialPublishQueueJob[] = [];
    const sb = getSocialSupabaseServiceClient();

    for (const cand of candidates) {
      if (sb) {
        try {
          const { data, error } = await sb
            .from('social_publish_queue')
            .update({ locked_by: workerId, locked_at: nowIso, status: cand.status === 'reconciliation_required' ? 'reconciliation_required' : 'processing', updated_at: nowIso })
            .eq('id', cand.id)
            .is('locked_by', null)
            .select('id');
          if (!error && Array.isArray(data) && data.length === 0) {
            continue; // Already claimed by another worker process
          }
        } catch (err) {
          handleSupabaseError('claimNextDueQueueJobs', err);
        }
      }
      const idx = state.queue.findIndex((q) => q.id === cand.id);
      if (idx >= 0) {
        const updated: SocialPublishQueueJob = {
          ...state.queue[idx],
          status: cand.status === 'reconciliation_required' ? 'reconciliation_required' : 'processing',
          lockedBy: workerId,
          lockedAt: nowIso,
          updatedAt: nowIso,
        };
        state.queue[idx] = updated;
        claimed.push(updated);
      }
    }

    commitLocalState(state);
    return claimed;
  });
}

// ---------------- PUBLICATIONS, ATTEMPTS, ANALYTICS & AUDIT ----------------

export async function recordPublicationAndCompleteJob(
  pub: SocialPublicationRecord,
  queueItemId?: string
): Promise<{ saved: boolean; publication?: SocialPublicationRecord; reason?: string }> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const nowIso = new Date().toISOString();

    if (pub.publishMode === 'auto' && !pub.isTestPost) {
      const existing = state.publications.find(
        (p) =>
          !p.deletedAt &&
          !p.isTestPost &&
          p.publishMode === 'auto' &&
          p.websiteArticleId === pub.websiteArticleId &&
          p.connectedAccountId === pub.connectedAccountId &&
          p.platform === pub.platform
      );
      if (existing) {
        return { saved: false, reason: 'Duplicate automatic publication blocked at storage layer.' };
      }
    }

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        const { error } = await sb.from('social_publications').insert({
          id: pub.id,
          queue_item_id: queueItemId || pub.queueItemId || null,
          job_id: pub.jobId,
          website_article_id: pub.websiteArticleId,
          article_title: pub.articleTitle,
          article_category: pub.articleCategory,
          canonical_url: pub.canonicalUrl,
          share_url: pub.shareUrl,
          featured_image_url: pub.featuredImageUrl || null,
          connected_account_id: pub.connectedAccountId,
          account_name: pub.accountName,
          platform: pub.platform,
          publish_mode: pub.publishMode,
          post_format: pub.postFormat,
          caption_snapshot: pub.captionSnapshot,
          content_fingerprint: pub.contentFingerprint,
          external_post_id: pub.externalPostId || null,
          external_permalink: pub.externalPermalink || null,
          reconciled_from_timeout: pub.reconciledFromTimeout,
          is_test_post: pub.isTestPost,
          published_by: pub.publishedBy || null,
          published_at: pub.publishedAt,
          created_at: pub.createdAt,
        });
        if (error) {
          if (error.code === '23505') {
            return { saved: false, reason: 'Unique database constraint blocked duplicate publication.' };
          }
          handleSupabaseError('recordPublicationAndCompleteJob', error);
        } else {
          supabaseSchemaReadyState = 'ready';
        }
      } catch (err) {
        handleSupabaseError('recordPublicationAndCompleteJob', err);
      }
    }

    state.publications.unshift(pub);

    if (queueItemId) {
      const qIdx = state.queue.findIndex((q) => q.id === queueItemId || q.jobId === queueItemId);
      if (qIdx >= 0) {
        state.queue[qIdx] = {
          ...state.queue[qIdx],
          status: 'published',
          lockedBy: null,
          lockedAt: null,
          lastErrorCode: undefined,
          lastErrorMessage: undefined,
          lastErrorClassification: 'success',
          updatedAt: nowIso,
        };
      }
    }

    const acctIdx = state.accounts.findIndex((a) => a.id === pub.connectedAccountId);
    if (acctIdx >= 0) {
      state.accounts[acctIdx] = {
        ...state.accounts[acctIdx],
        lastSuccessfulPublishAt: pub.publishedAt,
        updatedAt: nowIso,
      };
    }

    commitLocalState(state);
    return { saved: true, publication: pub };
  });
}

export async function recordPublishAttempt(attempt: SocialPublishAttemptRecord): Promise<void> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const cleanAttempt: SocialPublishAttemptRecord = {
      ...attempt,
      errorMessage: attempt.errorMessage ? redactSensitiveText(attempt.errorMessage) : undefined,
    };
    state.attempts.unshift(cleanAttempt);
    commitLocalState(state);

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        await sb.from('social_publish_attempts').insert({
          id: cleanAttempt.id,
          queue_item_id: cleanAttempt.queueItemId,
          attempt_number: cleanAttempt.attemptNumber,
          worker_id: cleanAttempt.workerId,
          http_status: cleanAttempt.httpStatus ?? null,
          platform_error_code: cleanAttempt.platformErrorCode || null,
          platform_error_subcode: cleanAttempt.platformErrorSubcode || null,
          error_classification: cleanAttempt.errorClassification,
          retry_after_seconds: cleanAttempt.retryAfterSeconds ?? null,
          outcome: cleanAttempt.outcome,
          error_message: cleanAttempt.errorMessage || null,
          attempted_at: cleanAttempt.attemptedAt,
        });
      } catch (err) {
        handleSupabaseError('recordPublishAttempt', err);
      }
    }
  });
}

export async function listSocialPublications(): Promise<SocialPublicationRecord[]> {
  const state = ensureLocalStateInitialized();
  return [...state.publications]
    .filter((p) => !p.deletedAt)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
}

export async function getSocialAnalyticsMap(): Promise<Record<string, SocialAnalyticsRecord>> {
  const state = ensureLocalStateInitialized();
  return state.analytics;
}

export async function upsertSocialAnalytics(record: SocialAnalyticsRecord): Promise<void> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    state.analytics[record.publicationId] = record;
    commitLocalState(state);

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        await sb.from('social_analytics').upsert({
          publication_id: record.publicationId,
          external_post_id: record.externalPostId || null,
          insights_available: record.insightsAvailable,
          unavailable_reason: record.unavailableReason || null,
          reach: record.reach,
          impressions: record.impressions,
          engagement: record.engagement,
          reactions: record.reactions,
          comments: record.comments,
          shares: record.shares,
          link_clicks: record.linkClicks,
          last_synced_at: record.lastSyncedAt,
        });
      } catch (err) {
        handleSupabaseError('upsertSocialAnalytics', err);
      }
    }
  });
}

export async function recordSocialAuditLog(entry: {
  action: string;
  actor: string;
  platform?: SocialPlatformId;
  targetId?: string;
  details?: Record<string, any>;
}): Promise<void> {
  return withStoreLock(async () => {
    const state = ensureLocalStateInitialized();
    const record: SocialAuditLogRecord = {
      id: `saudit_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      action: entry.action,
      actor: entry.actor || 'System',
      platform: entry.platform || 'facebook',
      targetId: entry.targetId,
      details: JSON.parse(redactSensitiveText(JSON.stringify(entry.details || {}))),
      createdAt: new Date().toISOString(),
    };
    state.auditLogs.unshift(record);
    commitLocalState(state);

    const sb = getSocialSupabaseServiceClient();
    if (sb) {
      try {
        await sb.from('social_audit_logs').insert({
          id: record.id,
          action: record.action,
          actor: record.actor,
          platform: record.platform,
          target_id: record.targetId || null,
          details: record.details,
          created_at: record.createdAt,
        });
      } catch (err) {
        handleSupabaseError('recordSocialAuditLog', err);
      }
    }
  });
}

export async function listSocialAuditLogs(limit = 100): Promise<SocialAuditLogRecord[]> {
  const state = ensureLocalStateInitialized();
  return state.auditLogs.slice(0, limit);
}

export async function listSocialPublishAttempts(queueItemId?: string): Promise<SocialPublishAttemptRecord[]> {
  const state = ensureLocalStateInitialized();
  if (queueItemId) {
    return state.attempts.filter((a) => a.queueItemId === queueItemId);
  }
  return state.attempts.slice(0, 200);
}

export function getAutomatedPostsCountTodayIst(accountId?: string): number {
  const state = ensureLocalStateInitialized();
  const istOffsetMs = 19_800_000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  const y = nowIst.getUTCFullYear();
  const m = nowIst.getUTCMonth();
  const d = nowIst.getUTCDate();

  return state.publications.filter((p) => {
    if (p.deletedAt || p.isTestPost || p.publishMode !== 'auto') return false;
    if (accountId && p.connectedAccountId !== accountId) return false;
    const pubIst = new Date(Date.parse(p.publishedAt) + istOffsetMs);
    return (
      pubIst.getUTCFullYear() === y &&
      pubIst.getUTCMonth() === m &&
      pubIst.getUTCDate() === d
    );
  }).length;
}

export function getLastAutoPublishTimestampMs(accountId?: string): number {
  const state = ensureLocalStateInitialized();
  let maxMs = 0;
  for (const p of state.publications) {
    if (p.deletedAt || p.isTestPost) continue;
    if (accountId && p.connectedAccountId !== accountId) continue;
    const ms = Date.parse(p.publishedAt) || 0;
    if (ms > maxMs) maxMs = ms;
  }
  return maxMs;
}
