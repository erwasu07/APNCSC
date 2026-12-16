export type SocialPlatformId =
  | 'facebook'
  | 'instagram'
  | 'telegram'
  | 'whatsapp_business'
  | 'x_twitter'
  | 'linkedin';

export type SocialAccountStatus = 'active' | 'paused' | 'reauth_required' | 'disconnected';

export type SocialPublishFormat = 'link' | 'image';

export type SocialCaptionLanguage = 'en' | 'hi' | 'ur' | 'hinglish';

export type SocialCaptionStyle =
  | 'professional'
  | 'informative'
  | 'short_direct'
  | 'important_update'
  | 'recruitment_announcement'
  | 'scholarship_announcement'
  | 'examination_update';

export type SocialQueueStatus =
  | 'pending_approval'
  | 'scheduled'
  | 'paused'
  | 'processing'
  | 'retry_scheduled'
  | 'reconciliation_required'
  | 'published'
  | 'failed'
  | 'cancelled'
  | 'rejected';

export type SocialPublishMode = 'auto' | 'manual';

export type SocialTriggerSource =
  | 'auto_sync'
  | 'manual_publish'
  | 'draft_approved'
  | 'composer'
  | 'test_post';

export type SocialErrorClassification =
  | 'success'
  | 'transient'
  | 'permanent_auth'
  | 'policy_content'
  | 'ambiguous_timeout'
  | 'validation';

export interface EncryptedTokenPayload {
  ciphertext: string;
  iv: string;
  authTag: string;
  keyVersion: string;
  fingerprint: string;
}

export interface SocialAccountRecord {
  id: string;
  platform: SocialPlatformId;
  externalAccountId: string;
  accountName: string;
  accountUsername?: string;
  accountUrl?: string;
  pictureUrl?: string;
  categoryLabel?: string;
  grantedScopes: string[];
  pageTasks: string[];
  supportsPublishing: boolean;
  status: SocialAccountStatus;
  pauseReason?: string;
  tokenPayload: EncryptedTokenPayload;
  tokenExpiresAt?: string | null;
  tokenLastVerifiedAt?: string | null;
  lastConnectionCheckAt?: string | null;
  lastSuccessfulPublishAt?: string | null;
  connectedBy?: string;
  connectedAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

/** Public-safe DTO for admin UI — NEVER contains tokenPayload / decrypted tokens */
export interface PublicSocialAccountDto {
  id: string;
  platform: SocialPlatformId;
  externalAccountId: string;
  accountName: string;
  accountUsername?: string;
  accountUrl?: string;
  pictureUrl?: string;
  categoryLabel?: string;
  grantedScopes: string[];
  pageTasks: string[];
  supportsPublishing: boolean;
  status: SocialAccountStatus;
  pauseReason?: string;
  tokenFingerprint: string;
  tokenExpiresAt?: string | null;
  tokenLastVerifiedAt?: string | null;
  lastConnectionCheckAt?: string | null;
  lastSuccessfulPublishAt?: string | null;
  connectedBy?: string;
  connectedAt: string;
  updatedAt: string;
  insightsPermitted: boolean;
}

export interface SocialSettingsRecord {
  id: 'default';
  masterAutomationEnabled: boolean;
  facebookAutoPublishEnabled: boolean;
  manualPostsAutoShare: boolean;
  autoPostsAutoShare: boolean;
  aiCaptionGeneration: boolean;
  automaticHashtags: boolean;
  includeFeaturedImage: boolean;
  includeWebsiteLink: boolean;
  automaticRetry: boolean;
  requireAdminApproval: boolean;
  scheduledPublishing: boolean;
  breakingNewsPriority: boolean;
  duplicatePrevention: true; // Always true by system invariant
  defaultLanguage: SocialCaptionLanguage;
  defaultStyle: SocialCaptionStyle;
  defaultPublishFormat: SocialPublishFormat;
  utmTrackingEnabled: boolean;
  utmCampaign: string;
  publishingWindowStartIst: string; // HH:MM (e.g. "08:00")
  publishingWindowEndIst: string;   // HH:MM (e.g. "22:00")
  minIntervalMinutes: number;       // Default 15
  maxAutomatedPostsPerDay: number;  // Default 10
  logRetentionDays: number;         // Default 90
  dryRunMode: boolean;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocialCategorySettingRecord {
  categoryId: string;
  categoryLabel: string;
  enabled: boolean;
  permanentlyExcluded: boolean;
  exclusionReason?: string;
  customScheduleEnabled: boolean;
  preferredSlotsIst: string[];
  defaultLanguage?: SocialCaptionLanguage;
  defaultStyle?: SocialCaptionStyle;
  isSystemDiscovered: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SocialPostTemplateRecord {
  id: string;
  categoryId: string;
  language: SocialCaptionLanguage;
  style: SocialCaptionStyle;
  headlinePrefix: string;
  templateBody: string;
  ctaText: string;
  defaultHashtags: string[];
  isActive: boolean;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocialPublishQueueJob {
  id: string;
  jobId: string;
  websiteArticleId: string;
  articleTitle: string;
  articleCategory: string;
  articlePublishedAt?: string;
  connectedAccountId: string;
  platform: SocialPlatformId;
  publishMode: SocialPublishMode;
  triggerSource: SocialTriggerSource;
  canonicalUrl: string;
  shareUrl: string;
  featuredImageUrl?: string;
  postFormat: SocialPublishFormat;
  captionText: string;
  captionLanguage: SocialCaptionLanguage;
  captionStyle: SocialCaptionStyle;
  aiGenerated: boolean;
  aiFactConflict: boolean;
  aiConflictReason?: string;
  contentFingerprint: string;
  isUrgent: boolean;
  status: SocialQueueStatus;
  scheduledFor: string; // ISO UTC
  lockedBy?: string | null;
  lockedAt?: string | null;
  retryCount: number;
  maxRetries: number;
  nextRetryAt?: string | null;
  lastErrorCode?: string;
  lastErrorMessage?: string;
  lastErrorClassification?: SocialErrorClassification;
  recommendedFix?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SocialPublicationRecord {
  id: string;
  queueItemId?: string | null;
  jobId: string;
  websiteArticleId: string;
  articleTitle: string;
  articleCategory: string;
  canonicalUrl: string;
  shareUrl: string;
  featuredImageUrl?: string;
  connectedAccountId: string;
  accountName: string;
  platform: SocialPlatformId;
  publishMode: SocialPublishMode;
  postFormat: SocialPublishFormat;
  captionSnapshot: string;
  contentFingerprint: string;
  externalPostId?: string | null;
  externalPermalink?: string | null;
  reconciledFromTimeout: boolean;
  isTestPost: boolean;
  publishedBy?: string;
  publishedAt: string;
  createdAt: string;
  deletedAt?: string | null;
}

export interface SocialPublishAttemptRecord {
  id: string;
  queueItemId: string;
  attemptNumber: number;
  workerId: string;
  httpStatus?: number | null;
  platformErrorCode?: string;
  platformErrorSubcode?: string;
  errorClassification: SocialErrorClassification;
  retryAfterSeconds?: number | null;
  outcome: 'succeeded' | 'failed' | 'reconciliation_required' | 'reconciled_existing';
  errorMessage?: string;
  attemptedAt: string;
}

export interface SocialAnalyticsRecord {
  publicationId: string;
  externalPostId?: string | null;
  insightsAvailable: boolean;
  unavailableReason?: string;
  reach: number | null;
  impressions: number | null;
  engagement: number | null;
  reactions: number | null;
  comments: number | null;
  shares: number | null;
  linkClicks: number | null;
  lastSyncedAt: string;
}

export interface SocialAuditLogRecord {
  id: string;
  action: string;
  actor: string;
  platform?: SocialPlatformId;
  targetId?: string;
  details: Record<string, any>;
  createdAt: string;
}

export interface SocialAutomationLocalState {
  accounts: SocialAccountRecord[];
  settings: SocialSettingsRecord;
  categorySettings: Record<string, SocialCategorySettingRecord>;
  templates: SocialPostTemplateRecord[];
  queue: SocialPublishQueueJob[];
  publications: SocialPublicationRecord[];
  attempts: SocialPublishAttemptRecord[];
  analytics: Record<string, SocialAnalyticsRecord>;
  auditLogs: SocialAuditLogRecord[];
}
