export type SocialSubTabId =
  | 'overview'
  | 'accounts'
  | 'auto_publishing'
  | 'composer'
  | 'scheduled'
  | 'history'
  | 'analytics'
  | 'failed'
  | 'settings';

export type SocialPlatformId =
  | 'facebook'
  | 'instagram'
  | 'telegram'
  | 'whatsapp_business'
  | 'x_twitter'
  | 'linkedin';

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

export interface SocialPlatformMeta {
  id: SocialPlatformId;
  name: string;
  shortName: string;
  status: 'active' | 'coming_soon';
  supportsOAuth: boolean;
  supportsLinkPost: boolean;
  supportsImagePost: boolean;
  supportsAnalytics: boolean;
  description: string;
}

export interface PublicSocialAccount {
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
  status: 'active' | 'paused' | 'reauth_required' | 'disconnected';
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

export interface PendingFacebookPageCandidate {
  id: string;
  name: string;
  categoryLabel?: string;
  link?: string;
  pictureUrl?: string;
  tasks: string[];
  supportsPublishing: boolean;
}

export interface SocialSettingsDto {
  id: string;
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
  duplicatePrevention: boolean;
  defaultLanguage: SocialCaptionLanguage;
  defaultStyle: SocialCaptionStyle;
  defaultPublishFormat: SocialPublishFormat;
  utmTrackingEnabled: boolean;
  utmCampaign: string;
  publishingWindowStartIst: string;
  publishingWindowEndIst: string;
  minIntervalMinutes: number;
  maxAutomatedPostsPerDay: number;
  logRetentionDays: number;
  dryRunMode: boolean;
  updatedAt: string;
  updatedBy?: string;
}

export interface SocialCategorySettingDto {
  categoryId: string;
  categoryLabel: string;
  enabled: boolean;
  permanentlyExcluded: boolean;
  exclusionReason?: string;
  customScheduleEnabled: boolean;
  preferredSlotsIst: string[];
  defaultLanguage?: SocialCaptionLanguage;
  defaultStyle?: SocialCaptionStyle;
  updatedAt: string;
}

export interface SocialTemplateDto {
  id: string;
  categoryId: string;
  language: SocialCaptionLanguage;
  style: SocialCaptionStyle;
  headlinePrefix: string;
  templateBody: string;
  ctaText: string;
  defaultHashtags: string[];
  isActive: boolean;
  updatedAt: string;
}

export interface SocialQueueJobDto {
  id: string;
  jobId: string;
  websiteArticleId: string;
  articleTitle: string;
  articleCategory: string;
  canonicalUrl: string;
  shareUrl: string;
  featuredImageUrl?: string;
  platform: SocialPlatformId;
  connectedAccountId: string;
  accountName?: string;
  publishMode: 'auto' | 'manual';
  triggerSource: string;
  postFormat: SocialPublishFormat;
  captionText: string;
  captionLanguage: SocialCaptionLanguage;
  captionStyle: SocialCaptionStyle;
  aiGenerated: boolean;
  aiFactConflict?: boolean;
  aiConflictReason?: string;
  status:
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
  scheduledFor: string;
  nextRetryAt?: string | null;
  retryCount: number;
  maxRetries: number;
  lastErrorMessage?: string | null;
  lastErrorCode?: string | null;
  lastErrorClassification?: string | null;
  recommendedFix?: string | null;
  createdAt: string;
  updatedAt: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
}

export interface SocialAnalyticsDto {
  publicationId: string;
  reach: number | null;
  impressions: number | null;
  engagement: number | null;
  reactions: number | null;
  comments: number | null;
  shares: number | null;
  linkClicks: number | null;
  insightsAvailable: boolean;
  unavailableReason?: string;
  lastSyncedAt: string;
}

export interface SocialPublicationDto {
  id: string;
  queueItemId?: string | null;
  websiteArticleId: string;
  articleTitle: string;
  articleCategory: string;
  canonicalUrl: string;
  shareUrl: string;
  featuredImageUrl?: string;
  platform: SocialPlatformId;
  connectedAccountId: string;
  accountName: string;
  publishMode: 'auto' | 'manual';
  postFormat: SocialPublishFormat;
  captionSnapshot: string;
  externalPostId?: string | null;
  externalPermalink?: string | null;
  isTestPost?: boolean;
  reconciledFromTimeout?: boolean;
  publishedAt: string;
  analytics?: SocialAnalyticsDto | null;
}

export interface EligibleArticleDto {
  id: string;
  title: string;
  category: string;
  postDate?: string;
  lastDate?: string;
  totalPosts?: string;
  eligibility?: string;
  shortInfo?: string;
  canonicalUrl: string;
  shareUrl: string;
  featuredImageUrl: string;
}

export interface SocialOverviewDto {
  connectedAccounts: number;
  totalAccounts: number;
  publishedToday: number;
  publishedThisWeek: number;
  scheduledPosts: number;
  pendingPosts: number;
  failedPosts: number;
  totalReach: number | null;
  totalEngagement: number | null;
  websiteLinkClicks: number | null;
  lastSuccessfulPublish: string | null;
  masterAutomationEnabled: boolean;
  facebookAutoPublishEnabled: boolean;
  dryRunMode: boolean;
  dailyQuotaUsed: number;
  dailyQuotaLimit: number;
}

export interface SocialReadinessDto {
  metaAppConfigured: boolean;
  metaMissing: string[];
  encryptionKeyConfigured: boolean;
  encryptionKeySource: string;
  persistence: {
    mode: 'supabase_plus_local_backup' | 'local_encrypted_fallback';
    supabaseConfigured: boolean;
    supabaseAvailable: boolean;
    lastSyncError?: string;
  };
  graphVersion: string;
}

export function formatIstDateTime(iso?: string | null): string {
  if (!iso) return 'Unavailable';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return 'Unavailable';
  try {
    return (
      new Date(ms).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }) + ' IST'
    );
  } catch {
    return new Date(ms + 19_800_000).toISOString().replace('T', ' ').slice(0, 16) + ' IST';
  }
}

export async function socialApiRequest<T = any>(
  adminToken: string,
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
    body?: any;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${adminToken}`,
  };
  let payload: string | undefined;
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(options.body);
  }
  const resp = await fetch(`/api/social${path}`, {
    method: options.method || 'GET',
    headers,
    credentials: 'include',
    body: payload,
  });
  const text = await resp.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { success: false, error: text || `HTTP ${resp.status}` };
  }
  if (!resp.ok || json?.success === false) {
    throw new Error(json?.error || `Request failed with HTTP ${resp.status}`);
  }
  return json as T;
}

export const LANGUAGE_LABELS: Record<SocialCaptionLanguage, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  ur: 'Urdu (اردو)',
  hinglish: 'Hinglish',
};

export const STYLE_LABELS: Record<SocialCaptionStyle, string> = {
  professional: 'Professional',
  informative: 'Informative',
  short_direct: 'Short',
  important_update: 'Urgent / Important Update',
  recruitment_announcement: 'Recruitment Announcement',
  scholarship_announcement: 'Scholarship Announcement',
  examination_update: 'Examination Update',
};
