import type { SarkariItem } from '../../data/sarkariMeta';
import { isPublishedSarkariItem } from '../../data/sarkariMeta';
import { classifySarkariNotice, detectProcurementOrVendorNotice } from '../../utils/noticeClassification';
import { computeThumbnailVersionHash } from '../../utils/postThumbnailMeta';
import { getCustomSarkariPosts } from '../../dbServer';
import { SARKARI_DATA } from '../../data/sarkariData';
import { resolvePublicSiteBaseUrl } from './metaFacebook';
import {
  getSocialCategorySetting,
  getSocialSettings,
  hasAutoDuplicateForArticle,
} from './store';
import type {
  SocialAccountRecord,
  SocialPublishMode,
  SocialTriggerSource,
} from './types';

export interface ArticleSocialEligibilityResult {
  eligible: boolean;
  reason?: string;
  canonicalUrl: string;
  shareUrl: string;
  featuredImageUrl: string;
  categoryId: string;
  articlePublishedAtIso: string;
  isUrgent: boolean;
}

export function findLiveArticleById(articleId: string): SarkariItem | null {
  const cleanId = String(articleId || '').trim();
  if (!cleanId) return null;
  const custom = getCustomSarkariPosts();
  const fromCustom = custom.find((p: any) => p && p.id === cleanId);
  if (fromCustom) return fromCustom as SarkariItem;
  const fromStatic = SARKARI_DATA.find((p: any) => p && p.id === cleanId);
  return (fromStatic as SarkariItem) || null;
}

export function listEligiblePublishedArticles(limit = 150): SarkariItem[] {
  const seen = new Set<string>();
  const combined: SarkariItem[] = [];
  for (const item of [...getCustomSarkariPosts(), ...SARKARI_DATA]) {
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    if (!isPublishedSarkariItem(item)) continue;
    if (item.isCancelled) continue;
    if (item.verificationStatus === 'needs_verification') continue;
    if ((item as any).deleted === true || (item as any).deletedAt) continue;
    combined.push(item as SarkariItem);
    if (combined.length >= limit) break;
  }
  return combined;
}

export function buildArticleShareAndCanonicalUrls(
  articleId: string,
  options: { utmEnabled?: boolean; utmCampaign?: string }
): { canonicalUrl: string; shareUrl: string } {
  const baseUrl = resolvePublicSiteBaseUrl();
  const canonicalUrl = `${baseUrl}/post/${encodeURIComponent(articleId)}`;
  if (!options.utmEnabled) {
    return { canonicalUrl, shareUrl: canonicalUrl };
  }
  const u = new URL(canonicalUrl);
  u.searchParams.set('utm_source', 'facebook');
  u.searchParams.set('utm_medium', 'social');
  u.searchParams.set('utm_campaign', (options.utmCampaign || 'auto_publish').trim() || 'auto_publish');
  return { canonicalUrl, shareUrl: u.toString() };
}

export function resolveArticleSocialImageUrl(item: SarkariItem): string {
  const baseUrl = resolvePublicSiteBaseUrl();
  const thumbHash = computeThumbnailVersionHash(item);
  const candidate = item.formArticle?.featuredImageUrl || item.thumbnailUrl;

  if (candidate && typeof candidate === 'string') {
    const trimmed = candidate.trim();
    // Never expose private Supabase storage paths or non-HTTP data URIs to Meta crawlers
    const looksPrivate =
      /supabase\.co\/storage\/v1\/object\/(sign|authenticated)/i.test(trimmed) ||
      /customer-docs|receipts|private/i.test(trimmed) ||
      /^data:/i.test(trimmed);

    if (!looksPrivate) {
      if (/^https:\/\//i.test(trimmed)) {
        return trimmed;
      }
      if (trimmed.startsWith('/')) {
        // Prefer deterministic 1200x630 /api/og-image endpoint unless already an og-image URL
        if (trimmed.startsWith('/api/og-image/')) {
          return `${baseUrl}${trimmed}`;
        }
      }
    }
  }

  return `${baseUrl}/api/og-image/${encodeURIComponent(item.id)}.png?v=${thumbHash}`;
}

export function parseArticlePublishedIso(item: SarkariItem): string {
  const rawPosted = (item as any).publishedAt || item.postedAt || '';
  if (rawPosted && !Number.isNaN(Date.parse(rawPosted))) {
    return new Date(rawPosted).toISOString();
  }
  const dMatch = String(item.postDate || '').match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dMatch) {
    const d = Number(dMatch[1]);
    const m = Number(dMatch[2]) - 1;
    const y = Number(dMatch[3]);
    return new Date(Date.UTC(y, m, d, 4, 30, 0)).toISOString();
  }
  return new Date().toISOString();
}

export async function checkArticleSocialEligibility(params: {
  article: SarkariItem | null;
  account?: SocialAccountRecord | null;
  publishMode: SocialPublishMode;
  triggerSource: SocialTriggerSource;
  allowEditRepost?: boolean;
}): Promise<ArticleSocialEligibilityResult> {
  const { article, account, publishMode, triggerSource } = params;
  const settings = await getSocialSettings();

  if (!article || !article.id || !article.title) {
    return {
      eligible: false,
      reason: 'Article record does not exist or lacks title/ID.',
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: 'unknown',
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  // 1. Must be actively published (never draft, archived, deleted, rejected, or cancelled)
  if (!isPublishedSarkariItem(article) || (article as any).deleted === true || (article as any).deletedAt) {
    return {
      eligible: false,
      reason: `Article status "${article.publicationStatus || 'unpublished'}" is not live/published.`,
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: String(article.category || 'jobs'),
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  if (article.isCancelled) {
    return {
      eligible: false,
      reason: 'Cancelled notices are excluded from automatic social publishing.',
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: String(article.category || 'jobs'),
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  // 2. Must be verified (never unverified automated content or flagged for editorial review in auto mode)
  if (
    article.verificationStatus === 'needs_verification' ||
    article.verification?.verificationStatus === 'needs_verification'
  ) {
    return {
      eligible: false,
      reason: 'Article is marked needs_verification and cannot be published to social media.',
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: String(article.category || 'jobs'),
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  if (publishMode === 'auto' && article.editorialReviewRequired) {
    return {
      eligible: false,
      reason: 'Article requires editorial review before automated social publishing.',
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: String(article.category || 'jobs'),
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  // 3. Reject procurement/RFP/tender/sensitive/private records
  const procurementCheck = detectProcurementOrVendorNotice({
    title: article.title,
    shortInfo: article.shortInfo || '',
    summary: article.summary || '',
    officialNotificationUrl: article.officialNotificationUrl,
    officialLink: article.officialLink,
  });
  if (procurementCheck.isProcurement) {
    return {
      eligible: false,
      reason: procurementCheck.reason || 'Procurement/vendor notices are excluded from citizen social broadcasts.',
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: String(article.category || 'jobs'),
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  if (/^(admin|payment|customer|private|receipt|track)/i.test(String(article.id))) {
    return {
      eligible: false,
      reason: 'Protected admin/payment/customer record blocked from social publishing.',
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: 'admin_pages',
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  // 4. Category normalization & Admit Cards / Results strict classification
  const cls = classifySarkariNotice({
    title: article.title,
    shortInfo: article.shortInfo || '',
    category: article.category,
    stage: article.stage,
    noticeType: article.noticeType,
    postType: article.postType,
  });

  let effectiveCategory = String(article.category || 'jobs').trim().toLowerCase();
  if (effectiveCategory === 'admit_cards' && !cls.isGenuineAdmitCard) {
    effectiveCategory = cls.recommendedCategory;
  } else if (effectiveCategory === 'results' && !cls.isGenuineResult) {
    effectiveCategory = cls.recommendedCategory;
  }

  const catSetting = await getSocialCategorySetting(effectiveCategory);
  if (catSetting?.permanentlyExcluded) {
    return {
      eligible: false,
      reason: catSetting.exclusionReason || `Category "${effectiveCategory}" is permanently excluded.`,
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: effectiveCategory,
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  if (publishMode === 'auto' && (!catSetting || !catSetting.enabled)) {
    return {
      eligible: false,
      reason: `Auto publishing is disabled for category "${catSetting?.categoryLabel || effectiveCategory}".`,
      canonicalUrl: '',
      shareUrl: '',
      featuredImageUrl: '',
      categoryId: effectiveCategory,
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  // 5. Canonical & Share URL check (must be valid HTTPS public route, no broken URLs)
  const { canonicalUrl, shareUrl } = buildArticleShareAndCanonicalUrls(article.id, {
    utmEnabled: settings.utmTrackingEnabled,
    utmCampaign: settings.utmCampaign,
  });

  if (!/^https:\/\/[^/\s]+\/post\/[^/\s]+/i.test(canonicalUrl)) {
    return {
      eligible: false,
      reason: 'Invalid or broken public canonical article URL.',
      canonicalUrl,
      shareUrl,
      featuredImageUrl: '',
      categoryId: effectiveCategory,
      articlePublishedAtIso: '',
      isUrgent: false,
    };
  }

  // 6. Historical article exclusion on automatic connect / publish
  const articlePublishedAtIso = parseArticlePublishedIso(article);
  if (publishMode === 'auto' && account) {
    const pubMs = Date.parse(articlePublishedAtIso);
    const connMs = Date.parse(account.connectedAt);
    // Allow 10-minute grace only for brand-new articles just published around connect time; reject older backfill
    if (Number.isFinite(pubMs) && Number.isFinite(connMs) && pubMs < connMs - 10 * 60 * 1000) {
      return {
        eligible: false,
        reason: 'Historical articles published before Facebook Page connection are excluded from automatic publishing.',
        canonicalUrl,
        shareUrl,
        featuredImageUrl: '',
        categoryId: effectiveCategory,
        articlePublishedAtIso,
        isUrgent: false,
      };
    }
  }

  // 7. Auto duplicate guard
  if (publishMode === 'auto' && account) {
    const dup = await hasAutoDuplicateForArticle(article.id, account.id, account.platform);
    if (dup.duplicate) {
      return {
        eligible: false,
        reason: dup.reason || 'Already queued or published automatically for this Page.',
        canonicalUrl,
        shareUrl,
        featuredImageUrl: '',
        categoryId: effectiveCategory,
        articlePublishedAtIso,
        isUrgent: false,
      };
    }
  }

  // Reject auto triggers if source is an edit of an already-live article
  if (publishMode === 'auto' && triggerSource !== 'auto_sync' && triggerSource !== 'manual_publish' && triggerSource !== 'draft_approved') {
    return {
      eligible: false,
      reason: 'Post edits do not trigger automatic social reposting.',
      canonicalUrl,
      shareUrl,
      featuredImageUrl: '',
      categoryId: effectiveCategory,
      articlePublishedAtIso,
      isUrgent: false,
    };
  }

  const featuredImageUrl = settings.includeFeaturedImage ? resolveArticleSocialImageUrl(article) : '';
  const isUrgent = Boolean(
    settings.breakingNewsPriority &&
      (article.category === 'admit_cards' ||
        article.category === 'results' ||
        /urgent|corrigendum|closing today|last date/i.test(article.title))
  );

  return {
    eligible: true,
    canonicalUrl,
    shareUrl: settings.includeWebsiteLink ? shareUrl : canonicalUrl,
    featuredImageUrl,
    categoryId: effectiveCategory,
    articlePublishedAtIso,
    isUrgent,
  };
}
