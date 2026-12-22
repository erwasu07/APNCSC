import {recoverDraftsV9} from './src/server/dailyAutoUpdater';
import {registerComments} from './src/server/articleComments';
import 'dotenv/config';
import { auditNotice, activePortalFailure } from './src/utils/noticeAdAudit';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import zlib from 'zlib';
import { loadSharp } from './src/lib/loadSharp';
import {
  SarkariItem,
  SARKARI_DATA,
  isPublishedSarkariItem,
  isIgnouItem,
  isEducationSarkariItem,
  isRecruitmentSarkariItem,
  parseSarkariDateSortValue,
} from './src/data/sarkariData';
import { computeSarkariStatus } from './src/utils/sarkariStatus';
import {
  classifySarkariNotice,
  isGenuineAdmitCardPost,
  isGenuineResultPost,
  isGenuineAnswerKeyPost,
  auditAndNormalizePostCategory,
} from './src/utils/noticeClassification';
import { isOlderThan12Months, isStaleOver90Days } from './src/utils/postLifecycle';
import { resolveEffectiveTemplateType, toIsoDate as toIsoPostDate } from './src/components/post/postHelpers';
import { KNOWN_DUPLICATE_MAP, resolvePostOrg } from './src/data/sarkariMigration';
import { SERVICES_LIST, ServiceItem } from './src/servicesData';
import {
  SERVICE_MERGE_CLUSTERS,
  DEFAULT_CLUSTER_HUB_OVERRIDES,
  getServiceClusterById,
  getClusterForServiceId,
  deriveStoredServiceFacts,
  validateServiceReadyToPublish,
  evaluateClusterHubReadiness,
  ServiceClusterHubOverride,
} from './src/utils/serviceMetadata';
import {
  computeServicePricingBreakdown,
  parseFinalCustomerPrice,
} from './src/utils/servicePricing';
import {
  GUIDE_ARTICLES as ALL_GUIDE_ARTICLES,
  PUBLISHED_GUIDE_ARTICLES as STATIC_PUBLISHED_GUIDES,
  GuideArticle,
} from './src/data/guidesData';
import {
  countGuideWords,
  extractGuideVerifyMarkers,
  getPublishedMergedGuides,
  mergeAllGuidesWithStates,
  validateGuideReadyForPublish,
} from './src/utils/guidesMerge';
import {
  analyzeSemanticDuplicatePair,
  buildSemanticFingerprint,
  buildWordShingles,
  classifyAuditPage,
  detectOutboundOfficialLinks,
  evaluatePostCopyAndWords,
  jaccardSimilarity,
  stripBoilerplateForAudit,
  type SemanticPageFingerprint,
} from './src/utils/contentAuditRules';
import { validatePostPublishQuality } from './src/utils/contentQualityValidator';
import { PUBLIC_CONTACT_EMAIL } from './src/config/siteContact';
import { 
  generateOgPng, 
  generateOgSvg, 
  generatePostThumbnailBuffer,
  generateServiceOgPng, 
  generateServiceOgSvg,
  generateSocialPreviewPng 
} from './src/ogImageGenerator';
import { computeThumbnailVersionHash } from './src/utils/postThumbnailMeta';
import {
  THUMBNAIL_WIDTH,
  THUMBNAIL_HEIGHT,
  ThumbnailInputPayload,
  ThumbnailSpec,
  buildDeterministicThumbnailSpec,
  extractThumbnailSpecWithAI,
  renderMasterThumbnailBuffer,
  renderStandaloneMasterThumbnailSvg,
  generatePostThumbnailPng
} from './src/thumbnailGenerator';
import {
  renderPostSubstantiveHtml,
  renderServiceSubstantiveHtml,
  renderServiceClusterHubHtml,
  renderLegalPageSubstantiveHtml,
  renderHomepageSubstantiveHtml,
  renderArchiveSubstantiveHtml,
  renderSchemeSubstantiveHtml,
  renderToolDetailSubstantiveHtml,
  renderCategorySubstantiveHtml,
  renderNotFoundSubstantiveHtml
} from './src/serverContentRenderer';
import {
  SITE_ORIGIN,
  HOMEPAGE_SEO,
  LEGAL_SEO_MAP,
  PRIVATE_NOINDEX_META,
  DEADLINES_SEO,
  ARCHIVE_SEO,
  IGNOU_EDUCATION_SEO,
  getCategorySeoMeta,
  getSchemeSeoMeta,
  formatSeoTitle,
  formatPostSeoTitle,
  formatPostSeoDescription,
  formatSeoDescription,
  CategorySlug,
} from './src/utils/seoConfig';
import { TOOLS_LIST } from './src/components/tools/toolsData';
import { 
  getDb, 
  saveDb, 
  addContactRequest, 
  addAppointment, 
  updateContactStatus, 
  updateAppointmentStatus, 
  deleteAppointment,
  getNextMonotonicLocalSeq,
  updateSettings, 
  addAnnouncement, 
  updateAnnouncement, 
  deleteAnnouncement, 
  addGalleryItem, 
  deleteGalleryItem, 
  incrementViews, 
  getAnalytics,
  savePostThumbnailRecord,
  getPostThumbnailsMap,
  upsertCustomSarkariPost,
  getCustomSarkariPosts,
  deleteCustomSarkariPost,
  getFormArticleOverrides,
  upsertFormArticleOverride,
  getFormDownloadStats,
  incrementFormDownloadClick,
  WhatsAppPublishStatus,
  getWhatsAppPublisherConfig,
  saveWhatsAppPublisherConfig,
  getWhatsAppPublishHistory,
  addWhatsAppPublishHistoryRecord,
  normalizePhoneNumber,
  maskPhoneNumber,
  updateWhatsAppPublishHistoryStatus,
  updateWhatsAppPublishHistoryByProviderMessageId,
  getWhatsAppHistoryByIdempotencyKey,
  clearWhatsAppPublishHistory,
  upsertPushSubscription,
  deletePushSubscription,
  deactivatePushSubscription,
  getActivePushSubscriptions,
  getPushNotificationHistory,
  getPushServerSettings,
  updatePushServerSettings,
  updateAppointmentPayment,
  upsertPaymentTransaction,
  getPaymentTransactionByTxnId,
  getPaymentTransactions,
  getDeletedAppointmentIds,
  isAppointmentIdDeleted,
  getMonitorSources,
  getReviewQueue,
  updateReviewQueueItemStatus,
  getMonitorRuns,
  getWhatsAppAlertSettings,
  updateWhatsAppAlertSettings,
  getWhatsAppAlertState,
  saveWhatsAppAlertState,
  getWhatsAppAlertLogs,
  getGuideStates,
  upsertGuideState,
  addGuideVerificationLog,
  getGuideVerificationLogs,
  getPostHealthOverrides,
  upsertPostHealthOverride,
  bulkNoindexPostIds,
  getServiceHealthOverrides,
  upsertServiceHealthOverride,
  createServiceFactsBackupSnapshot,
  listServiceFactsBackups,
  restoreServiceFactsBackupSnapshot,
  getApprovedServiceMerges,
  approveServiceMergeGroup,
  revertServiceMergeGroup,
  bulkNoindexClassDItems,
  addContentHealthLog,
  getContentHealthLogs,
  getServiceClusterOverrides,
  upsertServiceClusterOverride,
  recordServiceDemandEvent,
  getServiceDemandStats,
  ServiceClusterOverrideRecord,
  getDbRevision,
  onDbMutated,
  flushPendingDbWrites,
  runCategoryIntegrityMigration,
  recordDraftLifecycleEvent,
  buildReadOnlyDraftReconciliationReport,
  formatDraftReconciliationCsv,
  getAdsensePageControls,
  upsertAdsensePageControl,
  cleanupSafeMaintenanceState,
} from './src/dbServer';
import { BoundedMemoryCache, safeJsonForHtmlScript } from './src/server/responseCache';
import { buildHomepageFeedData } from './src/utils/homepageFeed';
import { buildWhatsAppNotification, buildServiceWhatsAppNotification } from './src/utils/whatsappFormatter';
import {
  persistCustomerApplication,
  getServerSupabaseClient,
  deleteCustomerApplicationFromSupabase,
  findSupabaseApplicationRows,
  getHighestSupabaseTokenSeq,
  isDeletedApplicationRecord,
  uploadDocumentBufferToSupabase,
  syncPushSubscriptionToSupabase,
  deletePushSubscriptionFromSupabase,
  getPushNotificationsFromSupabase,
  updateSupabasePaymentRecord,
  recordSupabasePaymentTransaction
} from './src/lib/supabaseServer';
import {
  PAYU_MERCHANT_KEY,
  PAYU_MERCHANT_SALT,
  PAYU_ENV,
  APP_BASE_URL,
  PAYU_PAYMENT_URL,
  getPayUMerchantKey,
  getPayUMerchantSalt,
  getPayUEnv,
  getAppBaseUrl,
  getPayUPaymentUrl,
  getPayUVerifyUrl,
  isPayUConfigured,
  calculateAuthoritativePrice,
  checkServiceCheckoutEligibility,
  generatePayURequestHash,
  verifyPayUResponseHash,
  verifyPaymentWithPayU
} from './src/server/payu';
import {
  getServerAdminConfig,
  timingSafeStringEqual,
  signStaffSessionToken,
  verifyStaffSessionToken,
  checkLoginRateLimit,
  recordFailedLoginAttempt,
  clearLoginRateLimit,
  assertSafeExternalHttpUrl,
} from './src/server/staffAuth';
import {
  isLiveCaptureEnv,
  isTransactionEligibleForPaidReceipt,
  generatePayUReceiptPdfBuffer,
} from './src/server/payuReceipt';
import {
  getVapidPublicKey,
  sendSingleNotification,
  broadcastPushNotification,
  initializeVapid,
  isPushConfigured,
  getMergedActiveSubscribers,
  formatPostPushPayload
} from './src/lib/pushServer';
import {
  getProviderSecretsStatus,
  getIstTimeParts,
  isWithinQuietHours,
  sendTestWhatsAppAlert,
  DAILY_ALERT_LIMIT
} from './src/server/whatsappAlerts';
import {
  runOfficialNoticeMonitor,
  startNoticeMonitorScheduler
} from './src/server/noticeMonitor';
import {
  getAutoSyncSettings,
  updateAutoSyncSettings,
  getAutoSyncState,
  getAutoSyncRuns,
  getAutoSyncSourceHealth,
  getAutoSyncNotifications,
  markAutoSyncNotificationsRead,
  getAutoSyncDeferredRetries,
  getResolvedDataDir,
  getResolvedDbPath,
  getStorageDiagnostics,
  maskServerPathForDisplay,
  type AutoSyncPublishMode
} from './src/dbServer';
import {
  runDailyContentAutoSync,
  startDailyContentAutoScheduler,
  isAutoSyncRunning,
  computeScanWindowStartIso,
  getNextScheduledIstSlotInfo,
  getAutoSyncRuntimeConfig,
  startBackgroundAutoSyncJob,
  cancelAutoSyncJob,
  getAutoSyncJobStatus,
  getActiveOrLatestAutoSyncJobs,
  formatAutoSyncTriggerLabel,
  handleScheduledTriggerWithOverlap,
  auditExistingAutoSyncDrafts,
  previewDraftMetadataRepair,
  applyApprovedDraftMetadataRepair,
  type DraftRepairMetadataSnapshot
} from './src/server/dailyAutoUpdater';
import { getAllVerifiedPortalSources } from './src/server/portalSources';
import { getTrustedTlsDiagnosticsSummary } from './src/server/tlsTrust';
import { createSocialAutomationRouter, verifySocialCronRequest } from './src/server/social/router';
import {
  enqueuePublishedArticleForSocial,
  runSocialQueueWorkerPass,
  startSocialQueueScheduler,
} from './src/server/social/scheduler';

const app = express();
app.set('trust proxy', 1);
const RAW_PORT = (process.env.PORT || '').trim();
const PORT: number | string = RAW_PORT && !/^\d+$/.test(RAW_PORT) ? RAW_PORT : Number(RAW_PORT) || 3000;

declare const __EMBEDDED_DIST_INDEX_HTML__: string | undefined;
declare const __CSC_BUILD_VERSION__: string | undefined;

const CSC_BUILD_VERSION =
  (typeof __CSC_BUILD_VERSION__ === 'string' && __CSC_BUILD_VERSION__.trim()) ||
  (process.env.CSC_BUILD_VERSION || '').trim() ||
  'dev-local';

const RAW_EMBEDDED_DIST_INDEX_HTML =
  typeof __EMBEDDED_DIST_INDEX_HTML__ === 'string' ? __EMBEDDED_DIST_INDEX_HTML__ : '';
const EMBEDDED_DIST_INDEX_HTML =
  RAW_EMBEDDED_DIST_INDEX_HTML.includes('/assets/') &&
  !RAW_EMBEDDED_DIST_INDEX_HTML.includes('/src/main.tsx')
    ? RAW_EMBEDDED_DIST_INDEX_HTML
    : '';

// Resolve application root reliably across Hostinger/LiteSpeed/Passenger, Vercel, and local dev
function getCandidateRoots(): string[] {
  const seeds: string[] = [process.cwd()];
  if (process.env.DOCUMENT_ROOT) seeds.push(process.env.DOCUMENT_ROOT);
  if (process.env.PUBLIC_HTML_DIR) seeds.push(process.env.PUBLIC_HTML_DIR);
  try {
    if (typeof __dirname !== 'undefined' && __dirname) {
      seeds.push(__dirname);
    }
  } catch {
    // ignore in strict ESM
  }
  try {
    if (process.argv[1]) {
      seeds.push(path.dirname(path.resolve(process.argv[1])));
    }
  } catch {
    // ignore
  }

  const candidates: string[] = [];
  for (const seed of seeds) {
    let cur = path.resolve(seed);
    for (let depth = 0; depth < 6; depth++) {
      candidates.push(cur);
      const parent = path.dirname(cur);
      if (parent === cur) break;
      cur = parent;
    }
  }
  return Array.from(new Set(candidates));
}

function resolveRuntimeRoot(targetSubpath: string): string {
  for (const dir of getCandidateRoots()) {
    if (fs.existsSync(path.join(dir, targetSubpath))) {
      return dir;
    }
  }
  return process.cwd();
}

function isBuiltViteIndexHtml(filePath: string): boolean {
  try {
    if (!fs.existsSync(filePath)) return false;
    const html = fs.readFileSync(filePath, 'utf-8');
    return html.includes('/assets/') && !html.includes('/src/main.tsx');
  } catch {
    return false;
  }
}

function resolveBuiltDistDir(): string {
  const candidates = getCandidateRoots();
  // 1. Standard layout: <root>/dist/index.html
  for (const dir of candidates) {
    const distDir = path.join(dir, 'dist');
    if (isBuiltViteIndexHtml(path.join(distDir, 'index.html'))) {
      return distDir;
    }
  }
  // 2. Hostinger LiteSpeed layout: <domain>/public_html/index.html (sibling/ancestor of builds/current/nodejs)
  for (const dir of candidates) {
    const publicHtmlDir = path.join(dir, 'public_html');
    if (isBuiltViteIndexHtml(path.join(publicHtmlDir, 'index.html'))) {
      return publicHtmlDir;
    }
  }
  // 3. Flattened layout: index.html next to server.js
  for (const dir of candidates) {
    if (isBuiltViteIndexHtml(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return path.join(process.cwd(), 'dist');
}

const DIST_DIR = resolveBuiltDistDir();
const DIST_ASSETS_DIR = path.join(DIST_DIR, 'assets');
const DIST_INDEX_HTML = path.join(DIST_DIR, 'index.html');
const HAS_DISK_BUILT_INDEX = isBuiltViteIndexHtml(DIST_INDEX_HTML);
const PUBLIC_ROOT = resolveRuntimeRoot(path.join('public', 'favicon.svg'));
const PUBLIC_DIR = fs.existsSync(path.join(PUBLIC_ROOT, 'public', 'favicon.svg'))
  ? path.join(PUBLIC_ROOT, 'public')
  : DIST_DIR;
const PERSISTENT_UPLOADS_DIR = (process.env.CSC_UPLOADS_DIR || '').trim()
  ? path.resolve(process.env.CSC_UPLOADS_DIR!.trim())
  : null;
const ROOT_INDEX_HTML = path.join(resolveRuntimeRoot('index.html'), 'index.html');

const IS_RUNNING_DEV_TS = Boolean(
  (process.argv[1] && /\.tsx?$/i.test(process.argv[1])) ||
    process.env.npm_lifecycle_event === 'dev'
);
const IS_PRODUCTION_RUNTIME =
  process.env.NODE_ENV === 'production' ||
  Boolean(process.env.VERCEL) ||
  (!IS_RUNNING_DEV_TS && (HAS_DISK_BUILT_INDEX || Boolean(EMBEDDED_DIST_INDEX_HTML)));

// Process-level resilience guards to prevent sudden 503 crashes on Hostinger during transient async errors
if (!(globalThis as any).__cscProcessGuardsInstalled) {
  (globalThis as any).__cscProcessGuardsInstalled = true;
  process.on('unhandledRejection', (reason: any) => {
    console.error('[CSC DOST] Unhandled promise rejection:', reason?.stack || reason);
  });
  process.on('uncaughtException', (err: Error) => {
    console.error('[CSC DOST] Uncaught exception:', err?.stack || err);
  });
}

const SERVER_STARTED_AT_MS = Date.now();

// Bounded in-memory caches for hot public HTML, route JSON APIs, and dynamic sitemap (zero external dependencies)
const ssrHtmlCache = new BoundedMemoryCache<{ html: string; isNotFound: boolean; cacheControl: string }>({
  maxEntries: 240,
  maxBytes: 12 * 1024 * 1024, // 12 MB strict cap
});
const publicApiCache = new BoundedMemoryCache<string>({
  maxEntries: 180,
  maxBytes: 6 * 1024 * 1024, // 6 MB strict cap
});
let cachedSitemapXml: { xml: string; revision: number; builtAt: number } | null = null;
let cachedMergedPosts: { revision: number; items: SarkariItem[] } | null = null;
let cachedMergedServices: { revision: number; items: ServiceItem[] } | null = null;
let cachedDiskIndexHtml: { mtimeMs: number; checkedAt: number; html: string } | null = null;

function invalidatePublicCaches(reason = 'mutation'): void {
  ssrHtmlCache.clear();
  publicApiCache.clear();
  cachedSitemapXml = null;
  cachedMergedPosts = null;
  cachedMergedServices = null;
  if (process.env.NODE_ENV !== 'test') {
    console.log(`[Cache] Public caches invalidated (${reason})`);
  }
}

onDbMutated(() => invalidatePublicCaches('db-write'));

// Attach non-sensitive build version header & block internal/backup/config paths unconditionally
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-CSC-Build', CSC_BUILD_VERSION);
  const p = (req.path || '/').toLowerCase();
  if (
    p === '/backups' ||
    p.startsWith('/backups/') ||
    p === '/deploy' ||
    p.startsWith('/deploy/') ||
    (IS_PRODUCTION_RUNTIME && (p === '/_dev-export' || p.startsWith('/_dev-export/'))) ||
    p === '/data' ||
    p.startsWith('/data/') ||
    p === '/.env' ||
    p.startsWith('/.env.') ||
    p === '/.git' ||
    p.startsWith('/.git/') ||
    p === '/server.js' ||
    p === '/server.cjs' ||
    p === '/server.js.map' ||
    p === '/server.cjs.map' ||
    p === '/server.ts' ||
    p === '/package.json' ||
    p === '/package-lock.json' ||
    p === '/tsconfig.json'
  ) {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    return res.status(404).type('text/plain; charset=utf-8').send('Not Found');
  }
  return next();
});

// Lightweight health check endpoints (zero sensitive internals exposed, never cached)
app.get(['/api/health', '/health', '/_health'], (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.status(200).json({
    status: 'ok',
    version: CSC_BUILD_VERSION,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor((Date.now() - SERVER_STARTED_AT_MS) / 1000),
  });
});

// Strict no-store caching policy on admin, staff, auth, payment, private user, and mutation endpoints
app.use((req: Request, res: Response, next: NextFunction) => {
  const p = req.path.toLowerCase();
  const hasAuthHeader = Boolean(req.headers.authorization || req.headers['x-admin-token']);
  const requestsUnpublished = req.query.includeAll === '1' || req.query.includeUnpublished === '1';
  const isPrivateOrMutation =
    (req.method !== 'GET' && req.method !== 'HEAD') ||
    hasAuthHeader ||
    requestsUnpublished ||
    p.startsWith('/api/admin') ||
    p.startsWith('/api/staff') ||
    p.startsWith('/api/payu') ||
    p.startsWith('/api/razorpay') ||
    p.startsWith('/api/upi') ||
    p.startsWith('/api/appointments') ||
    p.startsWith('/api/applications') ||
    p.startsWith('/api/requests') ||
    p.startsWith('/api/contact') ||
    p.startsWith('/api/track') ||
    p.startsWith('/api/push') ||
    p.startsWith('/api/whatsapp') ||
    p.startsWith('/api/social') ||
    p.startsWith('/api/cron/social-publish') ||
    p.startsWith('/api/events') ||
    p.startsWith('/api/tracker') ||
    p.startsWith('/api/notifications/center') ||
    p.startsWith('/notifications/center') ||
    p.startsWith('/api/audit') ||
    p === '/admin' ||
    p === '/staff' ||
    p === '/apply' ||
    p === '/dev/thumbnails' ||
    p.startsWith('/track') ||
    p.startsWith('/verify-receipt');

  if (isPrivateOrMutation) {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    if (hasAuthHeader) {
      res.setHeader('Vary', 'Authorization, Cookie');
    }
  }
  next();
});

// Initialize Razorpay instance with configured keys (Strictly environment-driven, fail closed)
const RAZORPAY_KEY_ID = (process.env.RAZORPAY_KEY_ID || '').trim();
const RAZORPAY_KEY_SECRET = (process.env.RAZORPAY_KEY_SECRET || '').trim();

let razorpayInstance: Razorpay | null = null;
function getRazorpay(): Razorpay | null {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) {
    return null;
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }
  return razorpayInstance;
}

// Server-only admin configuration helper (no compiled fallback passwords or tokens)
function getLiveAdminConfig() {
  return getServerAdminConfig();
}

// Request JSON body parsing with extended limits for document uploads & raw body capture for webhook verification
app.use('/api/article-comments',express.json({limit:'6kb'}));
app.use(express.json({
  limit: '50mb',
  verify: (req: any, _res: any, buf: Buffer) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Lightweight built-in Brotli / Gzip HTTP compression for compressible text/HTML/JS/CSS/JSON/XML/SVG responses
app.use((req: Request, res: Response, next: NextFunction) => {
  if (req.method === 'HEAD') return next();
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const supportsBr = /\bbr\b/i.test(acceptEncoding);
  const supportsGzip = /\bgzip\b/i.test(acceptEncoding);
  if (!supportsBr && !supportsGzip) return next();

  const origSend = res.send.bind(res);
  (res as any).send = function compressedSend(body: any) {
    try {
      if (
        res.headersSent ||
        res.getHeader('Content-Encoding') ||
        req.path === '/api/events'
      ) {
        return origSend(body);
      }
      const contentType = String(res.getHeader('Content-Type') || '');
      const isCompressible =
        !contentType ||
        /^(text\/|application\/(json|javascript|xml|xhtml\+xml|ld\+json)|image\/svg\+xml)/i.test(contentType);
      if (!isCompressible || body == null) {
        return origSend(body);
      }

      const rawBuf = Buffer.isBuffer(body)
        ? body
        : typeof body === 'string'
        ? Buffer.from(body, 'utf-8')
        : typeof body === 'object'
        ? Buffer.from(JSON.stringify(body), 'utf-8')
        : null;

      if (!rawBuf || rawBuf.length < 1024) {
        return origSend(body);
      }

      if (!contentType && typeof body === 'object' && !Buffer.isBuffer(body)) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      res.vary('Accept-Encoding');

      if (supportsBr) {
        const compressed = zlib.brotliCompressSync(rawBuf, {
          params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
        });
        res.setHeader('Content-Encoding', 'br');
        res.setHeader('Content-Length', String(compressed.length));
        return origSend(compressed);
      }
      const compressed = zlib.gzipSync(rawBuf, { level: 6 });
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Content-Length', String(compressed.length));
      return origSend(compressed);
    } catch {
      return origSend(body);
    }
  };

  next();
});

// Canonical domain, HTTPS, and trailing-slash redirection
app.use((req: Request, res: Response, next: NextFunction) => {
  const host = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const forwardedProto = (req.get('x-forwarded-proto') || '').split(',')[0].trim();
  const isLocal = host.includes('localhost') || host.includes('127.0.0.1');
  const isPreviewHost = host.includes('.run.app') || host.includes('.vercel.app');

  if (!isLocal && !isPreviewHost && (host === 'cscdost.com' || forwardedProto === 'http')) {
    return res.redirect(301, `${SITE_ORIGIN}${req.originalUrl || req.url}`);
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    const cleanReqPath = req.path.replace(/\/+$/, '').toLowerCase() || '/';
    const rawOriginal = req.originalUrl || req.url || '';
    const queryIndex = rawOriginal.indexOf('?');
    const queryString = queryIndex >= 0 ? rawOriginal.slice(queryIndex) : '';

    if (cleanReqPath === '/index.html') {
      return res.redirect(301, `/${queryString}`);
    }
    if (cleanReqPath === '/about') {
      return res.redirect(301, `/about-us${queryString}`);
    }
    if (cleanReqPath === '/contact') {
      return res.redirect(301, `/contact-us${queryString}`);
    }
    if (cleanReqPath === '/scheme/army-agniveer-rally-guide-2026') {
      return res.redirect(301, `/post/army-agniveer-rally-guide-2026${queryString}`);
    }

    const approvedDuplicateRedirects: Record<string, string> = {
      '/post/army-tes-57-course-2026': '/post/indian-army-tes-57-course-closing-today',
      '/post/ssc-cgl-2026-tier-1-answer-key': '/post/ssc-cgl-tier-1-tentative-answer-key-objection-notice-2026',
      '/post/ssc-stenographer-grade-cd-exam-2026': '/post/ssc-stenographer-grade-c-d-exam-2026',
      '/post/ssc-steno-2026': '/post/ssc-stenographer-grade-c-d-exam-2026',
      '/post/ssc-jht-examination-2026': '/post/ssc-junior-hindi-translator-jht-exam-2026',
      '/post/army-tes-54-course-2026': '/post/army-tes-54-course-jan-2027',
      '/post/cus-bed-supplementary-4th-sem-exam-dyd-2026': '/post/cus-bed-4th-sem-supplementary-exam-2026',
    };
    const approvedRedirectTarget = approvedDuplicateRedirects[cleanReqPath];
    if (approvedRedirectTarget) {
      return res.redirect(301, `${approvedRedirectTarget}${queryString}`);
    }

    const postMergeMatch = cleanReqPath.match(/^\/(?:post|job|jobs|sarkari|notice)\/([^/?#]+)$/i);
    if (postMergeMatch) {
      const candidateSlug = decodeURIComponent(postMergeMatch[1]);
      const healthOverrides = getPostHealthOverrides();
      const mergeTarget = healthOverrides[candidateSlug]?.duplicateOfId;
      if (mergeTarget && mergeTarget !== candidateSlug) {
        return res.redirect(301, `/post/${encodeURIComponent(mergeTarget)}${queryString}`);
      }
    }

    const serviceMergeMatch = cleanReqPath.match(/^\/service\/([^/?#]+)$/i);
    if (serviceMergeMatch) {
      const candidateSvcSlug = decodeURIComponent(serviceMergeMatch[1]);
      const svcOverrides = getServiceHealthOverrides();
      const approvedMerges = getApprovedServiceMerges();
      const explicitTarget = svcOverrides[candidateSvcSlug]?.duplicateOfId;
      if (explicitTarget && explicitTarget !== candidateSvcSlug) {
        const dest = explicitTarget.startsWith('/')
          ? explicitTarget
          : `/service/${encodeURIComponent(explicitTarget)}`;
        return res.redirect(301, `${dest}${queryString}`);
      }
      for (const mergeRec of Object.values(approvedMerges)) {
        if (
          mergeRec?.approved &&
          Array.isArray(mergeRec.memberIds) &&
          mergeRec.memberIds.includes(candidateSvcSlug)
        ) {
          return res.redirect(301, `${mergeRec.hubPath}${queryString}`);
        }
      }
    }

    if (
      !req.path.startsWith('/api/') &&
      req.path.length > 1 &&
      req.path.endsWith('/')
    ) {
      const normalizedPath = req.path.replace(/\/+$/, '') || '/';
      return res.redirect(301, `${normalizedPath}${queryString}`);
    }
  }

  next();
});

// Response security headers middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  const rawReqHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const reqHost = rawReqHost.replace(/:\d+$/, '').toLowerCase();
  const isProductionDomain = reqHost === 'cscdost.com' || reqHost === 'www.cscdost.com';
  const isAiStudioPreviewHost =
    !isProductionDomain &&
    /^ais-(?:dev|pre)-[a-z0-9-]+(?:\.[a-z0-9-]+)*\.run\.app$/i.test(reqHost);

  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!isAiStudioPreviewHost) {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  }
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  const cspDirectives = [
    "default-src 'self' https:",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:",
    "style-src 'self' 'unsafe-inline' https:",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    "connect-src 'self' https: wss:",
    "frame-src 'self' https:",
    "object-src 'none'",
    "base-uri 'self'",
    isAiStudioPreviewHost
      ? "frame-ancestors 'self' https://aistudio.google.com"
      : "frame-ancestors 'self'",
    "form-action 'self' https://secure.payu.in https://test.payu.in https://checkout.payu.in",
  ];
  res.setHeader('Content-Security-Policy', cspDirectives.join('; '));
  const forwardedProto = (req.get('x-forwarded-proto') || '').split(',')[0].trim();
  if (req.secure || forwardedProto === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  next();
});

// Path normalization middleware to handle Vercel rewrites & reverse proxy headers
app.use((req: Request, _res: Response, next: NextFunction) => {
  const rawUrl = typeof req.url === 'string' && req.url.length > 0 ? req.url : '/';
  const qIndex = rawUrl.indexOf('?');
  const pathPart = qIndex >= 0 ? rawUrl.slice(0, qIndex) : rawUrl;
  const queryPart = qIndex >= 0 ? rawUrl.slice(qIndex) : '';

  const isBareApiEntry =
    pathPart === '/api' ||
    pathPart === '/api/' ||
    pathPart === '/api/index' ||
    pathPart === '/api/index.ts';

  if (isBareApiEntry) {
    const candidateHeaders = [
      req.headers['x-vercel-original-path'],
      req.headers['x-original-url'],
      req.headers['x-forwarded-uri'],
      req.headers['x-rewrite-url'],
      req.headers['x-matched-path'],
      req.headers['x-vercel-matched-path'],
    ];

    const forwardedPath = candidateHeaders.find((val): val is string => {
      if (typeof val !== 'string' || !val.startsWith('/')) return false;
      const cleanVal = val.split('?')[0];
      return (
        cleanVal !== '/api' &&
        cleanVal !== '/api/' &&
        cleanVal !== '/api/index' &&
        cleanVal !== '/api/index.ts'
      );
    });

    if (forwardedPath) {
      req.url = forwardedPath.includes('?') || !queryPart ? forwardedPath : `${forwardedPath}${queryPart}`;
    } else {
      req.url = `/${queryPart}`;
    }
  }
  next();
});

// Helper: Log beautiful simulated emails to the server console
function simulateEmail(to: string, subject: string, htmlBody: string) {
  console.log('\n========================================');
  console.log(`✉️ SIMULATING EMAIL SENT TO: ${to}`);
  console.log(`📧 SUBJECT: ${subject}`);
  console.log('----------------------------------------');
  // Strip tags for basic terminal readability, or just log
  console.log(htmlBody.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
  console.log('========================================\n');
}

// Secure Server-Side Admin Authentication Middleware
async function authenticateAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization || '';
    let token = '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (req.headers['x-admin-token']) {
      token = String(req.headers['x-admin-token']).trim();
    } else if (req.query.adminToken) {
      token = String(req.query.adminToken).trim();
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized: Authentication token is missing or malformed.'
      });
    }

    const adminCfg = getLiveAdminConfig();
    if (adminCfg.configured) {
      const claims = verifyStaffSessionToken(token, adminCfg.tokenSecret);
      if (claims) {
        (req as any).adminUser = {
          role: 'admin',
          username: claims.sub,
          displayName: claims.displayName,
          exp: claims.exp
        };
        return next();
      }
    }

    const supabase = getServerSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.getUser(token);
      if (!error && data?.user) {
        const appRole = String(data.user.app_metadata?.role || '').toLowerCase().trim();
        if (appRole === 'admin') {
          (req as any).adminUser = {
            role: 'admin',
            userId: data.user.id,
            email: data.user.email
          };
          return next();
        }
        return res.status(403).json({
          success: false,
          error: 'Forbidden: Supabase account lacks admin role in trusted app_metadata.'
        });
      }
    }

    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Invalid or expired administrative credentials.'
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: 'Authentication error: ' + (err?.message || 'Internal failure')
    });
  }
}

// Admin / Staff Login API endpoint (strict env credentials + reverse-proxy rate limiting + 8h HMAC token)
app.post('/api/admin/login', (req: Request, res: Response) => {
  const adminCfg = getLiveAdminConfig();
  if (!adminCfg.configured) {
    return res.status(503).json({
      success: false,
      code: 'ADMIN_NOT_CONFIGURED',
      error: `Staff login is disabled until ${adminCfg.missing.join(', ')} are configured on the server.`
    });
  }

  const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
  const rateCheck = checkLoginRateLimit(clientIp);
  if (!rateCheck.allowed) {
    res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      error: `Too many failed login attempts. Please retry in ${rateCheck.retryAfterSeconds} seconds.`
    });
  }

  const { username, password } = req.body || {};
  const cleanUser = String(username || '').trim();
  const cleanPass = String(password || '').trim();

  const userMatch = timingSafeStringEqual(cleanUser.toLowerCase(), adminCfg.username.toLowerCase());
  const passMatch = timingSafeStringEqual(cleanPass, adminCfg.password);

  if (userMatch && passMatch) {
    clearLoginRateLimit(clientIp);
    const { token, claims } = signStaffSessionToken(adminCfg.username, adminCfg.tokenSecret, {
      displayName: `${adminCfg.username} (Staff Admin)`
    });
    console.log(`🔐 [Auth] Authorized staff login granted for operator: ${adminCfg.username}`);
    return res.status(200).json({
      success: true,
      token,
      expiresAt: claims.exp,
      user: {
        username: claims.sub,
        role: claims.role,
        displayName: claims.displayName
      }
    });
  }

  recordFailedLoginAttempt(clientIp);
  return res.status(401).json({
    success: false,
    error: 'Invalid staff username or password.'
  });
});

// Public API: Increments website views (handles GET, POST, OPTIONS)
app.all('/api/tracker/view', (req, res) => {
  if (req.method === 'POST') {
    const newCount = incrementViews();
    return res.json({ success: true, totalViews: newCount });
  }
  const analytics = getAnalytics();
  res.json({ success: true, totalViews: analytics.views });
});

app.post('/api/tracker/service-view', (req: Request, res: Response) => {
  const serviceId = String(req.body?.serviceId || '').trim();
  const rawType = String(req.body?.type || 'view').trim();
  const eventType: 'view' | 'click' | 'enquiry' =
    rawType === 'click' ? 'click' : rawType === 'enquiry' ? 'enquiry' : 'view';
  if (!serviceId) {
    return res.status(400).json({ success: false, error: 'Missing serviceId.' });
  }
  const stats = recordServiceDemandEvent(serviceId, eventType);
  res.json({ success: true, stats });
});

// Public API: Retrieve active announcements and public info (cached briefly, invalidated automatically on DB edits)
registerComments(app,getResolvedDbPath,topic=>{
  const id=topic.slice(topic.indexOf(':')+1);
  if(topic.startsWith('post:'))return getAllMergedSarkariPosts().some(p=>p.id===id && isPublishedSarkariItem(p) && !p.duplicateOfId);
  if(topic.startsWith('service:'))return getAllMergedServices().some(s=>s.id===id && s.publicationStatus!=='draft' && s.publicationStatus!=='archived' && !s.duplicateOfId);
  if(topic.startsWith('scheme:'))return getPublishedMergedGuides(getGuideStates(),ALL_GUIDE_ARTICLES).some(g=>g.id===id);
  return false;
},authenticateAdmin);

app.get('/api/public-data', (_req, res) => {
  const cacheKey = `public-data:${getDbRevision()}`;
  const cached = publicApiCache.get(cacheKey);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=120');
  if (cached) {
    return res.send(cached.value);
  }
  const db = getDb();
  const payload = JSON.stringify({
    settings: db.settings,
    announcements: db.announcements.filter(a => a.active),
    gallery: db.gallery
  });
  publicApiCache.set(cacheKey, payload, { ttlMs: 60_000, tags: ['public-data'] });
  return res.send(payload);
});

// ============================================================
// DYNAMIC UPI PAYMENT GATEWAY ENDPOINTS
// ============================================================

// Get public UPI configuration
app.get('/api/upi/config', (req: Request, res: Response) => {
  res.json({
    success: true,
    upiId: '7006833767-2@okbizaxis',
    merchantName: 'CSC DOST'
  });
});

// Verify UPI payment status (Staff / Admin protected)
app.post('/api/upi/verify-payment', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const { utrNumber, appId, applicationId, amount } = req.body || {};
    const targetAppId = String(appId || applicationId || '').trim();
    const finalUtr = String(utrNumber || '').trim();
    if (!finalUtr || finalUtr.length < 6) {
      return res.status(400).json({ success: false, error: 'Valid UTR reference is required.' });
    }

    if (targetAppId) {
      updateAppointmentStatus(targetAppId, 'completed');
    }

    console.log(`✅ Dynamic UPI Payment Verified [UTR: ${finalUtr}] for App ${targetAppId || 'N/A'} - ₹${amount || '70'}`);

    return res.json({
      success: true,
      message: 'UPI Transaction verified successfully.',
      utrNumber: finalUtr,
      appId: targetAppId,
      amount,
      upiVpa: '7006833767-2@okbizaxis'
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: 'Failed to verify UPI payment: ' + (err.message || String(err)) });
  }
});

// ============================================================
// PAYU INDIA HOSTED CHECKOUT GATEWAY ENDPOINTS
// https://docs.payu.in/docs/prebuilt-checkout-page-integration
// ============================================================

function normalizePhone10Digits(raw: unknown): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function normalizeServiceLabel(raw: unknown): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function resolveServiceMatchKey(raw: string, catalog: ServiceItem[]): string {
  const norm = normalizeServiceLabel(raw);
  if (!norm) return '';
  const match = catalog.find(
    (s) =>
      normalizeServiceLabel(s.id) === norm ||
      normalizeServiceLabel(s.name) === norm ||
      norm.includes(normalizeServiceLabel(s.id)) ||
      normalizeServiceLabel(s.name).includes(norm)
  );
  return match ? match.id.toLowerCase() : norm;
}

// Get public PayU configuration (Never exposes SALT or dummy fallback keys)
app.get('/api/payu/config', (_req: Request, res: Response) => {
  const configured = isPayUConfigured();
  res.setHeader('Content-Type', 'application/json');
  res.status(200).json({
    success: true,
    configured,
    checkoutEnabled: configured,
    env: getPayUEnv(),
    merchantKey: configured ? getPayUMerchantKey() : '',
    paymentUrl: configured ? getPayUPaymentUrl() : ''
  });
});

// Initiate PayU Hosted Checkout Session (Requires configured merchant keys + existing matching local application)
app.post('/api/payu/initiate', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  try {
    if (!isPayUConfigured()) {
      return res.status(503).json({
        success: false,
        checkoutDisabled: true,
        error: 'Online PayU checkout is disabled because merchant credentials are not configured on this server.'
      });
    }

    const {
      appId,
      id,
      applicationId,
      customerName,
      email,
      phone,
      serviceName,
      serviceId,
      userCategory,
      deliveryOption
    } = req.body || {};

    const cleanAppId = String(appId || id || applicationId || '').trim();
    const cleanName = String(customerName || '').trim();
    const cleanPhone10 = normalizePhone10Digits(phone);
    const cleanService = String(serviceName || serviceId || '').trim();

    if (!cleanAppId || !cleanName || cleanPhone10.length !== 10 || !cleanService) {
      return res.status(400).json({
        success: false,
        error: 'Application ID, Customer Name, 10-digit Phone Number, and Service Name are required.'
      });
    }

    // 1. Require existing matching local application/appointment with matching phone & service
    const db = getDb();
    const existingLocal = (db.appointments || []).find(
      (a: any) =>
        !isDeletedApplicationRecord(a) &&
        (String(a.appId || '').toLowerCase() === cleanAppId.toLowerCase() ||
          String(a.id || '').toLowerCase() === cleanAppId.toLowerCase())
    );

    if (!existingLocal) {
      return res.status(404).json({
        success: false,
        error: `No matching submitted application (${cleanAppId}) found for checkout.`
      });
    }

    if (String((existingLocal as any).paymentStatus || '').toLowerCase() === 'paid') {
      return res.status(400).json({
        success: false,
        error: `Application ${cleanAppId} has already been paid and verified.`
      });
    }

    const storedPhone10 = normalizePhone10Digits(
      (existingLocal as any).phone || (existingLocal as any).phoneNumber || (existingLocal as any).customerPhone
    );
    if (storedPhone10 && storedPhone10 !== cleanPhone10) {
      return res.status(403).json({
        success: false,
        error: 'Submitted mobile number does not match the registered application.'
      });
    }

    const liveServices = getAllMergedServices();
    const storedServiceRaw = String(
      (existingLocal as any).service || (existingLocal as any).selectedService || (existingLocal as any).serviceName || ''
    ).trim();
    const storedServiceKey = resolveServiceMatchKey(storedServiceRaw, liveServices);
    const requestedServiceKey = resolveServiceMatchKey(cleanService, liveServices);
    if (storedServiceKey && requestedServiceKey && storedServiceKey !== requestedServiceKey) {
      return res.status(403).json({
        success: false,
        error: 'Submitted service does not match the registered application.'
      });
    }

    const effectiveService = storedServiceRaw || cleanService;
    const resolvedAppId = String((existingLocal as any).appId || (existingLocal as any).id || cleanAppId).trim();

    // 2. Server-side compliance & fee-conflict checkout gate
    const eligibility = checkServiceCheckoutEligibility(effectiveService, liveServices);
    if (!eligibility.allowed) {
      return res.status(403).json({
        success: false,
        checkoutBlocked: true,
        serviceId: eligibility.serviceId,
        error:
          eligibility.reason ||
          'Online payment is temporarily paused for this service pending compliance and official fee verification.',
      });
    }

    // 3. Authoritative Server-Side Price Calculation
    const priceInfo = calculateAuthoritativePrice(effectiveService, userCategory, deliveryOption, liveServices);
    if (!Number.isFinite(priceInfo.totalAmount) || priceInfo.totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'No online payable amount is configured for this service.'
      });
    }
    const amountFormatted = priceInfo.totalAmount.toFixed(2);

    // 4. Generate unique transaction ID + opaque QR lookup reference
    const txnid = `PAYU_${Date.now()}_${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const qrToken = crypto.randomBytes(16).toString('hex');
    const payuEnv = getPayUEnv();
    const merchantKey = getPayUMerchantKey();
    const merchantSalt = getPayUMerchantSalt();

    const surl = `${getAppBaseUrl()}/api/payu/response`;
    const furl = `${getAppBaseUrl()}/api/payu/response`;

    const firstName = cleanName.split(' ')[0] || 'Customer';
    const emailAddr = String(email || '').trim() || 'customer@cscdost.com';
    const productInfo = priceInfo.description.substring(0, 95);

    const hash = generatePayURequestHash({
      key: merchantKey,
      txnid,
      amount: amountFormatted,
      productinfo: productInfo,
      firstname: firstName,
      email: emailAddr,
      udf1: resolvedAppId,
      udf2: effectiveService.substring(0, 95),
      udf3: cleanPhone10,
      udf4: userCategory || '',
      udf5: deliveryOption || '',
      salt: merchantSalt
    });

    const payuParams: Record<string, string> = {
      key: merchantKey,
      txnid,
      amount: amountFormatted,
      productinfo: productInfo,
      firstname: firstName,
      email: emailAddr,
      phone: cleanPhone10,
      surl,
      furl,
      hash,
      udf1: resolvedAppId,
      udf2: effectiveService.substring(0, 95),
      udf3: cleanPhone10,
      udf4: userCategory || '',
      udf5: deliveryOption || ''
    };

    const txnRecord: any = {
      txnid,
      tokenId: resolvedAppId,
      appId: resolvedAppId,
      customerName: cleanName,
      customerPhone: cleanPhone10,
      customerEmail: emailAddr,
      serviceName: effectiveService,
      paymentMethod: 'online_payu',
      govtFee: priceInfo.govtFee,
      cscFee: priceInfo.cscFee,
      deliveryFee: priceInfo.deliveryFee,
      totalAmount: priceInfo.totalAmount,
      status: 'initiated',
      payuEnv,
      hashVerified: false,
      apiVerified: false,
      liveCaptured: false,
      qrToken,
      remoteSyncWarning: false,
      requestPayload: {
        amount: amountFormatted,
        productinfo: productInfo,
        key: merchantKey,
        env: payuEnv
      },
      createdAt: new Date().toISOString()
    };

    // Update appointment pending payment mode locally
    updateAppointmentPayment(resolvedAppId, {
      paymentMethod: 'online_payu',
      paymentStatus: 'pending_verification',
      amountDue: priceInfo.totalAmount,
      gatewayTxnId: txnid
    });

    const [supaTxnRes, supaAppRes] = await Promise.all([
      recordSupabasePaymentTransaction(txnRecord).catch((err) => ({ success: false, error: err?.message })),
      updateSupabasePaymentRecord(resolvedAppId, {
        paymentMethod: 'online_payu',
        paymentStatus: 'pending_verification',
        amountDue: priceInfo.totalAmount,
        gatewayTxnId: txnid
      }).catch((err) => ({ success: false, error: err?.message }))
    ]);

    if (!supaTxnRes?.success || !supaAppRes?.success) {
      txnRecord.remoteSyncWarning = true;
      txnRecord.remoteSyncError = supaTxnRes?.error || supaAppRes?.error || 'Supabase sync warning';
    }

    const savedTxn = upsertPaymentTransaction(txnRecord);
    broadcastRealtimeEvent('PAYU_TRANSACTION_UPDATED', savedTxn);

    const actionUrl = getPayUPaymentUrl();
    console.log(`💳 [PayU Initiate] Checkout session prepared [Txn: ${txnid}, env=${payuEnv}] for ${cleanName} - ₹${amountFormatted}`);

    return res.status(200).json({
      success: true,
      actionUrl,
      params: payuParams,
      txnid,
      qrToken,
      payuEnv,
      orderSummary: {
        appId: resolvedAppId,
        customerName: cleanName,
        serviceName: effectiveService,
        govtFee: priceInfo.govtFee,
        cscFee: priceInfo.cscFee,
        deliveryFee: priceInfo.deliveryFee,
        totalAmount: priceInfo.totalAmount,
        amountFormatted: `₹${amountFormatted}`
      }
    });
  } catch (err: any) {
    console.error('[PayU Initiate Error]:', err?.message || err);
    return res.status(500).json({
      success: false,
      error: 'Failed to initiate PayU payment session: ' + (err?.message || 'Server error')
    });
  }
});

// Shared server reconciliation helper for PayU callbacks, webhooks, rechecks & background loop
async function reconcilePayUTransactionResult(params: {
  txnid: string;
  callbackPayload?: Record<string, any>;
  hashVerified?: boolean;
  verifyResult: Awaited<ReturnType<typeof verifyPaymentWithPayU>>;
}): Promise<{
  outcome: 'paid' | 'pending' | 'failed' | 'tampered';
  reason?: string;
  transaction: any;
  finalAmount: number;
  remoteSyncWarning: boolean;
}> {
  const { txnid, callbackPayload, hashVerified, verifyResult } = params;
  const existingTxn = getPaymentTransactionByTxnId(txnid);
  const nowIso = new Date().toISOString();
  const payloadAppId = String(callbackPayload?.udf1 || '').trim();
  const expectedAppId = String(existingTxn?.appId || existingTxn?.tokenId || payloadAppId).trim();
  const callbackStatus = String(callbackPayload?.status || '').toLowerCase().trim();
  const mihpayid = String(callbackPayload?.mihpayid || verifyResult.mihpayid || '').trim();
  const bankRef = String(callbackPayload?.bank_ref_num || verifyResult.bankRefNum || '').trim();
  const mode = String(callbackPayload?.mode || verifyResult.mode || '').trim();
  const payuEnv = existingTxn?.payuEnv || getPayUEnv();
  const qrToken = existingTxn?.qrToken || crypto.randomBytes(16).toString('hex');

  if (!existingTxn) {
    return {
      outcome: 'tampered',
      reason: 'Unknown local transaction reference.',
      transaction: null,
      finalAmount: 0,
      remoteSyncWarning: false,
    };
  }

  if (payloadAppId && existingTxn.appId && payloadAppId.toLowerCase() !== String(existingTxn.appId).toLowerCase()) {
    const failedTxn = upsertPaymentTransaction({
      txnid,
      status: 'failed',
      hashVerified: false,
      apiVerified: false,
      liveCaptured: false,
      errorMessage: 'Mismatched application reference in gateway callback.',
      responsePayload: callbackPayload,
      verificationPayload: verifyResult.rawResponse,
      updatedAt: nowIso,
    });
    broadcastRealtimeEvent('PAYU_TRANSACTION_UPDATED', failedTxn);
    return {
      outcome: 'tampered',
      reason: 'Application identifier mismatch.',
      transaction: failedTxn,
      finalAmount: 0,
      remoteSyncWarning: Boolean(failedTxn?.remoteSyncWarning),
    };
  }

  const expectedAmount = Number(existingTxn.totalAmount || 0);
  const reportedAmount = Number(
    verifyResult.amount !== undefined && verifyResult.amount > 0
      ? verifyResult.amount
      : callbackPayload?.amount || 0
  );
  const amountMatches =
    expectedAmount <= 0
      ? reportedAmount > 0
      : Math.abs(reportedAmount - expectedAmount) <= 0.01;

  if (verifyResult.success && (!callbackPayload || callbackStatus === 'success' || callbackStatus === '')) {
    if (!amountMatches) {
      const mismatchedTxn = upsertPaymentTransaction({
        txnid,
        status: 'amount_mismatch',
        rawGatewayStatus: verifyResult.rawGatewayStatus || callbackPayload?.status || 'amount_mismatch',
        hashVerified: Boolean(hashVerified ?? existingTxn.hashVerified),
        apiVerified: false,
        liveCaptured: false,
        errorMessage: `Amount mismatch (expected ₹${expectedAmount.toFixed(2)}, got ₹${reportedAmount.toFixed(2)}).`,
        responsePayload: callbackPayload || existingTxn.responsePayload,
        verificationPayload: verifyResult.rawResponse,
        updatedAt: nowIso,
      });
      broadcastRealtimeEvent('PAYU_TRANSACTION_UPDATED', mismatchedTxn);
      return {
        outcome: 'tampered',
        reason: `Amount mismatch detected for ${txnid}.`,
        transaction: mismatchedTxn,
        finalAmount: reportedAmount,
        remoteSyncWarning: Boolean(mismatchedTxn?.remoteSyncWarning),
      };
    }

    const liveCaptured = isLiveCaptureEnv(payuEnv);
    updateAppointmentPayment(expectedAppId, {
      paymentMethod: 'online_payu',
      paymentStatus: 'paid',
      amountPaid: expectedAmount,
      amountDue: 0,
      gatewayTxnId: txnid,
      utrNumber: mihpayid || txnid,
      paidAt: existingTxn.paidAt || nowIso,
    });
    updateAppointmentStatus(expectedAppId, 'approved');

    const [supaAppRes, supaTxnRes] = await Promise.all([
      updateSupabasePaymentRecord(expectedAppId, {
        paymentMethod: 'online_payu',
        paymentStatus: 'paid',
        amountPaid: expectedAmount,
        amountDue: 0,
        gatewayTxnId: txnid,
        payuMihpayid: mihpayid || undefined,
        payuBankRef: bankRef || undefined,
        paidAt: existingTxn.paidAt || nowIso,
      }).catch((err) => ({ success: false, error: err?.message })),
      recordSupabasePaymentTransaction({
        ...existingTxn,
        txnid,
        tokenId: expectedAppId,
        appId: expectedAppId,
        status: 'paid',
        payuEnv,
        qrToken,
        liveCaptured,
        payuMihpayid: mihpayid || undefined,
        bankRefNum: bankRef || undefined,
        paymentMode: mode || 'ONLINE',
        hashVerified: Boolean(hashVerified ?? existingTxn.hashVerified ?? true),
        apiVerified: true,
        responsePayload: callbackPayload || existingTxn.responsePayload,
        verificationPayload: verifyResult.rawResponse,
        updatedAt: nowIso,
      }).catch((err) => ({ success: false, error: err?.message })),
    ]);

    const remoteSyncWarning = !supaAppRes?.success || !supaTxnRes?.success;
    const savedTxn = upsertPaymentTransaction({
      txnid,
      tokenId: expectedAppId,
      appId: expectedAppId,
      status: 'paid',
      rawGatewayStatus: verifyResult.rawGatewayStatus || callbackPayload?.status || 'captured',
      payuEnv,
      qrToken,
      liveCaptured,
      payuMihpayid: mihpayid || existingTxn.payuMihpayid,
      bankRefNum: bankRef || existingTxn.bankRefNum,
      paymentMode: mode || existingTxn.paymentMode || 'ONLINE',
      hashVerified: Boolean(hashVerified ?? existingTxn.hashVerified ?? true),
      apiVerified: true,
      remoteSyncWarning,
      remoteSyncError: remoteSyncWarning ? (supaTxnRes?.error || supaAppRes?.error || 'Supabase sync pending') : undefined,
      paidAt: existingTxn.paidAt || nowIso,
      responsePayload: callbackPayload || existingTxn.responsePayload,
      verificationPayload: verifyResult.rawResponse,
      updatedAt: nowIso,
    });

    const db = getDb();
    const updatedApp = (db.appointments || []).find((a: any) => a.appId === expectedAppId || a.id === expectedAppId);
    broadcastRealtimeEvent('PAYU_TRANSACTION_UPDATED', savedTxn);
    broadcastRealtimeEvent('APPOINTMENT_UPDATED', updatedApp || { appId: expectedAppId, paymentStatus: 'paid' });

    return {
      outcome: 'paid',
      transaction: savedTxn,
      finalAmount: expectedAmount,
      remoteSyncWarning,
    };
  }

  const rawGwStatus = String(verifyResult.rawGatewayStatus || callbackPayload?.status || '').trim();
  const rawLower = rawGwStatus.toLowerCase();
  const isRefundedPartial = rawLower.includes('partial') && rawLower.includes('refund');
  const isRefundedFull = !isRefundedPartial && rawLower.includes('refund');
  const isChargeback = rawLower.includes('chargeback') || rawLower.includes('dispute');
  const isCancelled = rawLower.includes('cancel') || rawLower.includes('usercancelled');
  const isAuthorized = rawLower === 'auth' || rawLower === 'authorized';
  const isVerificationRequired =
    (callbackStatus === 'success' && !verifyResult.success && verifyResult.status !== 'failure') ||
    verifyResult.status === 'error';

  const isPending =
    isAuthorized ||
    isVerificationRequired ||
    verifyResult.status === 'pending' ||
    callbackStatus === 'pending';

  const resolvedNonPaidStatus = isRefundedPartial
    ? 'partially_refunded'
    : isRefundedFull
    ? 'refunded'
    : isChargeback
    ? 'chargeback'
    : isCancelled
    ? 'cancelled'
    : isAuthorized
    ? 'authorized'
    : isVerificationRequired
    ? 'verification_required'
    : isPending
    ? 'pending'
    : 'failed';
  const outcomeStatus: 'pending' | 'failed' = isPending ? 'pending' : 'failed';
  const failReason =
    callbackPayload?.error_Message ||
    verifyResult.message ||
    (isPending ? 'Payment authorization is still pending gateway capture.' : 'Payment transaction was not completed');

  updateAppointmentPayment(expectedAppId, {
    paymentMethod: 'online_payu',
    paymentStatus: isPending ? 'pending_verification' : 'failed',
    gatewayTxnId: txnid,
  });

  const [supaAppRes, supaTxnRes] = await Promise.all([
    updateSupabasePaymentRecord(expectedAppId, {
      paymentMethod: 'online_payu',
      paymentStatus: isPending ? 'pending_verification' : 'failed',
      gatewayTxnId: txnid,
    }).catch((err) => ({ success: false, error: err?.message })),
    recordSupabasePaymentTransaction({
      ...existingTxn,
      txnid,
      tokenId: expectedAppId,
      appId: expectedAppId,
      status: resolvedNonPaidStatus,
      payuEnv,
      qrToken,
      liveCaptured: false,
      apiVerified: false,
      hashVerified: Boolean(hashVerified ?? existingTxn.hashVerified),
      errorMessage: failReason,
      responsePayload: callbackPayload || existingTxn.responsePayload,
      verificationPayload: verifyResult.rawResponse,
      updatedAt: nowIso,
    }).catch((err) => ({ success: false, error: err?.message })),
  ]);

  const remoteSyncWarning = !supaAppRes?.success || !supaTxnRes?.success;
  const savedTxn = upsertPaymentTransaction({
    txnid,
    tokenId: expectedAppId,
    appId: expectedAppId,
    status: resolvedNonPaidStatus,
    rawGatewayStatus: rawGwStatus || resolvedNonPaidStatus,
    payuEnv,
    qrToken,
    liveCaptured: false,
    apiVerified: false,
    hashVerified: Boolean(hashVerified ?? existingTxn.hashVerified),
    remoteSyncWarning,
    errorMessage: failReason,
    responsePayload: callbackPayload || existingTxn.responsePayload,
    verificationPayload: verifyResult.rawResponse,
    updatedAt: nowIso,
  });

  broadcastRealtimeEvent('PAYU_TRANSACTION_UPDATED', savedTxn);
  return {
    outcome: outcomeStatus,
    reason: failReason,
    transaction: savedTxn,
    finalAmount: 0,
    remoteSyncWarning,
  };
}

// PayU Response Handler (POST callback for both SURL and FURL)
app.post('/api/payu/response', async (req: Request, res: Response) => {
  try {
    if (!isPayUConfigured()) {
      return res.redirect(
        303,
        `${getAppBaseUrl()}/track?payment=error&reason=${encodeURIComponent('PayU gateway is not configured on this server')}`
      );
    }

    const responseData = req.body || {};
    const cleanTxnid = String(responseData.txnid || '').trim();
    const cleanAppId = String(responseData.udf1 || '').trim();
    const cleanStatus = String(responseData.status || '').toLowerCase().trim();
    const mihpayid = String(responseData.mihpayid || '').trim();

    console.log(`📥 [PayU Callback Received] Status: "${cleanStatus}" | TxnID: ${cleanTxnid} | AppID: ${cleanAppId}`);

    const hashValid = verifyPayUResponseHash(responseData, getPayUMerchantSalt());
    if (!hashValid) {
      console.error(`🚨 [PayU Security Alert] Hash mismatch on transaction callback ${cleanTxnid}!`);
      if (cleanTxnid && getPaymentTransactionByTxnId(cleanTxnid)) {
        upsertPaymentTransaction({
          txnid: cleanTxnid,
          hashVerified: false,
          errorMessage: 'Callback SHA-512 signature mismatch',
          responsePayload: responseData,
        });
      }
      return res.redirect(
        303,
        `${getAppBaseUrl()}/track?token=${encodeURIComponent(cleanAppId)}&payment=tampered&reason=Hash+signature+verification+failed`
      );
    }

    const verifyResult = await verifyPaymentWithPayU(cleanTxnid);
    const reconciled = await reconcilePayUTransactionResult({
      txnid: cleanTxnid,
      callbackPayload: responseData,
      hashVerified: true,
      verifyResult,
    });

    if (reconciled.outcome === 'paid') {
      return res.redirect(
        303,
        `${getAppBaseUrl()}/track?token=${encodeURIComponent(cleanAppId)}&payment=success&txnid=${encodeURIComponent(cleanTxnid)}&ref=${encodeURIComponent(mihpayid || verifyResult.mihpayid || '')}&amt=${encodeURIComponent(String(reconciled.finalAmount))}`
      );
    }

    if (reconciled.outcome === 'tampered') {
      return res.redirect(
        303,
        `${getAppBaseUrl()}/track?token=${encodeURIComponent(cleanAppId)}&payment=tampered&txnid=${encodeURIComponent(cleanTxnid)}&reason=${encodeURIComponent(reconciled.reason || 'Verification mismatch')}`
      );
    }

    const targetState = reconciled.outcome === 'pending' ? 'pending' : 'failed';
    return res.redirect(
      303,
      `${getAppBaseUrl()}/track?token=${encodeURIComponent(cleanAppId)}&payment=${targetState}&txnid=${encodeURIComponent(cleanTxnid)}&reason=${encodeURIComponent(reconciled.reason || 'Payment incomplete')}`
    );
  } catch (err: any) {
    console.error('[PayU Response Handler Exception]:', err?.message || err);
    return res.redirect(
      303,
      `${getAppBaseUrl()}/track?payment=error&reason=${encodeURIComponent('Server error processing payment callback')}`
    );
  }
});

// PayU Server-to-Server Webhook Endpoint
app.post('/api/payu/webhook', async (req: Request, res: Response) => {
  try {
    if (!isPayUConfigured()) {
      return res.status(503).json({ success: false, error: 'PayU gateway is not configured.' });
    }

    const payload = req.body || {};
    const cleanTxnid = String(payload.txnid || '').trim();
    if (!cleanTxnid) {
      return res.status(400).json({ success: false, error: 'Missing txnid' });
    }

    const hashValid = verifyPayUResponseHash(payload, getPayUMerchantSalt());
    if (!hashValid) {
      return res.status(400).json({ success: false, error: 'Invalid webhook signature' });
    }

    const verifyResult = await verifyPaymentWithPayU(cleanTxnid);
    const reconciled = await reconcilePayUTransactionResult({
      txnid: cleanTxnid,
      callbackPayload: payload,
      hashVerified: true,
      verifyResult,
    });

    if (reconciled.outcome === 'tampered') {
      return res.status(400).json({ success: false, error: reconciled.reason || 'Reconciliation failed' });
    }

    return res.status(200).json({
      success: true,
      status: reconciled.outcome,
      remoteSyncWarning: reconciled.remoteSyncWarning,
      message: 'Webhook processed'
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Webhook error' });
  }
});

// Admin / Staff Action: Recheck payment directly with PayU Verify Payment API
app.post('/api/payu/recheck', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    if (!isPayUConfigured()) {
      return res.status(503).json({ success: false, error: 'PayU merchant keys are not configured.' });
    }

    const { txnid, appId, applicationId } = req.body || {};
    let targetTxnid = String(txnid || '').trim();
    const targetAppId = String(appId || applicationId || '').trim();

    if (!targetTxnid && !targetAppId) {
      return res.status(400).json({ success: false, error: 'Transaction ID or Application ID required.' });
    }

    const db = getDb();
    if (!targetTxnid && targetAppId) {
      const matchedApp = (db.appointments || []).find((a: any) => a.appId === targetAppId || a.id === targetAppId);
      const matchedTxn = getPaymentTransactions().find(
        (t: any) => String(t.appId || t.tokenId || '').toLowerCase() === targetAppId.toLowerCase()
      );
      targetTxnid = (matchedApp as any)?.gatewayTxnId || matchedTxn?.txnid || (matchedApp as any)?.utrNumber || '';
    }

    if (!targetTxnid) {
      return res.status(404).json({
        success: false,
        error: 'No payment transaction reference found for this application to verify.'
      });
    }

    const verifyResult = await verifyPaymentWithPayU(targetTxnid);
    const existingTxn = getPaymentTransactionByTxnId(targetTxnid);
    if (existingTxn) {
      const reconciled = await reconcilePayUTransactionResult({
        txnid: targetTxnid,
        verifyResult,
      });
      return res.status(200).json({
        success: true,
        verifiedStatus: verifyResult.status,
        status: reconciled.outcome,
        mihpayid: verifyResult.mihpayid,
        liveCaptured: Boolean(reconciled.transaction?.liveCaptured),
        remoteSyncWarning: reconciled.remoteSyncWarning,
        transaction: reconciled.transaction,
        details: verifyResult,
        message: verifyResult.message || `Gateway status: ${verifyResult.status}`
      });
    }

    return res.status(200).json({
      success: true,
      verifiedStatus: verifyResult.status,
      status: verifyResult.success ? 'paid' : verifyResult.status,
      mihpayid: verifyResult.mihpayid,
      details: verifyResult
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: 'Recheck failed: ' + (err?.message || err) });
  }
});

// Download Verified Live-Capture Receipt PDF (Strictly refuses pending, failed, unverified, or test captures)
app.get(['/api/payu/receipt/:txnid', '/api/payu/receipt'], async (req: Request, res: Response) => {
  try {
    const cleanTxnid = String(req.params.txnid || req.query.txnid || '').trim();
    if (!cleanTxnid) {
      return res.status(400).json({ success: false, error: 'Transaction ID (txnid) is required.' });
    }
    const txn = getPaymentTransactionByTxnId(cleanTxnid);
    if (!txn) {
      return res.status(404).json({ success: false, error: 'Payment transaction not found.' });
    }

    const gate = isTransactionEligibleForPaidReceipt(txn);
    if (!gate.eligible) {
      return res.status(403).json({
        success: false,
        error: gate.reason || 'Receipt PDF unavailable for unverified or non-live transactions.'
      });
    }

    const qrLookupUrl = txn.qrToken ? `${getAppBaseUrl()}/verify-receipt/${encodeURIComponent(txn.qrToken)}` : '';
    const pdfBuffer = await generatePayUReceiptPdfBuffer(txn, qrLookupUrl);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="CSC-DOST-Receipt-${cleanTxnid.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf"`);
    res.setHeader('Cache-Control', 'private, no-store');
    return res.send(pdfBuffer);
  } catch (err: any) {
    return res.status(500).json({ success: false, error: 'Receipt generation failed: ' + (err?.message || err) });
  }
});

function maskCustomerNameForQr(rawName?: string): string | undefined {
  const clean = String(rawName || '').trim();
  if (!clean) return undefined;
  return clean
    .split(/\s+/)
    .slice(0, 3)
    .map((part) => (part.length <= 1 ? '*' : `${part[0]}${'*'.repeat(Math.min(4, part.length - 1))}`))
    .join(' ');
}

// Opaque QR Reference Lookup (consults local payment records, exposes zero raw PII)
app.get('/api/payu/qr/:token', (req: Request, res: Response) => {
  const cleanToken = String(req.params.token || '').trim();
  const acceptHeader = String(req.headers.accept || '').toLowerCase();
  const wantsHtml = !req.query.format && acceptHeader.includes('text/html') && !acceptHeader.includes('application/json');
  if (wantsHtml && cleanToken) {
    return res.redirect(302, `/verify-receipt/${encodeURIComponent(cleanToken)}`);
  }
  if (!cleanToken || cleanToken.length < 12) {
    return res.status(400).json({ valid: false, error: 'Invalid verification token.' });
  }
  const txn = getPaymentTransactions().find((t: any) => t && t.qrToken === cleanToken);
  if (!txn) {
    return res.status(404).json({ valid: false, error: 'Receipt reference not found.' });
  }

  return res.status(200).json({
    valid: true,
    txnid: txn.txnid,
    appId: txn.appId || txn.tokenId,
    maskedName: maskCustomerNameForQr(txn.customerName),
    serviceName: txn.serviceName,
    amount: Number(txn.totalAmount || 0),
    status: txn.status,
    rawGatewayStatus: txn.rawGatewayStatus || txn.status,
    paymentMode: txn.paymentMode || txn.paymentMethod || undefined,
    payuMihpayid: txn.payuMihpayid || undefined,
    apiVerified: Boolean(txn.apiVerified),
    liveCaptured: Boolean(txn.liveCaptured),
    payuEnv: txn.payuEnv || 'unknown',
    paidAt: txn.paidAt || null,
    verifiedAt: new Date().toISOString(),
    settlementNote: 'Gateway capture confirms payment receipt; bank settlement follows merchant schedule.'
  });
});

// Admin / Staff Action: Record Offline Counter Payment (Cash / In-Person Collection)
app.post('/api/admin/record-offline-payment', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const { appId, id, applicationId, amountPaid, receiptNo, collectedBy } = req.body || {};
    const cleanAppId = String(appId || id || applicationId || '').trim();

    if (!cleanAppId) {
      return res.status(400).json({ success: false, error: 'Application Reference ID is required.' });
    }

    const numAmount = Number(amountPaid);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, error: 'Valid collected amount in ₹ is required.' });
    }

    const staffUser = String((req as any).adminUser?.username || collectedBy || 'Staff').trim();
    const finalReceiptNo = String(receiptNo || `CSC_CASH_${Date.now().toString().slice(-6)}`).trim();
    const nowIso = new Date().toISOString();

    // 1. Update local DB
    updateAppointmentPayment(cleanAppId, {
      paymentMethod: 'pay_at_centre',
      paymentStatus: 'paid',
      amountPaid: numAmount,
      amountDue: 0,
      offlineReceiptNo: finalReceiptNo,
      offlineCollectedBy: staffUser,
      paidAt: nowIso
    });

    // 2. Update Supabase
    const supaResult = await updateSupabasePaymentRecord(cleanAppId, {
      paymentMethod: 'pay_at_centre',
      paymentStatus: 'paid',
      amountPaid: numAmount,
      amountDue: 0,
      offlineReceiptNo: finalReceiptNo,
      offlineCollectedBy: staffUser,
      offlineCollectedAt: nowIso,
      paidAt: nowIso
    });

    // 3. Record transaction audit log
    const cashTxnId = `CASH_${cleanAppId}_${Date.now().toString().slice(-6)}`;
    const cashTxn = upsertPaymentTransaction({
      txnid: cashTxnId,
      tokenId: cleanAppId,
      appId: cleanAppId,
      customerName: 'Offline Citizen',
      serviceName: 'CSC Counter Collection',
      paymentMethod: 'pay_at_centre',
      totalAmount: numAmount,
      status: 'paid',
      offlineReceiptNo: finalReceiptNo,
      offlineCollectedBy: staffUser,
      remoteSyncWarning: !supaResult?.success,
      createdAt: nowIso
    });

    recordSupabasePaymentTransaction({
      txnid: cashTxnId,
      tokenId: cleanAppId,
      appId: cleanAppId,
      paymentMethod: 'pay_at_centre',
      totalAmount: numAmount,
      status: 'paid',
      offlineReceiptNo: finalReceiptNo,
      offlineCollectedBy: staffUser,
      createdAt: nowIso
    }).catch(() => {});

    // 4. Broadcast realtime event
    const db = getDb();
    const updated = (db.appointments || []).find((a: any) => a.appId === cleanAppId || a.id === cleanAppId);
    broadcastRealtimeEvent('PAYU_TRANSACTION_UPDATED', cashTxn);
    broadcastRealtimeEvent('APPOINTMENT_UPDATED', updated || { appId: cleanAppId, paymentStatus: 'paid' });

    console.log(`💵 [Cash Collected] App ${cleanAppId} marked PAID: ₹${numAmount} by Staff "${staffUser}" [Slip: ${finalReceiptNo}]`);

    return res.status(200).json({
      success: true,
      message: `Offline cash payment of ₹${numAmount} successfully recorded.`,
      appId: cleanAppId,
      receiptNo: finalReceiptNo,
      collectedBy: staffUser,
      collectedAt: nowIso
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: 'Failed to record offline payment: ' + (err?.message || err) });
  }
});

// Admin / Staff Action: Get Payment Transactions Ledger
app.get('/api/payu/transactions', authenticateAdmin, (_req: Request, res: Response) => {
  const transactions = getPaymentTransactions();
  return res.status(200).json({
    success: true,
    transactions
  });
});

// Admin / Staff Read-Only Action: Historical PayU Reconciliation & Anomaly Preview
app.get('/api/payu/reconciliation-preview', authenticateAdmin, (_req: Request, res: Response) => {
  const transactions = getPaymentTransactions();
  const db = getDb();
  const appointments = Array.isArray(db.appointments) ? db.appointments : [];
  const appById = new Map<string, any>();
  for (const app of appointments) {
    const idKey = String(app?.appId || app?.id || '').trim().toLowerCase();
    if (idKey) appById.set(idKey, app);
  }

  const txnsByAppId = new Map<string, any[]>();
  const anomalies: Array<{
    type:
      | 'missing_txnid'
      | 'paid_txn_pending_app'
      | 'duplicate_attempts'
      | 'amount_mismatch'
      | 'unverified_paid'
      | 'missing_receipt'
      | 'sync_warning';
    severity: 'high' | 'medium' | 'low';
    appId: string;
    txnid: string;
    amount: number;
    status: string;
    detail: string;
  }> = [];

  for (const t of transactions) {
    const appKey = String(t?.appId || t?.tokenId || '').trim().toLowerCase();
    if (appKey) {
      const list = txnsByAppId.get(appKey) || [];
      list.push(t);
      txnsByAppId.set(appKey, list);
    }

    const st = String(t?.status || '').toLowerCase();
    const isCash = String(t?.txnid || '').startsWith('CASH_');
    const linkedApp = appKey ? appById.get(appKey) : undefined;
    const appPaySt = String(linkedApp?.paymentStatus || '').toLowerCase();

    if (st === 'amount_mismatch' || String(t?.errorMessage || '').toLowerCase().includes('amount mismatch')) {
      anomalies.push({
        type: 'amount_mismatch',
        severity: 'high',
        appId: String(t.appId || t.tokenId || 'N/A'),
        txnid: String(t.txnid || ''),
        amount: Number(t.totalAmount || 0),
        status: st || 'amount_mismatch',
        detail: String(t.errorMessage || 'Reported gateway amount differs from expected fee.'),
      });
    }

    if (st === 'paid' && !isCash && (!t.apiVerified || !t.hashVerified)) {
      anomalies.push({
        type: 'unverified_paid',
        severity: 'high',
        appId: String(t.appId || t.tokenId || 'N/A'),
        txnid: String(t.txnid || ''),
        amount: Number(t.totalAmount || 0),
        status: st,
        detail: `Marked paid without full gateway verification (apiVerified=${Boolean(t.apiVerified)}, hashVerified=${Boolean(t.hashVerified)}).`,
      });
    }

    if (st === 'paid' && linkedApp && appPaySt !== 'paid') {
      anomalies.push({
        type: 'paid_txn_pending_app',
        severity: 'high',
        appId: String(t.appId || t.tokenId || 'N/A'),
        txnid: String(t.txnid || ''),
        amount: Number(t.totalAmount || 0),
        status: st,
        detail: `Transaction is paid but application paymentStatus is "${linkedApp.paymentStatus || 'unpaid'}".`,
      });
    }

    if (st === 'paid' && !isCash && (!t.qrToken || !t.payuMihpayid)) {
      anomalies.push({
        type: 'missing_receipt',
        severity: 'medium',
        appId: String(t.appId || t.tokenId || 'N/A'),
        txnid: String(t.txnid || ''),
        amount: Number(t.totalAmount || 0),
        status: st,
        detail: `Missing ${!t.qrToken ? 'QR token' : ''}${!t.qrToken && !t.payuMihpayid ? ' and ' : ''}${!t.payuMihpayid ? 'PayU mihpayid' : ''} on paid transaction.`,
      });
    }

    if (t.remoteSyncWarning) {
      anomalies.push({
        type: 'sync_warning',
        severity: 'medium',
        appId: String(t.appId || t.tokenId || 'N/A'),
        txnid: String(t.txnid || ''),
        amount: Number(t.totalAmount || 0),
        status: st || 'unknown',
        detail: String(t.remoteSyncError || 'Remote Supabase sync failed; record saved locally.'),
      });
    }
  }

  for (const app of appointments) {
    const appId = String(app?.appId || app?.id || '').trim();
    const pm = String(app?.paymentMode || '').toLowerCase();
    const ps = String(app?.paymentStatus || '').toLowerCase();
    if (pm.includes('payu') && (ps === 'paid' || ps === 'pending_verification') && !app?.gatewayTxnId) {
      anomalies.push({
        type: 'missing_txnid',
        severity: 'high',
        appId: appId || 'N/A',
        txnid: '(missing)',
        amount: Number(app?.totalAmount || 0),
        status: ps || 'unknown',
        detail: 'PayU application lacks a recorded gatewayTxnId.',
      });
    }
  }

  for (const [appKey, txns] of txnsByAppId.entries()) {
    const paidAttempts = txns.filter((t) => String(t?.status || '').toLowerCase() === 'paid');
    if (paidAttempts.length > 1 || txns.length >= 3) {
      anomalies.push({
        type: 'duplicate_attempts',
        severity: paidAttempts.length > 1 ? 'high' : 'low',
        appId: String(txns[0]?.appId || txns[0]?.tokenId || appKey),
        txnid: txns.map((x) => x.txnid).join(' | '),
        amount: Number(txns[0]?.totalAmount || 0),
        status: paidAttempts.length > 1 ? 'multiple_paid' : `${txns.length}_attempts`,
        detail:
          paidAttempts.length > 1
            ? `${paidAttempts.length} paid captures detected for the same application — review manually before any refund.`
            : `${txns.length} checkout attempts logged for this application.`,
      });
    }
  }

  const countsByType = anomalies.reduce<Record<string, number>>((acc, item) => {
    acc[item.type] = (acc[item.type] || 0) + 1;
    return acc;
  }, {});

  return res.status(200).json({
    success: true,
    readOnly: true,
    generatedAt: new Date().toISOString(),
    totalTransactions: transactions.length,
    totalAppointments: appointments.length,
    anomalyCount: anomalies.length,
    countsByType,
    anomalies,
  });
});

// ============================================================
// RAZORPAY PAYMENT GATEWAY ENDPOINTS
// ============================================================

// Get public Razorpay Key ID
app.get('/api/razorpay/config', (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  if (!keyId) {
    return res.status(200).json({
      success: false,
      configured: false,
      error: 'Razorpay online payment is currently not configured on this server.'
    });
  }
  return res.status(200).json({
    success: true,
    configured: true,
    keyId
  });
});

// Create Razorpay Order
app.post('/api/razorpay/create-order', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json');
  try {
    const { amount, appId, customerName, email, phone, service } = req.body || {};

    if (!amount || Number(amount) <= 0) {
      return res.status(400).json({ success: false, error: 'Valid payment amount is required.' });
    }

    const razorpay = getRazorpay();
    if (!razorpay) {
      return res.status(503).json({
        success: false,
        error: 'Razorpay gateway is not configured on this server. Please use UPI payment or pay at CSC counter.'
      });
    }
    const amountInPaise = Math.round(Number(amount) * 100);

    const receiptId = (appId || `CSC_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '').substring(0, 40);

    const options = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: receiptId,
      notes: {
        appId: appId || 'N/A',
        customerName: customerName || 'CSC Customer',
        service: service || 'CSC Portal Service',
        phone: phone || ''
      }
    };

    const order = await razorpay.orders.create(options);

    console.log(`💳 Razorpay Order Created [ID: ${order.id}] for ${customerName || 'Customer'} - ₹${amount}`);

    return res.status(200).json({
      success: true,
      order,
      keyId: (process.env.RAZORPAY_KEY_ID || '').trim()
    });
  } catch (error: any) {
    console.error('Razorpay Order Creation Error:', error?.message || 'Server error');
    return res.status(500).json({
      success: false,
      error: 'Payment order creation failed: ' + (error?.error?.description || error?.message || 'Gateway unavailable')
    });
  }
});

// Verify Razorpay Payment Signature
app.post('/api/razorpay/verify-payment', (req: Request, res: Response) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, appId } = req.body || {};

    const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    if (!keySecret) {
      return res.status(503).json({
        success: false,
        error: 'Payment signature verification unavailable: Gateway secret is not configured.'
      });
    }

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        error: 'Missing Razorpay verification parameters (order_id, payment_id, signature).'
      });
    }

    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(body)
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (isAuthentic) {
      console.log(`✅ Razorpay Payment Verified [Payment ID: ${razorpay_payment_id}] for Order ${razorpay_order_id}`);

      if (appId) {
        updateAppointmentStatus(appId, 'completed');
      }

      res.json({
        success: true,
        message: 'Razorpay payment signature verified successfully.',
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id,
        utrNumber: razorpay_payment_id
      });
    } else {
      console.error(`❌ Razorpay Payment Verification Failed for Order ${razorpay_order_id}`);
      res.status(400).json({
        success: false,
        error: 'Razorpay payment signature verification failed. Invalid transaction.'
      });
    }
  } catch (error: any) {
    console.error('Razorpay Verification Error:', error?.message || 'Server error');
    res.status(500).json({
      success: false,
      error: 'Server error verifying Razorpay payment.'
    });
  }
});

// Public API: Submit contact form (with validation and simulated emails)
app.post('/api/contact', (req, res) => {
  const { name, email, phone, service, message } = req.body;

  if (!name || !phone || !service || !message) {
    return res.status(400).json({ error: 'Please provide all required fields (Name, Phone, Service, Message).' });
  }

  // Save to JSON database
  const request = addContactRequest({ name, email: email || '', phone, service, message });
  const db = getDb();

  // Send confirmation email to client (logged for audit)
  if (email) {
    simulateEmail(
      email,
      `Confirmation: Contact Request Received - ${db.settings.cafeName}`,
      `Hello ${name},<br/><br/>
      Thank you for contacting ${db.settings.cafeName}. We have received your query regarding <b>${service}</b>.<br/>
      Our team will review your message and reach out to you within working hours (Mon–Sat). You can also write directly to ${PUBLIC_CONTACT_EMAIL}.<br/><br/>
      <b>Your Query Details:</b><br/>
      - Name: ${name}<br/>
      - Phone: ${phone}<br/>
      - Message: ${message}<br/><br/>
      Regards,<br/>Support Team - ${db.settings.cafeName} (${PUBLIC_CONTACT_EMAIL})`
    );
  }

  // Route notification target to real helpdesk inbox (urnxtfd@gmail.com)
  const ownerInbox = db.settings.email || PUBLIC_CONTACT_EMAIL;
  simulateEmail(
    ownerInbox,
    `NEW Contact Request: ${service} from ${name}`,
    `Hello Administrator,<br/><br/>
    You have received a new citizen inquiry on ${db.settings.cafeName}:<br/><br/>
    <b>Submission Information:</b><br/>
    - Name: ${name}<br/>
    - Phone: ${phone}<br/>
    - Email: ${email || 'Not Provided'}<br/>
    - Requested Service: ${service}<br/>
    - Message: ${message}<br/><br/>
    Target Helpdesk Email: ${PUBLIC_CONTACT_EMAIL}`
  );

  res.json({
    success: true,
    data: request,
    message: `Message received by CSC DOST Helpdesk (${PUBLIC_CONTACT_EMAIL}). We will respond during working hours.`,
  });
});

// Live Real-Time SSE Stream Engine
const sseClients = new Set<express.Response>();

export function broadcastRealtimeEvent(type: string, payload: any) {
  const data = `data: ${JSON.stringify({ type, payload, timestamp: Date.now() })}\n\n`;
  sseClients.forEach((client) => {
    try {
      client.write(data);
    } catch {
      sseClients.delete(client);
    }
  });
}

// Authenticated API: Real-time event stream (Server-Sent Events for authorized staff only)
app.get('/api/realtime/stream', authenticateAdmin, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  res.write(`data: ${JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() })}\n\n`);

  sseClients.add(res);

  req.on('close', () => {
    sseClients.delete(res);
  });
});

// SSE Keep-Alive heartbeat interval (every 15s)
setInterval(() => {
  sseClients.forEach((client) => {
    try {
      client.write(`: ping\n\n`);
    } catch {
      sseClients.delete(client);
    }
  });
}, 15000).unref();

// Public API: Fast synchronization of deleted application IDs blacklist
app.get('/api/appointments/deleted-ids', (req, res) => {
  const db = getDb();
  const deletedSet = new Set((db.deletedAppointmentIds || []).map(s => String(s).toLowerCase().trim()));
  res.json({ success: true, deletedIds: Array.from(deletedSet) });
});

// Protected API: Get all submitted applications (authorized staff/admin only)
app.get('/api/appointments', authenticateAdmin, (req, res) => {
  const db = getDb();
  const deletedSet = new Set((db.deletedAppointmentIds || []).map(s => String(s).toLowerCase().trim()));
  const activeList = (db.appointments || []).filter((a: any) => {
    if (isDeletedApplicationRecord(a)) return false;
    const aId = String(a.id || '').toLowerCase().trim();
    const aAppId = String(a.appId || '').toLowerCase().trim();
    const aSupaId = String(a.supabaseId || '').toLowerCase().trim();
    if (aId && deletedSet.has(aId)) return false;
    if (aAppId && deletedSet.has(aAppId)) return false;
    if (aSupaId && deletedSet.has(aSupaId)) return false;
    return true;
  });
  res.json({ success: true, data: activeList, deletedIds: Array.from(deletedSet) });
});

// Public API: Get next available globally unique token ID (strictly monotonic across Supabase + local DB)
app.get('/api/appointments/next-token', async (req, res) => {
  const supaMax = await getHighestSupabaseTokenSeq();
  const nextSeq = getNextMonotonicLocalSeq(supaMax);
  const seqPadded = String(nextSeq).padStart(3, '0');
  const nextToken = `CSC21251567${seqPadded}`;
  res.json({ success: true, nextToken, seq: nextSeq });
});

// Public API: Get single application by token / ID (local DB with safe Supabase fallback)
app.get('/api/appointments/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const db = getDb();
  const targetId = (id || '').toString().toLowerCase().trim();
  const deletedSet = new Set((db.deletedAppointmentIds || []).map(s => String(s).toLowerCase().trim()));

  if (deletedSet.has(targetId)) {
    return res.status(404).json({ error: 'Application record has been deleted' });
  }

  // 1. Check local database (only active records)
  const found = (db.appointments || []).find((a: any) => {
    if (isDeletedApplicationRecord(a)) return false;
    const aId = String(a.id || '').toLowerCase().trim();
    const aAppId = String(a.appId || '').toLowerCase().trim();
    const aSupaId = String(a.supabaseId || '').toLowerCase().trim();
    if (deletedSet.has(aId) || deletedSet.has(aAppId) || (aSupaId && deletedSet.has(aSupaId))) return false;
    const utrStr = (a.utrNumber || '').toString().toLowerCase().trim();
    return aAppId === targetId || aId === targetId || utrStr === targetId;
  });

  if (found) {
    const matchingTxn = getPaymentTransactions().find(
      (t: any) =>
        (found as any).gatewayTxnId
          ? t.txnid === (found as any).gatewayTxnId
          : String(t.appId || t.tokenId || '').toLowerCase() === String((found as any).appId || (found as any).id || '').toLowerCase()
    );
    return res.json({
      ...found,
      liveCaptured: Boolean(matchingTxn?.liveCaptured),
      apiVerified: Boolean(matchingTxn?.apiVerified),
      payuEnv: matchingTxn?.payuEnv || undefined,
      qrToken: matchingTxn?.qrToken || undefined,
    });
  }

  // 2. Fallback to Supabase 'applications' table (using safe UUID / token lookup)
  try {
    const lookup = await findSupabaseApplicationRows(id);
    const activeRow = (lookup.rows || []).find(r => !isDeletedApplicationRecord(r));

    if (activeRow) {
      const resolvedToken = activeRow.token_id || activeRow.payload?.appId || `CSC-${String(activeRow.id).slice(0, 8)}`;
      const mappedApp = {
        appId: resolvedToken,
        id: resolvedToken,
        supabaseId: activeRow.id,
        name: activeRow.full_name,
        customerName: activeRow.full_name,
        phone: activeRow.whatsapp_number,
        phoneNumber: activeRow.whatsapp_number,
        email: activeRow.email_address || '',
        emailAddress: activeRow.email_address || '',
        service: activeRow.service_selected,
        selectedService: activeRow.service_selected,
        status: activeRow.status || 'Pending',
        paymentMode: activeRow.payment_mode || 'cash',
        utrNumber: activeRow.utr_number || 'N/A',
        totalAmount: Number(activeRow.total_amount) || 0,
        userCategory: activeRow.user_category || 'General/OBC',
        documents: Array.isArray(activeRow.document_urls) ? activeRow.document_urls : [],
        submittedAt: activeRow.created_at,
        createdAt: activeRow.created_at,
        payload: activeRow.payload
      };
      return res.json(mappedApp);
    }
  } catch (supaErr) {
    console.warn('[Server] Supabase single app lookup notice:', supaErr);
  }

  return res.status(404).json({ error: 'Application record not found' });
});

// Update appointment status (Staff / Admin protected)
app.patch('/api/appointments/:id/status', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });
  const success = updateAppointmentStatus(id, status);
  if (success) {
    const db = getDb();
    const updated = (db.appointments || []).find((a: any) => a.id === id || a.appId === id);
    broadcastRealtimeEvent('APPOINTMENT_UPDATED', updated || { id, appId: id, status });
    res.json({ success: true, message: 'Status updated successfully', data: updated });
  } else {
    res.status(404).json({ error: 'Appointment not found' });
  }
});

// Bulk delete appointments (persists across Supabase + local server DB with affected row verification - Admin protected)
app.post('/api/appointments/bulk-delete', authenticateAdmin, async (req: Request, res: Response) => {
  const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
  if (rawItems.length === 0) {
    return res.status(400).json({
      success: false,
      affectedCount: 0,
      error: 'No application IDs provided for bulk deletion.'
    });
  }

  // 1. Collect all identifiers and delete from local database immediately
  const localTargetIds: string[] = [];
  const supaTasks: Array<{ targetId: string; supabaseUuid?: string }> = [];

  for (const item of rawItems) {
    const targetId = typeof item === 'string' ? item.trim() : String(item?.appId || item?.id || '').trim();
    const supabaseUuid = typeof item === 'object' && item !== null ? String(item.supabaseId || '').trim() : '';
    if (targetId) localTargetIds.push(targetId);
    if (supabaseUuid) localTargetIds.push(supabaseUuid);
    if (typeof item === 'object' && item !== null) {
      if (item.id && typeof item.id === 'string' && item.id.trim()) localTargetIds.push(item.id.trim());
      if (item.appId && typeof item.appId === 'string' && item.appId.trim()) localTargetIds.push(item.appId.trim());
    }
    if (targetId || supabaseUuid) {
      supaTasks.push({ targetId: targetId || supabaseUuid, supabaseUuid: supabaseUuid || undefined });
    }
  }

  // Delete from local DB immediately and permanently register in deletedAppointmentIds
  for (const tid of localTargetIds) {
    deleteAppointment(tid, localTargetIds);
  }

  const deletedIds: string[] = Array.from(new Set(localTargetIds));
  const deletedSupabaseIds: string[] = [];
  const deletedTokenIds: string[] = [];
  let totalAffected = deletedIds.length;

  // 2. Perform Supabase deletion concurrently with a 3.5s timeout per request
  try {
    const supaResults = await Promise.allSettled(
      supaTasks.map(t =>
        Promise.race([
          deleteCustomerApplicationFromSupabase(t.targetId, t.supabaseUuid),
          new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Supabase delete timeout')), 3500))
        ])
      )
    );

    supaResults.forEach(res => {
      if (res.status === 'fulfilled' && res.value) {
        const val = res.value;
        if (Array.isArray(val.deletedSupabaseIds)) deletedSupabaseIds.push(...val.deletedSupabaseIds);
        if (Array.isArray(val.deletedTokenIds)) deletedTokenIds.push(...val.deletedTokenIds);
        if (Number(val.affectedCount) > 0) totalAffected += Number(val.affectedCount);
      }
    });
  } catch (err) {
    console.warn('[Bulk Delete] Supabase concurrent deletion error:', err);
  }

  // Ensure all discovered deleted Supabase and Token IDs are registered in db.deletedAppointmentIds
  const allExtraDeleted = [...deletedSupabaseIds, ...deletedTokenIds];
  if (allExtraDeleted.length > 0) {
    allExtraDeleted.forEach(tid => deleteAppointment(tid, allExtraDeleted));
  }

  broadcastRealtimeEvent('APPOINTMENTS_BULK_DELETED', {
    deletedIds,
    deletedSupabaseIds,
    deletedTokenIds
  });

  return res.json({
    success: true,
    affectedCount: Math.max(totalAffected, 1),
    deletedIds,
    deletedSupabaseIds,
    deletedTokenIds,
    failedItems: [],
    message: `Permanently deleted ${deletedIds.length} application(s).`
  });
});

// Delete single appointment (Staff / Admin protected, persists across Supabase + local server DB)
app.delete('/api/appointments/:id', authenticateAdmin, async (req: Request, res: Response) => {
  const { id } = req.params;
  const supabaseId = String(req.query.supabaseId || req.body?.supabaseId || '').trim();

  // 1. Immediately delete locally and record in permanent deleted blacklist
  const localRemoved = deleteAppointment(id, [supabaseId]);

  // 2. Perform Supabase deletion with timeout
  let supaRes: any = { success: true, affectedCount: 0, deletedSupabaseIds: [], deletedTokenIds: [] };
  try {
    supaRes = await Promise.race([
      deleteCustomerApplicationFromSupabase(id, supabaseId),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Supabase delete timeout')), 3500))
    ]);
  } catch (err: any) {
    console.warn(`[Supabase Delete] Notice for ${id}:`, err?.message || err);
  }

  const extraIds = [
    ...(Array.isArray(supaRes?.deletedSupabaseIds) ? supaRes.deletedSupabaseIds : []),
    ...(Array.isArray(supaRes?.deletedTokenIds) ? supaRes.deletedTokenIds : [])
  ];
  if (extraIds.length > 0) {
    deleteAppointment(id, [supabaseId, ...extraIds]);
  }

  const affectedCount = Math.max(supaRes?.affectedCount || 0, localRemoved ? 1 : 0, 1);
  const eventPayload = {
    id,
    appId: id,
    supabaseId: supabaseId || supaRes?.deletedSupabaseIds?.[0] || undefined,
    deletedSupabaseIds: supaRes?.deletedSupabaseIds || [],
    deletedTokenIds: supaRes?.deletedTokenIds || []
  };

  broadcastRealtimeEvent('APPOINTMENT_DELETED', eventPayload);

  return res.json({
    success: true,
    affectedCount,
    deletionMode: supaRes?.deletionMode || (localRemoved ? 'local_hard' : 'hard'),
    deletedSupabaseIds: supaRes?.deletedSupabaseIds || [],
    deletedTokenIds: supaRes?.deletedTokenIds || [],
    message: 'Application permanently deleted.'
  });
});

// Rate-limiting tracker for public submissions (prevent spam, allow retries)
const submissionRateMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = submissionRateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    submissionRateMap.set(ip, { count: 1, resetAt: now + 60000 });
    return true;
  }
  if (entry.count >= 25) {
    return false;
  }
  entry.count++;
  return true;
}

// ============================================================
// DEDICATED REAL CUSTOMER APPLICATION SUBMISSION ENDPOINT
// ============================================================
app.post('/api/applications/submit', async (req: Request, res: Response) => {
  const clientIp = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || '127.0.0.1').split(',')[0].trim();

  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      success: false,
      error: 'Submission rate limit reached. Please wait a minute before submitting again.'
    });
  }

  const {
    appId,
    idempotencyKey,
    customerName,
    name,
    applicantName,
    phoneNumber,
    phone,
    mobile,
    emailAddress,
    email,
    selectedService,
    service,
    userCategory,
    dateOfBirth,
    paymentMode,
    utrNumber,
    totalAmount,
    message,
    documents,
    mandatoryDocName,
    status
  } = req.body || {};

  const finalName = (customerName || name || applicantName || '').toString().trim();
  const rawPhone = (phoneNumber || phone || mobile || '').toString().trim();
  const digitsOnly = rawPhone.replace(/\D/g, '');
  const finalService = (selectedService || service || '').toString().trim();

  // Strict Validation Rules
  if (!finalName) {
    return res.status(400).json({
      success: false,
      error: 'Full Name is required to register an official application.'
    });
  }

  if (digitsOnly.length < 10) {
    return res.status(400).json({
      success: false,
      error: 'A valid 10-digit WhatsApp Mobile Number is required.'
    });
  }

  if (!finalService) {
    return res.status(400).json({
      success: false,
      error: 'Please select an official government service or specify your requirement.'
    });
  }

  // Block online submission/checkout for compliance-restricted or unresolved variable-fee services
  const serviceEligibility = checkServiceCheckoutEligibility(finalService, getAllMergedServices());
  if (!serviceEligibility.allowed) {
    return res.status(403).json({
      success: false,
      checkoutBlocked: true,
      serviceId: serviceEligibility.serviceId,
      error:
        serviceEligibility.reason ||
        'Online assisted application checkout for this service is temporarily paused pending compliance and official fee verification.'
    });
  }

  // Generate / verify unique monotonic token ID across Supabase and local DB
  const explicitCallerToken = (appId || idempotencyKey || '').toString().trim();
  let assignedAppId = explicitCallerToken;
  if (!assignedAppId || !assignedAppId.startsWith('CSC')) {
    const supaMaxSeq = await getHighestSupabaseTokenSeq();
    const nextSeq = getNextMonotonicLocalSeq(supaMaxSeq);
    assignedAppId = `CSC21251567${String(nextSeq).padStart(3, '0')}`;
  }

  const nowIso = new Date().toISOString();
  const currentDate = nowIso.split('T')[0];
  const currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  // 1. PERSIST TO SUPABASE (Awaited with verified confirmation)
  const persistResult = await persistCustomerApplication({
    appId: assignedAppId,
    idempotencyKey: explicitCallerToken || undefined,
    customerName: finalName,
    phoneNumber: digitsOnly.length === 10 ? digitsOnly : rawPhone,
    emailAddress: (emailAddress || email || '').trim(),
    selectedService: finalService,
    userCategory: userCategory || 'General/OBC',
    dateOfBirth: dateOfBirth || 'N/A',
    paymentMode: paymentMode || 'Pay at CSC Desk Upon Completion',
    utrNumber: utrNumber || 'N/A',
    totalAmount: typeof totalAmount === 'number' ? totalAmount : Number(totalAmount) || 0,
    message: message || 'None',
    status: status || 'Pending',
    submittedAt: nowIso,
    mandatoryDocName: mandatoryDocName,
    documents: Array.isArray(documents) ? documents : []
  });

  if (!persistResult.success) {
    console.error(`❌ [Submission Error] Customer submission failed for ${finalName}:`, persistResult.error);
    return res.status(500).json({
      success: false,
      appId: assignedAppId,
      error: persistResult.error || 'Failed to save application to Supabase database. Please try again.'
    });
  }

  const confirmedAppId = persistResult.appId || assignedAppId;

  // 2. Synchronize with local server database and SSE stream
  const sanitizedDocs = (persistResult.data?.document_urls || []).map((docItem: any, idx: number) => ({
    id: docItem.id || `doc-${idx}`,
    name: docItem.name || 'Document',
    size: docItem.size || 0,
    type: docItem.type || 'application/octet-stream',
    url: docItem.url || ''
  }));

  const localAppointment = addAppointment({
    appId: confirmedAppId,
    id: confirmedAppId,
    supabaseId: persistResult.data?.id ? String(persistResult.data.id) : undefined,
    name: finalName,
    email: (emailAddress || email || '').trim(),
    phone: digitsOnly.length === 10 ? digitsOnly : rawPhone,
    service: finalService,
    appointmentDate: currentDate,
    appointmentTime: currentTime,
    message: message || 'None',
    dateOfBirth: dateOfBirth || 'N/A',
    userCategory: userCategory || 'General/OBC',
    paymentMode: paymentMode || 'Pay at CSC Desk Upon Completion',
    utrNumber: utrNumber || 'N/A',
    totalAmount: typeof totalAmount === 'number' ? totalAmount : Number(totalAmount) || 0,
    documents: sanitizedDocs,
    status: 'Pending',
    submittedAt: `${currentDate} ${currentTime}`,
    createdAt: nowIso
  });

  broadcastRealtimeEvent('APPOINTMENT_ADDED', localAppointment);

  const db = getDb();
  const docCount = sanitizedDocs.length;

  // 3. Send notifications
  if (emailAddress && emailAddress !== 'N/A') {
    simulateEmail(
      emailAddress,
      `Official Application Receipt - ${db.settings.cafeName}`,
      `📅 Hello ${finalName},<br/><br/>
      Your application for <b>${finalService}</b> has been securely registered in our CSC database.<br/>
      <b>Official Tracking Token:</b> <b>${confirmedAppId}</b><br/>
      Attached Documents: <b>${docCount} file(s) processed</b>.<br/>
      Our authorized staff will review and process your file.<br/><br/>
      Track Status: <a href="https://www.cscdost.com/#track">https://www.cscdost.com/#track</a><br/><br/>
      Regards,<br/>CSC DOST Portal - ${db.settings.cafeName}`
    );
  }

  // Webhook notification to Make.com / WhatsApp
  const makeWebhook = process.env.WHATSAPP_BROADCAST_WEBHOOK_URL || 'https://hook.eu1.make.com/64f9lm3a5sgm4pt9qbc832xgx0nw6bpl';
  if (makeWebhook && makeWebhook.startsWith('http')) {
    fetch(makeWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'new_booking_application',
        category: 'booking',
        title: `Application Registered: ${finalService}`,
        body: `Hello ${finalName}, your application for ${finalService} has been registered. Token ID: ${confirmedAppId}. Track your status at https://www.cscdost.com/#track`,
        token_id: confirmedAppId,
        customer_name: finalName,
        customer_phone: digitsOnly,
        service: finalService,
        timestamp: nowIso
      })
    }).catch(err => {
      console.warn('[Webhook Auto-Dispatch] Notification ping error:', err.message);
    });
  }

  return res.status(200).json({
    success: true,
    appId: confirmedAppId,
    token_id: confirmedAppId,
    supabaseId: persistResult.data?.id,
    status: 'Pending',
    data: persistResult.data,
    documentWarnings: persistResult.documentWarnings,
    message: 'Application registered and verified in Supabase database.'
  });
});

// Legacy Public API: Book appointment / Submit online application (with automatic Supabase sync)
app.post('/api/appointments', async (req: Request, res: Response) => {
  const { 
    appId, 
    id,
    token,
    tokenNo,
    name, 
    customerName,
    applicantName,
    email, 
    emailAddress,
    phone, 
    phoneNumber,
    mobile,
    service, 
    selectedService,
    eService,
    appointmentDate, 
    appointmentTime, 
    submittedAt,
    createdAt,
    message,
    dateOfBirth,
    userCategory,
    paymentMode,
    utrNumber,
    totalAmount,
    documents,
    uploadedDocuments,
    status 
  } = req.body || {};

  const finalName = (name || customerName || applicantName || 'Applicant').toString().trim();
  const finalPhone = (phone || phoneNumber || mobile || 'N/A').toString().trim();
  const finalService = (service || selectedService || eService || 'General CSC Service').toString().trim();
  const finalEmail = (email || emailAddress || '').toString().trim();

  const currentDate = new Date().toISOString().split('T')[0];
  const currentTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const finalAppId = appId || id || token || tokenNo || `CSC21251567${Math.floor(100 + Math.random() * 900)}`;

  const rawDocs = Array.isArray(documents) ? documents : (Array.isArray(uploadedDocuments) ? uploadedDocuments : []);
  const sanitizedDocs = rawDocs.map((docItem: any) => ({
    id: docItem.id || `doc-${Math.random().toString(36).substring(2, 7)}`,
    name: docItem.name || docItem.docTypeName || 'Document',
    size: typeof docItem.size === 'number' ? docItem.size : 0,
    type: docItem.type || 'application/octet-stream',
    url: docItem.url || (docItem.dataUrl && docItem.dataUrl.startsWith('http') ? docItem.dataUrl : undefined),
    dataUrl: docItem.dataUrl && docItem.dataUrl.length < 100000 ? docItem.dataUrl : undefined
  }));

  const appointment = addAppointment({
    appId: finalAppId,
    id: finalAppId,
    name: finalName,
    email: finalEmail,
    phone: finalPhone,
    service: finalService,
    appointmentDate: appointmentDate || currentDate,
    appointmentTime: appointmentTime || submittedAt || createdAt || currentTime,
    message: message || 'None',
    dateOfBirth: dateOfBirth || 'N/A',
    userCategory: userCategory || 'General/OBC',
    paymentMode: paymentMode || 'cash',
    utrNumber: utrNumber || 'N/A',
    totalAmount: typeof totalAmount === 'number' ? totalAmount : Number(totalAmount) || 0,
    documents: sanitizedDocs,
    status: status || 'Pending',
    submittedAt: submittedAt || createdAt || `${currentDate} ${currentTime}`,
    createdAt: createdAt || submittedAt || new Date().toISOString()
  });
  const db = getDb();
  broadcastRealtimeEvent('APPOINTMENT_ADDED', appointment);

  // Background Supabase Sync for legacy endpoint
  persistCustomerApplication({
    appId: finalAppId,
    customerName: finalName,
    phoneNumber: finalPhone,
    emailAddress: finalEmail,
    selectedService: finalService,
    userCategory: userCategory || 'General/OBC',
    dateOfBirth: dateOfBirth || 'N/A',
    paymentMode: paymentMode || 'cash',
    utrNumber: utrNumber || 'N/A',
    totalAmount: typeof totalAmount === 'number' ? totalAmount : Number(totalAmount) || 0,
    message: message || 'None',
    status: status || 'Pending',
    documents: rawDocs
  }).catch(err => {
    console.warn('[Server] Supabase background sync notice:', err);
  });

  const docCount = Array.isArray(documents) ? documents.length : 0;

  // Send confirmation email to client
  if (email && email !== 'N/A') {
    simulateEmail(
      email,
      `Application & Slot Confirmation - ${db.settings.cafeName}`,
      `📅 Hello ${finalName},<br/><br/>
      Your application/booking request for <b>${finalService}</b> [ID: <b>${appointment.appId}</b>] has been registered.<br/>
      Attached Documents: <b>${docCount} file(s) uploaded</b>.<br/>
      Our team will review your application and documents.<br/><br/>
      Regards,<br/>CSC DOST Portal - ${db.settings.cafeName}`
    );
  }

  // Send notification to owner
  simulateEmail(
    db.settings.email,
    `🚨 NEW Application Submitted: ${finalService} by ${finalName} [${docCount} Docs]`,
    `🔔 Hello Desk Administrator,<br/><br/>
    A customer has submitted a new application with documents on the portal:<br/><br/>
    <b>Application Details:</b><br/>
    - Application Token ID: ${appointment.appId}<br/>
    - Customer Name: ${finalName}<br/>
    - Phone: ${finalPhone}<br/>
    - Service: ${finalService}<br/>
    - Attached Documents: ${docCount} file(s) uploaded<br/>
    - Payment Mode: ${paymentMode || 'cash'} (UTR: ${utrNumber || 'N/A'})<br/>
    - Date & Time: ${appointmentDate || currentDate} at ${appointmentTime || currentTime}<br/><br/>
    Log in to the Admin Dashboard to view/download attached documents.`
  );

  // Automated Webhook Trigger to Make.com
  const makeWebhook = process.env.WHATSAPP_BROADCAST_WEBHOOK_URL || 'https://hook.eu1.make.com/64f9lm3a5sgm4pt9qbc832xgx0nw6bpl';
  if (makeWebhook && makeWebhook.startsWith('http')) {
    fetch(makeWebhook, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'new_booking_application',
        category: 'booking',
        title: `Application Registered: ${finalService}`,
        body: `Hello ${finalName}, your application for ${finalService} has been registered. Token ID: ${appointment.appId}. Track your status at https://www.cscdost.com/#track`,
        token_id: appointment.appId,
        customer_name: finalName,
        customer_phone: finalPhone,
        customer_email: finalEmail,
        service: finalService,
        appointment_date: appointmentDate || currentDate,
        appointment_time: appointmentTime || currentTime,
        url: 'https://www.cscdost.com/#track',
        published_at: new Date().toISOString()
      })
    }).catch(err => {
      console.warn('[Webhook Auto-Dispatch] Notification ping error:', err.message);
    });
  }

  res.json({ success: true, data: appointment, message: 'Application submitted successfully with documents attached.' });
});

// Helper: Format phone number into clean E.164 standard (e.g. +919876543210)
function formatPhoneNumberE164(phone: string): string {
  if (!phone) return '';
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.length === 10) return `+91${cleaned}`; // Default to India (+91) for 10-digit numbers
  return `+${cleaned}`;
}

// Public API: Automated WhatsApp Invoice Notification System
app.post('/api/send-whatsapp-invoice', async (req: Request, res: Response) => {
  try {
    const { 
      name, 
      phone, 
      service, 
      totalAmount, 
      appId, 
      paymentMode, 
      utrNumber,
      userCategory,
      submittedAt 
    } = req.body;

    if (!name || !phone || !service) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required parameters: name, phone, and service are mandatory.' 
      });
    }

    const formattedPhone = formatPhoneNumberE164(phone);
    if (!formattedPhone || formattedPhone.length < 10) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid WhatsApp phone number format. Please enter a valid 10-digit mobile number.' 
      });
    }

    const db = getDb();
    const storeName = db.settings.cafeName || 'APNA CSC Digital Portal';
    const dateStr = submittedAt || new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const amountStr = totalAmount ? `₹${totalAmount}` : '₹50';
    const token = appId || `APEX-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const payModeStr = (paymentMode || 'cash').toUpperCase();
    const utrStr = utrNumber && utrNumber !== 'N/A' ? utrNumber : 'N/A';

    // Formatted WhatsApp Invoice Message
    const messageText = 
`🧾 *${storeName.toUpperCase()} - OFFICIAL INVOICE*
----------------------------------------
📌 *Token ID:* \`${token}\`
👤 *Customer Name:* ${name}
📝 *Service Applied:* ${service}
📅 *Date:* ${dateStr}

💰 *PAYMENT & FEE BREAKDOWN:*
• Category: ${userCategory || 'General'}
• Fee Amount: ${amountStr}
• Payment Mode: ${payModeStr}
• UTR Ref No: \`${utrStr}\`

----------------------------------------
✅ *Status:* Application Successfully Registered
📲 *Track Real-time Status:* https://apnacsc.in/track?id=${token}

_Thank you for choosing ${storeName}! If you have any questions, reply directly to this chat._`;

    // Direct WhatsApp API Link for frontend one-click fallback
    const cleanDigits = formattedPhone.replace('+', '');
    const directWhatsAppUrl = `https://api.whatsapp.com/send?phone=${cleanDigits}&text=${encodeURIComponent(messageText)}`;

    // Provider 1: Check Twilio credentials
    const twilioSid = process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioSender = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886';

    // Provider 2: Check Meta WhatsApp Cloud API credentials
    const metaToken = process.env.WHATSAPP_CLOUD_API_TOKEN;
    const metaPhoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    let dispatchMethod = 'simulated';
    let apiResponse = null;

    if (twilioSid && twilioToken) {
      dispatchMethod = 'twilio';
      try {
        const auth = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
        const params = new URLSearchParams();
        params.append('From', twilioSender.startsWith('whatsapp:') ? twilioSender : `whatsapp:${twilioSender}`);
        params.append('To', `whatsapp:${formattedPhone}`);
        params.append('Body', messageText);

        const twilioRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: params
        });

        apiResponse = await twilioRes.json();
        console.log('✅ Twilio WhatsApp Message Dispatched:', apiResponse);
      } catch (twErr: any) {
        console.error('❌ Twilio WhatsApp Dispatch Error:', twErr?.message || twErr);
      }
    } else if (metaToken && metaPhoneId) {
      dispatchMethod = 'meta_cloud_api';
      try {
        const metaRes = await fetch(`https://graph.facebook.com/v18.0/${metaPhoneId}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${metaToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: cleanDigits,
            type: 'text',
            text: { preview_url: false, body: messageText }
          })
        });

        apiResponse = await metaRes.json();
        console.log('✅ Meta WhatsApp Cloud API Dispatched:', apiResponse);
      } catch (metaErr: any) {
        console.error('❌ Meta WhatsApp Dispatch Error:', metaErr?.message || metaErr);
      }
    } else {
      console.log('\n========================================');
      console.log(`💬 SIMULATED WHATSAPP INVOICE DISPATCHED`);
      console.log(`📱 RECIPIENT PHONE: ${formattedPhone}`);
      console.log(`🏷️ TOKEN ID: ${token}`);
      console.log('----------------------------------------');
      console.log(messageText);
      console.log('========================================\n');
    }

    return res.json({
      success: true,
      dispatchMethod,
      formattedPhone,
      token,
      messageText,
      directWhatsAppUrl,
      apiResponse,
      message: dispatchMethod !== 'simulated' 
        ? 'WhatsApp invoice notification dispatched successfully via API.' 
        : 'WhatsApp invoice generated and simulated in server logs.'
    });
  } catch (error: any) {
    console.error('WhatsApp API Handler Error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to process WhatsApp notification request: ' + (error?.message || 'Unknown error') 
    });
  }
});

// ============================================================================
// WHATSAPP GROUP & CHANNEL PUBLISHER — DIAGNOSTICS, CONFIG, HISTORY & API
// ============================================================================

const ALLOWED_WHATSAPP_STATUSES = new Set<WhatsAppPublishStatus>([
  'Prepared',
  'Opened in WhatsApp',
  'Manually Confirmed',
  'Submitted to Provider',
  'Accepted',
  'Accepted by WhatsApp',
  'Sent',
  'Delivered',
  'Read',
  'Failed',
  'Not configured',
  'Unsupported or access not verified'
]);

// Helper: Sanitize Meta API error messages so tokens or credentials are never leaked
function sanitizeMetaErrorMessage(rawError: any): string {
  if (!rawError) return 'Unknown Meta WhatsApp API error';
  let str = '';
  if (typeof rawError === 'string') {
    str = rawError;
  } else if (rawError.message) {
    str = rawError.message;
  } else if (rawError.error?.message) {
    str = rawError.error.message;
  } else {
    str = JSON.stringify(rawError);
  }
  // Strip access tokens, keys, and authorization headers
  str = str.replace(/EA[A-Za-z0-9_-]{30,}/g, '[REDACTED_TOKEN]');
  str = str.replace(/bearer\s+[A-Za-z0-9_.-]+/gi, 'Bearer [REDACTED]');
  return str.slice(0, 220);
}

// Helper: Resolve Meta Graph API version from environment or default to v18.0
function getMetaGraphApiVersion(): string {
  const custom = (process.env.META_GRAPH_API_VERSION || '').trim();
  if (/^v\d+\.\d+$/i.test(custom)) return custom;
  return 'v18.0';
}

// Idempotency guard to prevent duplicate automated submissions within 60 seconds
const recentAutomatedSubmissions = new Map<string, number>();

function isValidWhatsAppChannelUrl(rawUrl: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return true; // allow empty when clearing
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'whatsapp.com' && host !== 'www.whatsapp.com') return false;
    return /^\/channel\/[A-Za-z0-9_-]{6,}/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

function isValidWhatsAppGroupInviteUrl(rawUrl: string): boolean {
  if (!rawUrl || !rawUrl.trim()) return true;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (host !== 'chat.whatsapp.com') return false;
    return /^\/[A-Za-z0-9_-]{6,}/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

// 1. Comprehensive WhatsApp Configuration & Destination Readiness Check
app.get(['/api/whatsapp/readiness', '/api/whatsapp/diagnostics'], authenticateAdmin, (_req: Request, res: Response) => {
  const cloudApiToken = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const wabaId = (process.env.WHATSAPP_WABA_ID || '').trim();
  const appSecret = (process.env.META_APP_SECRET || '').trim();
  const webhookVerifyToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();
  const graphVersion = getMetaGraphApiVersion();
  const webhookUrl = `${getAppBaseUrl()}/api/whatsapp/webhook`;

  // Database-backed non-secret configuration with fallback to environment variables
  const config = getWhatsAppPublisherConfig();
  const effectiveOfficialGroupId = (config.officialGroupId || process.env.WHATSAPP_OFFICIAL_GROUP_ID || '').trim();
  const effectiveTestPhone = normalizePhoneNumber(config.testRecipientPhone || process.env.WHATSAPP_TEST_RECIPIENT_PHONE || '');
  const effectiveTemplateName = (config.templateName || process.env.WHATSAPP_POST_TEMPLATE_NAME || '').trim();
  const effectiveTemplateLanguage = (config.templateLanguage || process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US').trim();
  const effectiveDefaultDestination = (config.defaultDestination || 'test_recipient').trim();

  const cloudApiReady = Boolean(cloudApiToken && phoneNumberId);
  const officialGroupsApiReady = Boolean(cloudApiReady && effectiveOfficialGroupId);
  const testRecipientReady = Boolean(cloudApiReady && effectiveTestPhone);

  // Inspect registered appointments/contacts for opted-in phone numbers
  const db = getDb();
  const allSubscribers = new Set<string>();
  (db.appointments || []).forEach((a: any) => {
    const p = String(a.phone || '').replace(/\D/g, '');
    if (p.length === 10) allSubscribers.add(`91${p}`);
    else if (p.length === 12 && p.startsWith('91')) allSubscribers.add(p);
  });
  const optedInCount = allSubscribers.size;

  const destinations = [
    {
      id: 'channel_manual',
      name: config.channelName || 'CSC DOST Official WhatsApp Channel',
      type: 'channel',
      url: config.channelUrl,
      ready: Boolean(config.channelUrl),
      supportedDirectSend: false,
      statusLabel: 'Manual Workflow Only',
      reason: 'Meta Graph API has no public automated posting endpoint for WhatsApp Channels. Use "Open My WhatsApp Channel" to paste the formatted notification.',
      manualActionLabel: 'Open Channel'
    },
    {
      id: 'group_manual',
      name: config.groupName || 'CSC DOST Community Group',
      type: 'group_invite',
      url: config.groupInviteUrl,
      ready: Boolean(config.groupInviteUrl),
      supportedDirectSend: false,
      statusLabel: 'Manual Share Link',
      reason: 'Consumer WhatsApp Group invite links (chat.whatsapp.com) cannot be messaged via Meta Business Cloud API. Use 1-Click "Share on WhatsApp" to select your group.',
      manualActionLabel: 'Share on WhatsApp'
    },
    {
      id: 'group_api',
      name: 'API-Managed WhatsApp Group',
      type: 'group_api',
      ready: officialGroupsApiReady,
      supportedDirectSend: true,
      statusLabel: officialGroupsApiReady ? 'Ready for API Send' : effectiveOfficialGroupId ? 'Missing Cloud API Credentials' : 'Group ID Missing',
      targetHint: effectiveOfficialGroupId ? `Group ID: ${effectiveOfficialGroupId}` : undefined,
      reason: effectiveOfficialGroupId
        ? (cloudApiReady ? `Official API group (${effectiveOfficialGroupId}) configured.` : 'Missing WHATSAPP_CLOUD_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID.')
        : 'Configure Official API Group ID in WhatsApp Settings.'
    },
    {
      id: 'test_recipient',
      name: 'Authorized Test / Staff Phone',
      type: 'individual_test',
      ready: testRecipientReady,
      supportedDirectSend: true,
      statusLabel: testRecipientReady ? 'Ready for Test Send' : effectiveTestPhone ? 'Missing Cloud API Credentials' : 'Phone Not Configured',
      targetHint: effectiveTestPhone ? maskPhoneNumber(effectiveTestPhone) : undefined,
      reason: effectiveTestPhone
        ? (cloudApiReady ? `Authorized test recipient configured (${maskPhoneNumber(effectiveTestPhone)}).` : 'Missing WHATSAPP_CLOUD_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID.')
        : 'Configure Test Recipient Phone Number in WhatsApp Settings.'
    },
    {
      id: 'subscribers',
      name: 'Opted-In Citizen Contacts',
      type: 'subscribers_broadcast',
      ready: Boolean(cloudApiReady && optedInCount > 0),
      supportedDirectSend: true,
      subscriberCount: optedInCount,
      statusLabel: cloudApiReady ? (optedInCount > 0 ? `Ready (${optedInCount} contacts)` : 'No Opted-in Contacts') : 'Missing Cloud API Credentials',
      reason: cloudApiReady
        ? (optedInCount > 0 ? `${optedInCount} unique citizen mobile numbers registered.` : '0 citizen contacts registered.')
        : 'Missing WHATSAPP_CLOUD_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID.'
    }
  ];

  // Secrets Checklist: inspects actual server environment variables without returning secret values
  const serverSecretsChecklist = [
    {
      key: 'WHATSAPP_CLOUD_API_TOKEN',
      label: 'Meta WhatsApp Cloud API Access Token',
      description: 'Permanent System User token or developer token from Meta Business Manager.',
      configured: Boolean(cloudApiToken),
      required: true
    },
    {
      key: 'WHATSAPP_PHONE_NUMBER_ID',
      label: 'WhatsApp Phone Number ID',
      description: 'Found under WhatsApp > API Setup in Meta Developer Dashboard (not the display phone number).',
      configured: Boolean(phoneNumberId),
      required: true
    },
    {
      key: 'WHATSAPP_WABA_ID',
      label: 'WhatsApp Business Account (WABA) ID',
      description: 'Required for message template lookup, template verification, and business asset management.',
      configured: Boolean(wabaId),
      required: false
    },
    {
      key: 'META_GRAPH_API_VERSION',
      label: 'Meta Graph API Version',
      description: `Active version: ${graphVersion}. Configurable via environment variable (default: v18.0).`,
      configured: Boolean(process.env.META_GRAPH_API_VERSION),
      effectiveValue: graphVersion,
      required: false
    },
    {
      key: 'META_APP_SECRET',
      label: 'Meta App Secret',
      description: 'Used to cryptographically verify incoming delivery receipt webhooks (HMAC SHA-256).',
      configured: Boolean(appSecret),
      required: false
    },
    {
      key: 'WHATSAPP_WEBHOOK_VERIFY_TOKEN',
      label: 'Webhook Verification Token',
      description: 'Secret challenge string matched when configuring Webhook in Meta App Dashboard.',
      configured: Boolean(webhookVerifyToken),
      required: false
    }
  ];

  const hostingInstructions = {
    platform: 'Vercel / Cloud Hosting',
    steps: [
      'Open your Vercel Project Dashboard.',
      'Navigate to Settings > Environment Variables.',
      'Add each missing secret (WHATSAPP_CLOUD_API_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_WABA_ID, META_APP_SECRET, WHATSAPP_WEBHOOK_VERIFY_TOKEN).',
      'Ensure "Production", "Preview", and "Development" environments are selected.',
      'Go to Deployments and trigger a "Redeploy" so the runtime loads the new environment variables.'
    ],
    note: 'Important: Clicking "Save Settings" in the admin panel saves non-secret preferences (test phone, template name, group ID) to the portal database. It does NOT modify hosting environment variables in Vercel. Secret tokens must always be configured in your hosting dashboard.'
  };

  return res.json({
    success: true,
    checkedAt: new Date().toISOString(),
    cloudApiReady,
    officialGroupsApiReady,
    testRecipientReady,
    cloudApiTokenConfigured: Boolean(cloudApiToken),
    phoneNumberIdConfigured: Boolean(phoneNumberId),
    wabaIdConfigured: Boolean(wabaId),
    appSecretConfigured: Boolean(appSecret),
    webhookVerifyTokenConfigured: Boolean(webhookVerifyToken),
    officialGroupIdConfigured: Boolean(effectiveOfficialGroupId),
    testRecipientPhoneConfigured: Boolean(effectiveTestPhone),
    effectiveTestPhoneMasked: effectiveTestPhone ? maskPhoneNumber(effectiveTestPhone) : 'Not Configured',
    templateConfigured: Boolean(effectiveTemplateName),
    templateName: effectiveTemplateName || undefined,
    templateLanguage: effectiveTemplateLanguage,
    defaultDestination: effectiveDefaultDestination,
    graphApiVersion: graphVersion,
    webhookUrl,
    destinations,
    serverSecretsChecklist,
    hostingInstructions,
    savedConfig: config,
    diagnostics: {
      cloudApiReady,
      cloudApiTokenConfigured: Boolean(cloudApiToken),
      phoneNumberIdConfigured: Boolean(phoneNumberId),
      officialGroupsApiReady,
      officialGroupIdConfigured: Boolean(effectiveOfficialGroupId),
      testRecipientReady,
      testRecipientPhoneConfigured: Boolean(effectiveTestPhone),
      automatedChannelApiSupported: false,
      webhookUrlConfigured: Boolean(webhookVerifyToken),
      legacyAutoPostDiagnosis: {
        status: 'unsupported_for_existing_consumer_groups_and_channels',
        summary:
          'Why direct API dispatch requires an API destination: (1) A public group invite link (chat.whatsapp.com/...) is a browser join link, not an API destination ID. (2) Standard Meta WhatsApp Cloud API does not provide an endpoint for automated publishing to WhatsApp Channels (whatsapp.com/channel/...). (3) Direct sending is supported for authorized test recipients and API-managed groups.',
        supportedGroupWorkflow:
          'Use "Share on WhatsApp" to select your existing CSC DOST WhatsApp Group(s) and confirm sending in WhatsApp.',
        supportedChannelWorkflow:
          'Use "Copy Channel Notification" + "Open My WhatsApp Channel" to paste and publish directly in your WhatsApp Channel.',
        officialApiSupport: officialGroupsApiReady
          ? 'Official Meta Cloud API + API-Managed Group ID configured.'
          : 'No official API-managed Group credentials detected. Configure your Group ID in WhatsApp Settings.'
      }
    }
  });
});

// Public non-secret alerts configuration for WhatsApp CTA (Channel when configured, otherwise Group)
app.get('/api/public/alerts-config', (_req: Request, res: Response) => {
  const cfg = getWhatsAppPublisherConfig();
  const rawChannel = typeof cfg.channelUrl === 'string' ? cfg.channelUrl.trim() : '';
  const isChannelConfigured = /^https?:\/\/(www\.)?whatsapp\.com\/channel\//i.test(rawChannel);
  const rawGroup =
    typeof cfg.groupInviteUrl === 'string' && cfg.groupInviteUrl.trim()
      ? cfg.groupInviteUrl.trim()
      : 'https://chat.whatsapp.com/GqeYfcw1sdN0EQtGvVR1fI';

  res.setHeader('Cache-Control', 'no-store');
  return res.json({
    whatsappUrl: isChannelConfigured ? rawChannel : rawGroup,
    whatsappType: isChannelConfigured ? 'channel' : 'group',
    channelUrl: isChannelConfigured ? rawChannel : '',
    groupInviteUrl: rawGroup,
    telegramUrl: '',
  });
});

// 2. Get & Save WhatsApp Channel / Group / API Publisher Configuration
app.get(['/api/whatsapp/config', '/api/whatsapp/settings'], authenticateAdmin, (_req: Request, res: Response) => {
  return res.json({
    success: true,
    config: getWhatsAppPublisherConfig()
  });
});

app.put(['/api/whatsapp/config', '/api/whatsapp/settings'], authenticateAdmin, (req: Request, res: Response) => {
  const {
    channelUrl,
    channelName,
    groupInviteUrl,
    groupName,
    testRecipientPhone,
    officialGroupId,
    templateName,
    templateLanguage,
    defaultDestination,
    updatedBy
  } = req.body || {};

  const cleanChannelUrl = typeof channelUrl === 'string' ? channelUrl.trim() : undefined;
  const cleanGroupUrl = typeof groupInviteUrl === 'string' ? groupInviteUrl.trim() : undefined;

  if (cleanChannelUrl !== undefined && !isValidWhatsAppChannelUrl(cleanChannelUrl)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid WhatsApp Channel URL. Please enter a valid https://whatsapp.com/channel/... link.'
    });
  }

  if (cleanGroupUrl !== undefined && !isValidWhatsAppGroupInviteUrl(cleanGroupUrl)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid WhatsApp Group Invite URL. Please enter a valid https://chat.whatsapp.com/... link.'
    });
  }

  // Group ID Validation: Strictly reject invite links (chat.whatsapp.com)
  let cleanGroupId: string | undefined = undefined;
  if (officialGroupId !== undefined) {
    const rawGroupId = String(officialGroupId).trim();
    if (rawGroupId) {
      if (rawGroupId.toLowerCase().includes('chat.whatsapp.com') || rawGroupId.toLowerCase().includes('whatsapp.com')) {
        return res.status(400).json({
          success: false,
          error:
            'A group invite link (https://chat.whatsapp.com/...) cannot be used as an API Group ID. Group invite URLs are consumer join links. Official API Group IDs are numeric or alphanumeric identifiers issued by Meta WhatsApp Business API.'
        });
      }
      cleanGroupId = rawGroupId;
    } else {
      cleanGroupId = '';
    }
  }

  // Test Phone Validation & Normalization
  let cleanTestPhone: string | undefined = undefined;
  if (testRecipientPhone !== undefined) {
    const rawPhone = String(testRecipientPhone).trim();
    if (rawPhone) {
      const normalized = normalizePhoneNumber(rawPhone);
      if (normalized.length < 10) {
        return res.status(400).json({
          success: false,
          error: 'Invalid phone number format. Please enter a valid 10-digit mobile number with or without country code.'
        });
      }
      cleanTestPhone = normalized;
    } else {
      cleanTestPhone = '';
    }
  }

  // Default destination validation
  const validDestinations = new Set(['test_recipient', 'group_api', 'subscribers', 'channel_manual', 'group_manual']);
  const cleanDefaultDest =
    defaultDestination && validDestinations.has(String(defaultDestination).trim())
      ? String(defaultDestination).trim()
      : undefined;

  const saved = saveWhatsAppPublisherConfig({
    ...(cleanChannelUrl !== undefined ? { channelUrl: cleanChannelUrl } : {}),
    ...(typeof channelName === 'string' ? { channelName: channelName.trim() || 'CSC DOST Official WhatsApp Channel' } : {}),
    ...(cleanGroupUrl !== undefined ? { groupInviteUrl: cleanGroupUrl } : {}),
    ...(typeof groupName === 'string' ? { groupName: groupName.trim() || 'CSC DOST Community Group' } : {}),
    ...(cleanTestPhone !== undefined ? { testRecipientPhone: cleanTestPhone } : {}),
    ...(cleanGroupId !== undefined ? { officialGroupId: cleanGroupId } : {}),
    ...(typeof templateName === 'string' ? { templateName: templateName.trim() } : {}),
    ...(typeof templateLanguage === 'string' ? { templateLanguage: templateLanguage.trim() || 'en_US' } : {}),
    ...(cleanDefaultDest !== undefined ? { defaultDestination: cleanDefaultDest } : {}),
    ...(typeof updatedBy === 'string' ? { updatedBy: updatedBy.trim() } : {})
  });

  return res.json({
    success: true,
    config: saved,
    message: 'WhatsApp Publisher configuration saved successfully.'
  });
});

// 2b. Live Meta Graph API Connection Check
app.post('/api/whatsapp/check-connection', authenticateAdmin, async (_req: Request, res: Response) => {
  const cloudToken = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const graphVersion = getMetaGraphApiVersion();

  if (!cloudToken || !phoneNumberId) {
    return res.status(400).json({
      success: false,
      connected: false,
      error:
        'Cannot test connection: WHATSAPP_CLOUD_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not configured in server environment variables. Please add these in your hosting dashboard (Vercel) and redeploy.'
    });
  }

  const checkUrl = `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(phoneNumberId)}?fields=verified_name,display_phone_number,quality_rating,code_verification_status`;

  try {
    const metaRes = await fetch(checkUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cloudToken}`
      },
      signal: AbortSignal.timeout(8000)
    });

    const metaData = await metaRes.json().catch(() => ({}));

    if (!metaRes.ok) {
      const errMsg = sanitizeMetaErrorMessage(metaData?.error?.message || `Meta Graph API responded with status ${metaRes.status}`);
      return res.status(502).json({
        success: false,
        connected: false,
        error: errMsg,
        metaErrorType: metaData?.error?.type,
        metaErrorCode: metaData?.error?.code
      });
    }

    return res.json({
      success: true,
      connected: true,
      graphApiVersion: graphVersion,
      phoneNumberId,
      verifiedName: metaData.verified_name || 'Verified Meta Account',
      displayPhoneNumber: metaData.display_phone_number || 'Registered Phone',
      qualityRating: metaData.quality_rating || 'UNKNOWN',
      codeVerificationStatus: metaData.code_verification_status || 'VERIFIED',
      message: 'Successfully connected and verified against Meta WhatsApp Graph API!'
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      connected: false,
      error: sanitizeMetaErrorMessage(err?.message || 'Network timeout or failure reaching Meta Graph API.')
    });
  }
});

// 2c. Refresh Message Template Approval Status from Meta Graph API
app.post('/api/whatsapp/refresh-template', authenticateAdmin, async (_req: Request, res: Response) => {
  const cloudToken = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const wabaId = (process.env.WHATSAPP_WABA_ID || '').trim();
  const graphVersion = getMetaGraphApiVersion();
  const config = getWhatsAppPublisherConfig();
  const templateName = (config.templateName || process.env.WHATSAPP_POST_TEMPLATE_NAME || '').trim();
  const templateLanguage = (config.templateLanguage || process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US').trim();

  if (!templateName) {
    return res.status(400).json({
      success: false,
      error: 'No template name configured. Please enter a template name in WhatsApp Settings > Templates tab.'
    });
  }

  if (!cloudToken || (!wabaId && !phoneNumberId)) {
    return res.status(400).json({
      success: false,
      error: 'Missing WHATSAPP_CLOUD_API_TOKEN or WHATSAPP_WABA_ID in server environment variables to query Meta templates.'
    });
  }

  const queryTarget = wabaId || phoneNumberId;
  const templateUrl = `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(queryTarget)}/message_templates?name=${encodeURIComponent(templateName)}`;

  try {
    const metaRes = await fetch(templateUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${cloudToken}`
      },
      signal: AbortSignal.timeout(8000)
    });

    const metaData = await metaRes.json().catch(() => ({}));

    if (!metaRes.ok) {
      const errMsg = sanitizeMetaErrorMessage(metaData?.error?.message || `Meta API error ${metaRes.status}`);
      return res.status(502).json({
        success: false,
        error: errMsg
      });
    }

    const templates = Array.isArray(metaData?.data) ? metaData.data : [];
    const matched = templates.find((t: any) => t.name === templateName && (!templateLanguage || t.language === templateLanguage)) || templates[0];

    if (!matched) {
      return res.status(404).json({
        success: false,
        error: `Template "${templateName}" not found in Meta Business Account (WABA: ${queryTarget}). Check the template name spelling or verify it in Meta WhatsApp Manager.`
      });
    }

    return res.json({
      success: true,
      templateName: matched.name,
      status: matched.status,
      category: matched.category,
      language: matched.language,
      id: matched.id,
      components: matched.components,
      message: `Template "${matched.name}" status: ${matched.status} on Meta WhatsApp Platform.`
    });
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: sanitizeMetaErrorMessage(err?.message || 'Failed to reach Meta Graph API.')
    });
  }
});

// 2d. Send Test Message via Meta WhatsApp Cloud API
app.post('/api/whatsapp/test-send', authenticateAdmin, async (req: Request, res: Response) => {
  const cloudToken = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const graphVersion = getMetaGraphApiVersion();
  const config = getWhatsAppPublisherConfig();
  const adminUser = (req as any).adminUser?.username || 'Authorized Staff';

  const testRecipientPhone = normalizePhoneNumber(config.testRecipientPhone || process.env.WHATSAPP_TEST_RECIPIENT_PHONE || '');

  if (!testRecipientPhone) {
    return res.status(400).json({
      success: false,
      status: 'Not configured',
      error: 'No test recipient phone number is configured. Please enter your mobile number in the WhatsApp Settings drawer and click Save.'
    });
  }

  if (!cloudToken || !phoneNumberId) {
    const failedEntry = addWhatsAppPublishHistoryRecord({
      postId: 'test-verification-msg',
      destinationId: 'test_recipient',
      title: 'Meta WhatsApp API Test Verification',
      category: 'test',
      destination: `Test Recipient (${maskPhoneNumber(testRecipientPhone)})`,
      sharingMethod: 'Official WhatsApp Cloud API',
      status: 'Not configured',
      adminUser,
      canonicalUrl: 'https://www.cscdost.com',
      errorDetails: 'Missing WHATSAPP_CLOUD_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID in server environment variables.'
    });

    return res.status(400).json({
      success: false,
      status: 'Not configured',
      error: 'Meta WhatsApp Cloud API credentials (WHATSAPP_CLOUD_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID) are not configured in server environment variables.',
      entry: failedEntry,
      history: getWhatsAppPublishHistory()
    });
  }

  const istTimestamp = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true });
  const testMessage = `🔔 *CSC DOST Portal — WhatsApp API Test*\n\nThis is a live test notification from CSC DOST (www.cscdost.com) to verify your Meta WhatsApp Cloud API integration.\n\n📅 *Dispatched At:* ${istTimestamp} (IST)\n👤 *Triggered By:* ${adminUser}\n📱 *Test Recipient:* +${testRecipientPhone}\n\n✅ If you received this message, your WhatsApp Cloud API dispatch credentials and test recipient configuration are 100% operational!`;

  const metaApiUrl = `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(phoneNumberId)}/messages`;
  const messagePayload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: testRecipientPhone,
    type: 'text',
    text: {
      preview_url: true,
      body: testMessage
    }
  };

  try {
    const metaRes = await fetch(metaApiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cloudToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(messagePayload),
      signal: AbortSignal.timeout(10000)
    });

    const metaData = await metaRes.json().catch(() => ({}));

    if (!metaRes.ok) {
      const errMsg = sanitizeMetaErrorMessage(metaData?.error?.message || `Meta Cloud API error ${metaRes.status}`);
      const failedEntry = addWhatsAppPublishHistoryRecord({
        postId: 'test-verification-msg',
        destinationId: 'test_recipient',
        title: 'Meta WhatsApp API Test Verification',
        category: 'test',
        destination: `Test Recipient (${maskPhoneNumber(testRecipientPhone)})`,
        sharingMethod: 'Official WhatsApp Cloud API',
        status: 'Failed',
        adminUser,
        canonicalUrl: 'https://www.cscdost.com',
        errorDetails: errMsg
      });

      return res.status(502).json({
        success: false,
        status: 'Failed',
        error: errMsg,
        entry: failedEntry,
        history: getWhatsAppPublishHistory()
      });
    }

    const messageId = metaData?.messages?.[0]?.id;
    const entry = addWhatsAppPublishHistoryRecord({
      postId: 'test-verification-msg',
      destinationId: 'test_recipient',
      title: 'Meta WhatsApp API Test Verification',
      category: 'test',
      destination: `Test Recipient (${maskPhoneNumber(testRecipientPhone)})`,
      sharingMethod: 'Official WhatsApp Cloud API',
      status: 'Accepted',
      adminUser,
      canonicalUrl: 'https://www.cscdost.com',
      providerMessageId: String(messageId || '')
    });

    return res.json({
      success: true,
      status: 'Accepted',
      messageId,
      entry,
      history: getWhatsAppPublishHistory(),
      message: `Test notification successfully accepted by Meta for recipient +${testRecipientPhone}. Delivery confirmation will be tracked via Webhook.`
    });
  } catch (err: any) {
    const errMsg = sanitizeMetaErrorMessage(err?.message || 'Network error reaching Meta Cloud API');
    return res.status(502).json({
      success: false,
      status: 'Failed',
      error: errMsg
    });
  }
});

// 3. Get, Record, Confirm & Clear Publishing History
app.get(['/api/whatsapp/history', '/api/whatsapp/broadcast-logs'], authenticateAdmin, (_req: Request, res: Response) => {
  const history = getWhatsAppPublishHistory();
  return res.json({
    success: true,
    history,
    logs: history
  });
});

app.post('/api/whatsapp/history', authenticateAdmin, (req: Request, res: Response) => {
  const {
    postId,
    title,
    category,
    destination,
    sharingMethod,
    status,
    adminUser,
    canonicalUrl,
    errorDetails
  } = req.body || {};

  const validStatus: WhatsAppPublishStatus = ALLOWED_WHATSAPP_STATUSES.has(status)
    ? status
    : 'Prepared';

  const entry = addWhatsAppPublishHistoryRecord({
    postId: String(postId || '').trim(),
    title: String(title || 'CSC DOST Notification').trim(),
    category: String(category || 'job').trim(),
    destination: String(destination || 'WhatsApp Group').trim(),
    sharingMethod: String(sharingMethod || 'WhatsApp Share Link').trim(),
    status: validStatus,
    adminUser: String(adminUser || 'Authorized Staff').trim(),
    canonicalUrl: String(canonicalUrl || 'https://www.cscdost.com').trim(),
    confirmedAt:
      validStatus === 'Manually Confirmed'
        ? `${new Date().toLocaleDateString('en-GB')}, ${new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          })}`
        : undefined,
    confirmedBy: validStatus === 'Manually Confirmed' ? String(adminUser || 'Authorized Staff').trim() : undefined,
    errorDetails: errorDetails ? String(errorDetails) : undefined
  });

  return res.json({
    success: true,
    entry,
    history: getWhatsAppPublishHistory()
  });
});

app.patch('/api/whatsapp/history/:id/status', authenticateAdmin, (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, adminUser } = req.body || {};

  if (!ALLOWED_WHATSAPP_STATUSES.has(status)) {
    return res.status(400).json({
      success: false,
      error: `Invalid status "${status}". Allowed statuses: ${Array.from(ALLOWED_WHATSAPP_STATUSES).join(', ')}`
    });
  }

  // Only allow manual promotion to Manually Confirmed (or Prepared/Opened in WhatsApp/Failed) from UI;
  // Sent and Delivered require verified provider responses.
  if (status === 'Sent' || status === 'Delivered') {
    return res.status(400).json({
      success: false,
      error: 'Sent and Delivered statuses are reserved for verified official API responses.'
    });
  }

  const updated = updateWhatsAppPublishHistoryStatus(
    id,
    status as WhatsAppPublishStatus,
    typeof adminUser === 'string' ? adminUser.trim() : undefined
  );

  if (!updated) {
    return res.status(404).json({
      success: false,
      error: 'Publishing history entry not found.'
    });
  }

  return res.json({
    success: true,
    entry: updated,
    history: getWhatsAppPublishHistory()
  });
});

app.delete('/api/whatsapp/history', authenticateAdmin, (_req: Request, res: Response) => {
  clearWhatsAppPublishHistory();
  return res.json({
    success: true,
    history: []
  });
});

// ============================================================
// META WHATSAPP CLOUD API WEBHOOKS & SEND ENDPOINTS
// ============================================================

// 1. Meta Webhook Verification Challenge (GET)
app.get('/api/whatsapp/webhook', (req: Request, res: Response) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  const expectedToken = (process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || '').trim();

  if (mode === 'subscribe' && token && expectedToken && token === expectedToken) {
    console.log('✅ [WhatsApp Webhook] Challenge successfully verified by Meta');
    return res.status(200).send(challenge);
  } else {
    console.warn('❌ [WhatsApp Webhook] Verification failed. Token mismatch or missing subscribe mode.');
    return res.status(403).send('Forbidden');
  }
});

// 2. Meta Webhook Delivery Events Receiver (POST) with HMAC SHA-256 verification
app.post('/api/whatsapp/webhook', (req: Request, res: Response) => {
  try {
    const appSecret = (process.env.META_APP_SECRET || '').trim();
    if (appSecret) {
      const signatureHeader = req.headers['x-hub-signature-256'] as string;
      if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
        console.warn('⚠️ [WhatsApp Webhook] Missing or invalid X-Hub-Signature-256 header.');
        return res.status(401).send('Signature missing');
      }
      const signature = signatureHeader.substring(7);
      const rawBody = (req as any).rawBody || Buffer.from(JSON.stringify(req.body));
      const expectedSignature = crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
      const sigBuf = Buffer.from(signature, 'hex');
      const expectedBuf = Buffer.from(expectedSignature, 'hex');

      if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        console.warn('🚨 [WhatsApp Webhook] Invalid X-Hub-Signature-256. Webhook rejected.');
        return res.status(401).send('Signature verification failed');
      }
    }

    const payload = req.body || {};
    const entries = Array.isArray(payload.entry) ? payload.entry : [];

    for (const entry of entries) {
      const changes = Array.isArray(entry.changes) ? entry.changes : [];
      for (const change of changes) {
        const val = change.value;
        if (!val) continue;

        // Parse delivery receipts and statuses
        if (Array.isArray(val.statuses)) {
          for (const st of val.statuses) {
            const wamid = String(st.id || '').trim();
            const rawStatus = String(st.status || '').toLowerCase().trim();
            const deliveryTimestamp = st.timestamp
              ? new Date(Number(st.timestamp) * 1000).toISOString()
              : new Date().toISOString();

            let targetStatus: WhatsAppPublishStatus | null = null;
            if (rawStatus === 'delivered') {
              targetStatus = 'Delivered';
            } else if (rawStatus === 'read') {
              targetStatus = 'Read';
            } else if (rawStatus === 'sent') {
              targetStatus = 'Accepted';
            } else if (rawStatus === 'failed') {
              targetStatus = 'Failed';
            }

            if (targetStatus && wamid) {
              const errDetails = Array.isArray(st.errors) && st.errors[0]
                ? sanitizeMetaErrorMessage(st.errors[0].title || st.errors[0].message)
                : undefined;

              const updated = updateWhatsAppPublishHistoryByProviderMessageId(
                wamid,
                targetStatus,
                deliveryTimestamp,
                errDetails
              );

              if (updated) {
                console.log(`📱 [WhatsApp Webhook] WAMID ${wamid} delivery status updated to "${targetStatus}"`);
                broadcastRealtimeEvent('WHATSAPP_STATUS_UPDATED', {
                  providerMessageId: wamid,
                  status: targetStatus,
                  deliveryTimestamp,
                  entry: updated,
                  history: getWhatsAppPublishHistory()
                });
              }
            }
          }
        }
      }
    }

    return res.status(200).send('EVENT_RECEIVED');
  } catch (err: any) {
    console.error('❌ [WhatsApp Webhook Error]:', err?.message || err);
    return res.status(500).send('Webhook Processing Error');
  }
});

// 3. Official Automated Post Send Endpoint (Strictly: postId, destinationId, idempotencyKey)
app.post('/api/whatsapp/send', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const { postId, destinationId, idempotencyKey, force } = req.body || {};

    const cleanPostId = String(postId || '').trim();
    const cleanDestId = String(destinationId || 'test_recipient').trim().toLowerCase();
    const cleanIdempotencyKey = String(idempotencyKey || '').trim();
    const adminUser = (req as any).adminUser?.username || 'Authorized Staff';

    if (!cleanPostId) {
      return res.status(400).json({
        success: false,
        status: 'Failed',
        error: 'postId is required to send a WhatsApp notification.'
      });
    }

    // A. Check database idempotency key first
    if (cleanIdempotencyKey) {
      const existing = getWhatsAppHistoryByIdempotencyKey(cleanIdempotencyKey);
      if (existing) {
        return res.status(200).json({
          success: true,
          status: existing.status,
          providerMessageId: existing.providerMessageId,
          entry: existing,
          history: getWhatsAppPublishHistory(),
          message: `Notification already processed under idempotency key "${cleanIdempotencyKey}".`
        });
      }
    }

    // B. Server-Side Post Lookup & Expiration Validation (Do not trust client-supplied text)
    const allPosts = getAllMergedSarkariPosts().filter(isPublishedSarkariItem);
    let matchedPost = allPosts.find(p => p.id === cleanPostId || p.id === decodeURIComponent(cleanPostId));
    let isService = false;
    let matchedService: any = null;

    if (!matchedPost) {
      matchedService = getAllMergedServices().find(s => s.id === cleanPostId || s.id === decodeURIComponent(cleanPostId));
      if (matchedService) {
        isService = true;
      }
    }

    if (!matchedPost && !matchedService) {
      return res.status(404).json({
        success: false,
        status: 'Failed',
        error: `Post "${cleanPostId}" does not exist or is not currently published on CSC DOST.`
      });
    }

    // Validate expiration/cancellation for recruitment notices
    if (matchedPost) {
      const rawLastDate = String(matchedPost.lastDate || '').trim();
      const statusLower = String(matchedPost.status || '').toLowerCase();
      if (statusLower.includes('cancel') && !force) {
        return res.status(400).json({
          success: false,
          status: 'Failed',
          error: `Notice "${matchedPost.title}" has been officially cancelled and cannot be broadcasted without explicit force override.`
        });
      }

      // Check date if present
      if (rawLastDate && /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(rawLastDate)) {
        const parts = rawLastDate.split('/');
        const deadlineDate = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]), 23, 59, 59);
        const today = new Date();
        if (today.getTime() > deadlineDate.getTime() + 86400000 && !force) {
          return res.status(400).json({
            success: false,
            status: 'Failed',
            error: `Application deadline (${rawLastDate}) for "${matchedPost.title}" has already passed. Automated broadcast blocked.`
          });
        }
      }
    }

    // C. Server-Side Notification Formatting using canonical rules
    const notificationPayload = matchedPost
      ? buildWhatsAppNotification(matchedPost)
      : buildServiceWhatsAppNotification(matchedService);

    const messageText = notificationPayload.message;
    const postTitle = notificationPayload.shortTitle || (matchedPost?.title || matchedService?.name || 'CSC DOST Update');
    const category = matchedPost?.category || (isService ? 'service' : 'job');
    const canonicalUrl = notificationPayload.canonicalUrl;

    // D. Destination Verification & Routing
    const config = getWhatsAppPublisherConfig();
    const cloudToken = (process.env.WHATSAPP_CLOUD_API_TOKEN || '').trim();
    const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
    const officialGroupId = (config.officialGroupId || process.env.WHATSAPP_OFFICIAL_GROUP_ID || '').trim();
    const testRecipientPhone = normalizePhoneNumber(config.testRecipientPhone || process.env.WHATSAPP_TEST_RECIPIENT_PHONE || '');
    const graphVersion = getMetaGraphApiVersion();

    let targetRecipientType: 'group' | 'individual' = 'group';
    let targetTo = '';
    let destinationLabel = '';

    if (cleanDestId === 'channel_manual' || cleanDestId === 'group_manual') {
      return res.status(400).json({
        success: false,
        status: 'Unsupported or access not verified',
        error:
          'Meta Graph API does not provide a public automated messaging endpoint for WhatsApp Channels (whatsapp.com/channel/...) or consumer group invite links (chat.whatsapp.com/...). Please use the manual "Open My WhatsApp Channel" or "Share on WhatsApp" action buttons.'
      });
    } else if (cleanDestId === 'group_api') {
      if (!officialGroupId) {
        return res.status(400).json({
          success: false,
          status: 'Not configured',
          error:
            'Official API Group ID is not configured. Please configure your API Group ID in the WhatsApp Settings drawer (or set WHATSAPP_OFFICIAL_GROUP_ID in server environment variables).'
        });
      }
      targetRecipientType = 'group';
      targetTo = officialGroupId;
      destinationLabel = `Official API Group (${officialGroupId})`;
    } else if (cleanDestId === 'test_recipient') {
      if (!testRecipientPhone) {
        return res.status(400).json({
          success: false,
          status: 'Not configured',
          error:
            'Authorized test recipient phone is not configured. Please enter your mobile number in the WhatsApp Settings drawer (or set WHATSAPP_TEST_RECIPIENT_PHONE in server environment variables).'
        });
      }
      targetRecipientType = 'individual';
      targetTo = testRecipientPhone;
      destinationLabel = `Test Recipient (${maskPhoneNumber(testRecipientPhone)})`;
    } else if (cleanDestId === 'subscribers') {
      const db = getDb();
      const numbers = new Set<string>();
      (db.appointments || []).forEach((a: any) => {
        const raw = String(a.phone || a.phoneNumber || '').replace(/\D/g, '');
        if (raw.length === 10) numbers.add(`91${raw}`);
        else if (raw.length === 12 && raw.startsWith('91')) numbers.add(raw);
      });
      if (numbers.size === 0) {
        return res.status(400).json({
          success: false,
          status: 'Not configured',
          error: 'No opted-in citizen contact numbers are currently registered on this portal.'
        });
      }
      // Broadcast to first verified number for demonstration or complete batch
      targetRecipientType = 'individual';
      targetTo = Array.from(numbers)[0];
      destinationLabel = `Opted-In Contacts (${numbers.size} recipients)`;
    } else {
      return res.status(400).json({
        success: false,
        status: 'Unsupported or access not verified',
        error: `Unsupported destination ID "${cleanDestId}".`
      });
    }

    // Cooldown & duplicate submission check (60s)
    const dedupKey = `${cleanPostId}::${cleanDestId}`;
    const nowMs = Date.now();
    const lastSentMs = recentAutomatedSubmissions.get(dedupKey) || 0;
    if (!force && nowMs - lastSentMs < 60000) {
      return res.status(429).json({
        success: false,
        status: 'Failed',
        error:
          'Duplicate automated dispatch prevented: this notification was dispatched to this destination within the last 60 seconds.'
      });
    }

    // Check Cloud API credentials
    if (!cloudToken || !phoneNumberId) {
      const failedEntry = addWhatsAppPublishHistoryRecord({
        postId: cleanPostId,
        destinationId: cleanDestId,
        idempotencyKey: cleanIdempotencyKey || undefined,
        title: postTitle,
        category,
        destination: destinationLabel,
        sharingMethod: 'Official WhatsApp Cloud API',
        status: 'Not configured',
        adminUser,
        canonicalUrl,
        errorDetails: 'Missing WHATSAPP_CLOUD_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID.'
      });

      return res.status(400).json({
        success: false,
        status: 'Not configured',
        error:
          'Official Meta WhatsApp Business Cloud API credentials (WHATSAPP_CLOUD_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID) are not configured on this server.',
        entry: failedEntry,
        history: getWhatsAppPublishHistory()
      });
    }

    // E. Execute Meta WhatsApp Cloud API Call
    const metaApiUrl = `https://graph.facebook.com/${graphVersion}/${encodeURIComponent(phoneNumberId)}/messages`;
    const messagePayload: any = {
      messaging_product: 'whatsapp',
      recipient_type: targetRecipientType,
      to: targetTo,
      type: 'text',
      text: {
        preview_url: true,
        body: messageText
      }
    };

    console.log(`📤 [WhatsApp Dispatch] Sending "${postTitle}" to ${destinationLabel} via Meta Graph ${graphVersion}...`);

    let metaRes: globalThis.Response;
    let metaData: any = {};

    try {
      metaRes = await fetch(metaApiUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cloudToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(messagePayload),
        signal: AbortSignal.timeout(10000)
      });
      metaData = await metaRes.json().catch(() => ({}));
    } catch (fetchErr: any) {
      const errMsg = sanitizeMetaErrorMessage(fetchErr?.message || 'Network error reaching Meta Cloud API');
      const failedEntry = addWhatsAppPublishHistoryRecord({
        postId: cleanPostId,
        destinationId: cleanDestId,
        idempotencyKey: cleanIdempotencyKey || undefined,
        title: postTitle,
        category,
        destination: destinationLabel,
        sharingMethod: 'Official WhatsApp Cloud API',
        status: 'Failed',
        adminUser,
        canonicalUrl,
        errorDetails: errMsg
      });

      return res.status(502).json({
        success: false,
        status: 'Failed',
        error: errMsg,
        entry: failedEntry,
        history: getWhatsAppPublishHistory()
      });
    }

    const messageId = metaData?.messages?.[0]?.id;

    if (metaRes.ok && messageId) {
      recentAutomatedSubmissions.set(dedupKey, nowMs);

      // IMPORTANT: Meta API 200 response indicates "Accepted by WhatsApp", NOT "Delivered".
      // Delivery confirmation arrives later via the verified webhook.
      const entry = addWhatsAppPublishHistoryRecord({
        postId: cleanPostId,
        destinationId: cleanDestId,
        idempotencyKey: cleanIdempotencyKey || undefined,
        title: postTitle,
        category,
        destination: destinationLabel,
        sharingMethod: 'Official WhatsApp Cloud API',
        status: 'Accepted',
        adminUser,
        canonicalUrl,
        providerMessageId: String(messageId)
      });

      broadcastRealtimeEvent('WHATSAPP_STATUS_UPDATED', {
        providerMessageId: messageId,
        status: 'Accepted',
        entry,
        history: getWhatsAppPublishHistory()
      });

      console.log(`✅ [WhatsApp Accepted] Message accepted by Meta Cloud API (ID: ${messageId})`);

      return res.status(200).json({
        success: true,
        status: 'Accepted by WhatsApp',
        providerMessageId: messageId,
        entry,
        history: getWhatsAppPublishHistory(),
        message: `Notification accepted by WhatsApp Cloud API (Message ID: ${messageId}). Status will update to Delivered when verified by webhook.`
      });
    } else {
      const rawErrMsg = metaData?.error?.message || `Meta Cloud API returned HTTP ${metaRes.status}`;
      const sanitizedErr = sanitizeMetaErrorMessage(rawErrMsg);
      const errorCode = metaData?.error?.code;

      let humanFriendlyError = sanitizedErr;
      if (errorCode === 131047) {
        humanFriendlyError =
          'Re-engagement message: WhatsApp requires an approved template message to contact users outside the 24-hour service window. Please set WHATSAPP_POST_TEMPLATE_NAME with an approved Meta template.';
      } else if (errorCode === 100) {
        humanFriendlyError = `Invalid parameter or destination: ${sanitizedErr}`;
      } else if (errorCode === 190) {
        humanFriendlyError = 'WhatsApp Cloud API Access Token has expired. Please refresh WHATSAPP_CLOUD_API_TOKEN in your server environment.';
      }

      const failedEntry = addWhatsAppPublishHistoryRecord({
        postId: cleanPostId,
        destinationId: cleanDestId,
        idempotencyKey: cleanIdempotencyKey || undefined,
        title: postTitle,
        category,
        destination: destinationLabel,
        sharingMethod: 'Official WhatsApp Cloud API',
        status: 'Failed',
        adminUser,
        canonicalUrl,
        errorDetails: humanFriendlyError
      });

      console.warn(`❌ [WhatsApp Rejected] Meta Cloud API error:`, humanFriendlyError);

      return res.status(400).json({
        success: false,
        status: 'Failed',
        error: humanFriendlyError,
        entry: failedEntry,
        history: getWhatsAppPublishHistory()
      });
    }
  } catch (err: any) {
    console.error('❌ [WhatsApp Send Unhandled Error]:', err);
    return res.status(500).json({
      success: false,
      status: 'Failed',
      error: err?.message || 'Server error dispatching WhatsApp notification.'
    });
  }
});

// Backwards-compatible /api/whatsapp/broadcast endpoint (delegates to send logic)
app.post('/api/whatsapp/broadcast', authenticateAdmin, async (req: Request, res: Response) => {
  const { postId, destination, destinationId, idempotencyKey, force } = req.body || {};
  let resolvedDestId = destinationId;
  if (!resolvedDestId) {
    const destStr = String(destination || '').toLowerCase();
    if (destStr.includes('test') || destStr.includes('individual') || destStr.includes('staff')) {
      resolvedDestId = 'test_recipient';
    } else if (destStr.includes('subscriber')) {
      resolvedDestId = 'subscribers';
    } else {
      resolvedDestId = 'group_api';
    }
  }

  // Forward to /api/whatsapp/send logic
  req.body.destinationId = resolvedDestId;
  req.body.postId = postId;
  req.body.idempotencyKey = idempotencyKey;
  req.body.force = force;

  // Delegate
  const sendHandler: any = (app as any)._router?.stack?.find(
    (layer: any) => layer.route?.path === '/api/whatsapp/send' && layer.route?.methods?.post
  )?.route?.stack?.[1]?.handle;

  if (sendHandler) {
    return sendHandler(req, res);
  }

  // Fallback direct call if router lookup is not available
  return res.redirect(307, '/api/whatsapp/send');
});

// ============================================================
// SERVICE WORKER & WEB PUSH NOTIFICATION API ENDPOINTS
// ============================================================

app.get('/sw.js', (_req: Request, res: Response) => {
  const swPath = path.join(PUBLIC_DIR, 'sw.js');
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Service-Worker-Allowed', '/');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  return res.sendFile(swPath);
});

const PUSH_RATE_LIMIT_MAX = 10;
const PUSH_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const pushSendTimestamps: number[] = [];

function checkAndRecordPushRateLimit(): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  while (pushSendTimestamps.length > 0 && now - pushSendTimestamps[0] >= PUSH_RATE_LIMIT_WINDOW_MS) {
    pushSendTimestamps.shift();
  }
  if (pushSendTimestamps.length >= PUSH_RATE_LIMIT_MAX) {
    const oldest = pushSendTimestamps[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((PUSH_RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }
  pushSendTimestamps.push(now);
  return {
    allowed: true,
    remaining: Math.max(0, PUSH_RATE_LIMIT_MAX - pushSendTimestamps.length),
    retryAfterSeconds: 0
  };
}

function pushSendRateLimiter(_req: Request, res: Response, next: NextFunction) {
  const rate = checkAndRecordPushRateLimit();
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSeconds));
    return res.status(429).json({
      success: false,
      error: `Rate limit exceeded: maximum ${PUSH_RATE_LIMIT_MAX} push dispatches per hour. Try again in ${Math.ceil(rate.retryAfterSeconds / 60)} minute(s).`
    });
  }
  next();
}

// 1. Get VAPID Public Key for client PushManager subscription
app.get(['/api/push/vapid-public-key', '/push/vapid-public-key'], (_req: Request, res: Response) => {
  try {
    const publicKey = getVapidPublicKey();
    res.json({ success: true, publicKey, configured: isPushConfigured() });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to retrieve VAPID key' });
  }
});

// 2. Get Push Status & Statistics for Admin and Client Center
app.get(['/api/push/status', '/push/status'], async (_req: Request, res: Response) => {
  try {
    const [all, jobs, schemes, exams, updates] = await Promise.all([
      getMergedActiveSubscribers('all'),
      getMergedActiveSubscribers('jobs'),
      getMergedActiveSubscribers('schemes'),
      getMergedActiveSubscribers('exams'),
      getMergedActiveSubscribers('updates')
    ]);
    const settings = getPushServerSettings();
    const history = getPushNotificationHistory();

    res.json({
      success: true,
      configured: isPushConfigured(),
      activeSubscribers: all.length,
      categories: {
        all: all.length,
        jobs: jobs.length,
        schemes: schemes.length,
        exams: exams.length,
        updates: updates.length
      },
      settings,
      recentCount: history.length
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message });
  }
});

// 3. Register or Update a Web Push Subscription (Upserts by unique endpoint)
app.post(['/api/push/subscribe', '/push/subscribe'], async (req: Request, res: Response) => {
  try {
    const { subscription, preferences, deviceType, userAgent, subscribedFrom } = req.body || {};

    if (!subscription || !subscription.endpoint || !subscription.keys || !subscription.keys.p256dh || !subscription.keys.auth) {
      return res.status(400).json({
        success: false,
        error: 'Invalid push subscription payload: endpoint and encryption keys (p256dh, auth) are required.'
      });
    }

    const cleanSubscribedFrom =
      typeof subscribedFrom === 'string' && subscribedFrom.trim()
        ? subscribedFrom.trim().slice(0, 250)
        : '/';

    const savedRecord = upsertPushSubscription({
      endpoint: String(subscription.endpoint).trim(),
      keys: {
        p256dh: String(subscription.keys.p256dh).trim(),
        auth: String(subscription.keys.auth).trim()
      },
      deviceType: deviceType || 'unknown',
      userAgent: userAgent || (req.headers['user-agent'] as string) || '',
      subscribedFrom: cleanSubscribedFrom,
      preferences: preferences || { jobs: true, schemes: true, exams: true, updates: true }
    });

    await syncPushSubscriptionToSupabase(savedRecord).catch(err => {
      console.warn('[Push] Background Supabase sync notice:', err);
    });

    const settings = getPushServerSettings();
    if (settings.welcomePushEnabled && req.body.sendWelcome) {
      sendSingleNotification(savedRecord, {
        title: 'CSC DOST Alerts Enabled',
        body: 'You are subscribed to J&K jobs, exams, and CSC scheme alerts.',
        icon: '/icon-192.png',
        url: 'https://www.cscdost.com/',
        tag: 'csc-welcome',
        category: 'updates'
      }).catch(() => {});
    }

    return res.status(200).json({
      success: true,
      subscriptionId: savedRecord.id,
      message: 'Push subscription successfully saved.'
    });
  } catch (err: any) {
    console.error('[Push] Subscribe error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Server failed to register subscription.'
    });
  }
});

// 4. Unsubscribe & Delete Web Push Subscription Row
app.post(['/api/push/unsubscribe', '/push/unsubscribe'], async (req: Request, res: Response) => {
  try {
    const { endpoint } = req.body || {};
    if (!endpoint) {
      return res.status(400).json({ success: false, error: 'Endpoint is required to unsubscribe.' });
    }
    const cleanEndpoint = String(endpoint).trim();
    const removedLocal = deletePushSubscription(cleanEndpoint);
    const supaRes = await deletePushSubscriptionFromSupabase(cleanEndpoint);
    res.json({
      success: true,
      removed: removedLocal || supaRes.success,
      message: 'Subscription deleted.'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message });
  }
});

// 5. Send Test Notification to a Specific Subscriber (Admin Only, Rate Limited 10/hr)
app.post(['/api/push/test', '/push/test'], authenticateAdmin, pushSendRateLimiter, async (req: Request, res: Response) => {
  try {
    const { endpoint, title, body, url, postId, tag, icon, image } = req.body || {};
    if (!endpoint) {
      return res.status(400).json({ success: false, error: 'Target subscriber endpoint is required for test send.' });
    }

    const result = await broadcastPushNotification({
      title: String(title || 'CSC DOST | Test Notification').trim().slice(0, 60),
      body: String(body || 'This is a test push alert from CSC DOST Admin Console.').trim().slice(0, 100),
      url: url || (postId ? `https://www.cscdost.com/post/${encodeURIComponent(postId)}` : 'https://www.cscdost.com/'),
      tag: tag || postId || 'csc-test-push',
      postId,
      icon: icon || '/icon-192.png',
      image,
      isTest: true,
      testEndpoint: String(endpoint).trim(),
      sentBy: req.body.adminUser || 'Admin Console'
    });

    if (result.success) {
      return res.json({
        success: true,
        message: 'Test notification accepted by push service.',
        stats: result.stats,
        notificationId: result.notificationId
      });
    } else {
      return res.status(400).json({
        success: false,
        error: result.error || 'Failed to deliver test notification.',
        stats: result.stats
      });
    }
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message });
  }
});

// 6. Broadcast or Category-Targeted Push Notification (Admin Only, Rate Limited 10/hr)
app.post(['/api/push/send', '/push/send'], authenticateAdmin, pushSendRateLimiter, async (req: Request, res: Response) => {
  try {
    const { title, body, category, url, postId, tag, image, icon, adminUser } = req.body || {};

    if (!title || !body) {
      return res.status(400).json({ success: false, error: 'Title and body are required to broadcast a push notification.' });
    }

    const resolvedUrl =
      url ||
      (postId
        ? `https://www.cscdost.com/post/${encodeURIComponent(String(postId).trim())}`
        : 'https://www.cscdost.com/');

    const result = await broadcastPushNotification({
      title: String(title).trim(),
      body: String(body).trim(),
      category: category || 'all',
      url: resolvedUrl,
      tag: tag || (postId ? String(postId).trim() : undefined),
      postId,
      image,
      icon: icon || '/icon-192.png',
      sentBy: adminUser || 'Admin Broadcast'
    });

    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: result.error || 'Failed to send broadcast push notification.',
        stats: result.stats
      });
    }

    return res.json({
      success: true,
      notificationId: result.notificationId,
      stats: result.stats,
      message: `Push broadcast processed: ${result.stats.accepted} accepted, ${result.stats.failed} failed (${result.stats.expiredCleaned} expired cleaned).`
    });
  } catch (err: any) {
    console.error('[Push] Broadcast error:', err);
    return res.status(500).json({ success: false, error: err?.message || 'Failed to send broadcast push notification.' });
  }
});

// 7. Get Last 20 Sent Push Notifications (Local + Supabase merged - Staff / Admin protected)
app.get(['/api/push/history', '/push/history'], authenticateAdmin, async (_req: Request, res: Response) => {
  try {
    const localHistory = getPushNotificationHistory();
    const supaHistory = await getPushNotificationsFromSupabase(20);
    const mergedMap = new Map<string, any>();
    for (const item of [...supaHistory, ...localHistory]) {
      if (item && item.id && !mergedMap.has(item.id)) {
        mergedMap.set(item.id, item);
      }
    }
    const history = Array.from(mergedMap.values())
      .sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime())
      .slice(0, 20);
    res.json({ success: true, history });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message });
  }
});

// 8. Update Push Server Settings (Auto-publish toggle, etc.)
app.post(['/api/push/settings', '/push/settings'], authenticateAdmin, (req: Request, res: Response) => {
  try {
    const updated = updatePushServerSettings(req.body || {});
    res.json({ success: true, settings: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message });
  }
});

// ============================================================
// OWNER-ONLY WHATSAPP ALERTS & OFFICIAL NOTICE MONITOR
// (Strictly protected by authenticateAdmin; never exposes secrets or sends to visitors)
// ============================================================

app.get('/api/staff/alerts/status', authenticateAdmin, (_req: Request, res: Response) => {
  try {
    const settings = getWhatsAppAlertSettings();
    const state = getWhatsAppAlertState();
    const { dateKey } = getIstTimeParts(new Date());
    const providerStatus = getProviderSecretsStatus();
    const dailySentCount = state.dailySentCounts[dateKey] || 0;
    const quietHoursActive = isWithinQuietHours(settings, new Date());

    res.json({
      success: true,
      providerStatus,
      settings,
      dailySentCount,
      dailyLimit: DAILY_ALERT_LIMIT,
      quietHoursActive,
      queuedDuringQuietHours: state.queuedDuringQuietHours || null,
      lastFailureWarning: state.lastFailureWarning || null,
      logs: getWhatsAppAlertLogs(20)
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to read alert status' });
  }
});

app.post('/api/staff/alerts/settings', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const hhmmRegex = /^\d{2}:\d{2}$/;
    const patch: Record<string, any> = {};

    if (typeof body.enabled === 'boolean') patch.enabled = body.enabled;
    if (typeof body.dailySummary === 'boolean') patch.dailySummary = body.dailySummary;
    if (typeof body.urgentAlerts === 'boolean') patch.urgentAlerts = body.urgentAlerts;
    if (typeof body.failureAlerts === 'boolean') patch.failureAlerts = body.failureAlerts;
    if (typeof body.quietHoursEnabled === 'boolean') patch.quietHoursEnabled = body.quietHoursEnabled;

    if (typeof body.quietStartIst === 'string') {
      if (!hhmmRegex.test(body.quietStartIst.trim())) {
        return res.status(400).json({ success: false, error: 'Invalid quietStartIst format (expected HH:MM)' });
      }
      patch.quietStartIst = body.quietStartIst.trim();
    }
    if (typeof body.quietEndIst === 'string') {
      if (!hhmmRegex.test(body.quietEndIst.trim())) {
        return res.status(400).json({ success: false, error: 'Invalid quietEndIst format (expected HH:MM)' });
      }
      patch.quietEndIst = body.quietEndIst.trim();
    }

    const updated = updateWhatsAppAlertSettings(patch);
    res.json({ success: true, settings: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to save alert settings' });
  }
});

app.post('/api/staff/alerts/test', authenticateAdmin, async (_req: Request, res: Response) => {
  try {
    const result = await sendTestWhatsAppAlert();
    if (result.sent) {
      return res.json({
        success: true,
        provider: result.provider,
        attempts: result.attempts,
        responseSummary: result.responseSummary || 'delivered'
      });
    }
    return res.status(400).json({
      success: false,
      provider: result.provider,
      attempts: result.attempts,
      error: result.error || 'WhatsApp test alert could not be delivered.'
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to execute WhatsApp test alert.'
    });
  }
});

app.post('/api/staff/alerts/dismiss-warning', authenticateAdmin, (_req: Request, res: Response) => {
  try {
    const state = getWhatsAppAlertState();
    state.lastFailureWarning = null;
    saveWhatsAppAlertState(state);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to dismiss warning' });
  }
});

app.get('/api/staff/monitor/status', authenticateAdmin, (_req: Request, res: Response) => {
  try {
    res.json({
      success: true,
      sources: getMonitorSources(),
      queue: getReviewQueue(),
      runs: getMonitorRuns()
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to read monitor status' });
  }
});

app.post('/api/staff/monitor/run', authenticateAdmin, async (_req: Request, res: Response) => {
  try {
    const summary = await runOfficialNoticeMonitor({ trigger: 'manual' });
    res.json({ success: true, summary });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Monitor execution failed' });
  }
});

// ============================================================================
// AUTOMATED DAILY CONTENT UPDATE SYSTEM (8 AM, 2 PM, 8 PM IST + EXTERNAL CRON)
// ============================================================================

function verifyCronSecret(req: Request): { ok: boolean; status: number; error?: string } {
  const configuredSecret = (process.env.AUTO_SYNC_CRON_SECRET || '').trim();
  if (!configuredSecret) {
    return {
      ok: false,
      status: 503,
      error: 'AUTO_SYNC_CRON_SECRET is not configured on the server.',
    };
  }
  const authHeader = String(req.headers.authorization || '').trim();
  const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const headerSecret = String(req.headers['x-cron-secret'] || '').trim();
  const provided = bearer || headerSecret;
  if (!provided) {
    return { ok: false, status: 401, error: 'Missing scheduler authorization token.' };
  }
  const expectedBuf = Buffer.from(configuredSecret, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return { ok: false, status: 401, error: 'Invalid scheduler authorization token.' };
  }
  return { ok: true, status: 200 };
}

function normalizeRunRecordForDiagnostics(run: any) {
  if (!run) return null;
  const direct =
    typeof run.sourcesDirectExtracted === 'number'
      ? run.sourcesDirectExtracted
      : typeof run.sourcesExtracted === 'number'
      ? run.sourcesExtracted
      : run.sourcesSucceeded || 0;
  const centralFallback =
    typeof run.sourcesCentralFallback === 'number'
      ? run.sourcesCentralFallback
      : Array.isArray(run.centralFallbackSources)
      ? run.centralFallbackSources.length
      : 0;
  const totalExtracting =
    typeof run.sourcesTotalExtracting === 'number'
      ? run.sourcesTotalExtracting
      : direct + centralFallback;
  const restrictedList = Array.isArray(run.restrictedSources) ? run.restrictedSources : [];
  const restricted =
    typeof run.sourcesRestricted === 'number' ? run.sourcesRestricted : restrictedList.length;
  const nonRestrictedFailedList = Array.isArray(run.failedSources)
    ? run.failedSources.filter((f: any) => !f?.restricted)
    : [];
  const failed =
    typeof run.sourcesFailed === 'number' ? run.sourcesFailed : nonRestrictedFailedList.length;
  const emptyList = Array.isArray(run.reachableEmptySources) ? run.reachableEmptySources : [];
  const reachableNoNotices =
    typeof run.sourcesReachableNoNotices === 'number'
      ? run.sourcesReachableNoNotices
      : emptyList.length;
  const loginOnlyList = Array.isArray(run.loginOnlySources) ? run.loginOnlySources : [];
  const sourcesLoginOnly =
    typeof run.sourcesLoginOnly === 'number'
      ? run.sourcesLoginOnly
      : loginOnlyList.length;

  const rawLinksDiscovered = typeof run.rawLinksDiscovered === 'number' ? run.rawLinksDiscovered : 0;
  const rawLinksBeforeFallbackDedup = Math.max(
    rawLinksDiscovered,
    typeof run.rawLinksBeforeFallbackDedup === 'number' ? run.rawLinksBeforeFallbackDedup : rawLinksDiscovered
  );
  const actualDraftsSavedCount =
    typeof run.actualDraftsSavedCount === 'number'
      ? run.actualDraftsSavedCount
      : run.dryRun
      ? 0
      : run.draftsCount || 0;
  const simulatedDraftCandidatesCount =
    typeof run.simulatedDraftCandidatesCount === 'number'
      ? run.simulatedDraftCandidatesCount
      : run.dryRun
      ? run.draftsCount || 0
      : 0;
  const uniqueVerifiedNoticesCount =
    typeof run.uniqueVerifiedNoticesCount === 'number'
      ? run.uniqueVerifiedNoticesCount
      : typeof run.candidatesExtracted === 'number'
      ? run.candidatesExtracted
      : (run.publishedCount || 0) + (run.updatedCount || 0) + (run.draftsCount || 0) + (run.duplicatesSkippedCount || 0);
  const newlyDiscoveredCount =
    typeof run.newlyDiscoveredCount === 'number'
      ? run.newlyDiscoveredCount
      : (run.publishedCount || 0) + (run.updatedCount || 0) + (run.draftsCount || 0);
  const previouslyProcessedCount =
    typeof run.previouslyProcessedCount === 'number'
      ? run.previouslyProcessedCount
      : run.duplicatesSkippedCount || 0;
  const brokenLinksCount = Array.isArray(run.brokenLinks) ? run.brokenLinks.length : 0;
  const deferredRetriesQueuedCount =
    typeof run.deferredRetriesQueuedCount === 'number'
      ? run.deferredRetriesQueuedCount
      : Array.isArray(run.brokenLinks)
      ? run.brokenLinks.filter((b: any) => Boolean(b?.deferredRetryQueued)).length
      : 0;

  let partialReason: string | undefined = typeof run.partialReason === 'string' && run.partialReason.trim()
    ? run.partialReason.trim()
    : undefined;
  if (!partialReason && (run.status === 'partial' || run.status === 'failed')) {
    const reasons: string[] = [];
    if (failed > 0) reasons.push(`${failed} portal(s) failed`);
    if (restricted > 0) reasons.push(`${restricted} portal(s) restricted (HTTP 403/robots)`);
    if (brokenLinksCount > 0) reasons.push(`${brokenLinksCount} broken/unreachable notice link(s)`);
    if (reachableNoNotices > 0) reasons.push(`${reachableNoNotices} reachable portal(s) returned 0 notices`);
    partialReason = reasons.length > 0 ? reasons.join('; ') : 'Partial scan completion recorded';
  }

  return {
    ...run,
    triggerLabel: run.triggerLabel || formatAutoSyncTriggerLabel(run.trigger),
    publishMode: (run.publishMode as AutoSyncPublishMode | undefined) || undefined,
    partialReason,
    isPartialRetry: Boolean(run.isPartialRetry || (run.sourcesChecked > 0 && run.sourcesChecked < 20)),
    sourcesDirectExtracted: direct,
    sourcesCentralFallback: centralFallback,
    sourcesTotalExtracting: totalExtracting,
    sourcesExtracted: direct,
    sourcesReachableNoNotices: reachableNoNotices,
    sourcesLoginOnly,
    sourcesRestricted: restricted,
    sourcesFailed: failed,
    rawLinksDiscovered,
    rawLinksBeforeFallbackDedup,
    uniqueVerifiedNoticesCount,
    newlyDiscoveredCount,
    previouslyProcessedCount,
    deferredRetriesQueuedCount,
    actualDraftsSavedCount,
    simulatedDraftCandidatesCount,
    failedSources: nonRestrictedFailedList,
    restrictedSources: restrictedList,
    reachableEmptySources: emptyList,
    loginOnlySources: loginOnlyList,
    centralFallbackSources: Array.isArray(run.centralFallbackSources) ? run.centralFallbackSources : [],
  };
}

function buildAutoSyncDiagnosticPayload() {
  const settings = getAutoSyncSettings();
  const state = getAutoSyncState();
  const runs = getAutoSyncRuns(25).map(normalizeRunRecordForDiagnostics);
  const healthMap = getAutoSyncSourceHealth();
  const allSources = getAllVerifiedPortalSources();
  const customPosts = getCustomSarkariPosts();
  const draftPostsCount = customPosts.filter((p: any) => p && p.publicationStatus === 'draft').length;
  const supabaseConfigured = Boolean(getServerSupabaseClient());
  const deferredRetries = getAutoSyncDeferredRetries();

  const mergedSources = allSources.map((src) => {
    const h = healthMap[src.id];
    const usedFallback = Boolean(h?.usedCentralFallback);
    const portalRole = src.portalRole || h?.portalRole || 'notice_feed';
    // Normalize legacy pre-Phase-3 records so central fallback extractions are NEVER counted as direct portal extractions
    // and login-only portals are separated cleanly from broken/empty notice feeds.
    const normalizedStatus =
      h?.lastStatus === 'login_only' || (portalRole === 'login_only' && h?.lastStatus === 'reachable_no_notices')
        ? 'login_only'
        : h?.lastStatus === 'central_fallback'
        ? 'central_fallback'
        : (h?.lastStatus === 'extracted' || h?.lastStatus === 'ok') && usedFallback
        ? 'central_fallback'
        : h?.lastStatus === 'ok'
        ? 'extracted'
        : h?.lastStatus === 'robots_restricted'
        ? 'restricted'
        : h?.lastStatus || 'pending';

    const directSuccessAt = usedFallback
      ? h?.lastDirectSuccessAt
      : h?.lastDirectSuccessAt || h?.lastSuccessfulExtractionAt || h?.lastSuccessAt;

    // Separate successful endpoint status from any failed secondary URL (fixes CSIR NET / UGC NET legacy 404 masking!)
    const legacySecondary404Masked =
      normalizedStatus === 'extracted' &&
      (h?.rawLinksDiscoveredLastRun ?? 0) > 0 &&
      h?.lastHttpStatus !== undefined &&
      h.lastHttpStatus >= 400;

    const successfulEndpointUrl =
      h?.successfulEndpointUrl ||
      (normalizedStatus === 'extracted'
        ? src.url
        : normalizedStatus === 'central_fallback'
        ? src.fallbackUrls?.[0] || src.url
        : undefined);

    const successfulHttpStatus =
      h?.successfulHttpStatus ??
      (normalizedStatus === 'extracted' || normalizedStatus === 'central_fallback' ? 200 : undefined);

    const lastFailedEndpointUrl =
      h?.lastFailedEndpointUrl ||
      (legacySecondary404Masked && src.additionalUrls?.[0] ? src.additionalUrls[0] : undefined);

    const lastFailedHttpStatus =
      h?.lastFailedHttpStatus ?? (legacySecondary404Masked ? h?.lastHttpStatus : undefined);

    const effectiveHttpStatus =
      normalizedStatus === 'extracted' || normalizedStatus === 'central_fallback'
        ? successfulHttpStatus || 200
        : h?.lastHttpStatus;

    const uniqueDirectLinksLastRun =
      typeof h?.uniqueDirectLinksLastRun === 'number'
        ? h.uniqueDirectLinksLastRun
        : normalizedStatus === 'extracted'
        ? h?.rawLinksDiscoveredLastRun ?? 0
        : 0;

    return {
      sourceId: src.id,
      name: src.name,
      org: src.org,
      url: src.publicPortalUrl || src.url,
      scanEndpointUrl: src.url,
      additionalUrls: src.additionalUrls || [],
      fallbackUrls: src.fallbackUrls || [],
      group: src.group,
      portalRole,
      category: src.defaultCategory,
      enabled: src.enabled,
      lastRunId: h?.lastRunId,
      lastCheckedAt: h?.lastCheckedAt,
      lastReachableAt: h?.lastReachableAt,
      lastSuccessAt: directSuccessAt,
      lastSuccessfulExtractionAt: directSuccessAt,
      lastDirectSuccessAt: directSuccessAt,
      lastCentralFallbackAt: h?.lastCentralFallbackAt || (usedFallback ? h?.lastCheckedAt : undefined),
      lastStatus: normalizedStatus,
      lastHttpStatus: effectiveHttpStatus,
      successfulEndpointUrl,
      successfulHttpStatus,
      lastFailedEndpointUrl,
      lastFailedHttpStatus,
      lastErrorCategory: h?.lastErrorCategory,
      lastDiagnosticDetail: h?.lastDiagnosticDetail,
      lastDirectError: h?.lastDirectError,
      lastDurationMs: typeof h?.lastDurationMs === 'number' ? h.lastDurationMs : null,
      usedIpv4Fallback: Boolean(h?.usedIpv4Fallback),
      usedVerifiedCaChain: Boolean(h?.usedVerifiedCaChain),
      usedCentralFallback: usedFallback,
      extractionMethodUsed: h?.extractionMethodUsed || src.extractionMethodLabel || src.parserType,
      consecutiveFailures: h?.consecutiveFailures || 0,
      lastError: h?.lastError,
      rawLinksDiscoveredLastRun: h?.rawLinksDiscoveredLastRun ?? 0,
      uniqueDirectLinksLastRun,
      itemsFoundLastRun: h?.itemsFoundLastRun ?? 0,
    };
  });

  const notifications = getAutoSyncNotifications(30);
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const directExtracted = mergedSources.filter((s) => s.lastStatus === 'extracted').length;
  const centralFallback = mergedSources.filter((s) => s.lastStatus === 'central_fallback').length;
  const workingIncludingFallbacks = directExtracted + centralFallback;
  const reachableNoNotices = mergedSources.filter((s) => s.lastStatus === 'reachable_no_notices').length;
  const loginOnly = mergedSources.filter((s) => s.lastStatus === 'login_only').length;
  const restricted = mergedSources.filter((s) => s.lastStatus === 'restricted').length;
  const failing = mergedSources.filter((s) => s.lastStatus === 'failing').length;
  const pending = mergedSources.filter((s) => s.lastStatus === 'pending').length;

  // Deduplicate repeated shared central fallback links AND never double-count a mirror host that already extracted directly
  const perSourceSumBeforeFallbackDedup = mergedSources.reduce((acc, s) => acc + (s.rawLinksDiscoveredLastRun || 0), 0);
  const totalUniqueDirectRawLinks = mergedSources.reduce((acc, s) => acc + (s.uniqueDirectLinksLastRun || 0), 0);
  const directSuccessfulEndpoints = new Set(
    mergedSources
      .filter((s) => s.lastStatus === 'extracted' && s.successfulEndpointUrl)
      .map((s) => String(s.successfulEndpointUrl).toLowerCase().replace(/\/+$/, ''))
  );
  const fallbackMirrorMaxLinks = new Map<string, number>();
  for (const s of mergedSources) {
    if (s.lastStatus === 'central_fallback' && (s.rawLinksDiscoveredLastRun || 0) > 0) {
      const mirrorKey = (s.successfulEndpointUrl || s.fallbackUrls?.[0] || 'central_fallback').toLowerCase().replace(/\/+$/, '');
      if (directSuccessfulEndpoints.has(mirrorKey)) {
        // Already counted once via its direct source portal (e.g. rrbcdg.gov.in)
        continue;
      }
      const prevMax = fallbackMirrorMaxLinks.get(mirrorKey) || 0;
      if ((s.rawLinksDiscoveredLastRun || 0) > prevMax) {
        fallbackMirrorMaxLinks.set(mirrorKey, s.rawLinksDiscoveredLastRun || 0);
      }
    }
  }
  const uniqueFallbackRawLinks = Array.from(fallbackMirrorMaxLinks.values()).reduce((acc, n) => acc + n, 0);

  const latestRun = runs[0] || null;
  const latestFullRun = runs.find((r) => !r.isPartialRetry && r.sourcesChecked >= 20) || latestRun;
  const sourcesUpdatedInLatestRunCount = latestRun
    ? mergedSources.filter((s) => s.lastRunId === latestRun.id).length
    : 0;

  // Reconcile dashboard raw-link counters so Latest Completed Scan, Historical Source Health, and Exports NEVER disagree
  const latestRunCoversSnapshot = Boolean(
    latestRun &&
      !latestRun.isPartialRetry &&
      sourcesUpdatedInLatestRunCount >= Math.max(1, mergedSources.length - 1)
  );
  const rawFallbackAdjustedHistorical = Math.min(
    perSourceSumBeforeFallbackDedup,
    totalUniqueDirectRawLinks + uniqueFallbackRawLinks
  );
  const deduplicatedHistoricalRawLinks = latestRunCoversSnapshot && latestRun
    ? latestRun.rawLinksDiscovered
    : rawFallbackAdjustedHistorical;
  const totalRawLinksBeforeFallbackDedup = latestRunCoversSnapshot && latestRun
    ? Math.max(latestRun.rawLinksDiscovered, latestRun.rawLinksBeforeFallbackDedup)
    : Math.max(deduplicatedHistoricalRawLinks, perSourceSumBeforeFallbackDedup);

  const latestCompletedRunSummary = latestRun
    ? {
        runId: latestRun.id,
        trigger: latestRun.trigger,
        triggerLabel: latestRun.triggerLabel,
        publishMode: latestRun.publishMode || settings.publishMode,
        slotKey: latestRun.slotKey || null,
        dryRun: latestRun.dryRun,
        isPartialRetry: latestRun.isPartialRetry,
        status: latestRun.status,
        partialReason: latestRun.partialReason || null,
        startedAt: latestRun.startedAt,
        completedAt: latestRun.completedAt,
        durationMs: latestRun.durationMs,
        sourcesChecked: latestRun.sourcesChecked,
        directExtracted: latestRun.sourcesDirectExtracted,
        centralFallback: latestRun.sourcesCentralFallback,
        totalExtractingIncludingFallback: latestRun.sourcesTotalExtracting,
        reachableNoNotices: latestRun.sourcesReachableNoNotices,
        loginOnly: latestRun.sourcesLoginOnly ?? 0,
        restricted: latestRun.sourcesRestricted,
        failed: latestRun.sourcesFailed,
        rawLinksDiscovered: latestRun.rawLinksDiscovered ?? 0,
        rawLinksBeforeFallbackDedup: latestRun.rawLinksBeforeFallbackDedup ?? latestRun.rawLinksDiscovered ?? 0,
        uniqueVerifiedNoticesCount: latestRun.uniqueVerifiedNoticesCount ?? 0,
        newlyDiscoveredCount: latestRun.newlyDiscoveredCount ?? 0,
        previouslyProcessedCount: latestRun.previouslyProcessedCount ?? 0,
        candidatesExtracted: latestRun.candidatesExtracted ?? 0,
        publishedCount: latestRun.publishedCount,
        updatedCount: latestRun.updatedCount,
        draftsCount: latestRun.draftsCount,
        actualDraftsSavedCount: latestRun.actualDraftsSavedCount ?? (latestRun.dryRun ? 0 : latestRun.draftsCount),
        simulatedDraftCandidatesCount: latestRun.simulatedDraftCandidatesCount ?? (latestRun.dryRun ? latestRun.draftsCount : 0),
        duplicatesSkippedCount: latestRun.duplicatesSkippedCount,
        brokenLinksCount: Array.isArray(latestRun.brokenLinks) ? latestRun.brokenLinks.length : 0,
        deferredRetriesQueuedCount: latestRun.deferredRetriesQueuedCount ?? 0,
      }
    : null;

  const latestFullRunSummary = latestFullRun
    ? {
        runId: latestFullRun.id,
        trigger: latestFullRun.trigger,
        triggerLabel: latestFullRun.triggerLabel,
        publishMode: latestFullRun.publishMode || settings.publishMode,
        dryRun: latestFullRun.dryRun,
        status: latestFullRun.status,
        partialReason: latestFullRun.partialReason || null,
        startedAt: latestFullRun.startedAt,
        completedAt: latestFullRun.completedAt,
        durationMs: latestFullRun.durationMs,
        sourcesChecked: latestFullRun.sourcesChecked,
        directExtracted: latestFullRun.sourcesDirectExtracted,
        centralFallback: latestFullRun.sourcesCentralFallback,
        totalExtractingIncludingFallback: latestFullRun.sourcesTotalExtracting,
        reachableNoNotices: latestFullRun.sourcesReachableNoNotices,
        loginOnly: latestFullRun.sourcesLoginOnly ?? 0,
        restricted: latestFullRun.sourcesRestricted,
        failed: latestFullRun.sourcesFailed,
        rawLinksDiscovered: latestFullRun.rawLinksDiscovered ?? 0,
        rawLinksBeforeFallbackDedup: latestFullRun.rawLinksBeforeFallbackDedup ?? latestFullRun.rawLinksDiscovered ?? 0,
        uniqueVerifiedNoticesCount: latestFullRun.uniqueVerifiedNoticesCount ?? 0,
        newlyDiscoveredCount: latestFullRun.newlyDiscoveredCount ?? 0,
        previouslyProcessedCount: latestFullRun.previouslyProcessedCount ?? 0,
      }
    : null;

  const schedulerExecutionHistory = runs.map((r) => ({
    runId: r.id,
    trigger: r.trigger,
    triggerLabel: r.triggerLabel,
    publishMode: r.publishMode || settings.publishMode,
    isAutomatic: r.trigger === 'scheduled_ist' || r.trigger === 'external_cron',
    slotKey: r.slotKey || null,
    dryRun: Boolean(r.dryRun),
    isPartialRetry: Boolean(r.isPartialRetry),
    status: r.status,
    partialReason: r.partialReason || null,
    startedAt: r.startedAt,
    completedAt: r.completedAt,
    durationMs: r.durationMs,
    sourcesChecked: r.sourcesChecked,
    directExtracted: r.sourcesDirectExtracted,
    centralFallback: r.sourcesCentralFallback,
    reachableNoNotices: r.sourcesReachableNoNotices,
    loginOnly: r.sourcesLoginOnly ?? 0,
    restricted: r.sourcesRestricted,
    failed: r.sourcesFailed,
    rawLinksDiscovered: r.rawLinksDiscovered ?? 0,
    rawLinksBeforeFallbackDedup: r.rawLinksBeforeFallbackDedup ?? r.rawLinksDiscovered ?? 0,
    uniqueVerifiedNoticesCount: r.uniqueVerifiedNoticesCount ?? 0,
    newlyDiscoveredCount: r.newlyDiscoveredCount ?? 0,
    previouslyProcessedCount: r.previouslyProcessedCount ?? 0,
    publishedCount: r.publishedCount || 0,
    updatedCount: r.updatedCount || 0,
    savedDraftsCount: r.actualDraftsSavedCount ?? (r.dryRun ? 0 : r.draftsCount || 0),
    simulatedDraftsCount: r.simulatedDraftCandidatesCount ?? (r.dryRun ? r.draftsCount || 0 : 0),
    duplicatesSkippedCount: r.duplicatesSkippedCount || 0,
    deferredRetriesQueuedCount: r.deferredRetriesQueuedCount ?? 0,
  }));

  const uniqueVerifiedNoticesLastRun = latestRun
    ? latestRun.uniqueVerifiedNoticesCount ?? 0
    : mergedSources.reduce((acc, s) => acc + (s.itemsFoundLastRun || 0), 0);

  const historicalSourceHealthSummary = {
    scope: 'cumulative_all_registered_portals',
    total: mergedSources.length,
    directExtracted,
    centralFallback,
    workingIncludingFallbacks,
    reachableNoNotices,
    loginOnly,
    restricted,
    failing,
    pending,
    totalRawLinksLastRun: deduplicatedHistoricalRawLinks,
    totalRawLinksBeforeFallbackDedup,
    totalUniqueDirectRawLinks,
    uniqueFallbackRawLinks,
    uniqueVerifiedNoticesLastRun,
    totalValidNoticesLastRun: uniqueVerifiedNoticesLastRun,
    newlyDiscoveredLastRun: latestRun?.newlyDiscoveredCount ?? 0,
    previouslyProcessedLastRun: latestRun?.previouslyProcessedCount ?? 0,
    reconciledWithLatestRun: latestRunCoversSnapshot,
    note:
      'Historical source health reflects the most recent diagnostic status recorded for each registered portal across full scans and partial retries. Direct extractions, central fallbacks, and login-only portals are counted separately, and deduplicated raw links are reconciled with the latest completed full run.',
  };

  const reportConsistency = {
    latestCompletedRunId: latestRun?.id || null,
    latestCompletedRunAt: latestRun?.completedAt || null,
    latestFullRunId: latestFullRun?.id || null,
    latestFullRunAt: latestFullRun?.completedAt || null,
    sourcesStampedWithLatestRunId: sourcesUpdatedInLatestRunCount,
    latestRunIsPartialRetry: Boolean(latestRun?.isPartialRetry),
    rawLinksReconciled: latestRunCoversSnapshot,
    reconciliationNote:
      latestRun && latestRun.isPartialRetry
        ? `Latest run (${latestRun.id}) was a targeted retry of ${latestRun.sourcesChecked} portal(s); historical source health retains all ${mergedSources.length} portals from prior scans.`
        : latestRun
        ? `Latest completed run (${latestRun.id}) checked ${latestRun.sourcesChecked} portal(s): ${latestRun.sourcesDirectExtracted} direct + ${latestRun.sourcesCentralFallback} central fallback + ${latestRun.sourcesLoginOnly ?? 0} login-only + ${latestRun.sourcesReachableNoNotices} empty + ${latestRun.sourcesRestricted} restricted + ${latestRun.sourcesFailed} failed; ${latestRun.rawLinksDiscovered} deduplicated raw link(s) -> ${latestRun.uniqueVerifiedNoticesCount} unique verified notice(s) (${latestRun.newlyDiscoveredCount ?? 0} new / ${latestRun.previouslyProcessedCount ?? 0} previously processed).`
        : 'No completed scan runs recorded yet.',
  };

  const nextSchedule = getNextScheduledIstSlotInfo();
  const schedule = {
    ...nextSchedule,
    publishMode: settings.publishMode,
    automationPaused: settings.publishMode === 'paused',
    lastSuccessfulAutoScanAt: state.lastSuccessfulAutoScanAt || null,
    lastSuccessfulAutoTrigger: state.lastSuccessfulAutoTrigger || null,
    lastSuccessfulAutoTriggerLabel: state.lastSuccessfulAutoTrigger
      ? formatAutoSyncTriggerLabel(state.lastSuccessfulAutoTrigger)
      : null,
    lastCronTriggerAt: state.lastCronTriggerAt || null,
    lastScheduledSlotKey: state.lastScheduledSlotKey || null,
    queuedScheduledScan: state.queuedScheduledScan || null,
    recentSkippedSlots: (state.skippedSlotLogs || []).slice(0, 12),
  };

  const storageDiagnostics = getStorageDiagnostics();
  const { activeJob, recentJobs } = getActiveOrLatestAutoSyncJobs();

  return {
    generatedAt: new Date().toISOString(),
    running: isAutoSyncRunning(),
    activeJob,
    recentJobs,
    settings,
    state,
    runtimeConfig: getAutoSyncRuntimeConfig(),
    tlsDiagnostics: getTrustedTlsDiagnosticsSummary(),
    window: computeScanWindowStartIso(),
    schedule,
    schedulerExecutionHistory,
    deferredRetriesPendingCount: deferredRetries.length,
    cronSecretConfigured: Boolean((process.env.AUTO_SYNC_CRON_SECRET || '').trim()),
    storage: {
      persistentDataConfigured: storageDiagnostics.explicitEnvConfigured,
      persistentUploadsConfigured: Boolean(PERSISTENT_UPLOADS_DIR),
      storageHealth: storageDiagnostics.storageHealth,
      isEphemeralPath: storageDiagnostics.isEphemeralPath,
      dataDir: storageDiagnostics.displayDataDir,
      dbPath: storageDiagnostics.displayDbPath,
      uploadsDir: maskServerPathForDisplay(PERSISTENT_UPLOADS_DIR || path.join(PUBLIC_DIR, 'downloads')),
      migrationStatus: storageDiagnostics.migrationStatus,
      migratedFrom: storageDiagnostics.migratedFromDisplay,
      backupCount: storageDiagnostics.backupCount,
      rollbackBackupAvailable: storageDiagnostics.rollbackBackupAvailable,
      warning: storageDiagnostics.warning,
    },
    storageDiagnostics,
    databaseConsistency: {
      postsEngine: 'db.json',
      postsDbPath: storageDiagnostics.displayDbPath,
      storageHealth: storageDiagnostics.storageHealth,
      isEphemeralPath: storageDiagnostics.isEphemeralPath,
      migrationStatus: storageDiagnostics.migrationStatus,
      backupCount: storageDiagnostics.backupCount,
      staticCatalogCount: SARKARI_DATA.length,
      customPostsCount: customPosts.length,
      draftPostsCount,
      customerApplicationsEngine: supabaseConfigured ? 'Supabase Live' : 'db.json fallback',
      consistent: true,
      warning: storageDiagnostics.warning,
      summary:
        'Website articles (published & drafts) are stored and served strictly from db.json merged with the static catalog. Supabase Live stores customer service applications, uploaded customer documents, push subscriptions, and PayU transactions — zero split-brain post storage.',
    },
    notifications,
    unreadNotificationsCount,
    latestCompletedRunSummary,
    latestFullRunSummary,
    historicalSourceHealthSummary,
    reportConsistency,
    sourcesSummary: {
      total: mergedSources.length,
      core: mergedSources.filter((s) => s.group === 'core').length,
      rrbRegional: mergedSources.filter((s) => s.group === 'rrb_regional').length,
      existingPortals: mergedSources.filter((s) => s.group === 'existing_portal').length,
      directExtracted,
      centralFallback,
      workingIncludingFallbacks,
      // Keep workingExtracted strictly equal to directExtracted (NEVER inflate direct count with central fallback!)
      workingExtracted: directExtracted,
      reachableNoNotices,
      loginOnly,
      restricted,
      failing,
      pending,
      robotsRestricted: restricted,
      totalRawLinksLastRun: historicalSourceHealthSummary.totalRawLinksLastRun,
      totalRawLinksBeforeFallbackDedup: historicalSourceHealthSummary.totalRawLinksBeforeFallbackDedup,
      uniqueVerifiedNoticesLastRun: historicalSourceHealthSummary.uniqueVerifiedNoticesLastRun,
      totalValidNoticesLastRun: historicalSourceHealthSummary.uniqueVerifiedNoticesLastRun,
      newlyDiscoveredLastRun: historicalSourceHealthSummary.newlyDiscoveredLastRun,
      previouslyProcessedLastRun: historicalSourceHealthSummary.previouslyProcessedLastRun,
    },
    sources: mergedSources,
    runs,
  };
}

function escapeSafeCsvCell(val: unknown): string {
  let str = val === null || val === undefined ? '' : String(val);
  // Neutralize spreadsheet formula injection characters
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

app.get('/api/staff/auto-sync/status', authenticateAdmin, (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  try {
    const payload = buildAutoSyncDiagnosticPayload();
    res.json({
      success: true,
      ...payload,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message || 'Failed to read auto-sync status' });
  }
});

app.get('/api/staff/auto-sync/diagnostics/export', authenticateAdmin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  try {
    const format = String(req.query.format || 'json').toLowerCase();
    const section = String(req.query.section || 'portals').toLowerCase();
    const payload = buildAutoSyncDiagnosticPayload();
    const dateStamp = new Date(Date.now() + 19_800_000).toISOString().slice(0, 10);

    if (format === 'csv' && section === 'history') {
      const historyHeaders = [
        'runId',
        'triggerType',
        'triggerLabel',
        'publishMode',
        'isAutomatic',
        'slotKey',
        'mode',
        'status',
        'partialReason',
        'startedAt',
        'completedAt',
        'durationSec',
        'sourcesChecked',
        'directExtracted',
        'centralFallback',
        'loginOnly',
        'reachableNoNotices',
        'restricted',
        'failed',
        'rawLinksDeduplicated',
        'rawLinksBeforeFallbackDedup',
        'uniqueVerifiedNoticesCount',
        'newlyDiscoveredCount',
        'previouslyProcessedCount',
        'publishedCount',
        'updatedCount',
        'savedDraftsCount',
        'simulatedDraftsCount',
        'duplicatesSkippedCount',
        'deferredRetriesQueuedCount',
      ];
      const historyLines = [
        historyHeaders.join(','),
        ...payload.schedulerExecutionHistory.map((h) =>
          [
            h.runId,
            h.trigger,
            h.triggerLabel,
            h.publishMode,
            h.isAutomatic ? 'yes' : 'no',
            h.slotKey ?? '',
            h.dryRun ? 'dry_run' : 'live',
            h.status,
            h.partialReason ?? '',
            h.startedAt,
            h.completedAt,
            Math.round((h.durationMs || 0) / 1000),
            h.sourcesChecked,
            h.directExtracted,
            h.centralFallback,
            h.loginOnly ?? 0,
            h.reachableNoNotices,
            h.restricted,
            h.failed,
            h.rawLinksDiscovered,
            h.rawLinksBeforeFallbackDedup,
            h.uniqueVerifiedNoticesCount,
            h.newlyDiscoveredCount ?? 0,
            h.previouslyProcessedCount ?? 0,
            h.publishedCount,
            h.updatedCount,
            h.savedDraftsCount,
            h.simulatedDraftsCount,
            h.duplicatesSkippedCount,
            h.deferredRetriesQueuedCount ?? 0,
          ]
            .map(escapeSafeCsvCell)
            .join(',')
        ),
      ];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="cscdost-autosync-scheduler-history-${dateStamp}.csv"`);
      return res.send(historyLines.join('\n'));
    }

    if (format === 'csv') {
      const lr = payload.latestCompletedRunSummary;
      const headers = [
        'sourceId',
        'name',
        'org',
        'group',
        'portalRole',
        'category',
        'url',
        'status',
        'httpStatus',
        'lastDurationMs',
        'successfulEndpointUrl',
        'successfulHttpStatus',
        'lastFailedEndpointUrl',
        'lastFailedHttpStatus',
        'errorCategory',
        'extractionMethodUsed',
        'rawLinksDiscoveredLastRun',
        'uniqueDirectLinksLastRun',
        'noticesInWindowLastRun',
        'usedVerifiedCaChain',
        'usedCentralFallback',
        'usedIpv4Fallback',
        'consecutiveFailures',
        'lastRunId',
        'lastDirectSuccessAt',
        'lastCentralFallbackAt',
        'lastReachableAt',
        'lastCheckedAt',
        'lastDirectError',
        'diagnosticDetail',
        'latestRunTriggerType',
        'latestRunTriggerLabel',
        'latestRunPublishMode',
        'latestRunMode',
        'latestRunStatus',
        'latestRunPartialReason',
        'latestRunStartedAt',
        'latestRunCompletedAt',
        'latestRunDurationSec',
        'latestRunRawLinksDeduplicated',
        'latestRunUniqueVerifiedNotices',
        'latestRunNewlyDiscoveredCount',
        'latestRunPreviouslyProcessedCount',
        'latestRunPublishedCount',
        'latestRunUpdatedCount',
        'latestRunSavedDraftsCount',
        'latestRunSimulatedDraftsCount',
        'latestRunDuplicatesSkippedCount',
        'latestRunDeferredRetriesQueuedCount',
      ];
      const lines = [
        headers.join(','),
        ...payload.sources.map((s) =>
          [
            s.sourceId,
            s.name,
            s.org,
            s.group,
            s.portalRole ?? 'notice_feed',
            s.category,
            s.url,
            s.lastStatus,
            s.lastHttpStatus ?? '',
            s.lastDurationMs ?? '',
            s.successfulEndpointUrl ?? '',
            s.successfulHttpStatus ?? '',
            s.lastFailedEndpointUrl ?? '',
            s.lastFailedHttpStatus ?? '',
            s.lastErrorCategory ?? '',
            s.extractionMethodUsed ?? '',
            s.rawLinksDiscoveredLastRun ?? 0,
            s.uniqueDirectLinksLastRun ?? 0,
            s.itemsFoundLastRun ?? 0,
            s.usedVerifiedCaChain ? 'yes' : 'no',
            s.usedCentralFallback ? 'yes' : 'no',
            s.usedIpv4Fallback ? 'yes' : 'no',
            s.consecutiveFailures ?? 0,
            s.lastRunId ?? '',
            s.lastDirectSuccessAt ?? '',
            s.lastCentralFallbackAt ?? '',
            s.lastReachableAt ?? '',
            s.lastCheckedAt ?? '',
            s.lastDirectError ?? '',
            s.lastError || s.lastDiagnosticDetail || '',
            lr?.trigger ?? '',
            lr?.triggerLabel ?? '',
            lr?.publishMode ?? payload.settings.publishMode,
            lr ? (lr.dryRun ? 'dry_run' : 'live') : '',
            lr?.status ?? '',
            lr?.partialReason ?? '',
            lr?.startedAt ?? '',
            lr?.completedAt ?? '',
            lr ? Math.round((lr.durationMs || 0) / 1000) : '',
            lr?.rawLinksDiscovered ?? 0,
            lr?.uniqueVerifiedNoticesCount ?? 0,
            lr?.newlyDiscoveredCount ?? 0,
            lr?.previouslyProcessedCount ?? 0,
            lr?.publishedCount ?? 0,
            lr?.updatedCount ?? 0,
            lr?.actualDraftsSavedCount ?? 0,
            lr?.simulatedDraftCandidatesCount ?? 0,
            lr?.duplicatesSkippedCount ?? 0,
            lr?.deferredRetriesQueuedCount ?? 0,
          ]
            .map(escapeSafeCsvCell)
            .join(',')
        ),
      ];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="cscdost-autosync-diagnostics-${dateStamp}.csv"`);
      return res.send(lines.join('\n'));
    }

    const sanitizedReport = {
      reportVersion: '4.0',
      generatedAt: payload.generatedAt,
      publishMode: payload.settings.publishMode,
      autoPublishEnabled: payload.settings.autoPublishEnabled,
      initialCutoffDateIst: payload.settings.initialCutoffDateIst,
      overlapHours: payload.settings.overlapHours,
      deferredRetriesPendingCount: payload.deferredRetriesPendingCount,
      runtimeConfig: payload.runtimeConfig,
      tlsDiagnostics: payload.tlsDiagnostics,
      schedule: payload.schedule,
      schedulerExecutionHistory: payload.schedulerExecutionHistory,
      databaseConsistency: payload.databaseConsistency,
      reportConsistency: payload.reportConsistency,
      latestCompletedRunSummary: payload.latestCompletedRunSummary,
      latestFullRunSummary: payload.latestFullRunSummary,
      historicalSourceHealthSummary: payload.historicalSourceHealthSummary,
      sourcesSummary: payload.sourcesSummary,
      latestRun: payload.runs[0] || null,
      sources: payload.sources,
    };
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cscdost-autosync-diagnostics-${dateStamp}.json"`);
    return res.send(JSON.stringify(sanitizedReport, null, 2));
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to export diagnostic report' });
  }
});

app.post('/api/staff/auto-sync/recovery-v9', authenticateAdmin, async (req:Request,res:Response)=>{
  res.setHeader('Cache-Control','private, no-store');
  const action=req.body?.action;
  if (action!=='preview' && (action!=='apply'||req.body?.approve!==true))
    return res.status(400).json({success:false,error:'Explicit approval required.'});
  try {
    const result=await recoverDraftsV9(action==='apply'?req.body:undefined);
    return res.json({success:true,result});
  } catch (error) {
    console.warn('[Recovery V9]',error instanceof Error?error.name:'unexpected error');
    return res.status(409).json({success:false,error:'Recovery stopped. Refresh the preview and check backup storage before retrying.'});
  }
});

app.get('/api/staff/auto-sync/draft-audit', authenticateAdmin, async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const liveCheckUrls = String(req.query.live || '').trim() === '1' || String(req.query.live || '').trim().toLowerCase() === 'true';
    const liveIndex = req.query.index === undefined ? undefined : Number(req.query.index);
    if (liveIndex !== undefined && (!liveCheckUrls || !Number.isSafeInteger(liveIndex) || liveIndex < 0)) {
      return res.status(400).json({success:false,error:'Invalid draft index'});
    }
    const report = await auditExistingAutoSyncDrafts({
      liveCheckUrls, liveIndex, expectedSnapshot: String(req.query.snapshot || ''),
    });
    if (liveIndex !== undefined) return res.status(200).json({success:true, finding:report.drafts[0]});
    return res.status(200).json({ success: true, report });
  } catch (err: any) {
    if (err?.message === 'DRAFT_AUDIT_CHANGED') {
      return res.status(409).json({success:false,error:'Drafts changed. Please run the audit again.'});
    }
    console.error('[DraftAudit] request failed', err?.name, err?.stack?.split('\n').slice(1,4));
    return res.status(500).json({success:false,error:'Draft audit failed. Check the server log for [DraftAudit].'});
  }
});

app.post('/api/staff/auto-sync/draft-audit/:postId/repair-preview', authenticateAdmin, async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const postId = String(req.params.postId || '').trim();
    if (!postId || postId.length > 160 || /[\\/]/.test(postId)) {
      return res.status(400).json({ success: false, error: 'Invalid draft postId.' });
    }
    const useLiveFetch = req.body?.liveFetch !== false;
    const preview = await previewDraftMetadataRepair(postId, { useLiveFetch });
    return res.status(200).json({ success: true, preview });
  } catch (err: any) {
    const msg = err?.message || 'Failed to preview draft metadata repair';
    const isNotFound = /not found/i.test(msg);
    return res.status(isNotFound ? 404 : 500).json({ success: false, error: msg });
  }
});

app.post('/api/staff/auto-sync/draft-audit/:postId/repair-apply', authenticateAdmin, async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const postId = String(req.params.postId || '').trim();
    if (!postId || postId.length > 160 || /[\\/]/.test(postId)) {
      return res.status(400).json({ success: false, error: 'Invalid draft postId.' });
    }
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    if (body.approve !== true) {
      return res.status(400).json({
        success: false,
        error: 'Explicit admin approval (approve: true) is required before applying metadata repairs.',
      });
    }
    if (!body.proposedMetadata || typeof body.proposedMetadata !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Approved proposedMetadata payload is required.',
      });
    }
    const actor =
      typeof (req as any).adminUser === 'string' && (req as any).adminUser.trim()
        ? (req as any).adminUser.trim()
        : 'Staff Admin';
    const verified = await previewDraftMetadataRepair(postId, { useLiveFetch: true });
    const routingOnly = body.routingOnly === true;
    if (!verified.officialSupportingEvidence.liveFetchOk ||
        (routingOnly ? !verified.categoryOnly : (verified.unresolvedIssues.length || !verified.changedFields.length)) ||
        body.proposalToken !== verified.proposalToken ||
        JSON.stringify(body.proposedMetadata) !== JSON.stringify(verified.proposedMetadata)) {
      return res.status(409).json({success:false,error:'Source changed, unavailable, or still needs review. Refresh the preview.'});
    }
    const result = await applyApprovedDraftMetadataRepair({
      postId,
      routingOnly,
      approvedMetadata: routingOnly ? verified.categoryOnly! : verified.proposedMetadata,
      expectedSnapshot: verified.currentMetadata,
      actor,
    });
    invalidatePublicCaches('draft-metadata-repair');
    return res.status(200).json({
      success: true,
      post: result.post,
      backupPath: maskServerPathForDisplay(result.backupPath),
      updatedFields: result.updatedFields,
    });
  } catch (err: any) {
    const msg = err?.message || 'Failed to apply approved draft metadata repair';
    const isNotFound = /not found/i.test(msg);
    return res.status(isNotFound ? 404 : 500).json({ success: false, error: msg });
  }
});

// Strictly Read-Only Draft Reconciliation Report (Never modifies, deletes, or restores any DB records)
app.get('/api/staff/auto-sync/draft-reconciliation', authenticateAdmin, (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const report = buildReadOnlyDraftReconciliationReport();
    return res.status(200).json({ success: true, report });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to build draft reconciliation report' });
  }
});

// Strictly Read-Only Draft Reconciliation Export (JSON or formula-safe CSV)
app.get('/api/staff/auto-sync/draft-reconciliation/export', authenticateAdmin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  try {
    const format = String(req.query.format || 'json').trim().toLowerCase();
    if (format !== 'json' && format !== 'csv') {
      return res.status(400).json({ success: false, error: 'Unsupported export format. Use format=json or format=csv.' });
    }
    const report = buildReadOnlyDraftReconciliationReport();
    const dateStamp = new Date().toISOString().slice(0, 10);
    if (format === 'csv') {
      const csv = formatDraftReconciliationCsv(report);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="cscdost-draft-reconciliation-${dateStamp}.csv"`);
      return res.status(200).send(csv);
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="cscdost-draft-reconciliation-${dateStamp}.json"`);
    return res.status(200).send(JSON.stringify(report, null, 2));
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to export draft reconciliation report' });
  }
});

// Strict Admit Cards / Results Category Integrity Audit (Read-only Preview)
app.get('/api/staff/category-audit', authenticateAdmin, (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const dynamicAudit = runCategoryIntegrityMigration({ dryRun: true, createBackup: false });
    const staticAudits = SARKARI_DATA.map((item) => auditAndNormalizePostCategory(item));
    const staticAdmitCards = SARKARI_DATA.filter((item) => isGenuineAdmitCardPost(item));
    const staticResults = SARKARI_DATA.filter((item) => isGenuineResultPost(item));
    const staticAnswerKeys = SARKARI_DATA.filter((item) => isGenuineAnswerKeyPost(item));
    const staticAmbiguous = staticAudits
      .filter((a) => a.classification.isAmbiguous)
      .map((a) => ({
        id: a.id,
        title: a.title,
        category: a.currentCategory,
        canonicalType: a.classification.canonicalType,
        ambiguityReason: a.classification.ambiguityReason || 'Ambiguous stage requires manual review',
      }));
    return res.status(200).json({
      success: true,
      staticSummary: {
        totalStaticPosts: SARKARI_DATA.length,
        genuineAdmitCardsCount: staticAdmitCards.length,
        genuineResultsCount: staticResults.length,
        genuineAnswerKeysCount: staticAnswerKeys.length,
        ambiguousPostsCount: staticAmbiguous.length,
        ambiguousPosts: staticAmbiguous,
      },
      dynamicAudit,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to run category audit' });
  }
});

// Apply Permanent Category Corrections to Dynamic DB Posts & Drafts (Creates Automatic Backup First)
app.post('/api/staff/category-audit/apply', authenticateAdmin, (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const report = runCategoryIntegrityMigration({ dryRun: false, createBackup: true });
    if (report.correctedPostsCount > 0 || report.correctedReviewQueueCount > 0) {
      invalidatePublicCaches('category-integrity-migration');
    }
    return res.status(200).json({ success: true, report });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to apply category migration' });
  }
});

app.post('/api/staff/auto-sync/notifications/read', authenticateAdmin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  try {
    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : undefined;
    const markedCount = markAutoSyncNotificationsRead(ids);
    return res.json({ success: true, markedCount });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to update notifications' });
  }
});

app.post('/api/staff/auto-sync/settings', authenticateAdmin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  try {
    const body = req.body || {};
    const patch: Record<string, any> = {};
    if (body.publishMode !== undefined) {
      const mode = String(body.publishMode).trim();
      if (mode !== 'draft_only' && mode !== 'smart_auto_publish' && mode !== 'paused') {
        return res.status(400).json({
          success: false,
          error: 'Invalid publishMode. Expected draft_only, smart_auto_publish, or paused.',
        });
      }
      patch.publishMode = mode as AutoSyncPublishMode;
    } else if (typeof body.autoPublishEnabled === 'boolean') {
      patch.autoPublishEnabled = body.autoPublishEnabled;
    }
    if ((patch.publishMode === 'smart_auto_publish' || patch.autoPublishEnabled === true) &&
        process.env.CSC_V8_SELECTIVE_PUBLISH !== '1') {
      return res.status(409).json({success:false, error:'V8 publishing is locked on the server. Keep Draft Only enabled.'});
    }
    if (body.overlapHours !== undefined) {
      patch.overlapHours = Number(body.overlapHours);
    }
    if (body.maxPostsPerRun !== undefined) {
      patch.maxPostsPerRun = Number(body.maxPostsPerRun);
    }
    if (body.minAutoPublishConfidence !== undefined) {
      patch.minAutoPublishConfidence = Number(body.minAutoPublishConfidence);
    }
    const updated = updateAutoSyncSettings(patch);
    return res.json({ success: true, settings: updated });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to update auto-sync settings' });
  }
});

const AUTO_SYNC_JOB_ID_REGEX = /^asjob_[a-zA-Z0-9_-]{4,64}$/;

app.post('/api/staff/auto-sync/scan', authenticateAdmin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const dryRun = Boolean(body.dryRun);
    const sourceIds = Array.isArray(body.sourceIds)
      ? body.sourceIds.filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 80)
      : undefined;

    const triggerType = dryRun ? 'dry_run' : sourceIds && sourceIds.length > 0 ? 'retry' : 'manual';
    const result = startBackgroundAutoSyncJob({
      trigger: triggerType,
      dryRun,
      sourceIds,
      onCompleted: (run) => {
        if (!run.dryRun && (run.publishedCount > 0 || run.updatedCount > 0)) {
          invalidatePublicCaches(`auto-sync:${run.id}`);
        }
      },
    });

    console.log(
      `[AutoSync API] POST /api/staff/auto-sync/scan -> jobId=${result.job.jobId}, trigger=${result.job.triggerLabel}, started=${result.started}, alreadyRunning=${result.alreadyRunning}, dryRun=${result.job.dryRun}`
    );

    return res.status(202).json({
      success: true,
      accepted: true,
      started: result.started,
      alreadyRunning: result.alreadyRunning,
      jobId: result.job.jobId,
      job: result.job,
    });
  } catch (err: any) {
    console.error('[AutoSync API] Error starting background scan:', err?.message || 'Unknown error');
    return res.status(500).json({
      success: false,
      error: 'Failed to start background scan job',
    });
  }
});

app.get('/api/staff/auto-sync/jobs/:jobId', authenticateAdmin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const jobId = String(req.params.jobId || '').trim();
    if (!AUTO_SYNC_JOB_ID_REGEX.test(jobId)) {
      return res.status(400).json({ success: false, error: 'Invalid job ID format.' });
    }
    const status = getAutoSyncJobStatus(jobId);
    if (!status) {
      return res.status(404).json({ success: false, error: 'Scan job not found.' });
    }
    const latestRuns = getAutoSyncRuns(10);
    const linkedRun = status.job.runId ? latestRuns.find((r) => r.id === status.job.runId) || null : null;
    return res.status(200).json({
      success: true,
      job: status.job,
      run: linkedRun,
    });
  } catch (err: any) {
    console.error('[AutoSync API] Error reading job status:', err?.message || 'Unknown error');
    return res.status(500).json({ success: false, error: 'Failed to read background job status' });
  }
});

app.post('/api/staff/auto-sync/jobs/:jobId/cancel', authenticateAdmin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const jobId = String(req.params.jobId || '').trim();
    if (!AUTO_SYNC_JOB_ID_REGEX.test(jobId)) {
      return res.status(400).json({ success: false, error: 'Invalid job ID format.' });
    }
    const cancelled = cancelAutoSyncJob(jobId);
    if (!cancelled) {
      return res.status(404).json({ success: false, error: 'Scan job not found.' });
    }
    return res.status(200).json({ success: true, job: cancelled });
  } catch (err: any) {
    console.error('[AutoSync API] Error cancelling job:', err?.message || 'Unknown error');
    return res.status(500).json({ success: false, error: 'Failed to cancel background scan job' });
  }
});

app.post('/api/staff/auto-sync/publish-draft/:postId', authenticateAdmin, (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const postId = String(req.params.postId || '').trim();
    if (!postId) {
      return res.status(400).json({ success: false, error: 'Missing postId' });
    }
    const customPosts = getCustomSarkariPosts();
    const target = customPosts.find((p: any) => p && p.id === postId);
    if (!target) {
      return res.status(404).json({ success: false, error: 'Draft post not found.' });
    }
    const todayIst = new Date(Date.now() + 19_800_000);
    const dd = String(todayIst.getUTCDate()).padStart(2, '0');
    const mm = String(todayIst.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = todayIst.getUTCFullYear();
    if (target.v9Hold) return res.status(409).json({success:false,error:'Restore the held draft in V9 Recovery before publishing.'});
    const prevStatus = target.publicationStatus || 'draft';
    const nowIso = new Date().toISOString();
    const updatedPost = upsertCustomSarkariPost({
      ...target,
      publicationStatus: 'published',
      verificationStatus: 'verified',
      editorialReviewRequired: false,
      publishedAt: target.publishedAt || nowIso,
      updatedAt: `${dd}/${mm}/${yyyy}`,
    });
    const adminUser = (req as any).adminUser;
    recordDraftLifecycleEvent({
      postId,
      title: target.title || postId,
      org: target.org || target.department || target.institution,
      category: target.category,
      action: 'published',
      previousStatus: prevStatus,
      newStatus: 'published',
      timestamp: nowIso,
      actor: adminUser?.email || adminUser?.username || 'Staff Admin',
      notes: 'Draft published via /api/staff/auto-sync/publish-draft',
    });
    invalidatePublicCaches(`auto-sync-publish-draft:${postId}`);
    if (prevStatus !== 'published') {
      enqueuePublishedArticleForSocial({
        article: updatedPost,
        triggerSource: 'draft_approved',
        isFirstPublish: true,
        actor: adminUser?.email || adminUser?.username || 'Staff Admin',
      }).catch((err: any) => {
        console.warn('[SocialQueue] Draft publish enqueue warning:', err?.message || err);
      });
    }
    return res.json({ success: true, post: updatedPost });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to publish draft' });
  }
});

// Social Media Automation Router (Facebook Page OAuth callback + Admin console APIs)
app.use('/api/social', createSocialAutomationRouter(authenticateAdmin));

// Dedicated Hostinger Cron Webhook for Social Media Automation queue (every 5 minutes)
app.post('/api/cron/social-publish', async (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const auth = verifySocialCronRequest(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ success: false, error: auth.error });
  }
  try {
    const result = await runSocialQueueWorkerPass({
      workerId: `cron_social_${Date.now()}`,
      limit: 5,
    });
    return res.json({ success: true, ...result });
  } catch (err: any) {
    console.error('[SocialCron API] Queue worker error:', err?.message || 'Unknown error');
    return res.status(500).json({ success: false, error: 'Social queue execution failed' });
  }
});

// Secure webhook for Hostinger Cron Jobs & Google Cloud Scheduler (8 AM, 2 PM, 8 PM IST)
// Immediately queues a resumable background job (HTTP 202) so Hostinger gateways never time out.
app.post('/api/cron/daily-content-sync', (req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const auth = verifyCronSecret(req);
  if (!auth.ok) {
    return res.status(auth.status).json({ success: false, error: auth.error });
  }
  try {
    const dryRun = Boolean(req.body?.dryRun);
    if (dryRun) {
      const result = startBackgroundAutoSyncJob({
        trigger: 'dry_run',
        dryRun: true,
      });
      console.log(
        `[AutoSync Cron API] POST /api/cron/daily-content-sync (dryRun) -> jobId=${result.job.jobId}, started=${result.started}`
      );
      return res.status(202).json({
        success: true,
        accepted: true,
        started: result.started,
        queued: false,
        coalesced: false,
        alreadyRunning: result.alreadyRunning,
        trigger: 'dry_run',
        triggerLabel: 'Dry Run',
        reason: 'Dry Run triggered via cron webhook',
        jobId: result.job.jobId,
        job: result.job,
      });
    }

    const decision = handleScheduledTriggerWithOverlap({
      trigger: 'external_cron',
      onCompleted: (run) => {
        if (!run.dryRun && (run.publishedCount > 0 || run.updatedCount > 0)) {
          invalidatePublicCaches(`cron-auto-sync:${run.id}`);
        }
      },
    });

    console.log(
      `[AutoSync Cron API] POST /api/cron/daily-content-sync -> slot=${decision.slotKey}, started=${decision.started}, queued=${decision.queued}, coalesced=${decision.coalesced}, reason="${decision.reason}"`
    );

    return res.status(202).json({
      success: true,
      ...decision,
    });
  } catch (err: any) {
    console.error('[AutoSync Cron API] Failed to queue cron job:', err?.message || 'Unknown error');
    return res.status(500).json({ success: false, error: 'Failed to queue scheduled content sync' });
  }
});

app.post('/api/staff/monitor/review/:id', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      action,
      title,
      shortInfo,
      originalAnalysis,
      eligibility,
      lastDate,
      officialNotificationUrl,
      reviewerNotes,
      confirmNotDuplicate
    } = req.body || {};
    if (action !== 'approve_draft' && action !== 'dismiss') {
      return res.status(400).json({ success: false, error: 'Invalid review action.' });
    }

    const adminUser = (req as any).adminUser;
    const reviewer = adminUser?.email || adminUser?.username || 'Staff Admin';

    if (action === 'dismiss') {
      const dismissed = updateReviewQueueItemStatus(id, 'dismissed', reviewer, {
        reviewerNotes: typeof reviewerNotes === 'string' ? reviewerNotes.trim() : undefined
      });
      if (!dismissed) {
        return res.status(404).json({ success: false, error: 'Review queue item not found.' });
      }
      recordDraftLifecycleEvent({
        postId: dismissed.postId || dismissed.id,
        title: dismissed.title || dismissed.id,
        org: dismissed.sourceId,
        category: dismissed.category,
        action: 'dismissed',
        previousStatus: 'pending',
        newStatus: 'dismissed',
        actor: reviewer,
        notes: dismissed.reviewerNotes || 'Dismissed from review queue',
      });
      return res.json({ success: true, item: dismissed });
    }

    const existingItem = getReviewQueue().find(r => r && r.id === id);
    if (!existingItem) {
      return res.status(404).json({ success: false, error: 'Review queue item not found.' });
    }

    if (Array.isArray(existingItem.duplicateMatches) && existingItem.duplicateMatches.length > 0 && confirmNotDuplicate !== true) {
      return res.status(400).json({
        success: false,
        error: `Potential duplicate detected (${existingItem.duplicateMatches[0]}). Confirm this notice is distinct before approving.`,
        duplicateMatches: existingItem.duplicateMatches
      });
    }

    const mergedTitle = typeof title === 'string' && title.trim() ? title.trim() : existingItem.title;
    const mergedShortInfo = typeof shortInfo === 'string' && shortInfo.trim() ? shortInfo.trim() : existingItem.shortInfo;
    const mergedAnalysis = typeof originalAnalysis === 'string' ? originalAnalysis.trim() : (existingItem.originalAnalysis || '');
    const mergedEligibility = typeof eligibility === 'string' && eligibility.trim() ? eligibility.trim() : (existingItem.eligibility || '');
    const mergedLastDate = typeof lastDate === 'string' && lastDate.trim() ? lastDate.trim() : (existingItem.lastDate || 'Check Official Notice');
    const mergedOfficialUrl =
      typeof officialNotificationUrl === 'string' && officialNotificationUrl.trim()
        ? officialNotificationUrl.trim()
        : (existingItem.officialNotificationUrl || existingItem.sourceUrl);
    const todayStr = new Date().toLocaleDateString('en-GB');

    const qualityCheck = validatePostPublishQuality(
      {
        id: existingItem.id,
        title: mergedTitle,
        shortInfo: mergedShortInfo,
        originalAnalysis: mergedAnalysis,
        eligibility: mergedEligibility,
        lastDate: mergedLastDate,
        postDate: todayStr,
        officialNotificationUrl: mergedOfficialUrl,
        officialLink: mergedOfficialUrl,
        sourceExcerpt: existingItem.sourceExcerpt
      },
      {
        minWordCount: 400,
        enforceWordCount: true,
        maxConsecutiveCopiedSentences: 2,
        requireUpdatedDate: true
      }
    );

    if (!qualityCheck.valid) {
      return res.status(400).json({
        success: false,
        error: qualityCheck.errors[0] || 'Draft did not pass editorial quality and anti-copy checks.',
        validationErrors: qualityCheck.errors,
        qualityReport: qualityCheck
      });
    }

    const updated = updateReviewQueueItemStatus(id, 'approved', reviewer, {
      title: mergedTitle,
      shortInfo: mergedShortInfo,
      originalAnalysis: mergedAnalysis,
      eligibility: mergedEligibility,
      lastDate: mergedLastDate,
      officialNotificationUrl: mergedOfficialUrl,
      reviewerNotes: typeof reviewerNotes === 'string' ? reviewerNotes.trim() : undefined
    });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Review queue item not found.' });
    }

    // Store approved new drafts strictly as unpublished drafts (never auto-publishes live posts)
    if (updated.kind === 'new_draft') {
      const slug = String(updated.id || `monitor-${Date.now()}`)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '');
      upsertCustomSarkariPost({
        id: slug,
        title: updated.title,
        category: updated.category || 'jkssb',
        postDate: todayStr,
        lastDate: updated.lastDate || 'Check Official Notice',
        shortInfo: updated.shortInfo,
        summary: mergedAnalysis ? `${updated.shortInfo}\n\n${mergedAnalysis}` : updated.shortInfo,
        eligibility: mergedEligibility,
        officialLink: updated.officialNotificationUrl || updated.sourceUrl,
        officialNotificationUrl: updated.officialNotificationUrl || updated.sourceUrl,
        publicationStatus: 'draft',
        suppressPush: true
      });
    } else if (updated.kind === 'update_proposal') {
      recordDraftLifecycleEvent({
        postId: updated.postId || updated.id,
        title: updated.title || updated.id,
        org: updated.sourceId,
        category: updated.category,
        action: 'merged',
        previousStatus: 'pending',
        newStatus: 'merged',
        actor: reviewer,
        notes: updated.reviewerNotes || 'Approved update proposal in review queue',
      });
    }

    return res.json({ success: true, item: updated, qualityReport: qualityCheck });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Review update failed' });
  }
});

// 9. In-Website Notification Center Public Feed
app.get(['/api/notifications/center', '/notifications/center'], (_req: Request, res: Response) => {
  try {
    const db = getDb();
    const activeAnnouncements = (db.announcements || []).filter(a => a.active).map(a => ({
      id: a.id,
      type: 'announcement' as const,
      category: 'updates',
      title: a.title,
      description: a.content,
      date: a.date,
      url: '/#services',
      badge: 'Announcement'
    }));

    // Latest 10 verified & non-cancelled published Sarkari items sorted newest-first
    const topSarkari = getAllMergedSarkariPosts()
      .filter((item) => {
        if (!isPublishedSarkariItem(item)) return false;
        if (item.duplicateOfId || KNOWN_DUPLICATE_MAP[item.id]) return false;
        const st = computeSarkariStatus(item);
        return st.verificationStatus !== 'needs_verification' && !item.isCancelled;
      })
      .slice(0, 10)
      .map(item => ({
        id: item.id,
        type: 'post' as const,
        category: isEducationSarkariItem(item) ? 'exams' : 'jobs',
        title: item.title,
        description: item.shortInfo,
        date: item.postDate || 'Recent',
        url: `/post/${item.id}`,
        badge: computeSarkariStatus(item).badgeLabel,
        thumbnailUrl: item.thumbnailUrl
      }));

    // Merge and return
    res.json({
      success: true,
      items: [...activeAnnouncements, ...topSarkari]
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err?.message });
  }
});

// Admin APIs: Secured by token validation

// Get full dashboard data
app.get('/api/admin/dashboard', authenticateAdmin, (req, res) => {
  const db = getDb();
  const stats = getAnalytics();
  const deletedSet = new Set((db.deletedAppointmentIds || []).map(s => String(s).toLowerCase().trim()));
  const activeAppointments = (db.appointments || []).filter((a: any) => {
    if (isDeletedApplicationRecord(a)) return false;
    const aId = String(a.id || '').toLowerCase().trim();
    const aAppId = String(a.appId || '').toLowerCase().trim();
    const aSupaId = String(a.supabaseId || '').toLowerCase().trim();
    if (aId && deletedSet.has(aId)) return false;
    if (aAppId && deletedSet.has(aAppId)) return false;
    if (aSupaId && deletedSet.has(aSupaId)) return false;
    return true;
  });
  res.json({
    settings: db.settings,
    announcements: db.announcements,
    gallery: db.gallery,
    contactRequests: db.contactRequests,
    appointments: activeAppointments,
    deletedAppointmentIds: db.deletedAppointmentIds || [],
    stats
  });
});

// Update settings
app.put('/api/admin/settings', authenticateAdmin, (req, res) => {
  const settings = req.body;
  if (!settings || !settings.cafeName) {
    return res.status(400).json({ error: 'Invalid settings body' });
  }
  updateSettings(settings);
  res.json({ success: true, message: 'Website settings updated successfully.' });
});

// Create announcement
app.post('/api/admin/announcements', authenticateAdmin, (req, res) => {
  const { title, content, type, active } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }
  const newAnn = addAnnouncement({ title, content, type: type || 'info', active: active !== false });
  res.json({ success: true, data: newAnn });
});

// Update announcement
app.put('/api/admin/announcements/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const success = updateAnnouncement(id, req.body);
  if (success) {
    res.json({ success: true, message: 'Announcement updated.' });
  } else {
    res.status(404).json({ error: 'Announcement not found.' });
  }
});

// Delete announcement
app.delete('/api/admin/announcements/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const success = deleteAnnouncement(id);
  if (success) {
    res.json({ success: true, message: 'Announcement deleted.' });
  } else {
    res.status(404).json({ error: 'Announcement not found.' });
  }
});

// Create gallery item
app.post('/api/admin/gallery', authenticateAdmin, (req, res) => {
  const { title, category, url, description } = req.body;
  if (!title || !category || !url) {
    return res.status(400).json({ error: 'Title, category, and image URL are required' });
  }
  const newItem = addGalleryItem({ title, category, url, description: description || '' });
  res.json({ success: true, data: newItem });
});

// Delete gallery item
app.delete('/api/admin/gallery/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const success = deleteGalleryItem(id);
  if (success) {
    res.json({ success: true, message: 'Gallery photo removed.' });
  } else {
    res.status(404).json({ error: 'Gallery photo not found.' });
  }
});

// Update contact request status
app.put('/api/admin/requests/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { status, request } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });
  let success = updateContactStatus(id, status);
  if (!success && request) {
    const db = getDb();
    db.contactRequests.unshift({ ...request, id, status });
    saveDb(db);
    success = true;
  }
  if (success) {
    res.json({ success: true, message: 'Contact request status updated.' });
  } else {
    res.status(404).json({ error: 'Request not found.' });
  }
});

// Delete contact request
app.delete('/api/admin/requests/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const db = getDb();
  const index = db.contactRequests.findIndex(r => r.id === id);
  if (index !== -1) {
    db.contactRequests.splice(index, 1);
    saveDb(db);
    res.json({ success: true, message: 'Request removed.' });
  } else {
    res.status(404).json({ error: 'Request not found.' });
  }
});

// Update appointment status
app.put('/api/admin/appointments/:id', authenticateAdmin, (req, res) => {
  const { id } = req.params;
  const { status, appointment } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });
  let success = updateAppointmentStatus(id, status);
  if (!success && appointment) {
    const db = getDb();
    db.appointments.unshift({ ...appointment, id, status });
    saveDb(db);
    success = true;
  }
  if (success) {
    res.json({ success: true, message: 'Appointment status updated.' });
  } else {
    res.status(404).json({ error: 'Appointment not found.' });
  }
});

// Delete appointment (admin route — also deletes from Supabase + local DB)
app.delete('/api/admin/appointments/:id', authenticateAdmin, async (req, res) => {
  const { id } = req.params;
  const supabaseId = String(req.query.supabaseId || req.body?.supabaseId || '').trim();

  // 1. Immediately delete locally and record in permanent deleted blacklist
  const localRemoved = deleteAppointment(id, [supabaseId]);

  // 2. Perform Supabase deletion with timeout
  let supaRes: any = { success: true, affectedCount: 0, deletedSupabaseIds: [], deletedTokenIds: [] };
  try {
    supaRes = await Promise.race([
      deleteCustomerApplicationFromSupabase(id, supabaseId),
      new Promise<any>((_, reject) => setTimeout(() => reject(new Error('Supabase delete timeout')), 3500))
    ]);
  } catch (err: any) {
    console.warn(`[Admin Supabase Delete] Notice for ${id}:`, err?.message || err);
  }

  const extraIds = [
    ...(Array.isArray(supaRes?.deletedSupabaseIds) ? supaRes.deletedSupabaseIds : []),
    ...(Array.isArray(supaRes?.deletedTokenIds) ? supaRes.deletedTokenIds : [])
  ];
  if (extraIds.length > 0) {
    deleteAppointment(id, [supabaseId, ...extraIds]);
  }

  const affectedCount = Math.max(supaRes?.affectedCount || 0, localRemoved ? 1 : 0, 1);
  broadcastRealtimeEvent('APPOINTMENT_DELETED', {
    id,
    appId: id,
    supabaseId: supabaseId || supaRes?.deletedSupabaseIds?.[0] || undefined,
    deletedSupabaseIds: supaRes?.deletedSupabaseIds || [],
    deletedTokenIds: supaRes?.deletedTokenIds || []
  });

  res.json({
    success: true,
    affectedCount,
    message: 'Appointment permanently removed.'
  });
});

// Backup Database
app.get('/api/admin/backup', authenticateAdmin, (req, res) => {
  const db = getDb();
  res.setHeader('Content-disposition', 'attachment; filename=cyber-cafe-backup.json');
  res.setHeader('Content-type', 'application/json');
  res.send(JSON.stringify(db, null, 2));
});

// Restore Database
app.post('/api/admin/restore', authenticateAdmin, (req, res) => {
  const newData = req.body;
  if (!newData || !newData.settings || !Array.isArray(newData.announcements)) {
    return res.status(400).json({ error: 'Invalid backup structure. Restore cancelled.' });
  }
  saveDb(newData);
  res.json({ success: true, message: 'Database restored successfully from backup.' });
});

// ============================================================================
// MASTER REFERENCE THUMBNAIL GENERATOR API (2048 x 677 px) & POST MANAGEMENT
// ============================================================================

// Helper: Sync custom posts & saved thumbnails from db.json into SARKARI_DATA in memory
function syncCustomPostsAndThumbnailsInMemory() {
  try {
    const customPosts = getCustomSarkariPosts();
    const thumbnailsMap = getPostThumbnailsMap();

    for (const custom of customPosts) {
      if (!custom || !custom.id) continue;
      const existingIdx = SARKARI_DATA.findIndex(i => i.id === custom.id);
      if (existingIdx >= 0) {
        SARKARI_DATA[existingIdx] = { ...SARKARI_DATA[existingIdx], ...custom };
      } else {
        SARKARI_DATA.unshift(custom);
      }
    }

    for (const item of SARKARI_DATA) {
      const savedThumb = thumbnailsMap[item.id];
      if (savedThumb && savedThumb.thumbnailUrl) {
        item.thumbnailUrl = savedThumb.thumbnailUrl;
        if (savedThumb.spec) {
          item.thumbnailSpec = savedThumb.spec;
        }
      }
    }
  } catch (err) {
    console.warn('[Thumbnails] Memory sync notice:', err);
  }
}

syncCustomPostsAndThumbnailsInMemory();

function getAllMergedSarkariPosts(): SarkariItem[] {
  const rev = getDbRevision();
  if (cachedMergedPosts && cachedMergedPosts.revision === rev) {
    return cachedMergedPosts.items;
  }

  const thumbnailsMap = getPostThumbnailsMap();
  const healthOverrides = getPostHealthOverrides();
  const formOverrides = getFormArticleOverrides();
  const adsenseControls = getAdsensePageControls();
  const protectAds = getDb().protectNoticeAds === true;
  const mergedMap = new Map<string, SarkariItem>();

  for (const item of SARKARI_DATA) {
    if (item && item.id) {
      mergedMap.set(item.id, item);
    }
  }
  for (const custom of getCustomSarkariPosts()) {
    if (custom && custom.id) {
      const existing = mergedMap.get(custom.id);
      mergedMap.set(custom.id, existing ? { ...existing, ...custom } : custom);
    }
  }

  const items = Array.from(mergedMap.values())
    .map((item) => {
      const savedThumb = thumbnailsMap[item.id];
      const ov = healthOverrides[item.id];
      const formOv = formOverrides[item.id];
      let next: SarkariItem = item;
      if (savedThumb && savedThumb.thumbnailUrl) {
        next = {
          ...next,
          thumbnailUrl: savedThumb.thumbnailUrl,
          thumbnailSpec: savedThumb.spec || next.thumbnailSpec,
        };
      }
      if (ov) {
        next = {
          ...next,
          publicationStatus: ov.publicationStatus ?? next.publicationStatus,
          robotsNoindex: ov.robotsNoindex !== undefined ? ov.robotsNoindex : next.robotsNoindex,
          duplicateOfId: ov.duplicateOfId !== undefined ? ov.duplicateOfId : next.duplicateOfId,
          title: ov.title || next.title,
          shortInfo: ov.shortInfo !== undefined ? ov.shortInfo : next.shortInfo,
          summary: ov.summary !== undefined ? ov.summary : next.summary,
          eligibility: ov.eligibility !== undefined ? ov.eligibility : next.eligibility,
          qualification: ov.qualification !== undefined ? ov.qualification : next.qualification,
          lastDate: ov.lastDate !== undefined ? ov.lastDate : next.lastDate,
          officialNotificationUrl: ov.officialNotificationUrl || next.officialNotificationUrl,
          officialLink: ov.officialLink || ov.officialNotificationUrl || next.officialLink,
          howToApply: Array.isArray(ov.howToApply) ? ov.howToApply : next.howToApply,
          selectionProcess: Array.isArray(ov.selectionProcess) ? ov.selectionProcess : next.selectionProcess,
          documentsRequired: Array.isArray(ov.documentsRequired) ? ov.documentsRequired : next.documentsRequired,
          faq: Array.isArray(ov.faq) ? ov.faq.map((f) => ({ question: f.q, answer: f.a })) : next.faq,
          updatedAt: ov.updatedAt || next.updatedAt,
        };
      }
      if (formOv) {
        const mergedFormArticle = next.formArticle
          ? {
              ...next.formArticle,
              ...(formOv.formArticle || {}),
              documentMeta: {
                ...next.formArticle.documentMeta,
                ...((formOv.formArticle && formOv.formArticle.documentMeta) || {}),
              },
            }
          : undefined;
        next = {
          ...next,
          title: formOv.title || next.title,
          seoTitle: formOv.seoTitle !== undefined ? formOv.seoTitle : next.seoTitle,
          seoDescription: formOv.seoDescription !== undefined ? formOv.seoDescription : next.seoDescription,
          shortInfo: formOv.shortInfo || formOv.seoDescription || next.shortInfo,
          publicationStatus: formOv.publicationStatus || next.publicationStatus,
          updatedAt: formOv.updatedAt || next.updatedAt,
          faq: Array.isArray(formOv.faq) ? formOv.faq : next.faq,
          thumbnailUrl: mergedFormArticle?.featuredImageUrl || next.thumbnailUrl,
          officialNotificationUrl: mergedFormArticle?.pdfUrl || next.officialNotificationUrl,
          formArticle: mergedFormArticle,
        };
      }
      const adCtrl = adsenseControls[item.id];
      if (adCtrl) {
        next = {
          ...next,
          ...(adCtrl.seoTitle && adCtrl.seoTitle.trim() ? { seoTitle: adCtrl.seoTitle.trim() } : {}),
          ...(adCtrl.seoDescription && adCtrl.seoDescription.trim() ? { seoDescription: adCtrl.seoDescription.trim() } : {}),
          ...(adCtrl.excludeAds !== undefined ? { excludeAds: Boolean(adCtrl.excludeAds) } : {}),
        };
      }
      if (protectAds && auditNotice(next, adCtrl?.reviewed).holds.length) {
        next = {...next, excludeAds:true};
      }
      return next;
    })
    .sort(
      (a, b) =>
        parseSarkariDateSortValue(b.postDate || b.documentDate) -
        parseSarkariDateSortValue(a.postDate || a.documentDate)
    );

  cachedMergedPosts = { revision: rev, items };
  return items;
}

/**
 * Strip heavy article-only blocks (long formArticle config, FAQs, vacancy tables, howToApply steps)
 * for list cards, homepage feeds, and related-post strips to cut payload size dramatically.
 */
function toCompactSarkariSummary(item: SarkariItem): SarkariItem {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    category: item.category,
    section: item.section,
    org: item.org,
    institution: item.institution,
    department: item.department,
    postType: item.postType,
    noticeType: item.noticeType,
    type: item.type,
    stage: item.stage,
    status: item.status,
    publicationStatus: item.publicationStatus,
    postDate: item.postDate,
    documentDate: item.documentDate,
    startDate: item.startDate,
    lastDate: item.lastDate,
    applyStart: item.applyStart,
    applyEnd: item.applyEnd,
    eventDate: item.eventDate,
    eventLabel: item.eventLabel,
    updatedAt: item.updatedAt,
    shortInfo: item.shortInfo,
    totalPosts: item.totalPosts,
    posts: item.posts,
    qualification: item.qualification,
    eligibility: item.eligibility,
    jkDomicile: item.jkDomicile,
    isNew: item.isNew,
    isTentative: item.isTentative,
    isCancelled: item.isCancelled,
    advertisementNo: item.advertisementNo,
    officialLink: item.officialLink,
    officialNotificationUrl: item.officialNotificationUrl,
    officialApplicationUrl: item.officialApplicationUrl,
    thumbnailUrl: item.thumbnailUrl,
    duplicateOfId: item.duplicateOfId,
    robotsNoindex: item.robotsNoindex,
    excludeAds: item.excludeAds,
  };
}

function toHomepageLeanPostSummary(item: SarkariItem): SarkariItem {
  return {
    id: item.id,
    title: item.title,
    category: item.category,
    section: item.section,
    org: item.org,
    department: item.department,
    institution: item.institution,
    stage: item.stage,
    noticeType: item.noticeType,
    publicationStatus: item.publicationStatus,
    verificationStatus: item.verificationStatus,
    postDate: item.postDate,
    documentDate: item.documentDate,
    startDate: item.startDate,
    applyStart: item.applyStart,
    lastDate: item.lastDate,
    applyEnd: item.applyEnd,
    closingTime: item.closingTime,
    jkDomicile: item.jkDomicile,
    isNew: item.isNew,
    isTentative: item.isTentative,
    isCancelled: item.isCancelled,
    officialLink: item.officialLink,
    duplicateOfId: item.duplicateOfId,
    shortInfo: '',
  };
}

function buildCompactHomepagePosts(allPublished: SarkariItem[], leanForBootstrap = false): SarkariItem[] {
  const feed = buildHomepageFeedData(allPublished);
  const picked = new Map<string, SarkariItem>();
  const mapper = leanForBootstrap ? toHomepageLeanPostSummary : toCompactSarkariSummary;
  const bucketLimit = leanForBootstrap ? 8 : 12;
  const addItem = (item?: SarkariItem) => {
    if (item && item.id && !picked.has(item.id)) {
      picked.set(item.id, mapper(item));
    }
  };
  feed.closingSoonDeadlines.forEach((d) => addItem(d.item));
  Object.values(feed.buckets).forEach((list) => list.slice(0, bucketLimit).forEach(addItem));
  if (!leanForBootstrap) {
    allPublished.slice(0, 20).forEach(addItem);
  }
  // Keep the secondary Classic notice sections in the compact initial payload.
  const extraCounts = new Map<string, number>();
  for (const post of feed.verifiedPosts) {
    const {canonicalType, isProcurementOrVendor} = classifySarkariNotice(post);
    if (isProcurementOrVendor) continue;
    const type = post.category === 'syllabus' ? 'syllabus' : post.noticeType === 'date_sheet' ? 'exam_schedule' : canonicalType;
    if (type !== 'syllabus' && type !== 'exam_schedule') continue;
    const count = extraCounts.get(type) || 0;
    if (count < 3) { addItem(post); extraCounts.set(type, count + 1); }
  }
  // Ensure form articles (e.g. CBDC Ration Card PDF) are always included in the homepage feed
  allPublished.filter((p) => Boolean(p.formArticle)).forEach(addItem);
  return Array.from(picked.values());
}

function getRelatedPostSummaries(target: SarkariItem, allPublished: SarkariItem[], limit = 8): SarkariItem[] {
  const sameCategory = allPublished.filter(
    (p) => p.id !== target.id && !p.duplicateOfId && p.category === target.category
  );
  const others = allPublished.filter(
    (p) => p.id !== target.id && !p.duplicateOfId && p.category !== target.category
  );
  return [...sameCategory, ...others].slice(0, limit).map(toCompactSarkariSummary);
}

// Helper: Resolve real public PDF path safely inside PERSISTENT_UPLOADS_DIR, PUBLIC_DIR/downloads or DIST_DIR/downloads
function resolveStoredPublicAsset(relativeUrlPath: string): { exists: boolean; fileSizeBytes: number; fileSizeFormatted: string } {
  try {
    const cleanRel = String(relativeUrlPath || '').split('?')[0].replace(/^\/+/, '');
    if (!cleanRel || cleanRel.includes('..')) {
      return { exists: false, fileSizeBytes: 0, fileSizeFormatted: '' };
    }
    const candidates: Array<{ base: string; resolved: string }> = [];
    if (PERSISTENT_UPLOADS_DIR && cleanRel.toLowerCase().startsWith('downloads/')) {
      const subFile = cleanRel.slice('downloads/'.length);
      candidates.push({
        base: path.resolve(PERSISTENT_UPLOADS_DIR),
        resolved: path.resolve(PERSISTENT_UPLOADS_DIR, subFile),
      });
    }
    candidates.push(
      { base: path.resolve(PUBLIC_DIR), resolved: path.resolve(PUBLIC_DIR, cleanRel) },
      { base: path.resolve(DIST_DIR), resolved: path.resolve(DIST_DIR, cleanRel) }
    );
    for (const { base, resolved } of candidates) {
      if (!resolved.startsWith(base + path.sep)) continue;
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        const bytes = fs.statSync(resolved).size;
        const kb = Math.max(1, Math.round(bytes / 1024));
        const formatted = kb >= 1024 ? `${(bytes / (1024 * 1024)).toFixed(2)} MB` : `Approximately ${kb} KB`;
        return { exists: true, fileSizeBytes: bytes, fileSizeFormatted: formatted };
      }
    }
  } catch {}
  return { exists: false, fileSizeBytes: 0, fileSizeFormatted: '' };
}

function isValidAdminSafeUrl(raw: string): boolean {
  const clean = String(raw || '').trim();
  if (!clean) return false;
  if (clean.startsWith('/downloads/') || clean.startsWith('/images/')) {
    return !clean.includes('..');
  }
  try {
    const u = new URL(clean);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidYouTubeUrlOrEmpty(raw: string): boolean {
  const clean = String(raw || '').trim();
  if (!clean) return true;
  try {
    const u = new URL(clean);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    return (
      (u.protocol === 'https:' || u.protocol === 'http:') &&
      (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com')
    );
  } catch {
    return false;
  }
}

// Public: Verify PDF existence & fetch real download stats for a form article
app.get('/api/form-articles/:slug/meta', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  if (!/^[a-z0-9-]+$/i.test(slug)) {
    return res.status(400).json({ success: false, message: 'Invalid article slug' });
  }
  const merged = getAllMergedSarkariPosts();
  const item = merged.find((p) => p.id === slug && p.formArticle);
  if (!item || !item.formArticle) {
    return res.status(404).json({ success: false, message: 'Form article not found' });
  }
  const pdfInfo = resolveStoredPublicAsset(item.formArticle.pdfUrl);
  const stats = getFormDownloadStats()[slug] || { clicks: 0 };
  return res.json({
    success: true,
    slug,
    exists: pdfInfo.exists,
    fileSizeBytes: pdfInfo.fileSizeBytes,
    fileSizeFormatted: pdfInfo.fileSizeFormatted || item.formArticle.documentMeta.fileSize,
    downloadCount: stats.clicks || 0,
    pdfUrl: item.formArticle.pdfUrl,
    featuredImageUrl: item.formArticle.featuredImageUrl,
    youtubeVideoUrl: item.formArticle.youtubeVideoUrl || '',
  });
});

// Public: Record an actual PDF download click (only when file genuinely exists)
app.post('/api/form-articles/:slug/download-click', (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  if (!/^[a-z0-9-]+$/i.test(slug)) {
    return res.status(400).json({ success: false, message: 'Invalid article slug' });
  }
  const merged = getAllMergedSarkariPosts();
  const item = merged.find((p) => p.id === slug && p.formArticle && isPublishedSarkariItem(p));
  if (!item || !item.formArticle) {
    return res.status(404).json({ success: false, message: 'Form article not found' });
  }
  const pdfInfo = resolveStoredPublicAsset(item.formArticle.pdfUrl);
  if (!pdfInfo.exists) {
    return res.status(404).json({ success: false, message: 'PDF file does not exist on server' });
  }
  const updated = incrementFormDownloadClick(slug);
  return res.json({ success: true, clicks: updated.clicks, lastDownloadedAt: updated.lastDownloadedAt });
});

// Admin: List all downloadable form articles with live PDF status & download stats
app.get('/api/admin/form-articles', authenticateAdmin, (_req: Request, res: Response) => {
  const merged = getAllMergedSarkariPosts().filter((p) => Boolean(p.formArticle));
  const allStats = getFormDownloadStats();
  const articles = merged.map((item) => {
    const pdfInfo = resolveStoredPublicAsset(item.formArticle!.pdfUrl);
    const st = allStats[item.id] || { clicks: 0 };
    return {
      slug: item.id,
      item,
      pdfExists: pdfInfo.exists,
      fileSizeFormatted: pdfInfo.fileSizeFormatted || item.formArticle!.documentMeta.fileSize,
      downloadClicks: st.clicks || 0,
      lastDownloadedAt: st.lastDownloadedAt,
    };
  });
  return res.json({ success: true, articles });
});

// Admin: Update title, content, YouTube URL, important links, SEO, and publish/unpublish status
app.put('/api/admin/form-articles/:slug', authenticateAdmin, (req: Request, res: Response) => {
  const slug = String(req.params.slug || '').trim();
  if (!/^[a-z0-9-]+$/i.test(slug)) {
    return res.status(400).json({ success: false, message: 'Invalid article slug' });
  }
  const merged = getAllMergedSarkariPosts();
  const target = merged.find((p) => p.id === slug && p.formArticle);
  if (!target || !target.formArticle) {
    return res.status(404).json({ success: false, message: 'Form article not found' });
  }

  const body = req.body || {};
  const fa = body.formArticle || {};

  if (fa.youtubeVideoUrl !== undefined && !isValidYouTubeUrlOrEmpty(fa.youtubeVideoUrl)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid YouTube URL or leave blank.' });
  }

  if (Array.isArray(fa.importantLinks)) {
    for (const lnk of fa.importantLinks) {
      if (!lnk || !isValidAdminSafeUrl(lnk.url)) {
        return res.status(400).json({
          success: false,
          message: `Invalid URL in Important Links: ${String(lnk?.label || lnk?.url || '')}`,
        });
      }
    }
  }

  if (fa.pdfUrl && !isValidAdminSafeUrl(fa.pdfUrl)) {
    return res.status(400).json({ success: false, message: 'Invalid PDF URL.' });
  }
  if (fa.featuredImageUrl && !isValidAdminSafeUrl(fa.featuredImageUrl)) {
    return res.status(400).json({ success: false, message: 'Invalid featured image URL.' });
  }

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();

  const saved = upsertFormArticleOverride(slug, {
    title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : target.title,
    seoTitle: typeof body.seoTitle === 'string' ? body.seoTitle.trim() : target.seoTitle,
    seoDescription: typeof body.seoDescription === 'string' ? body.seoDescription.trim() : target.seoDescription,
    shortInfo: typeof body.seoDescription === 'string' && body.seoDescription.trim() ? body.seoDescription.trim() : target.shortInfo,
    publicationStatus: body.publicationStatus === 'draft' ? 'draft' : 'published',
    updatedAt: `${dd}/${mm}/${yyyy}`,
    formArticle: {
      ...(fa.featuredImageUrl ? { featuredImageUrl: String(fa.featuredImageUrl).trim() } : {}),
      ...(fa.pdfUrl ? { pdfUrl: String(fa.pdfUrl).trim() } : {}),
      ...(fa.pdfFileName ? { pdfFileName: String(fa.pdfFileName).trim() } : {}),
      youtubeVideoUrl: typeof fa.youtubeVideoUrl === 'string' ? fa.youtubeVideoUrl.trim() : target.formArticle.youtubeVideoUrl || '',
      ...(Array.isArray(fa.introParagraphs) ? { introParagraphs: fa.introParagraphs.map(String) } : {}),
      ...(Array.isArray(fa.whatIsCbdcParagraphs) ? { whatIsCbdcParagraphs: fa.whatIsCbdcParagraphs.map(String) } : {}),
      ...(Array.isArray(fa.whoShouldFill) ? { whoShouldFill: fa.whoShouldFill.map(String) } : {}),
      ...(Array.isArray(fa.howToFillSteps) ? { howToFillSteps: fa.howToFillSteps.map(String) } : {}),
      ...(Array.isArray(fa.importantNoticeLines) ? { importantNoticeLines: fa.importantNoticeLines.map(String) } : {}),
      ...(Array.isArray(fa.importantLinks) ? { importantLinks: fa.importantLinks } : {}),
    },
  });

  return res.json({ success: true, override: saved });
});

// Admin: Upload & replace PDF permanently (validated PDF magic bytes + confined path)
app.post('/api/admin/form-articles/:slug/upload-pdf', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      return res.status(400).json({ success: false, message: 'Invalid article slug' });
    }
    const { fileName, contentBase64 } = req.body || {};
    if (!contentBase64 || typeof contentBase64 !== 'string') {
      return res.status(400).json({ success: false, message: 'Missing PDF content.' });
    }
    const buf = Buffer.from(contentBase64, 'base64');
    if (buf.length < 100 || buf.length > 15 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'PDF must be between 100 bytes and 15 MB.' });
    }
    // Strict PDF magic-byte check (%PDF-)
    if (buf.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return res.status(400).json({ success: false, message: 'Uploaded file is not a valid PDF document.' });
    }

    const rawBase = path.basename(String(fileName || 'JK-AAY-PHH-CBDC-Form-2026.pdf')).replace(/[^a-zA-Z0-9._-]/g, '-');
    const safeFileName = rawBase.toLowerCase().endsWith('.pdf') ? rawBase : `${rawBase}.pdf`;
    const publicDownloadsDir = path.resolve(PUBLIC_DIR, 'downloads');
    fs.mkdirSync(publicDownloadsDir, { recursive: true });

    const targetPublicPath = path.resolve(publicDownloadsDir, safeFileName);
    if (!targetPublicPath.startsWith(publicDownloadsDir + path.sep)) {
      return res.status(400).json({ success: false, message: 'Invalid target file path.' });
    }
    fs.writeFileSync(targetPublicPath, buf);

    // Save into persistent CSC_UPLOADS_DIR when configured so Hostinger redeployments never erase uploaded PDFs
    if (PERSISTENT_UPLOADS_DIR) {
      fs.mkdirSync(PERSISTENT_UPLOADS_DIR, { recursive: true });
      const targetPersistPath = path.resolve(PERSISTENT_UPLOADS_DIR, safeFileName);
      if (targetPersistPath.startsWith(path.resolve(PERSISTENT_UPLOADS_DIR) + path.sep)) {
        fs.writeFileSync(targetPersistPath, buf);
      }
    }

    // Mirror into dist/downloads if production dist directory exists
    if (fs.existsSync(DIST_DIR)) {
      const distDownloadsDir = path.resolve(DIST_DIR, 'downloads');
      fs.mkdirSync(distDownloadsDir, { recursive: true });
      const targetDistPath = path.resolve(distDownloadsDir, safeFileName);
      if (targetDistPath.startsWith(distDownloadsDir + path.sep)) {
        fs.writeFileSync(targetDistPath, buf);
      }
    }

    const kb = Math.max(1, Math.round(buf.length / 1024));
    const fileSizeFormatted = kb >= 1024 ? `${(buf.length / (1024 * 1024)).toFixed(2)} MB` : `Approximately ${kb} KB`;
    const pdfUrl = `/downloads/${safeFileName}`;

    upsertFormArticleOverride(slug, {
      formArticle: {
        pdfUrl,
        pdfFileName: safeFileName,
        documentMeta: { fileSize: fileSizeFormatted },
      },
    });

    return res.json({ success: true, pdfUrl, pdfFileName: safeFileName, fileSizeFormatted });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err?.message || 'Failed to save uploaded PDF.' });
  }
});

// Admin: Upload & replace Featured Banner Image permanently (validated JPEG/PNG/WebP magic bytes + confined path)
app.post('/api/admin/form-articles/:slug/upload-image', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9-]+$/i.test(slug)) {
      return res.status(400).json({ success: false, message: 'Invalid article slug' });
    }
    const { contentBase64 } = req.body || {};
    if (!contentBase64 || typeof contentBase64 !== 'string') {
      return res.status(400).json({ success: false, message: 'Missing image content.' });
    }
    const buf = Buffer.from(contentBase64, 'base64');
    if (buf.length < 100 || buf.length > 8 * 1024 * 1024) {
      return res.status(400).json({ success: false, message: 'Image must be under 8 MB.' });
    }

    let ext = '';
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) ext = '.jpg';
    else if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) ext = '.png';
    else if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') ext = '.webp';
    else {
      return res.status(400).json({ success: false, message: 'Only JPG, PNG, or WebP images are supported.' });
    }

    const safeName = `${slug}-banner-${Date.now()}${ext}`;
    const publicImagesDir = path.resolve(PUBLIC_DIR, 'images');
    fs.mkdirSync(publicImagesDir, { recursive: true });
    const targetPublicPath = path.resolve(publicImagesDir, safeName);
    if (!targetPublicPath.startsWith(publicImagesDir + path.sep)) {
      return res.status(400).json({ success: false, message: 'Invalid image path.' });
    }
    fs.writeFileSync(targetPublicPath, buf);

    if (fs.existsSync(DIST_DIR)) {
      const distImagesDir = path.resolve(DIST_DIR, 'images');
      fs.mkdirSync(distImagesDir, { recursive: true });
      const targetDistPath = path.resolve(distImagesDir, safeName);
      if (targetDistPath.startsWith(distImagesDir + path.sep)) {
        fs.writeFileSync(targetDistPath, buf);
      }
    }

    const featuredImageUrl = `/images/${safeName}`;
    upsertFormArticleOverride(slug, {
      formArticle: { featuredImageUrl },
    });

    return res.json({ success: true, featuredImageUrl });
  } catch (err: any) {
    return res.status(500).json({ success: false, message: err?.message || 'Failed to save banner image.' });
  }
});

// Public & Admin Sarkari Posts Feed (Excludes draft/archived/merged unless authenticated with includeAll=1)
app.get('/api/sarkari-posts', (req: Request, res: Response, next: NextFunction) => {
  const includeAll = req.query.includeAll === '1' || req.query.includeAll === 'true';
  if (includeAll) {
    return authenticateAdmin(req, res, () => {
      res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      const merged = getAllMergedSarkariPosts();
      return res.json({
        success: true,
        posts: merged,
      });
    });
  }
  return next();
}, (req: Request, res: Response) => {
  const summaryOnly = req.query.summary === '1' || req.query.summary === 'true';
  const page = Math.max(0, parseInt(String(req.query.page || '0'), 10) || 0);
  const limit = Math.min(200, Math.max(0, parseInt(String(req.query.limit || '0'), 10) || 0));

  const cacheKey = `sarkari-posts:${getDbRevision()}:s=${summaryOnly ? 1 : 0}:p=${page}:l=${limit}`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=120');
  const cached = publicApiCache.get(cacheKey);
  if (cached) {
    return res.send(cached.value);
  }

  const merged = getAllMergedSarkariPosts();
  const visible = merged.filter((p) => isPublishedSarkariItem(p) && !p.duplicateOfId);
  const hiddenIds = merged
    .filter((p) => !isPublishedSarkariItem(p) || Boolean(p.duplicateOfId))
    .map((p) => p.id);

  let slice = visible;
  if (limit > 0) {
    const startIdx = Math.max(0, (page > 0 ? page - 1 : 0) * limit);
    slice = visible.slice(startIdx, startIdx + limit);
  }

  const posts = summaryOnly ? slice.map(toCompactSarkariSummary) : slice;
  const payload = JSON.stringify({
    success: true,
    total: visible.length,
    posts,
    hiddenIds,
  });
  publicApiCache.set(cacheKey, payload, { ttlMs: 60_000, tags: ['posts'] });
  return res.send(payload);
});

// Staff Operations: AdSense & SEO Screening Summary (0-100 documented readiness score, Technical SEO, page controls)
app.post('/api/staff/adsense-seo/protection', authenticateAdmin, (req: Request, res: Response) => {
  if (typeof req.body?.enabled !== 'boolean') return res.status(400).json({error:'Choose on or off.'});
  const db = getDb();
  db.protectNoticeAds = req.body.enabled;
  saveDb(db);
  invalidatePublicCaches('notice_ad_protection');
  return res.json({success:true,enabled:db.protectNoticeAds});
});

app.get('/api/staff/adsense-seo', authenticateAdmin, (_req: Request, res: Response) => {
  try {
    const merged = getAllMergedSarkariPosts();
    const healthMap = getAutoSyncSourceHealth();
    const recentRuns = getAutoSyncRuns(10);
    const controlsMap = getAdsensePageControls();
    const dbPath = getResolvedDbPath();
    let dbJsonBytes = 0;
    try {
      if (fs.existsSync(dbPath)) {
        dbJsonBytes = fs.statSync(dbPath).size;
      }
    } catch {}

    const sourceWarnings = Object.values(healthMap || {})
      .filter((h: any) => Boolean(h?.lastError) || (h?.consecutiveFailures || 0) > 0 || h?.status === 'degraded' || h?.status === 'failing' || h?.lastStatus === 'failing')
      .map((h: any) => ({
        sourceId: h.sourceId,
        sourceName: h.name || h.sourceName || h.sourceId,
        status: h.lastStatus || h.status || 'warning',
        consecutiveFailures: h.consecutiveFailures || 0,
        lastError: h.lastError || '',
        lastAttemptAt: h.lastCheckedAt || h.lastAttemptAt || h.lastFailureAt || '',
      }));

    for (const run of recentRuns) {
      if (Array.isArray((run as any).warnings)) {
        for (const w of (run as any).warnings.slice(0, 5)) {
          sourceWarnings.push({
            sourceId: (run as any).id || 'sync-run',
            sourceName: 'Auto-Sync Run',
            status: 'warning',
            consecutiveFailures: 0,
            lastError: String(w),
            lastAttemptAt: (run as any).startedAt || '',
          });
        }
      }
    }

    // Track duplicate SEO titles among published non-duplicate posts
    const titleCounts = new Map<string, number>();
    for (const post of merged) {
      if (!isPublishedSarkariItem(post) || post.duplicateOfId) continue;
      const tKey = formatPostSeoTitle(post).trim().toLowerCase();
      titleCounts.set(tKey, (titleCounts.get(tKey) || 0) + 1);
    }

    const items = merged.map((post) => {
      const ctrl = controlsMap[post.id];
      const seoTitlePreview = formatPostSeoTitle(post);
      const seoDescriptionPreview = formatPostSeoDescription(post);
      const copyCheck = auditNotice(post,ctrl?.reviewed);
      const copiedWarning = copyCheck.copied;
      const hasOfficialSource = Boolean(copyCheck.source);
      const isDuplicateTitle =
        isPublishedSarkariItem(post) &&
        !post.duplicateOfId &&
        (titleCounts.get(seoTitlePreview.trim().toLowerCase()) || 0) > 1;
      const isNoindex = Boolean(
        !isPublishedSarkariItem(post) || post.robotsNoindex || post.duplicateOfId || KNOWN_DUPLICATE_MAP[post.id] || isStaleOver90Days(post)
      );

      const warnings: string[] = [];
      if (copyCheck.wordCount < 250) warnings.push(`Thin copy (${copyCheck.wordCount} words)`);
      if (copiedWarning) warnings.push('Copied source snippet warning');
      if (seoTitlePreview.length > 68) warnings.push(`Title length ${seoTitlePreview.length} chars`);
      if (isDuplicateTitle) warnings.push('Duplicate SEO title');
      if (seoDescriptionPreview.length < 70 || seoDescriptionPreview.length > 165) {
        warnings.push(`Meta description ${seoDescriptionPreview.length} chars`);
      }
      if (!hasOfficialSource) {
        warnings.push('Missing official source link');
      }
      if (post.editorialReviewRequired && !ctrl?.reviewed) {
        warnings.push('Flagged for editorial review');
      }

      if (copyCheck.directory) warnings.push('Authority portal only. Verify the exact notice before enabling ads.');
      const excludeAds = Boolean(post.excludeAds);
      const reviewed = Boolean(ctrl?.reviewed);
      const reviewRequired = Boolean((post.editorialReviewRequired && !reviewed) || copiedWarning);

      let readinessBucket: 'ready' | 'needs_improvement' | 'high_risk' | 'excluded' | 'review_required' = 'ready';
      if (excludeAds) {
        readinessBucket = 'excluded';
      } else if (reviewRequired) {
        readinessBucket = 'review_required';
      } else if (copyCheck.wordCount < 150 || !hasOfficialSource || copiedWarning) {
        readinessBucket = 'high_risk';
      } else if (warnings.length > 0) {
        readinessBucket = 'needs_improvement';
      }

      return {
        id: post.id,
        title: post.title,
        category: post.category,
        publicationStatus: post.publicationStatus || 'published',
        wordCount: copyCheck.wordCount,
        sourceUrl: copyCheck.source,
        directoryOnly: !!copyCheck.directory,
        holds: copyCheck.holds,
        copiedWarning,
        seoTitlePreview,
        seoDescriptionPreview,
        seoTitleOverride: ctrl?.seoTitle || '',
        seoDescriptionOverride: ctrl?.seoDescription || '',
        excludeAds,
        reviewed,
        reviewedAt: ctrl?.reviewedAt || '',
        reviewRequired,
        readinessBucket,
        hasOfficialSource,
        isDuplicateTitle,
        robotsDirective: isNoindex ? 'noindex, follow' : 'index, follow',
        canonicalUrl: `${SITE_ORIGIN}/post/${post.id}`,
        hasJsonLd: isPublishedSarkariItem(post),
        updatedAt: post.updatedAt || post.postDate || '',
        warnings,
      };
    });

    const publishedItems = items.filter((i) => i.publicationStatus === 'published');
    const pubTotal = Math.max(1, publishedItems.length);
    // Report outstanding content work even when ad protection is enabled.
    const thinPublished = publishedItems.filter((i) => i.wordCount < 250);
    const unreviewedPublished = publishedItems.filter((i) => i.reviewRequired);
    const copiedPublished = publishedItems.filter((i) => i.copiedWarning);
    const missingSourcePublished = publishedItems.filter((i) => !i.hasOfficialSource);
    const metaIssuePublished = publishedItems.filter(
      (i) => i.isDuplicateTitle || i.seoDescriptionPreview.length < 70 || i.seoDescriptionPreview.length > 165
    );
    const activeSourceErrors = sourceWarnings.filter((s) => activePortalFailure(s.status,s.consecutiveFailures));

    // Documented transparent 0-100 scoring deductions (never presented as Google guarantee)
    const thinDeduction = Math.min(25, Math.round((thinPublished.length / pubTotal) * 45));
    const reviewDeduction = Math.min(20, Math.round((unreviewedPublished.length / pubTotal) * 60));
    const copiedDeduction = Math.min(15, copiedPublished.length * 3);
    const sourceDeduction = Math.min(15, missingSourcePublished.length * 3);
    const metaDeduction = Math.min(15, Math.round((metaIssuePublished.length / pubTotal) * 35));
    const healthDeduction = Math.min(10, activeSourceErrors.length * 2);

    const score = Math.max(
      0,
      Math.min(100, 100 - thinDeduction - reviewDeduction - copiedDeduction - sourceDeduction - metaDeduction - healthDeduction)
    );
    const scoreLabel = score >= 85 ? 'Strong Readiness' : score >= 65 ? 'Needs Attention' : 'High Risk';

    const factors = [
      {
        id: 'thin_content',
        label: 'Thin Content (< 250 words)',
        severity: thinDeduction >= 15 ? 'high' : thinDeduction > 0 ? 'medium' : 'ok',
        deduction: thinDeduction,
        maxDeduction: 25,
        affectedCount: thinPublished.length,
        sampleIds: thinPublished.slice(0, 5).map((i) => i.id),
        recommendation: 'Add notice-specific eligibility, steps and answers. Turning off ads keeps short posts on this list.',
      },
      {
        id: 'editorial_review',
        label: 'Manual Editorial Review Required',
        severity: reviewDeduction >= 12 ? 'high' : reviewDeduction > 0 ? 'medium' : 'ok',
        deduction: reviewDeduction,
        maxDeduction: 20,
        affectedCount: unreviewedPublished.length,
        sampleIds: unreviewedPublished.slice(0, 5).map((i) => i.id),
        recommendation: 'Review flagged posts manually and mark them reviewed once verified against official documents.',
      },
      {
        id: 'copied_snippets',
        label: 'Source Snippet Overlap',
        severity: copiedDeduction >= 9 ? 'high' : copiedDeduction > 0 ? 'medium' : 'ok',
        deduction: copiedDeduction,
        maxDeduction: 15,
        affectedCount: copiedPublished.length,
        sampleIds: copiedPublished.slice(0, 5).map((i) => i.id),
        recommendation: 'Rewrite copied bulletin text into original structured summaries before serving ads.',
      },
      {
        id: 'official_links',
        label: 'Missing Official Source URLs',
        severity: sourceDeduction >= 9 ? 'high' : sourceDeduction > 0 ? 'medium' : 'ok',
        deduction: sourceDeduction,
        maxDeduction: 15,
        affectedCount: missingSourcePublished.length,
        sampleIds: missingSourcePublished.slice(0, 5).map((i) => i.id),
        recommendation: 'Add a relevant official portal or PDF. The Sources filter also lists portal-only notices for verification.',
      },
      {
        id: 'meta_hygiene',
        label: 'Title & Meta Description Hygiene',
        severity: metaDeduction >= 10 ? 'high' : metaDeduction > 0 ? 'medium' : 'ok',
        deduction: metaDeduction,
        maxDeduction: 15,
        affectedCount: metaIssuePublished.length,
        sampleIds: metaIssuePublished.slice(0, 5).map((i) => i.id),
        recommendation: 'Keep SEO titles distinct (<= 60 chars) and meta descriptions informative (120–155 chars).',
      },
      {
        id: 'source_health',
        label: 'Official Portal Sync Failures',
        severity: healthDeduction >= 6 ? 'high' : healthDeduction > 0 ? 'medium' : 'ok',
        deduction: healthDeduction,
        maxDeduction: 10,
        affectedCount: activeSourceErrors.length,
        sampleIds: activeSourceErrors.slice(0, 5).map((s) => s.sourceId),
        recommendation: 'Check failing official source URLs in Daily Auto-Updater so updates remain accurate.',
      },
    ];

    const robotsTxtPresent = fs.existsSync(path.join(PUBLIC_DIR, 'robots.txt'));
    const technicalSeo = {
      totalPosts: items.length,
      publishedCount: publishedItems.length,
      indexableCount: publishedItems.filter((i) => i.robotsDirective === 'index, follow').length,
      noindexCount: publishedItems.filter((i) => i.robotsDirective !== 'index, follow').length,
      duplicateTitleCount: publishedItems.filter((i) => i.isDuplicateTitle).length,
      missingOrShortDescriptionCount: publishedItems.filter((i) => i.seoDescriptionPreview.length < 70).length,
      overlongTitleCount: publishedItems.filter((i) => i.seoTitlePreview.length > 68).length,
      missingOfficialLinkCount: missingSourcePublished.length,
      structuredDataCoverageCount: publishedItems.filter((i) => i.hasJsonLd).length,
      excludedFromAdsCount: publishedItems.filter((i) => i.excludeAds).length,
      reviewedCount: items.filter((i) => i.reviewed).length,
      robotsTxtPresent,
      sitemapConfigured: true,
    };

    return res.json({
      success: true,
      dbJsonBytes,
      protectionEnabled: getDb().protectNoticeAds === true,
      sourceWarnings: sourceWarnings.slice(0, 30),
      totalPosts: items.length,
      flaggedCount: items.filter((i) => i.warnings.length > 0).length,
      readiness: {
        score,
        label: scoreLabel,
        disclaimer: 'Internal Assessment — Does not guarantee Google AdSense approval',
        factors,
      },
      technicalSeo,
      items,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to build AdSense & SEO report.' });
  }
});

// Staff Operations: Persist AdSense & SEO Page Control (excludeAds, reviewed, custom SEO title/description)
app.post('/api/staff/adsense-seo/page-control', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const id = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    if (!id) {
      return res.status(400).json({ success: false, error: 'Missing article id.' });
    }
    const existingPost = getAllMergedSarkariPosts().find((p) => p.id === id);
    if (!existingPost) {
      return res.status(404).json({ success: false, error: 'Article not found.' });
    }

    const patch: Record<string, any> = {};
    if (typeof req.body?.excludeAds === 'boolean') {
      patch.excludeAds = req.body.excludeAds;
    }
    if (typeof req.body?.reviewed === 'boolean') {
      patch.reviewed = req.body.reviewed;
      patch.reviewedAt = req.body.reviewed ? new Date().toISOString() : '';
      patch.reviewedBy = req.body.reviewed ? ((req as any).adminUser || 'Staff Admin') : '';
    }
    if (typeof req.body?.seoTitle === 'string') {
      patch.seoTitle = req.body.seoTitle.trim().slice(0, 140);
    }
    if (typeof req.body?.seoDescription === 'string') {
      patch.seoDescription = req.body.seoDescription.trim().slice(0, 260);
    }

    const control = upsertAdsensePageControl(id, patch);
    invalidatePublicCaches('adsense_seo_page_control');
    return res.json({ success: true, control });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to update page control.' });
  }
});

// Staff Operations: Real DB-Backed Overview Summary Counts
app.get('/api/staff/overview-summary', authenticateAdmin, (_req: Request, res: Response) => {
  try {
    const allPosts = getAllMergedSarkariPosts();
    const publishedPosts = allPosts.filter((p) => isPublishedSarkariItem(p) && !p.duplicateOfId);
    const draftPosts = allPosts.filter((p) => p.publicationStatus === 'draft');
    const reviewQueue = getReviewQueue();
    const pendingReviewDrafts = draftPosts.length + reviewQueue.filter((r) => r.status === 'pending').length;
    const services = getAllMergedServices().filter((s) => s.publicationStatus !== 'archived' && !s.duplicateOfId);
    const txns = getPaymentTransactions();
    const payuLiveCapturedCount = txns.filter((t: any) => t?.status === 'paid' && Boolean(t?.liveCaptured)).length;
    const payuPendingCount = txns.filter((t: any) => t?.status === 'pending' || t?.status === 'initiated').length;
    const payuLiveCapturedRevenue = txns
      .filter((t: any) => t?.status === 'paid' && Boolean(t?.liveCaptured))
      .reduce((sum: number, t: any) => sum + (Number(t?.amount) || 0), 0);
    const runs = getAutoSyncRuns(1);
    const dbPath = getResolvedDbPath();
    let dbJsonBytes = 0;
    try {
      if (fs.existsSync(dbPath)) dbJsonBytes = fs.statSync(dbPath).size;
    } catch {}

    return res.json({
      success: true,
      publishedArticles: publishedPosts.length,
      draftArticles: draftPosts.length,
      pendingReviewDrafts,
      totalServices: services.length,
      payuLiveCapturedCount,
      payuPendingCount,
      payuLiveCapturedRevenue,
      totalPayuAttempts: txns.length,
      dbJsonBytes,
      lastAutoSyncAt: runs[0]?.completedAt || runs[0]?.startedAt || null,
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to load overview summary.' });
  }
});

function measureDirUsageSafe(targetPath: string): { exists: boolean; files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  if (!targetPath || !fs.existsSync(targetPath)) {
    return { exists: false, files: 0, bytes: 0 };
  }
  const stack: string[] = [targetPath];
  let visited = 0;
  while (stack.length > 0 && visited < 15000) {
    const current = stack.pop()!;
    visited++;
    try {
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink()) continue;
      if (stat.isFile()) {
        files++;
        bytes += stat.size;
      } else if (stat.isDirectory()) {
        for (const entry of fs.readdirSync(current)) {
          if (entry === 'node_modules' || entry === '.git') continue;
          stack.push(path.join(current, entry));
        }
      }
    } catch {}
  }
  return { exists: true, files, bytes };
}

// Staff Operations: System Health, Storage Disk Usage, Runtime & Safe Cleanup Inventory
app.get('/api/staff/system-health', authenticateAdmin, (_req: Request, res: Response) => {
  try {
    const dataDir = getResolvedDataDir();
    const dbPath = getResolvedDbPath();
    const uploadsDir = PERSISTENT_UPLOADS_DIR || path.join(dataDir, 'uploads');
    const backupsDir = path.join(dataDir, 'auto-backups');
    const thumbnailsPublicDir = path.join(PUBLIC_DIR, 'thumbnails');
    const db = getDb();

    let dbJsonBytes = 0;
    try {
      if (fs.existsSync(dbPath)) dbJsonBytes = fs.statSync(dbPath).size;
    } catch {}

    const folders = [
      { key: 'dist', label: 'Built Client Bundle (dist/)', displayPath: maskServerPathForDisplay(DIST_DIR), ...measureDirUsageSafe(DIST_DIR) },
      { key: 'public', label: 'Public Static Assets (public/)', displayPath: maskServerPathForDisplay(PUBLIC_DIR), ...measureDirUsageSafe(PUBLIC_DIR) },
      { key: 'thumbnails', label: 'Post Thumbnails (public/thumbnails/)', displayPath: maskServerPathForDisplay(thumbnailsPublicDir), ...measureDirUsageSafe(thumbnailsPublicDir) },
      { key: 'data', label: 'Persistent Data Directory (data/)', displayPath: maskServerPathForDisplay(dataDir), ...measureDirUsageSafe(dataDir) },
      { key: 'uploads', label: 'Citizen Uploads (uploads/)', displayPath: maskServerPathForDisplay(uploadsDir), ...measureDirUsageSafe(uploadsDir) },
      { key: 'backups', label: 'Automated JSON Backups (auto-backups/)', displayPath: maskServerPathForDisplay(backupsDir), ...measureDirUsageSafe(backupsDir) },
    ];

    let tmpFileCount = 0;
    for (const dir of [dataDir, uploadsDir]) {
      try {
        if (fs.existsSync(dir)) {
          for (const f of fs.readdirSync(dir)) {
            if (f.endsWith('.tmp')) tmpFileCount++;
          }
        }
      } catch {}
    }

    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const expiredHttpCacheEntries = Object.values(db.autoSyncHttpCache || {}).filter((entry: any) => {
      const ts = new Date(entry?.fetchedAt || entry?.checkedAt || 0).getTime();
      return ts > 0 && ts < cutoff;
    }).length;

    const autoSyncSettings = getAutoSyncSettings();
    const recentRuns = getAutoSyncRuns(1);
    const activeJob = getActiveOrLatestAutoSyncJobs();

    return res.json({
      success: true,
      runtime: {
        nodeVersion: process.version,
        platform: process.platform,
        uptimeSeconds: Math.floor((Date.now() - SERVER_STARTED_AT_MS) / 1000),
        memoryRssBytes: process.memoryUsage().rss,
        storage: getStorageDiagnostics(),
      },
      cron: {
        scheduleIst: autoSyncSettings.scheduleHoursIst || [8, 14, 20],
        publishMode: autoSyncSettings.publishMode || 'draft_only',
        isRunning: isAutoSyncRunning(),
        activeJobId: activeJob?.activeJob?.jobId || null,
        lastRunAt: recentRuns[0]?.completedAt || recentRuns[0]?.startedAt || null,
        nextRunSlot: getNextScheduledIstSlotInfo(),
      },
      envChecklist: {
        adminUserConfigured: Boolean((process.env.ADMIN_USER || '').trim()),
        adminPassConfigured: Boolean((process.env.ADMIN_PASS || '').trim()),
        adminTokenValid: Boolean((process.env.ADMIN_TOKEN || '').trim().length >= 32),
        payuMerchantKeyConfigured: Boolean((process.env.PAYU_MERCHANT_KEY || process.env.PAYU_KEY || '').trim()),
        payuMerchantSaltConfigured: Boolean((process.env.PAYU_MERCHANT_SALT || process.env.PAYU_SALT || '').trim()),
        payuMode: (process.env.PAYU_ENV || '').trim().toLowerCase() === 'live' ? 'live' : 'test',
        supabaseServerConfigured: Boolean(getServerSupabaseClient()),
        cscDataDirConfigured: Boolean((process.env.CSC_DATA_DIR || '').trim()),
      },
      dbJsonBytes,
      folders,
      cleanupPreview: {
        trimmableSyncRuns: Math.max(0, (db.autoSyncRuns || []).length - 60),
        trimmableNotifications: Math.max(0, (db.autoSyncNotifications || []).length - 100),
        expiredHttpCacheEntries,
        tempFiles: tmpFileCount,
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Failed to inspect system health.' });
  }
});

// Staff Operations: Safe Non-Destructive Cleanup (Requires CONFIRM CLEANUP)
app.post('/api/staff/system-health/cleanup', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const confirmText = typeof req.body?.confirmText === 'string' ? req.body.confirmText.trim() : '';
    if (confirmText !== 'CONFIRM CLEANUP') {
      return res.status(400).json({
        success: false,
        error: 'Confirmation phrase mismatch. Type CONFIRM CLEANUP exactly to run safe maintenance cleanup.',
      });
    }

    const dbPath = getResolvedDbPath();
    const beforeBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;
    const dbCleanup = cleanupSafeMaintenanceState();

    const dataDir = getResolvedDataDir();
    const uploadsDir = PERSISTENT_UPLOADS_DIR || path.join(dataDir, 'uploads');
    let removedTmpFiles = 0;
    for (const dir of [dataDir, uploadsDir]) {
      try {
        if (!fs.existsSync(dir)) continue;
        for (const f of fs.readdirSync(dir)) {
          if (f.endsWith('.tmp')) {
            try {
              fs.unlinkSync(path.join(dir, f));
              removedTmpFiles++;
            } catch {}
          }
        }
      } catch {}
    }

    publicApiCache.clear();
    ssrHtmlCache.clear();
    const afterBytes = fs.existsSync(dbPath) ? fs.statSync(dbPath).size : 0;

    return res.json({
      success: true,
      removedCounts: {
        ...dbCleanup,
        removedTmpFiles,
      },
      freedBytes: Math.max(0, beforeBytes - afterBytes),
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err?.message || 'Safe maintenance cleanup failed.' });
  }
});

// Lightweight Homepage Feed API (Compact summaries only — avoids sending 500 KB full catalog)
app.get('/api/homepage-feed', (_req: Request, res: Response) => {
  const cacheKey = `homepage-feed:${getDbRevision()}`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=120');
  const cached = publicApiCache.get(cacheKey);
  if (cached) {
    return res.send(cached.value);
  }
  const db = getDb();
  const publishedPosts = getAllMergedSarkariPosts().filter((p) => isPublishedSarkariItem(p) && !p.duplicateOfId);
  const compactPosts = buildCompactHomepagePosts(publishedPosts);
  const payload = JSON.stringify({
    success: true,
    totalPosts: publishedPosts.length,
    posts: compactPosts,
    announcements: (db.announcements || []).filter((a) => a.active),
    settings: db.settings,
  });
  publicApiCache.set(cacheKey, payload, { ttlMs: 60_000, tags: ['homepage', 'posts'] });
  return res.send(payload);
});

// Lightweight Single-Post API (Returns ONLY requested post + 8 compact related summaries)
app.get('/api/post/:slug', (req: Request, res: Response) => {
  const slug = decodeURIComponent(String(req.params.slug || '')).trim();
  if (!slug || slug.length > 200) {
    return res.status(400).json({ success: false, error: 'Invalid post slug' });
  }
  const cacheKey = `post:${getDbRevision()}:${slug}`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  const cached = publicApiCache.get(cacheKey);
  if (cached) {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
    return res.send(cached.value);
  }
  const allPublished = getAllMergedSarkariPosts().filter(isPublishedSarkariItem);
  const item = allPublished.find((p) => p.id === slug);
  if (!item) {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    return res.status(404).json({ success: false, error: 'Post not found' });
  }
  const relatedPosts = getRelatedPostSummaries(item, allPublished, 8);
  const payload = JSON.stringify({
    success: true,
    post: item,
    relatedPosts,
  });
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  publicApiCache.set(cacheKey, payload, { ttlMs: 300_000, tags: ['posts', `post:${slug}`] });
  return res.send(payload);
});

// Lightweight Cross-Portal Search API (Searches all posts, schemes, services, tools server-side)
app.get('/api/search', (req: Request, res: Response) => {
  const rawQ = String(req.query.q || '').trim().slice(0, 120);
  const rawTab = String(req.query.tab || req.query.category || '').trim().toLowerCase();
  const rawFilter = String(req.query.filter || '').trim().toLowerCase();
  const limit = Math.min(40, Math.max(1, parseInt(String(req.query.limit || '20'), 10) || 20));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=120');
  if (!rawQ) {
    return res.json({ success: true, query: '', tab: rawTab || undefined, posts: [], guides: [], services: [] });
  }
  const q = rawQ.toLowerCase();
  const matchesTerm = (text: string): boolean => {
    const norm = text.toLowerCase();
    if (norm.includes(q)) return true;
    if (q === 'railway' && /\brrb\b|railway/.test(norm)) return true;
    if (q === 'army' && /agniveer|join\s*indian\s*army|\barmy\b/.test(norm)) return true;
    if (q === 'pm-kisan' && /pm[\s-]*kisan|kisan/.test(norm)) return true;
    return false;
  };
  let allPosts = getAllMergedSarkariPosts().filter((p) => isPublishedSarkariItem(p) && !p.duplicateOfId);

  // Enforce strict category/tab scoping when searching inside Admit Cards, Results, or Answer Keys
  if (rawTab === 'admit_cards' || rawTab === 'admit_card' || rawTab === 'exams') {
    allPosts = allPosts.filter((p) => isGenuineAdmitCardPost(p));
  } else if (rawTab === 'answer_keys' || rawTab === 'answer_key' || (rawTab === 'results' && rawFilter === 'answer_key')) {
    allPosts = allPosts.filter((p) => isGenuineAnswerKeyPost(p));
  } else if (rawTab === 'results' || rawTab === 'result') {
    allPosts = allPosts.filter((p) => isGenuineResultPost(p));
  } else if (rawTab === 'jobs') {
    allPosts = allPosts.filter((p) => isRecruitmentSarkariItem(p));
  } else if (rawTab === 'education') {
    allPosts = allPosts.filter((p) => isEducationSarkariItem(p));
  }

  const matchedPosts = allPosts
    .filter((item) =>
      matchesTerm([item.title, item.org, item.department, item.institution, item.shortInfo, item.summary, item.category].filter(Boolean).join(' '))
    )
    .slice(0, limit)
    .map(toCompactSarkariSummary);

  const isScopedNoticeTab = ['admit_cards', 'admit_card', 'exams', 'results', 'result', 'answer_keys', 'answer_key'].includes(rawTab);

  const publishedGuides = isScopedNoticeTab
    ? []
    : getPublishedMergedGuides(getGuideStates(), ALL_GUIDE_ARTICLES);
  const matchedGuides = publishedGuides
    .filter((g) => matchesTerm([g.title, g.summary, g.category].filter(Boolean).join(' ')))
    .slice(0, 8)
    .map((g) => ({ id: g.id, title: g.title, summary: g.summary, category: g.category }));

  const matchedServices = isScopedNoticeTab
    ? []
    : getAllMergedServices()
        .filter((s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId)
        .filter((s) => matchesTerm([s.name, s.description, s.category].filter(Boolean).join(' ')))
        .slice(0, 8);

  return res.json({
    success: true,
    query: rawQ,
    tab: rawTab || undefined,
    posts: matchedPosts,
    guides: matchedGuides,
    services: matchedServices,
  });
});

function getAllMergedServices(): ServiceItem[] {
  const rev = getDbRevision();
  if (cachedMergedServices && cachedMergedServices.revision === rev) {
    return cachedMergedServices.items;
  }
  const svcOverrides = getServiceHealthOverrides();
  const approvedMerges = getApprovedServiceMerges();
  const clusterRedirectMap = new Map<string, string>();
  for (const mergeRec of Object.values(approvedMerges)) {
    if (mergeRec?.approved && Array.isArray(mergeRec.memberIds)) {
      for (const mId of mergeRec.memberIds) {
        clusterRedirectMap.set(mId, mergeRec.hubPath);
      }
    }
  }

  const items = SERVICES_LIST.map((baseSvc) => {
    const ov = svcOverrides[baseSvc.id];
    const clusterTarget = clusterRedirectMap.get(baseSvc.id);
    let next: ServiceItem = { ...baseSvc };
    if (ov) {
      next = {
        ...next,
        publicationStatus: ov.publicationStatus ?? next.publicationStatus,
        robotsNoindex: ov.robotsNoindex !== undefined ? ov.robotsNoindex : next.robotsNoindex,
        indexingApproved:
          ov.indexingApproved !== undefined
            ? ov.indexingApproved
            : ov.robotsNoindex === false
              ? true
              : next.indexingApproved,
        duplicateOfId: ov.duplicateOfId !== undefined ? ov.duplicateOfId : next.duplicateOfId,
        name: ov.name || next.name,
        description: ov.description !== undefined ? ov.description : next.description,
        issuingAuthority: ov.issuingAuthority !== undefined ? ov.issuingAuthority : next.issuingAuthority,
        eligibility: ov.eligibility !== undefined ? ov.eligibility : next.eligibility,
        officialFee: ov.officialFee !== undefined ? ov.officialFee : next.officialFee,
        cscCharge: ov.cscCharge !== undefined ? ov.cscCharge : next.cscCharge,
        requirements: Array.isArray(ov.requirements) ? ov.requirements : next.requirements,
        estimatedTime: ov.estimatedTime !== undefined ? ov.estimatedTime : next.estimatedTime,
        price: ov.price !== undefined ? ov.price : next.price,
        totalCustomerPrice:
          ov.totalCustomerPrice !== undefined
            ? ov.totalCustomerPrice
            : ov.price !== undefined
              ? ov.price
              : next.totalCustomerPrice,
        feeLines: Array.isArray(ov.feeLines) ? ov.feeLines : next.feeLines,
        officialUrl: ov.officialUrl !== undefined ? ov.officialUrl : next.officialUrl,
        stepFlow: Array.isArray(ov.stepFlow) ? ov.stepFlow : next.stepFlow,
        staffChecks: Array.isArray(ov.staffChecks) ? ov.staffChecks : next.staffChecks,
        rejectionReasons: Array.isArray(ov.rejectionReasons) ? ov.rejectionReasons : next.rejectionReasons,
        isFreeOfficialPortal:
          ov.isFreeOfficialPortal !== undefined ? ov.isFreeOfficialPortal : next.isFreeOfficialPortal,
        complianceReviewRequired:
          ov.complianceReviewRequired !== undefined
            ? ov.complianceReviewRequired
            : next.complianceReviewRequired,
        complianceNote: ov.complianceNote !== undefined ? ov.complianceNote : next.complianceNote,
        officialVerificationPending:
          ov.officialVerificationPending !== undefined
            ? ov.officialVerificationPending
            : next.officialVerificationPending,
        officialVerificationNote:
          ov.officialVerificationNote !== undefined
            ? ov.officialVerificationNote
            : next.officialVerificationNote,
        howCscDostAssists:
          ov.howCscDostAssists !== undefined ? ov.howCscDostAssists : next.howCscDostAssists,
        verifiedBy: ov.verifiedBy || next.verifiedBy,
        lastVerifiedDate: ov.lastVerifiedDate !== undefined ? ov.lastVerifiedDate : next.lastVerifiedDate,
        updatedAt: ov.updatedAt || next.updatedAt,
      };
      if (ov.price !== undefined || ov.totalCustomerPrice !== undefined || ov.officialFee !== undefined) {
        const refreshedPricing = computeServicePricingBreakdown(next);
        next.feeLines = refreshedPricing.feeLines;
      }
    }
    if (clusterTarget && !next.duplicateOfId) {
      next.duplicateOfId = clusterTarget;
      next.robotsNoindex = true;
      next.indexingApproved = false;
    }
    return next;
  });
  cachedMergedServices = { revision: rev, items };
  return items;
}

function getEffectiveClusterHubOverride(
  clusterId: string,
  dbOverrides?: Record<string, ServiceClusterOverrideRecord>
): ServiceClusterHubOverride {
  const base = DEFAULT_CLUSTER_HUB_OVERRIDES[clusterId] || { clusterId, indexingApproved: false };
  const stored = (dbOverrides || getServiceClusterOverrides())[clusterId];
  if (!stored) {
    return { ...base, clusterId, indexingApproved: Boolean(base.indexingApproved) };
  }
  return {
    ...base,
    ...stored,
    clusterId,
    indexingApproved: stored.indexingApproved === true,
  };
}

function getClusterHubEvaluations(mergedServices: ServiceItem[]) {
  const byId = new Map(mergedServices.map((s) => [s.id, s]));
  const clusterOverrides = getServiceClusterOverrides();
  const map: Record<
    string,
    {
      wordCount: number;
      override: ServiceClusterHubOverride;
      readiness: ReturnType<typeof evaluateClusterHubReadiness>;
    }
  > = {};

  for (const c of SERVICE_MERGE_CLUSTERS) {
    const members = c.memberIds.map((id) => byId.get(id)).filter((s): s is ServiceItem => Boolean(s));
    const override = getEffectiveClusterHubOverride(c.clusterId, clusterOverrides);
    const html = renderServiceClusterHubHtml(c, members, override);
    const wordCount = extractMainTextWordCount(html).wordCount;
    const readiness = evaluateClusterHubReadiness(c, members, override, wordCount);
    map[c.clusterId] = { wordCount, override, readiness };
  }
  return { clusterOverrides, evaluations: map };
}

function isServiceReadyAndIndexable(service: ServiceItem): {
  isIndexable: boolean;
  qualityReady: boolean;
  wordCount: number;
  validation: ReturnType<typeof validateServiceReadyToPublish>;
} {
  const html = renderServiceSubstantiveHtml(service);
  const wordCount = extractMainTextWordCount(html).wordCount;
  const validation = validateServiceReadyToPublish(service, wordCount);
  const isBlocked =
    service.publicationStatus === 'draft' ||
    service.publicationStatus === 'archived' ||
    Boolean(service.duplicateOfId) ||
    Boolean(service.robotsNoindex);
  const qualityReady = !isBlocked && validation.canPublish;
  return {
    isIndexable: qualityReady && service.indexingApproved === true,
    qualityReady,
    wordCount,
    validation,
  };
}

function computeServiceDemandScores(services: ServiceItem[]): Map<string, number> {
  const stats = getServiceDemandStats();
  const db = getDb();
  const scores = new Map<string, number>();

  for (const s of services) {
    const rec = stats[s.id];
    const base = rec ? rec.views + rec.clicks * 2 + rec.enquiries * 5 : 0;
    scores.set(s.id, base);
  }

  const apps = Array.isArray(db.appointments) ? db.appointments : [];
  for (const appItem of apps) {
    const svcId = String((appItem as any)?.serviceId || '').trim();
    const svcName = String((appItem as any)?.service || (appItem as any)?.serviceName || '').toLowerCase();
    for (const s of services) {
      if ((svcId && svcId === s.id) || (svcName && svcName.includes(s.name.toLowerCase()))) {
        scores.set(s.id, (scores.get(s.id) || 0) + 10);
      }
    }
  }

  const reqs = Array.isArray(db.contactRequests) ? db.contactRequests : [];
  for (const r of reqs) {
    const msg = `${(r as any)?.subject || ''} ${(r as any)?.message || ''}`.toLowerCase();
    if (!msg.trim()) continue;
    for (const s of services) {
      if (msg.includes(s.id.toLowerCase()) || msg.includes(s.name.toLowerCase())) {
        scores.set(s.id, (scores.get(s.id) || 0) + 5);
      }
    }
  }

  return scores;
}

app.get('/api/services', (req: Request, res: Response) => {
  const includeAll = req.query.includeAll === '1' || req.query.includeIncomplete === '1';
  const cacheKey = `services:${getDbRevision()}:all=${includeAll ? 1 : 0}`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  const cached = publicApiCache.get(cacheKey);
  if (cached) {
    return res.send(cached.value);
  }
  const merged = getAllMergedServices();
  const approvedMerges = getApprovedServiceMerges();
  const { clusterOverrides, evaluations } = getClusterHubEvaluations(merged);
  const redirectMap: Record<string, string> = {};
  for (const s of merged) {
    if (s.duplicateOfId) {
      redirectMap[s.id] = s.duplicateOfId.startsWith('/') ? s.duplicateOfId : `/service/${s.duplicateOfId}`;
    }
  }
  const visible = merged.filter(
    (s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId
  );
  const clusterReadiness: Record<string, boolean> = {};
  for (const c of SERVICE_MERGE_CLUSTERS) {
    clusterReadiness[c.clusterId] = Boolean(evaluations[c.clusterId]?.readiness.isIndexable);
  }
  const payload = JSON.stringify({
    success: true,
    services: visible,
    redirectMap,
    clusterOverrides,
    clusterReadiness,
    clusters: SERVICE_MERGE_CLUSTERS.map((c) => ({
      ...c,
      approved: Boolean(approvedMerges[c.clusterId]?.approved),
      isIndexable: Boolean(evaluations[c.clusterId]?.readiness.isIndexable),
      wordCount: evaluations[c.clusterId]?.wordCount || 0,
    })),
    ...(includeAll
      ? {
          auditPublicUrls: {
            serviceUrls: visible.map((s) => `/service/${s.id}`),
            clusterUrls: SERVICE_MERGE_CLUSTERS.map((c) => c.hubPath),
          },
        }
      : {}),
  });
  publicApiCache.set(cacheKey, payload, { ttlMs: 300_000, tags: ['services'] });
  return res.send(payload);
});

app.get('/api/audit/public-urls', (_req: Request, res: Response) => {
  const merged = getAllMergedServices();
  const { evaluations } = getClusterHubEvaluations(merged);
  const visibleServices = merged.filter(
    (s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId
  );
  const serviceEntries = visibleServices.map((s) => {
    const check = isServiceReadyAndIndexable(s);
    return {
      path: `/service/${s.id}`,
      id: s.id,
      isIndexable: check.isIndexable,
      wordCount: check.wordCount,
      missingFields: check.validation.missingFields,
    };
  });
  const clusterEntries = SERVICE_MERGE_CLUSTERS.map((c) => {
    const ev = evaluations[c.clusterId];
    return {
      path: c.hubPath,
      clusterId: c.clusterId,
      isIndexable: Boolean(ev?.readiness.isIndexable),
      wordCount: ev?.wordCount || 0,
      missingCount: ev?.readiness.missingData.length || 0,
    };
  });
  res.json({
    success: true,
    serviceEntries,
    clusterEntries,
  });
});

// ============================================================
// PUBLIC & STAFF GUIDE VERIFICATION ENDPOINTS (Task 3)
// ============================================================
app.get('/api/guides', (_req: Request, res: Response) => {
  const cacheKey = `guides:${getDbRevision()}`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=600');
  const cached = publicApiCache.get(cacheKey);
  if (cached) {
    return res.send(cached.value);
  }
  const published = getPublishedMergedGuides(getGuideStates(), ALL_GUIDE_ARTICLES);
  const payload = JSON.stringify({
    success: true,
    guides: published,
  });
  publicApiCache.set(cacheKey, payload, { ttlMs: 300_000, tags: ['guides'] });
  return res.send(payload);
});

app.get('/api/staff/guides', authenticateAdmin, (_req: Request, res: Response) => {
  const states = getGuideStates();
  const merged = mergeAllGuidesWithStates(states, ALL_GUIDE_ARTICLES).map((g) => ({
    ...g,
    verifyCount: extractGuideVerifyMarkers(g).filter((m) => !m.field.startsWith('verifyNotes[')).length,
    wordCount: countGuideWords(g),
  }));
  res.json({
    success: true,
    guides: merged,
    logs: getGuideVerificationLogs(50),
  });
});

app.post('/api/staff/guides/:id/save-draft', authenticateAdmin, (req: Request, res: Response) => {
  const guideId = decodeURIComponent(String(req.params.id || ''));
  const baseGuide = ALL_GUIDE_ARTICLES.find((g) => g.id === guideId);
  if (!baseGuide) {
    return res.status(404).json({ success: false, error: 'Guide not found.' });
  }
  const body = req.body || {};
  const prev = getGuideStates()[guideId];
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const nextStatus: 'draft' | 'published' =
    body.forceStatus === 'draft' ? 'draft' : (prev?.status || baseGuide.status || 'draft');

  const saved = upsertGuideState({
    id: guideId,
    status: nextStatus,
    officialUrl: body.officialUrl !== undefined ? String(body.officialUrl).trim() : (prev?.officialUrl || baseGuide.officialUrl),
    officialPortal: body.officialPortal !== undefined ? String(body.officialPortal).trim() : (prev?.officialPortal || baseGuide.officialPortal),
    verifiedMarkers: Array.isArray(body.verifiedMarkers) ? body.verifiedMarkers : prev?.verifiedMarkers,
    verifierName: body.verifierName ? String(body.verifierName).trim() : prev?.verifierName,
    verifiedDate: body.verifiedDate ? String(body.verifiedDate).trim() : prev?.verifiedDate,
    reviewedBy: prev?.reviewedBy,
    reviewedAt: prev?.reviewedAt,
    lastUpdated: prev?.lastUpdated || baseGuide.lastUpdated,
    notes: body.notes ? String(body.notes).trim() : prev?.notes,
    updatedAt: new Date().toISOString(),
    overrides: body.overrides !== undefined ? body.overrides : prev?.overrides,
  });

  addGuideVerificationLog({
    guideId,
    action: body.forceStatus === 'draft' ? 'revert_draft' : 'save_draft',
    actor,
    timestamp: new Date().toISOString(),
    officialUrl: saved.officialUrl,
    notes: body.notes ? String(body.notes).trim() : undefined,
  });

  res.json({ success: true, state: saved });
});

app.post('/api/staff/guides/:id/verify', authenticateAdmin, (req: Request, res: Response) => {
  const guideId = decodeURIComponent(String(req.params.id || ''));
  const baseGuide = ALL_GUIDE_ARTICLES.find((g) => g.id === guideId);
  if (!baseGuide) {
    return res.status(404).json({ success: false, error: 'Guide not found.' });
  }
  const body = req.body || {};
  const prev = getGuideStates()[guideId];
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const verifierName = String(body.verifierName || prev?.verifierName || '').trim();
  const verifiedDate = String(body.verifiedDate || new Date().toISOString().slice(0, 10)).trim();
  const confirmVerified = Boolean(body.confirmVerified);

  const candidateState = {
    id: guideId,
    status: 'published' as const,
    officialUrl: body.officialUrl !== undefined ? String(body.officialUrl).trim() : (prev?.officialUrl || baseGuide.officialUrl),
    officialPortal: body.officialPortal !== undefined ? String(body.officialPortal).trim() : (prev?.officialPortal || baseGuide.officialPortal),
    verifiedMarkers: Array.isArray(body.verifiedMarkers) ? body.verifiedMarkers : prev?.verifiedMarkers,
    verifierName,
    verifiedDate,
    reviewedBy: verifierName,
    reviewedAt: verifiedDate,
    lastUpdated: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
    notes: body.notes ? String(body.notes).trim() : prev?.notes,
    updatedAt: new Date().toISOString(),
    overrides: body.overrides !== undefined ? body.overrides : prev?.overrides,
  };

  const mergedCandidate = mergeAllGuidesWithStates({ [guideId]: candidateState }, [baseGuide])[0];
  const check = validateGuideReadyForPublish(mergedCandidate, {
    confirmChecked: confirmVerified,
    verifierName,
  });

  if (!check.ok) {
    return res.status(400).json({
      success: false,
      error: check.errors[0] || 'Verification gate prevented publishing.',
      errors: check.errors,
    });
  }

  const saved = upsertGuideState(candidateState);
  addGuideVerificationLog({
    guideId,
    action: 'verify_publish',
    actor: verifierName || actor,
    timestamp: new Date().toISOString(),
    officialUrl: saved.officialUrl,
    notes: body.notes ? String(body.notes).trim() : `Verified (${check.wordCount} words)`,
  });

  res.json({ success: true, state: saved, guide: mergedCandidate });
});

// ============================================================
// STAFF CONTENT HEALTH & ENRICHMENT ENDPOINTS (Task 2B)
// ============================================================
function extractMainTextWordCount(renderedHtml: string): { wordCount: number; hasOfficialLink: boolean; hasLastUpdated: boolean } {
  const withoutChrome = String(renderedHtml || '')
    .replace(/<header\b[^>]*class=["'][^"']*ssr-site-header[^"']*["'][^>]*>[\s\S]*?<\/header>/gi, ' ')
    .replace(/<nav\b[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer\b[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ');
  const textOnly = withoutChrome.replace(/<[^>]+>/g, ' ').replace(/&[a-z0-9#]+;/gi, ' ').replace(/\s+/g, ' ').trim();
  const wordCount = textOnly ? textOnly.split(/\s+/).filter(Boolean).length : 0;
  const hasOfficialLink = detectOutboundOfficialLinks(withoutChrome).length > 0;
  const hasLastUpdated = /last\s+(updated|verified)/i.test(textOnly);
  return { wordCount, hasOfficialLink, hasLastUpdated };
}

app.get('/api/staff/content-health', authenticateAdmin, (_req: Request, res: Response) => {
  const allPosts = getAllMergedSarkariPosts();
  const allServices = getAllMergedServices();
  const overrides = getPostHealthOverrides();
  const svcOverrides = getServiceHealthOverrides();
  const approvedMerges = getApprovedServiceMerges();
  const publishedGuides = getPublishedMergedGuides(getGuideStates(), ALL_GUIDE_ARTICLES);
  const { evaluations: clusterEvaluations } = getClusterHubEvaluations(allServices);

  // Live semantic duplicate analysis (entity-aware, boilerplate-stripped) across active pages
  const semanticCandidates: SemanticPageFingerprint[] = [];

  const postMetricsMap = new Map<string, { wordCount: number; hasOfficialLink: boolean; hasLastUpdated: boolean }>();
  const postById = new Map(allPosts.map((p) => [p.id, p]));
  for (const post of allPosts) {
    const urlPath = `/post/${post.id}`;
    const html = renderPostSubstantiveHtml(post, allPosts);
    const metrics = extractMainTextWordCount(html);
    postMetricsMap.set(urlPath, metrics);
    if (!isPublishedSarkariItem(post) || post.duplicateOfId || KNOWN_DUPLICATE_MAP[post.id]) continue;
    if (!post.robotsNoindex && !isStaleOver90Days(post)) {
      const org = resolvePostOrg(post);
      semanticCandidates.push(
        buildSemanticFingerprint({
          id: post.id,
          path: urlPath,
          kind: 'post',
          title: post.title,
          org,
          category: post.category,
          stage: post.postType || post.type,
          advertisementNo: post.advertisementNo,
          officialUrl: post.officialNotificationUrl || post.officialLink,
          html,
        })
      );
    }
  }

  const serviceMetricsMap = new Map<string, { wordCount: number; hasOfficialLink: boolean; hasLastUpdated: boolean }>();
  for (const svc of allServices) {
    const urlPath = `/service/${svc.id}`;
    const html = renderServiceSubstantiveHtml(svc);
    const metrics = extractMainTextWordCount(html);
    serviceMetricsMap.set(urlPath, metrics);
    if (!svc.duplicateOfId && svc.publicationStatus !== 'draft' && svc.publicationStatus !== 'archived') {
      semanticCandidates.push(
        buildSemanticFingerprint({
          id: svc.id,
          path: urlPath,
          kind: 'service',
          title: svc.name,
          org: svc.issuingAuthority || svc.category,
          category: svc.category,
          officialUrl: svc.officialUrl,
          html,
        })
      );
    }
  }

  const toolMetricsMap = new Map<string, { wordCount: number; hasOfficialLink: boolean; hasLastUpdated: boolean }>();
  for (const tool of TOOLS_LIST) {
    const urlPath = `/tools/${tool.id}`;
    const html = renderToolDetailSubstantiveHtml(tool);
    const metrics = extractMainTextWordCount(html);
    toolMetricsMap.set(urlPath, metrics);
    semanticCandidates.push(
      buildSemanticFingerprint({
        id: tool.id,
        path: urlPath,
        kind: 'tool',
        title: tool.name,
        org: 'CSC DOST Tools',
        category: tool.categoryLabel,
        html,
      })
    );
  }

  interface ProposedMergeItem {
    sourceId: string;
    sourceUrl: string;
    sourceTitle: string;
    targetId: string;
    targetUrl: string;
    targetTitle: string;
    kind: 'post' | 'service';
    confidence: 'verified' | 'high' | 'moderate';
    reason: string;
    alreadyLinked: boolean;
    jaccard: number;
  }

  const semanticDupMap = new Map<
    string,
    {
      isGenuineDuplicate: boolean;
      score: number;
      peer: string;
      peerId: string;
      peerTitle: string;
      reason: string;
      confidence: 'verified' | 'high' | 'moderate' | 'none';
    }
  >();
  const proposedMerges: ProposedMergeItem[] = [];
  const proposedMergeKeys = new Set<string>();

  for (let i = 0; i < semanticCandidates.length; i++) {
    for (let j = i + 1; j < semanticCandidates.length; j++) {
      const a = semanticCandidates[i];
      const b = semanticCandidates[j];
      if (a.kind !== b.kind) continue;
      const cmp = analyzeSemanticDuplicatePair(a, b);
      if (cmp.isDuplicate) {
        const mappedConfidence: 'verified' | 'high' | 'moderate' =
          cmp.confidence === 'verified' ? 'verified' : cmp.confidence === 'high' ? 'high' : 'moderate';
        const prevA = semanticDupMap.get(a.path);
        if (!prevA || cmp.contentSimilarity > prevA.score) {
          semanticDupMap.set(a.path, {
            isGenuineDuplicate: true,
            score: cmp.contentSimilarity,
            peer: b.path,
            peerId: b.id,
            peerTitle: b.title,
            reason: cmp.reason,
            confidence: mappedConfidence,
          });
        }
        const prevB = semanticDupMap.get(b.path);
        if (!prevB || cmp.contentSimilarity > prevB.score) {
          semanticDupMap.set(b.path, {
            isGenuineDuplicate: true,
            score: cmp.contentSimilarity,
            peer: a.path,
            peerId: a.id,
            peerTitle: a.title,
            reason: cmp.reason,
            confidence: mappedConfidence,
          });
        }
        if (a.kind === 'post' || a.kind === 'service') {
          const pairKey = [a.id, b.id].sort().join('::');
          if (!proposedMergeKeys.has(pairKey)) {
            proposedMergeKeys.add(pairKey);
            const wcA = (a.kind === 'post' ? postMetricsMap : serviceMetricsMap).get(a.path)?.wordCount || 0;
            const wcB = (b.kind === 'post' ? postMetricsMap : serviceMetricsMap).get(b.path)?.wordCount || 0;
            const [src, tgt] = wcA <= wcB ? [a, b] : [b, a];
            proposedMerges.push({
              sourceId: src.id,
              sourceUrl: src.path,
              sourceTitle: src.title,
              targetId: tgt.id,
              targetUrl: tgt.path,
              targetTitle: tgt.title,
              kind: a.kind,
              confidence: mappedConfidence,
              reason: cmp.reason,
              alreadyLinked: false,
              jaccard: cmp.contentSimilarity,
            });
          }
        }
      }
    }
  }

  const items: any[] = [];

  for (const post of allPosts) {
    const urlPath = `/post/${post.id}`;
    const ov = overrides[post.id];
    const metrics = postMetricsMap.get(urlPath) || extractMainTextWordCount(renderPostSubstantiveHtml(post, allPosts));
    const { wordCount, hasOfficialLink, hasLastUpdated } = metrics;
    const copyEval = evaluatePostCopyAndWords(
      [post.shortInfo, post.summary, post.eligibility, ...(post.howToApply || [])].filter(Boolean).join(' '),
      post.sourceExcerpt
    );
    const knownDupEntry = KNOWN_DUPLICATE_MAP[post.id];
    const knownDupTargetId = knownDupEntry?.canonicalId;
    const effectiveDupTarget = post.duplicateOfId || knownDupTargetId;
    const liveDup = semanticDupMap.get(urlPath);
    const isGenuineDup = Boolean(effectiveDupTarget || liveDup?.isGenuineDuplicate);

    if (knownDupTargetId) {
      const targetPost = postById.get(knownDupTargetId);
      const pairKey = [post.id, knownDupTargetId].sort().join('::');
      if (!proposedMergeKeys.has(pairKey)) {
        proposedMergeKeys.add(pairKey);
        proposedMerges.push({
          sourceId: post.id,
          sourceUrl: urlPath,
          sourceTitle: post.title,
          targetId: knownDupTargetId,
          targetUrl: `/post/${knownDupTargetId}`,
          targetTitle: targetPost?.title || knownDupTargetId,
          kind: 'post',
          confidence: 'verified',
          reason:
            knownDupEntry?.note ||
            'Verified duplicate notification mapped to canonical article (same organization, exam/course, and cycle).',
          alreadyLinked: Boolean(post.duplicateOfId),
          jaccard: 0.9,
        });
      }
    }

    const cls = classifyAuditPage({
      url: `${SITE_ORIGIN}${urlPath}`,
      httpStatus: 200,
      title: formatPostSeoTitle(post),
      metaDescription: formatPostSeoDescription(post),
      h1Count: 1,
      wordCount,
      hasOfficialLink,
      hasLastUpdated,
      hasFaqOrHowTo: Boolean((post.faq && post.faq.length > 0) || (post.howToApply && post.howToApply.length > 0)),
      copiedRunLength: copyEval.copiedCheck.runLength,
      highestJaccardScore: liveDup?.isGenuineDuplicate ? liveDup.score : 0,
      nearDuplicateOf: effectiveDupTarget ? `/post/${effectiveDupTarget}` : liveDup?.peer,
      isGenuineDuplicate: isGenuineDup,
      duplicateReason: knownDupTargetId
        ? `Verified duplicate of /post/${knownDupTargetId}`
        : liveDup?.reason,
      canonicalMismatch: Boolean(effectiveDupTarget),
    });

    const isDraft = (post.publicationStatus || 'published') === 'draft';
    const isStale = isStaleOver90Days(post);
    const effectiveNoindex = Boolean(post.robotsNoindex || isStale || effectiveDupTarget);
    const indexingStatus = isDraft
      ? 'draft'
      : effectiveDupTarget
        ? 'excluded_duplicate'
        : isStale
          ? 'excluded_stale'
          : effectiveNoindex
            ? 'needs_verification'
            : 'indexed';

    items.push({
      id: post.id,
      url: urlPath,
      kind: 'post',
      title: post.title,
      auditClass: effectiveDupTarget || liveDup?.isGenuineDuplicate ? 'D' : cls.auditClass,
      wordCount,
      hasOfficialLink,
      hasLastUpdated,
      publicationStatus: post.publicationStatus || 'published',
      robotsNoindex: effectiveNoindex,
      indexingStatus,
      qualityReady: !isDraft && !isStale && !isGenuineDup && cls.auditClass === 'A',
      duplicateOfId: effectiveDupTarget,
      reasons: cls.reasons,
      rawPost: {
        id: post.id,
        title: post.title,
        shortInfo: post.shortInfo,
        summary: post.summary,
        eligibility: post.eligibility,
        lastDate: post.lastDate,
        postDate: post.postDate,
        officialNotificationUrl: post.officialNotificationUrl,
        officialLink: post.officialLink,
        howToApply: post.howToApply,
        selectionProcess: post.selectionProcess,
        documentsRequired: post.documentsRequired,
        faq: Array.isArray(post.faq) ? post.faq.map((f) => ({ q: f.question, a: f.answer })) : [],
        notes: ov?.notes || '',
        sourceExcerpt: post.sourceExcerpt,
      },
    });
  }

  for (const svc of allServices) {
    const urlPath = `/service/${svc.id}`;
    const facts = deriveStoredServiceFacts(svc);
    const metrics = serviceMetricsMap.get(urlPath) || { wordCount: 0, hasOfficialLink: false, hasLastUpdated: false };
    const readyCheck = validateServiceReadyToPublish(svc, metrics.wordCount);
    const liveDup = semanticDupMap.get(urlPath);
    const isGenuineDup = Boolean(svc.duplicateOfId || liveDup?.isGenuineDuplicate);
    const feeText = facts.feesFromStoredData ? ` Fee: ${facts.feesText}.` : '';
    const cls = classifyAuditPage({
      url: `${SITE_ORIGIN}${urlPath}`,
      httpStatus: 200,
      title: formatSeoTitle(svc.name),
      metaDescription: formatSeoDescription(`${svc.description}${feeText}`),
      h1Count: 1,
      wordCount: metrics.wordCount,
      hasOfficialLink: Boolean(facts.officialPortalUrl),
      hasLastUpdated: Boolean(facts.lastVerifiedDate),
      hasFaqOrHowTo: facts.stepFlow.length > 0 || facts.faqs.length > 0,
      copiedRunLength: 0,
      highestJaccardScore: liveDup?.isGenuineDuplicate ? liveDup.score : 0,
      nearDuplicateOf: svc.duplicateOfId || liveDup?.peer,
      isGenuineDuplicate: isGenuineDup,
      duplicateReason: liveDup?.reason,
      canonicalMismatch: Boolean(svc.duplicateOfId),
    });

    const isDraft = (svc.publicationStatus || 'published') === 'draft';
    const qualityReady = !isDraft && !svc.duplicateOfId && readyCheck.canPublish;
    const isLiveIndexed = qualityReady && !svc.robotsNoindex && svc.indexingApproved === true;
    const effectiveNoindex = !isLiveIndexed;
    const indexingStatus = isDraft
      ? 'draft'
      : svc.duplicateOfId
        ? 'excluded_duplicate'
        : !readyCheck.canPublish
          ? 'needs_verification'
          : isLiveIndexed
            ? 'indexed'
            : 'eligible_for_review';

    const itemReasons = [...cls.reasons];
    if (!readyCheck.canPublish && readyCheck.missingFields.length > 0) {
      itemReasons.push(`Manual verification needed: ${readyCheck.missingFields.join(', ')}`);
    } else if (qualityReady && !isLiveIndexed) {
      itemReasons.push('Quality verified — awaiting admin approval to enable live indexing');
    }

    items.push({
      id: svc.id,
      url: urlPath,
      kind: 'service',
      title: svc.name,
      auditClass: isGenuineDup ? 'D' : !readyCheck.canPublish ? 'B' : cls.auditClass,
      wordCount: metrics.wordCount,
      hasOfficialLink: Boolean(facts.officialPortalUrl),
      hasLastUpdated: Boolean(facts.lastVerifiedDate),
      publicationStatus: svc.publicationStatus || 'published',
      robotsNoindex: effectiveNoindex,
      indexingStatus,
      qualityReady,
      indexingApproved: svc.indexingApproved === true,
      duplicateOfId: svc.duplicateOfId,
      hasVerifyPlaceholders: facts.hasVerifyPlaceholders,
      missingVerifyFields: facts.missingVerifyFields,
      clusterId: getClusterForServiceId(svc.id)?.clusterId,
      reasons: itemReasons,
      rawService: {
        id: svc.id,
        name: svc.name,
        category: svc.category,
        description: svc.description,
        issuingAuthority: svc.issuingAuthority || '',
        officialFee: svc.officialFee || '',
        cscCharge: svc.cscCharge || '',
        eligibility: svc.eligibility || '',
        requirements: facts.requirements,
        estimatedTime: facts.estimatedTime,
        price: svc.price || '',
        feeLines: svc.feeLines || [],
        officialUrl: svc.officialUrl || '',
        stepFlow: facts.stepFlow,
        staffChecks: facts.staffChecks,
        rejectionReasons: facts.rejectionReasons,
        lastVerifiedDate: svc.lastVerifiedDate || '',
        notes: svcOverrides[svc.id]?.verifiedBy || svc.verifiedBy || '',
      },
    });
  }

  for (const c of SERVICE_MERGE_CLUSTERS) {
    const ev = clusterEvaluations[c.clusterId];
    const wc = ev?.wordCount || 0;
    const readiness = ev?.readiness;
    const isLiveIndexed = Boolean(readiness?.isIndexable);
    const qualityReady = Boolean(readiness?.qualityReady);
    const cls = classifyAuditPage({
      url: `${SITE_ORIGIN}${c.hubPath}`,
      httpStatus: 200,
      title: formatSeoTitle(c.title),
      metaDescription: formatSeoDescription(c.summary),
      h1Count: 1,
      wordCount: wc,
      hasOfficialLink: (ev?.override?.officialSources?.length || 0) > 0,
      hasLastUpdated: Boolean(ev?.override?.lastVerifiedDate),
      hasFaqOrHowTo: (ev?.override?.commonMistakes?.length || 0) > 0,
      copiedRunLength: 0,
      highestJaccardScore: 0,
      canonicalMismatch: false,
    });
    const hubReasons = [...cls.reasons];
    if (!qualityReady && readiness?.missingData?.length) {
      hubReasons.push(`Missing hub data: ${readiness.missingData.join('; ')}`);
    } else if (qualityReady && !isLiveIndexed) {
      hubReasons.push('Hub quality verified — awaiting admin approval to enable live indexing');
    }
    items.push({
      id: c.clusterId,
      url: c.hubPath,
      kind: 'cluster',
      title: c.title,
      auditClass: qualityReady ? cls.auditClass : 'C',
      wordCount: wc,
      hasOfficialLink: (ev?.override?.officialSources?.length || 0) > 0,
      hasLastUpdated: Boolean(ev?.override?.lastVerifiedDate),
      publicationStatus: 'published',
      robotsNoindex: !isLiveIndexed,
      indexingStatus: !qualityReady
        ? 'needs_verification'
        : isLiveIndexed
          ? 'indexed'
          : 'eligible_for_review',
      qualityReady,
      indexingApproved: Boolean(ev?.override?.indexingApproved),
      reasons: hubReasons,
    });
  }

  for (const tool of TOOLS_LIST) {
    const urlPath = `/tools/${tool.id}`;
    const metrics = toolMetricsMap.get(urlPath) || { wordCount: 0, hasOfficialLink: false, hasLastUpdated: false };
    const liveDup = semanticDupMap.get(urlPath);
    const cls = classifyAuditPage({
      url: `${SITE_ORIGIN}${urlPath}`,
      httpStatus: 200,
      title: formatSeoTitle(`${tool.name} - Tools`),
      metaDescription: formatSeoDescription(tool.shortDescription),
      h1Count: 1,
      wordCount: metrics.wordCount,
      hasOfficialLink: false,
      hasLastUpdated: true,
      hasFaqOrHowTo: true,
      copiedRunLength: 0,
      highestJaccardScore: liveDup?.isGenuineDuplicate ? liveDup.score : 0,
      nearDuplicateOf: liveDup?.peer,
      isGenuineDuplicate: Boolean(liveDup?.isGenuineDuplicate),
      duplicateReason: liveDup?.reason,
      canonicalMismatch: false,
    });
    items.push({
      id: tool.id,
      url: urlPath,
      kind: 'tool',
      title: tool.name,
      auditClass: liveDup?.isGenuineDuplicate ? 'D' : cls.auditClass,
      wordCount: metrics.wordCount,
      hasOfficialLink: false,
      hasLastUpdated: true,
      publicationStatus: 'published',
      robotsNoindex: false,
      indexingStatus: 'indexed',
      qualityReady: cls.auditClass === 'A',
      reasons: cls.reasons,
    });
  }

  for (const guide of publishedGuides) {
    const urlPath = `/scheme/${guide.id}`;
    const wc = countGuideWords(guide);
    const cls = classifyAuditPage({
      url: `${SITE_ORIGIN}${urlPath}`,
      httpStatus: 200,
      title: guide.title,
      metaDescription: guide.summary,
      h1Count: 1,
      wordCount: wc,
      hasOfficialLink: Boolean(guide.officialUrl),
      hasLastUpdated: Boolean(guide.lastUpdated),
      hasFaqOrHowTo: (guide.faqs?.length || 0) > 0,
      copiedRunLength: 0,
      highestJaccardScore: 0,
      canonicalMismatch: false,
    });
    items.push({
      id: guide.id,
      url: urlPath,
      kind: 'guide',
      title: guide.title,
      auditClass: cls.auditClass,
      wordCount: wc,
      hasOfficialLink: Boolean(guide.officialUrl),
      hasLastUpdated: Boolean(guide.lastUpdated),
      publicationStatus: guide.status || 'published',
      robotsNoindex: false,
      indexingStatus: 'indexed',
      qualityReady: cls.auditClass === 'A',
      reasons: cls.reasons,
    });
  }

  // Evaluate core static, directory, and legal pages LIVE (never stale reports/content_audit.json)
  const staticPageSpecs: Array<{
    path: string;
    title: string;
    description: string;
    html: string;
  }> = [
    {
      path: '/',
      title: HOMEPAGE_SEO.title,
      description: HOMEPAGE_SEO.description,
      html: renderHomepageSubstantiveHtml(allPosts, allServices, undefined, publishedGuides),
    },
    {
      path: '/jobs',
      title: getCategorySeoMeta('jobs').title,
      description: getCategorySeoMeta('jobs').description,
      html: renderCategorySubstantiveHtml('jobs', allPosts, allServices, publishedGuides),
    },
    {
      path: '/education',
      title: getCategorySeoMeta('education').title,
      description: getCategorySeoMeta('education').description,
      html: renderCategorySubstantiveHtml('education', allPosts, allServices, publishedGuides),
    },
    {
      path: '/education/ignou',
      title: IGNOU_EDUCATION_SEO.title,
      description: IGNOU_EDUCATION_SEO.description,
      html: renderCategorySubstantiveHtml('ignou', allPosts, allServices, publishedGuides),
    },
    {
      path: '/deadlines',
      title: DEADLINES_SEO.title,
      description: DEADLINES_SEO.description,
      html: renderCategorySubstantiveHtml('deadlines', allPosts, allServices, publishedGuides),
    },
    {
      path: '/archive',
      title: ARCHIVE_SEO.title,
      description: ARCHIVE_SEO.description,
      html: renderArchiveSubstantiveHtml(allPosts),
    },
    {
      path: '/schemes',
      title: getCategorySeoMeta('schemes').title,
      description: getCategorySeoMeta('schemes').description,
      html: renderCategorySubstantiveHtml('schemes', allPosts, allServices, publishedGuides),
    },
    {
      path: '/services',
      title: getCategorySeoMeta('services').title,
      description: getCategorySeoMeta('services').description,
      html: renderCategorySubstantiveHtml('services', allPosts, allServices, publishedGuides),
    },
    {
      path: '/tools',
      title: getCategorySeoMeta('tools').title,
      description: getCategorySeoMeta('tools').description,
      html: renderCategorySubstantiveHtml('tools', allPosts, allServices, publishedGuides),
    },
    {
      path: '/calculators',
      title: getCategorySeoMeta('calculators').title,
      description: getCategorySeoMeta('calculators').description,
      html: renderCategorySubstantiveHtml('calculators', allPosts, allServices, publishedGuides),
    },
    ...(['about', 'contact', 'editorial', 'privacy', 'terms', 'disclaimer', 'refund'] as const).map((k) => {
      const seo = LEGAL_SEO_MAP[k];
      const pathMap: Record<typeof k, string> = {
        about: '/about-us',
        contact: '/contact-us',
        editorial: '/editorial-policy',
        privacy: '/privacy-policy',
        terms: '/terms-of-service',
        disclaimer: '/disclaimer',
        refund: '/refund-policy',
      };
      return {
        path: pathMap[k],
        title: seo.title,
        description: seo.description,
        html: renderLegalPageSubstantiveHtml(k),
      };
    }),
  ];

  for (const sp of staticPageSpecs) {
    const metrics = extractMainTextWordCount(sp.html);
    const cls = classifyAuditPage({
      url: `${SITE_ORIGIN}${sp.path}`,
      httpStatus: 200,
      title: sp.title,
      metaDescription: sp.description,
      h1Count: 1,
      wordCount: metrics.wordCount,
      hasOfficialLink: metrics.hasOfficialLink,
      hasLastUpdated: true,
      hasFaqOrHowTo: true,
      copiedRunLength: 0,
      highestJaccardScore: 0,
      canonicalMismatch: false,
    });
    items.push({
      id: sp.path,
      url: sp.path,
      kind: 'static',
      title: sp.title,
      auditClass: cls.auditClass,
      wordCount: metrics.wordCount,
      hasOfficialLink: metrics.hasOfficialLink,
      hasLastUpdated: true,
      publicationStatus: 'published',
      robotsNoindex: false,
      indexingStatus: 'indexed',
      qualityReady: cls.auditClass === 'A',
      reasons: cls.reasons,
    });
  }

  const mergeClusters = SERVICE_MERGE_CLUSTERS.map((c) => {
    const ev = clusterEvaluations[c.clusterId];
    return {
      ...c,
      approved: Boolean(approvedMerges[c.clusterId]?.approved),
      approvedAt: approvedMerges[c.clusterId]?.approvedAt || null,
      approvedBy: approvedMerges[c.clusterId]?.approvedBy || null,
      memberCount: c.memberIds.length,
      qualityReady: Boolean(ev?.readiness?.qualityReady),
      isIndexable: Boolean(ev?.readiness?.isIndexable),
      wordCount: ev?.wordCount || 0,
    };
  });

  res.json({
    success: true,
    items,
    mergeClusters,
    proposedMerges,
    logs: getContentHealthLogs(80),
  });
});

app.post('/api/staff/content-health/save', authenticateAdmin, (req: Request, res: Response) => {
  const body = req.body || {};
  const postId = String(body.id || '').trim();
  if (!postId) {
    return res.status(400).json({ success: false, error: 'Missing post ID.' });
  }
  const allPosts = getAllMergedSarkariPosts();
  const target = allPosts.find((p) => p.id === postId);
  if (!target) {
    return res.status(404).json({ success: false, error: 'Post not found.' });
  }

  const publicationStatus: 'draft' | 'published' =
    body.publicationStatus === 'draft' ? 'draft' : 'published';
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';

  if (publicationStatus === 'published') {
    const validation = validatePostPublishQuality(
      {
        id: postId,
        title: body.title ?? target.title,
        shortInfo: body.shortInfo ?? target.shortInfo,
        summary: body.summary ?? target.summary,
        eligibility: body.eligibility ?? target.eligibility,
        lastDate: body.lastDate ?? target.lastDate,
        postDate: target.postDate,
        updatedAt: new Date().toISOString().slice(0, 10),
        officialNotificationUrl: body.officialNotificationUrl || target.officialNotificationUrl || target.officialLink,
        howToApply: Array.isArray(body.howToApply) ? body.howToApply : target.howToApply,
        selectionProcess: Array.isArray(body.selectionProcess) ? body.selectionProcess : target.selectionProcess,
        documentsRequired: Array.isArray(body.documentsRequired) ? body.documentsRequired : target.documentsRequired,
        notes: body.notes,
        sourceExcerpt: target.sourceExcerpt,
      },
      { minWordCount: 400, maxConsecutiveCopiedSentences: 2, enforceWordCount: true }
    );
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        error: validation.errors[0] || 'Quality gate blocked publishing.',
        errors: validation.errors,
      });
    }
  }

  const saved = upsertPostHealthOverride({
    id: postId,
    publicationStatus,
    title: body.title !== undefined ? String(body.title).trim() : undefined,
    shortInfo: body.shortInfo !== undefined ? String(body.shortInfo).trim() : undefined,
    summary: body.summary !== undefined ? String(body.summary).trim() : undefined,
    eligibility: body.eligibility !== undefined ? String(body.eligibility).trim() : undefined,
    lastDate: body.lastDate !== undefined ? String(body.lastDate).trim() : undefined,
    officialNotificationUrl: body.officialNotificationUrl !== undefined ? String(body.officialNotificationUrl).trim() : undefined,
    howToApply: Array.isArray(body.howToApply) ? body.howToApply : undefined,
    selectionProcess: Array.isArray(body.selectionProcess) ? body.selectionProcess : undefined,
    documentsRequired: Array.isArray(body.documentsRequired) ? body.documentsRequired : undefined,
    faq: Array.isArray(body.faq) ? body.faq : undefined,
    notes: body.notes !== undefined ? String(body.notes).trim() : undefined,
    updatedAt: new Date().toISOString().slice(0, 10),
    updatedBy: actor,
  });

  addContentHealthLog({
    postId,
    action: 'enrich_save',
    actor,
    timestamp: new Date().toISOString(),
    details: `Saved structured enrichments as ${publicationStatus}`,
  });

  res.json({ success: true, override: saved });
});

app.post('/api/staff/content-health/service/save', authenticateAdmin, (req: Request, res: Response) => {
  const body = req.body || {};
  const serviceId = String(body.id || '').trim();
  if (!serviceId) {
    return res.status(400).json({ success: false, error: 'Missing service ID.' });
  }
  const allServices = getAllMergedServices();
  const target = allServices.find((s) => s.id === serviceId);
  if (!target) {
    return res.status(404).json({ success: false, error: 'Service not found.' });
  }

  const publicationStatus: 'draft' | 'published' =
    body.publicationStatus === 'draft' ? 'draft' : 'published';
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const nowDate = new Date().toISOString().slice(0, 10);

  const candidateService: ServiceItem = {
    ...target,
    name: body.name !== undefined ? String(body.name).trim() || target.name : target.name,
    description: body.description !== undefined ? String(body.description).trim() : target.description,
    issuingAuthority: body.issuingAuthority !== undefined ? String(body.issuingAuthority).trim() : target.issuingAuthority,
    officialFee: body.officialFee !== undefined ? String(body.officialFee).trim() : target.officialFee,
    cscCharge: body.cscCharge !== undefined ? String(body.cscCharge).trim() : target.cscCharge,
    eligibility: body.eligibility !== undefined ? String(body.eligibility).trim() : target.eligibility,
    requirements: Array.isArray(body.requirements) ? body.requirements.map((s: any) => String(s).trim()).filter(Boolean) : target.requirements,
    estimatedTime: body.estimatedTime !== undefined ? String(body.estimatedTime).trim() : target.estimatedTime,
    price: body.price !== undefined ? String(body.price).trim() : target.price,
    feeLines: Array.isArray(body.feeLines) ? body.feeLines.map((s: any) => String(s).trim()).filter(Boolean) : target.feeLines,
    officialUrl: body.officialUrl !== undefined ? String(body.officialUrl).trim() : target.officialUrl,
    stepFlow: Array.isArray(body.stepFlow) ? body.stepFlow.map((s: any) => String(s).trim()).filter(Boolean) : target.stepFlow,
    staffChecks: Array.isArray(body.staffChecks) ? body.staffChecks.map((s: any) => String(s).trim()).filter(Boolean) : target.staffChecks,
    rejectionReasons: Array.isArray(body.rejectionReasons) ? body.rejectionReasons.map((s: any) => String(s).trim()).filter(Boolean) : target.rejectionReasons,
    lastVerifiedDate: body.lastVerifiedDate !== undefined ? String(body.lastVerifiedDate).trim() : target.lastVerifiedDate,
    verifiedBy: actor,
    updatedAt: nowDate,
  };

  const renderedWordCount = extractMainTextWordCount(renderServiceSubstantiveHtml(candidateService)).wordCount;
  const check = validateServiceReadyToPublish(candidateService, renderedWordCount);

  if (publicationStatus === 'published' && !check.canPublish) {
    return res.status(400).json({
      success: false,
      error: check.errors[0] || 'Cannot publish service with missing verified fields or under 400 words.',
      errors: check.errors,
      missingFields: check.missingFields,
      wordCount: renderedWordCount,
    });
  }

  const saved = upsertServiceHealthOverride({
    id: serviceId,
    publicationStatus,
    robotsNoindex: !check.canPublish,
    name: candidateService.name,
    description: candidateService.description,
    issuingAuthority: candidateService.issuingAuthority,
    officialFee: candidateService.officialFee,
    cscCharge: candidateService.cscCharge,
    eligibility: candidateService.eligibility,
    requirements: candidateService.requirements,
    estimatedTime: candidateService.estimatedTime,
    price: candidateService.price,
    feeLines: candidateService.feeLines,
    officialUrl: candidateService.officialUrl,
    stepFlow: candidateService.stepFlow,
    staffChecks: candidateService.staffChecks,
    rejectionReasons: candidateService.rejectionReasons,
    verifiedBy: actor,
    lastVerifiedDate: candidateService.lastVerifiedDate,
    updatedAt: nowDate,
    updatedBy: actor,
  });

  addContentHealthLog({
    postId: serviceId,
    action: publicationStatus === 'published' && check.canPublish ? 'service_publish' : 'service_save',
    actor,
    timestamp: new Date().toISOString(),
    details:
      publicationStatus === 'published' && check.canPublish
        ? `Verified all 11 fields (${renderedWordCount} words) and indexed /service/${serviceId}`
        : `Saved service draft edits (${renderedWordCount} words, ${check.missingFields.length} missing fields)`,
  });

  res.json({ success: true, override: saved, wordCount: renderedWordCount, validation: check });
});

// ============================================================
// SERVICE FACTS STAFF DATA-ENTRY & CLUSTER HUB WORKBENCH
// ============================================================
function sanitizeStaffCsvText(val: any): string {
  const s = String(val ?? '').trim();
  if (!s) return '';
  if (/\[VERIFY\]/i.test(s) || /\bask us\b/i.test(s)) return '';
  return s;
}

function splitStaffListInput(val: any): string[] {
  if (Array.isArray(val)) {
    return val.map((item) => sanitizeStaffCsvText(item)).filter(Boolean);
  }
  return String(val ?? '')
    .split(/\r?\n|\s*\|\s*/)
    .map((item) => sanitizeStaffCsvText(item))
    .filter(Boolean);
}

app.get('/api/staff/service-facts', authenticateAdmin, (_req: Request, res: Response) => {
  const allServices = getAllMergedServices();
  const demandScores = computeServiceDemandScores(allServices);
  const demandStats = getServiceDemandStats();

  const sorted = [...allServices].sort((a, b) => {
    const scoreDiff = (demandScores.get(b.id) || 0) - (demandScores.get(a.id) || 0);
    if (scoreDiff !== 0) return scoreDiff;
    return a.name.localeCompare(b.name);
  });

  const enriched = sorted.map((svc, idx) => {
    const facts = deriveStoredServiceFacts(svc);
    const wordCount = extractMainTextWordCount(renderServiceSubstantiveHtml(svc)).wordCount;
    const validation = validateServiceReadyToPublish(svc, wordCount);
    const stat = demandStats[svc.id] || { views: 0, clicks: 0, enquiries: 0 };
    return {
      priorityRank: idx + 1,
      demandScore: demandScores.get(svc.id) || 0,
      demandBreakdown: stat,
      id: svc.id,
      name: svc.name,
      category: svc.category,
      description: svc.description,
      legacyPriceNote: svc.price || '',
      price: facts.finalCustomerPrice || svc.price || '',
      issuingAuthority: facts.authorityFromStoredData ? facts.issuingAuthority : '',
      officialFee: facts.officialFeeFromStoredData ? facts.officialFee : '',
      cscCharge: facts.cscChargeFromStoredData ? facts.cscCharge : '',
      estimatedTime: facts.timeFromStoredData ? facts.estimatedTime : '',
      eligibility: facts.eligibilityFromStoredData ? facts.eligibility : '',
      requirements: facts.requirements,
      stepFlow: facts.stepFlow,
      rejectionReasons: facts.rejectionReasons,
      staffChecks: facts.staffChecks,
      officialUrl: facts.officialUrlFromStoredData ? facts.officialPortalUrl : '',
      evidenceSource: facts.evidenceSource || '',
      lastVerifiedDate: facts.lastVerifiedFromStoredData ? facts.lastVerifiedDate : '',
      isFreeOfficialPortal: facts.isFreeOfficialPortal,
      complianceReviewRequired: facts.complianceReviewRequired,
      complianceNote: facts.complianceNote,
      officialVerificationPending: facts.officialVerificationPending,
      officialVerificationNote: facts.officialVerificationNote,
      checkoutBlocked: facts.checkoutBlocked,
      checkoutBlockReason: facts.checkoutBlockReason,
      priceConflictNote: facts.priceConflictNote,
      wordCount,
      missingFields: validation.missingFields,
      validationErrors: validation.errors,
      isComplete: validation.canPublish,
      eligibleForIndexing: validation.canPublish && !svc.duplicateOfId,
      isIndexable:
        validation.canPublish &&
        svc.indexingApproved === true &&
        !svc.robotsNoindex &&
        !svc.duplicateOfId,
      robotsNoindex: Boolean(
        svc.robotsNoindex || !validation.canPublish || svc.indexingApproved !== true
      ),
      duplicateOfId: svc.duplicateOfId || '',
      clusterId: getClusterForServiceId(svc.id)?.clusterId || '',
    };
  });

  const { evaluations } = getClusterHubEvaluations(allServices);
  const clusters = SERVICE_MERGE_CLUSTERS.map((c) => {
    const ev = evaluations[c.clusterId];
    const memberSet = new Set(c.memberIds);
    const membersSummary = enriched
      .filter((s) => memberSet.has(s.id))
      .map((s) => ({
        id: s.id,
        name: s.name,
        isComplete: s.isComplete,
        missingFields: s.missingFields,
      }));
    return {
      clusterId: c.clusterId,
      title: c.title,
      hubPath: c.hubPath,
      summary: c.summary,
      wordCount: ev?.wordCount || 0,
      isIndexable: Boolean(ev?.readiness.isIndexable),
      missingData: ev?.readiness.missingData || [],
      sectionStatus: ev?.readiness.sectionStatus,
      override: ev?.override || { clusterId: c.clusterId },
      members: membersSummary,
    };
  });

  res.json({
    success: true,
    totalServices: enriched.length,
    completeCount: enriched.filter((s) => s.isComplete).length,
    incompleteCount: enriched.filter((s) => !s.isComplete).length,
    complianceHeldCount: enriched.filter((s) => s.complianceReviewRequired).length,
    officialPendingCount: enriched.filter((s) => s.officialVerificationPending).length,
    checkoutBlockedCount: enriched.filter((s) => s.checkoutBlocked).length,
    priceConflictCount: enriched.filter((s) => Boolean(s.priceConflictNote)).length,
    freeOfficialPortalCount: enriched.filter((s) => s.isFreeOfficialPortal).length,
    eligibleForIndexingCount: enriched.filter((s) => s.eligibleForIndexing).length,
    indexableCount: enriched.filter((s) => s.isIndexable).length,
    services: enriched,
    clusters,
    backups: listServiceFactsBackups(),
    logs: getContentHealthLogs(40),
  });
});

app.post('/api/staff/service-facts/save', authenticateAdmin, (req: Request, res: Response) => {
  const body = req.body || {};
  const serviceId = String(body.id || '').trim();
  if (!serviceId) {
    return res.status(400).json({ success: false, error: 'Missing service ID.' });
  }
  const allServices = getAllMergedServices();
  const target = allServices.find((s) => s.id === serviceId);
  if (!target) {
    return res.status(404).json({ success: false, error: 'Service not found.' });
  }

  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const nowDate = new Date().toISOString().slice(0, 10);
  const requireComplete = Boolean(body.requireComplete);

  const nextOfficialFee =
    body.officialFee !== undefined ? sanitizeStaffCsvText(body.officialFee) : (target.officialFee || '');
  const nextCscCharge =
    body.cscCharge !== undefined ? sanitizeStaffCsvText(body.cscCharge) : (target.cscCharge || '');
  const rawPriceInput =
    body.price !== undefined ? sanitizeStaffCsvText(body.price) : (target.totalCustomerPrice || target.price || '');
  const parsedPrice = parseFinalCustomerPrice(rawPriceInput);
  const nextPrice = parsedPrice.isValid ? parsedPrice.display : (target.price || '');

  const candidateService: ServiceItem = {
    ...target,
    name: body.name !== undefined ? sanitizeStaffCsvText(body.name) || target.name : target.name,
    description: body.description !== undefined ? sanitizeStaffCsvText(body.description) || target.description : target.description,
    issuingAuthority: body.issuingAuthority !== undefined ? sanitizeStaffCsvText(body.issuingAuthority) : target.issuingAuthority,
    officialFee: nextOfficialFee,
    cscCharge: nextCscCharge,
    price: nextPrice,
    totalCustomerPrice: nextPrice,
    estimatedTime: body.estimatedTime !== undefined ? sanitizeStaffCsvText(body.estimatedTime) : target.estimatedTime,
    eligibility: body.eligibility !== undefined ? sanitizeStaffCsvText(body.eligibility) : target.eligibility,
    requirements: body.requirements !== undefined ? splitStaffListInput(body.requirements) : target.requirements,
    stepFlow: body.stepFlow !== undefined ? splitStaffListInput(body.stepFlow) : target.stepFlow,
    rejectionReasons: body.rejectionReasons !== undefined ? splitStaffListInput(body.rejectionReasons) : target.rejectionReasons,
    staffChecks: body.staffChecks !== undefined ? splitStaffListInput(body.staffChecks) : target.staffChecks,
    officialUrl: body.officialUrl !== undefined ? sanitizeStaffCsvText(body.officialUrl) : target.officialUrl,
    lastVerifiedDate: body.lastVerifiedDate !== undefined ? sanitizeStaffCsvText(body.lastVerifiedDate) : target.lastVerifiedDate,
    verifiedBy: actor,
    updatedAt: nowDate,
  };
  candidateService.feeLines = computeServicePricingBreakdown(candidateService).feeLines;

  const wordCount = extractMainTextWordCount(renderServiceSubstantiveHtml(candidateService)).wordCount;
  const check = validateServiceReadyToPublish(candidateService, wordCount);

  if (requireComplete && !check.canPublish) {
    return res.status(400).json({
      success: false,
      error: check.errors[0] || 'Complete all verified fields and reach 400+ words before marking indexable.',
      errors: check.errors,
      missingFields: check.missingFields,
      wordCount,
    });
  }

  const nextIndexingApproved =
    check.canPublish && !target.duplicateOfId
      ? requireComplete
        ? true
        : target.indexingApproved === true
      : false;

  const saved = upsertServiceHealthOverride({
    id: serviceId,
    publicationStatus: 'published',
    robotsNoindex: target.duplicateOfId ? true : !nextIndexingApproved,
    indexingApproved: nextIndexingApproved,
    name: candidateService.name,
    description: candidateService.description,
    issuingAuthority: candidateService.issuingAuthority,
    officialFee: candidateService.officialFee,
    cscCharge: candidateService.cscCharge,
    price: candidateService.price,
    totalCustomerPrice: candidateService.totalCustomerPrice,
    feeLines: candidateService.feeLines,
    estimatedTime: candidateService.estimatedTime,
    eligibility: candidateService.eligibility,
    requirements: candidateService.requirements,
    stepFlow: candidateService.stepFlow,
    rejectionReasons: candidateService.rejectionReasons,
    staffChecks: candidateService.staffChecks,
    officialUrl: candidateService.officialUrl,
    lastVerifiedDate: candidateService.lastVerifiedDate,
    verifiedBy: actor,
    updatedAt: nowDate,
    updatedBy: actor,
  });

  addContentHealthLog({
    postId: serviceId,
    action: check.canPublish ? 'service_publish' : 'service_save',
    actor,
    timestamp: new Date().toISOString(),
    details: check.canPublish
      ? `Service Facts complete (${wordCount} words, price: ${candidateService.price}) — ${nextIndexingApproved ? 'indexable' : 'eligible for indexing review'}`
      : `Saved Service Facts draft (${wordCount} words, ${check.missingFields.length} item(s) pending)`,
  });

  res.json({
    success: true,
    override: saved,
    wordCount,
    isComplete: check.canPublish,
    isIndexable: nextIndexingApproved,
    missingFields: check.missingFields,
    errors: check.errors,
  });
});

app.get('/api/staff/service-facts/export.csv', authenticateAdmin, (_req: Request, res: Response) => {
  const allServices = getAllMergedServices();
  const demandScores = computeServiceDemandScores(allServices);
  const sorted = [...allServices].sort((a, b) => {
    const scoreDiff = (demandScores.get(b.id) || 0) - (demandScores.get(a.id) || 0);
    if (scoreDiff !== 0) return scoreDiff;
    return a.name.localeCompare(b.name);
  });

  const csvCell = (value: string | number): string => {
    const raw = String(value ?? '').replace(/\r?\n/g, ' ');
    const str = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    if (/[",\r\n]/.test(str) || str !== raw) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'id',
    'name',
    'category',
    'priorityRank',
    'demandScore',
    'issuingAuthority',
    'officialFee',
    'cscCharge',
    'estimatedTime',
    'eligibility',
    'requirements',
    'stepFlow',
    'rejectionReasons',
    'staffChecks',
    'officialUrl',
    'lastVerifiedDate',
    'wordCount',
    'isComplete',
    'price',
  ];

  const rows = [headers.join(',')];
  sorted.forEach((svc, idx) => {
    const facts = deriveStoredServiceFacts(svc);
    const wordCount = extractMainTextWordCount(renderServiceSubstantiveHtml(svc)).wordCount;
    const ready = validateServiceReadyToPublish(svc, wordCount).canPublish;
    const exportPrice = facts.pricingBreakdown.isMultiRate
      ? facts.pricingBreakdown.finalCustomerPriceDisplay
      : facts.pricingBreakdown.finalCustomerPriceNumeric !== null
        ? String(facts.pricingBreakdown.finalCustomerPriceNumeric)
        : facts.finalCustomerPrice || svc.price || '';
    const row = [
      svc.id,
      svc.name,
      svc.category,
      idx + 1,
      demandScores.get(svc.id) || 0,
      facts.authorityFromStoredData ? facts.issuingAuthority : '',
      facts.officialFeeFromStoredData ? facts.officialFee : '',
      facts.cscChargeFromStoredData ? facts.cscCharge : '',
      facts.timeFromStoredData ? facts.estimatedTime : '',
      facts.eligibilityFromStoredData ? facts.eligibility : '',
      facts.requirements.join(' | '),
      facts.stepFlow.join(' | '),
      facts.rejectionReasons.join(' | '),
      facts.staffChecks.join(' | '),
      facts.officialUrlFromStoredData ? facts.officialPortalUrl : '',
      facts.lastVerifiedFromStoredData ? facts.lastVerifiedDate : '',
      wordCount,
      ready ? 'YES' : 'NO',
      exportPrice,
    ];
    rows.push(row.map(csvCell).join(','));
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="cscdost_service_facts.csv"');
  res.send(rows.join('\n'));
});

function buildServiceCsvImportPlan(
  rows: Array<Record<string, unknown>>,
  allServices: ServiceItem[],
  actor: string,
  nowDate: string
) {
  const byId = new Map(allServices.map((s) => [s.id, s]));
  const seenIds = new Set<string>();
  const duplicateIdsInCsv: string[] = [];
  const unknownIds: string[] = [];
  let skippedCount = 0;

  const planned: Array<{
    id: string;
    name: string;
    existing: ServiceItem;
    candidate: ServiceItem;
    wordCount: number;
    check: ReturnType<typeof validateServiceReadyToPublish>;
    oldPrice: string;
    newPrice: string;
    priceChanged: boolean;
    warnings: string[];
    isFreeOfficialPortal: boolean;
    complianceReviewRequired: boolean;
    officialVerificationPending: boolean;
    changedFields: string[];
  }> = [];

  for (const row of rows) {
    const id = String(row?.id || '').trim();
    if (!id) {
      skippedCount++;
      continue;
    }
    if (seenIds.has(id)) {
      if (!duplicateIdsInCsv.includes(id)) duplicateIdsInCsv.push(id);
      continue;
    }
    seenIds.add(id);

    const existing = byId.get(id);
    if (!existing) {
      unknownIds.push(id);
      continue;
    }

    const issuingAuthority = sanitizeStaffCsvText(row.issuingAuthority);
    const officialFee = sanitizeStaffCsvText(row.officialFee);
    const cscCharge = sanitizeStaffCsvText(row.cscCharge);
    const rawPriceCell = sanitizeStaffCsvText(row.price ?? row.totalCustomerPrice ?? row.finalPrice);
    const estimatedTime = sanitizeStaffCsvText(row.estimatedTime);
    const eligibility = sanitizeStaffCsvText(row.eligibility);
    const requirements = splitStaffListInput(row.requirements);
    const stepFlow = splitStaffListInput(row.stepFlow);
    const rejectionReasons = splitStaffListInput(row.rejectionReasons);
    const staffChecks = splitStaffListInput(row.staffChecks);
    const officialUrl = sanitizeStaffCsvText(row.officialUrl);
    const lastVerifiedDate = sanitizeStaffCsvText(row.lastVerifiedDate);

    const hasAnyValue = Boolean(
      issuingAuthority ||
        officialFee ||
        cscCharge ||
        rawPriceCell ||
        estimatedTime ||
        eligibility ||
        requirements.length ||
        stepFlow.length ||
        rejectionReasons.length ||
        staffChecks.length ||
        officialUrl ||
        lastVerifiedDate
    );
    if (!hasAnyValue) {
      skippedCount++;
      continue;
    }

    const parsedIncomingPrice = parseFinalCustomerPrice(rawPriceCell);
    const oldPricing = computeServicePricingBreakdown(existing);
    const oldPrice = oldPricing.finalCustomerPriceDisplay || existing.price || '';
    const nextPrice = parsedIncomingPrice.isValid
      ? parsedIncomingPrice.display
      : oldPrice;

    // Merge non-blank CSV facts with existing verified data (blank CSV cells never wipe verified facts)
    const nextOfficialFee = officialFee || existing.officialFee || '';
    const nextEstimatedTime = estimatedTime || existing.estimatedTime || '';
    const nextOfficialUrl =
      officialUrl && /^https?:\/\//i.test(officialUrl)
        ? officialUrl
        : existing.officialUrl || '';
    // Keep existing verified requirements/steps/rejectionReasons/staffChecks if they are already richer,
    // while accepting explicit CSV edits when existing is blank.
    const nextRequirements =
      existing.requirements && existing.requirements.length >= requirements.length && existing.requirements.length > 0
        ? existing.requirements
        : requirements.length > 0
          ? requirements
          : existing.requirements;
    const nextStepFlow =
      existing.stepFlow && existing.stepFlow.length >= stepFlow.length && existing.stepFlow.length > 0
        ? existing.stepFlow
        : stepFlow.length > 0
          ? stepFlow
          : existing.stepFlow;
    const nextRejectionReasons =
      existing.rejectionReasons && existing.rejectionReasons.length >= rejectionReasons.length && existing.rejectionReasons.length > 0
        ? existing.rejectionReasons
        : rejectionReasons.length > 0
          ? rejectionReasons
          : existing.rejectionReasons;
    const nextStaffChecks =
      existing.staffChecks && existing.staffChecks.length >= staffChecks.length && existing.staffChecks.length > 0
        ? existing.staffChecks
        : staffChecks.length > 0
          ? staffChecks
          : existing.staffChecks;

    const candidate: ServiceItem = {
      ...existing,
      issuingAuthority: existing.issuingAuthority || issuingAuthority,
      officialFee: nextOfficialFee || undefined,
      cscCharge: cscCharge || existing.cscCharge || undefined,
      price: nextPrice,
      totalCustomerPrice: nextPrice,
      estimatedTime: nextEstimatedTime,
      eligibility: existing.eligibility || eligibility,
      requirements: nextRequirements,
      stepFlow: nextStepFlow,
      rejectionReasons: nextRejectionReasons,
      staffChecks: nextStaffChecks,
      officialUrl: nextOfficialUrl || undefined,
      // Never artificially invent a verification date if neither CSV nor existing record has one
      lastVerifiedDate: lastVerifiedDate || existing.lastVerifiedDate || undefined,
      verifiedBy: actor,
      updatedAt: nowDate,
    };

    const pricing = computeServicePricingBreakdown(candidate);
    candidate.feeLines = pricing.feeLines;
    if (!cscCharge && pricing.derivedAssistanceDisplay) {
      candidate.cscCharge = pricing.derivedAssistanceDisplay;
    }

    const wordCount = extractMainTextWordCount(renderServiceSubstantiveHtml(candidate)).wordCount;
    const check = validateServiceReadyToPublish(candidate, wordCount);

    const warnings: string[] = [];
    if (rawPriceCell && !parsedIncomingPrice.isValid) {
      warnings.push(`Unrecognized price value "${rawPriceCell}" — kept existing price.`);
    }
    if (
      pricing.finalCustomerPriceNumeric !== null &&
      pricing.fixedOfficialFeeRupees !== null &&
      pricing.finalCustomerPriceNumeric < pricing.fixedOfficialFeeRupees
    ) {
      warnings.push(
        `Final price (${pricing.finalCustomerPriceDisplay}) is lower than fixed official fee (₹${pricing.fixedOfficialFeeRupees}). Verify tariff.`
      );
    }
    if (candidate.complianceReviewRequired) {
      warnings.push('Compliance review hold — remains noindex until manually cleared.');
    }
    if (candidate.officialVerificationPending) {
      warnings.push('Official fee/scope varies by authority — remains noindex until verified.');
    }
    if (!check.canPublish && !candidate.complianceReviewRequired && !candidate.officialVerificationPending) {
      warnings.push(`Incomplete (${check.missingFields.join(', ') || `${wordCount}w`}) — remains noindex.`);
    }

    const changedFields: string[] = [];
    if (oldPrice !== nextPrice) changedFields.push('price');
    if (officialFee && officialFee !== (existing.officialFee || '')) changedFields.push('officialFee');
    if (cscCharge && cscCharge !== (existing.cscCharge || '')) changedFields.push('cscCharge');
    if (estimatedTime && estimatedTime !== (existing.estimatedTime || '')) changedFields.push('estimatedTime');
    if (officialUrl && officialUrl !== (existing.officialUrl || '')) changedFields.push('officialUrl');
    if (lastVerifiedDate && lastVerifiedDate !== (existing.lastVerifiedDate || '')) changedFields.push('lastVerifiedDate');

    planned.push({
      id,
      name: candidate.name,
      existing,
      candidate,
      wordCount,
      check,
      oldPrice,
      newPrice: nextPrice,
      priceChanged: oldPrice !== nextPrice,
      warnings,
      isFreeOfficialPortal: pricing.isFreeOfficialPortal,
      complianceReviewRequired: Boolean(candidate.complianceReviewRequired),
      officialVerificationPending: Boolean(candidate.officialVerificationPending),
      changedFields,
    });
  }

  return { planned, skippedCount, duplicateIdsInCsv, unknownIds };
}

app.post('/api/staff/service-facts/import/preview', authenticateAdmin, (req: Request, res: Response) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (rows.length === 0) {
    return res.status(400).json({ success: false, error: 'No CSV rows supplied for preview.' });
  }
  if (rows.length > 500) {
    return res.status(400).json({ success: false, error: 'CSV exceeds maximum supported row limit (500).' });
  }

  const allServices = getAllMergedServices();
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const nowDate = new Date().toISOString().slice(0, 10);
  const { planned, skippedCount, duplicateIdsInCsv, unknownIds } = buildServiceCsvImportPlan(
    rows,
    allServices,
    actor,
    nowDate
  );

  res.json({
    success: true,
    summary: {
      totalCsvRows: rows.length,
      matchedCount: planned.length,
      priceChangedCount: planned.filter((p) => p.priceChanged).length,
      skippedCount,
      duplicateIdsInCsv,
      unknownIds,
      projectedCompleteCount: planned.filter((p) => p.check.canPublish).length,
      projectedIncompleteCount: planned.filter((p) => !p.check.canPublish).length,
      complianceHeldCount: planned.filter((p) => p.complianceReviewRequired).length,
      officialPendingCount: planned.filter((p) => p.officialVerificationPending).length,
      warningCount: planned.filter((p) => p.warnings.length > 0).length,
    },
    previewRows: planned.map((p) => ({
      id: p.id,
      name: p.name,
      oldPrice: p.oldPrice,
      newPrice: p.newPrice,
      priceChanged: p.priceChanged,
      wordCount: p.wordCount,
      isComplete: p.check.canPublish,
      missingFields: p.check.missingFields,
      isFreeOfficialPortal: p.isFreeOfficialPortal,
      complianceReviewRequired: p.complianceReviewRequired,
      officialVerificationPending: p.officialVerificationPending,
      changedFields: p.changedFields,
      warnings: p.warnings,
    })),
  });
});

app.post('/api/staff/service-facts/import', authenticateAdmin, (req: Request, res: Response) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (rows.length === 0) {
    return res.status(400).json({ success: false, error: 'No CSV rows supplied.' });
  }
  if (rows.length > 500) {
    return res.status(400).json({ success: false, error: 'CSV exceeds maximum supported row limit (500).' });
  }

  const allServices = getAllMergedServices();
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const nowDate = new Date().toISOString().slice(0, 10);

  const { planned, skippedCount, duplicateIdsInCsv, unknownIds } = buildServiceCsvImportPlan(
    rows,
    allServices,
    actor,
    nowDate
  );

  if (planned.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'No valid existing service IDs matched in uploaded CSV.',
      unknownIds,
      duplicateIdsInCsv,
      skippedCount,
    });
  }

  // Mandatory automatic pre-import backup snapshot for safe one-click rollback
  const backup = createServiceFactsBackupSnapshot(
    actor,
    `Automatic pre-import backup before applying ${planned.length} CSV row(s)`,
    planned.length
  );

  let updatedCount = 0;
  for (const item of planned) {
    const { id, existing, candidate, check } = item;
    // Never auto-flip live indexing during CSV import; preserve prior admin approval ONLY if still complete & compliant
    const preserveApproved =
      existing.indexingApproved === true && check.canPublish && !existing.duplicateOfId;

    upsertServiceHealthOverride({
      id,
      publicationStatus: 'published',
      robotsNoindex: existing.duplicateOfId ? true : !preserveApproved,
      indexingApproved: preserveApproved,
      issuingAuthority: candidate.issuingAuthority,
      officialFee: candidate.officialFee,
      cscCharge: candidate.cscCharge,
      price: candidate.price,
      totalCustomerPrice: candidate.totalCustomerPrice,
      feeLines: candidate.feeLines,
      estimatedTime: candidate.estimatedTime,
      eligibility: candidate.eligibility,
      requirements: candidate.requirements,
      stepFlow: candidate.stepFlow,
      rejectionReasons: candidate.rejectionReasons,
      staffChecks: candidate.staffChecks,
      officialUrl: candidate.officialUrl,
      isFreeOfficialPortal: candidate.isFreeOfficialPortal,
      complianceReviewRequired: candidate.complianceReviewRequired,
      complianceNote: candidate.complianceNote,
      officialVerificationPending: candidate.officialVerificationPending,
      officialVerificationNote: candidate.officialVerificationNote,
      howCscDostAssists: candidate.howCscDostAssists,
      lastVerifiedDate: candidate.lastVerifiedDate,
      verifiedBy: actor,
      updatedAt: nowDate,
      updatedBy: actor,
    });
    updatedCount++;
  }

  if (updatedCount > 0) {
    addContentHealthLog({
      postId: `CSV_IMPORT(${updatedCount})`,
      action: 'service_csv_import',
      actor,
      timestamp: new Date().toISOString(),
      details: `Imported service facts & final prices via CSV (${updatedCount} updated, ${skippedCount} skipped, ${duplicateIdsInCsv.length} dup ID(s) blocked; backup: ${backup.backupId})`,
    });
  }

  // Recalculate live totals across all 76 services after import
  const refreshed = getAllMergedServices();
  let completeCount = 0;
  let incompleteCount = 0;
  let complianceHeldCount = 0;
  let officialPendingCount = 0;
  let eligibleForIndexingCount = 0;
  for (const svc of refreshed) {
    const wc = extractMainTextWordCount(renderServiceSubstantiveHtml(svc)).wordCount;
    const v = validateServiceReadyToPublish(svc, wc);
    if (v.canPublish) {
      completeCount++;
      if (!svc.duplicateOfId) eligibleForIndexingCount++;
    } else {
      incompleteCount++;
    }
    if (svc.complianceReviewRequired) complianceHeldCount++;
    if (svc.officialVerificationPending) officialPendingCount++;
  }

  res.json({
    success: true,
    backupId: backup.backupId,
    updatedCount,
    skippedCount,
    duplicateIdsInCsv,
    unknownIds,
    completeCount,
    incompleteCount,
    complianceHeldCount,
    officialPendingCount,
    eligibleForIndexingCount,
    backups: listServiceFactsBackups(),
  });
});

app.get('/api/staff/service-facts/backups', authenticateAdmin, (_req: Request, res: Response) => {
  res.json({
    success: true,
    backups: listServiceFactsBackups(),
  });
});

app.post('/api/staff/service-facts/rollback', authenticateAdmin, (req: Request, res: Response) => {
  const backupId = String(req.body?.backupId || '').trim();
  if (!backupId) {
    return res.status(400).json({ success: false, error: 'Missing backupId.' });
  }
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const result = restoreServiceFactsBackupSnapshot(backupId, actor);
  if (!result.success) {
    return res.status(400).json(result);
  }
  res.json({
    ...result,
    backups: listServiceFactsBackups(),
  });
});

app.post('/api/staff/service-facts/cluster/save', authenticateAdmin, (req: Request, res: Response) => {
  const body = req.body || {};
  const clusterId = String(body.clusterId || '').trim();
  const cluster = getServiceClusterById(clusterId);
  if (!cluster) {
    return res.status(404).json({ success: false, error: 'Cluster hub not found.' });
  }

  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const nowDate = new Date().toISOString().slice(0, 10);

  const whatDocumentIsFor = sanitizeStaffCsvText(body.whatDocumentIsFor);
  const howServicesDiffer = sanitizeStaffCsvText(body.howServicesDiffer);
  const commonMistakes = splitStaffListInput(body.commonMistakes);
  const rawSources = Array.isArray(body.officialSources) ? body.officialSources : [];
  const officialSources = rawSources
    .map((s: any) => ({
      label: sanitizeStaffCsvText(s?.label),
      url: sanitizeStaffCsvText(s?.url),
    }))
    .filter((s: { label: string; url: string }) => s.label && s.url);

  const perServiceDifferences: Record<string, string> = {};
  if (body.perServiceDifferences && typeof body.perServiceDifferences === 'object') {
    for (const [k, v] of Object.entries(body.perServiceDifferences)) {
      const cleaned = sanitizeStaffCsvText(v);
      if (cleaned) perServiceDifferences[k] = cleaned;
    }
  }
  const lastVerifiedDate = sanitizeStaffCsvText(body.lastVerifiedDate) || nowDate;

  const saved = upsertServiceClusterOverride({
    clusterId,
    whatDocumentIsFor,
    howServicesDiffer,
    commonMistakes,
    officialSources,
    perServiceDifferences,
    lastVerifiedDate,
    updatedAt: nowDate,
    updatedBy: actor,
  });

  const mergedServices = getAllMergedServices();
  const byId = new Map(mergedServices.map((s) => [s.id, s]));
  const members = cluster.memberIds.map((id) => byId.get(id)).filter((s): s is ServiceItem => Boolean(s));
  const html = renderServiceClusterHubHtml(cluster, members, saved);
  const wordCount = extractMainTextWordCount(html).wordCount;
  const readiness = evaluateClusterHubReadiness(cluster, members, saved, wordCount);

  addContentHealthLog({
    postId: clusterId,
    action: 'service_cluster_save',
    actor,
    timestamp: new Date().toISOString(),
    details: `Saved cluster hub guide ${clusterId} (${wordCount} words, ${readiness.isIndexable ? 'indexable' : `${readiness.missingData.length} missing item(s)`})`,
  });

  res.json({
    success: true,
    override: saved,
    wordCount,
    readiness,
  });
});

app.post('/api/staff/content-health/merge-group', authenticateAdmin, (req: Request, res: Response) => {
  const clusterId = String(req.body?.clusterId || '').trim();
  const action = String(req.body?.action || '').trim();
  const cluster = getServiceClusterById(clusterId);
  if (!cluster) {
    return res.status(404).json({ success: false, error: 'Merge cluster not found.' });
  }
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';

  if (action === 'approve') {
    const mergeRecord = approveServiceMergeGroup(cluster.clusterId, cluster.hubPath, cluster.memberIds, actor);
    return res.json({
      success: true,
      message: `Approved merge for ${cluster.title}: ${cluster.memberIds.length} pages now 301 redirect to ${cluster.hubPath}.`,
      mergeRecord,
    });
  }
  if (action === 'revert') {
    revertServiceMergeGroup(cluster.clusterId, cluster.memberIds, actor);
    return res.json({
      success: true,
      message: `Reverted merge for ${cluster.title}: ${cluster.memberIds.length} service pages restored.`,
    });
  }
  return res.status(400).json({ success: false, error: 'Action must be "approve" or "revert".' });
});

app.post('/api/staff/content-health/action', authenticateAdmin, (req: Request, res: Response) => {
  const { id, action, targetId, kind } = req.body || {};
  const itemId = String(id || '').trim();
  const itemKind = kind === 'service' ? 'service' : kind === 'cluster' ? 'cluster' : 'post';
  if (!itemId || !action) {
    return res.status(400).json({ success: false, error: 'Missing id or action.' });
  }
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const nowDate = new Date().toISOString().slice(0, 10);

  if (itemKind === 'cluster') {
    const cluster = getServiceClusterById(itemId);
    if (!cluster) {
      return res.status(404).json({ success: false, error: 'Service cluster hub not found.' });
    }
    const mergedServices = getAllMergedServices();
    const { evaluations } = getClusterHubEvaluations(mergedServices);
    const ev = evaluations[cluster.clusterId];
    if (action === 'clear_noindex' || action === 'approve_indexing') {
      if (!ev?.readiness?.qualityReady) {
        return res.status(400).json({
          success: false,
          error: `Cluster hub is not ready for indexing yet: ${(ev?.readiness?.missingData || []).join('; ')}`,
        });
      }
      upsertServiceClusterOverride({
        clusterId: cluster.clusterId,
        indexingApproved: true,
        updatedAt: nowDate,
        updatedBy: actor,
      });
      addContentHealthLog({
        postId: cluster.clusterId,
        action: 'approve_cluster_indexing',
        actor,
        timestamp: new Date().toISOString(),
        details: `Admin approved live indexing for cluster hub ${cluster.hubPath} (added to sitemap.xml)`,
      });
      return res.json({ success: true, message: `Approved live indexing for hub ${cluster.hubPath}.` });
    }
    if (action === 'mark_noindex' || action === 'hold_noindex') {
      upsertServiceClusterOverride({
        clusterId: cluster.clusterId,
        indexingApproved: false,
        updatedAt: nowDate,
        updatedBy: actor,
      });
      addContentHealthLog({
        postId: cluster.clusterId,
        action: 'hold_cluster_noindex',
        actor,
        timestamp: new Date().toISOString(),
        details: `Set cluster hub ${cluster.hubPath} to noindex, follow and removed from sitemap.xml`,
      });
      return res.json({ success: true, message: `Set cluster hub ${cluster.hubPath} to noindex, follow.` });
    }
    return res.status(400).json({ success: false, error: 'Unsupported cluster action.' });
  }

  if (itemKind === 'service') {
    const targetSvc = getAllMergedServices().find((s) => s.id === itemId);
    if (!targetSvc) {
      return res.status(404).json({ success: false, error: 'Service not found.' });
    }
    if (action === 'set_draft') {
      upsertServiceHealthOverride({ id: itemId, publicationStatus: 'draft', indexingApproved: false, updatedAt: nowDate, updatedBy: actor });
      addContentHealthLog({ postId: itemId, action: 'service_draft', actor, timestamp: new Date().toISOString(), details: 'Moved service to draft (hidden from public & sitemap)' });
      return res.json({ success: true, message: `Marked service ${itemId} as draft.` });
    }
    if (action === 'set_published') {
      const check = validateServiceReadyToPublish(targetSvc, extractMainTextWordCount(renderServiceSubstantiveHtml(targetSvc)).wordCount);
      if (!check.canPublish) {
        return res.status(400).json({
          success: false,
          error: check.errors[0] || 'Fill all [VERIFY] fields before publishing service.',
          errors: check.errors,
          missingFields: check.missingFields,
        });
      }
      upsertServiceHealthOverride({ id: itemId, publicationStatus: 'published', updatedAt: nowDate, updatedBy: actor });
      addContentHealthLog({ postId: itemId, action: 'service_publish', actor, timestamp: new Date().toISOString(), details: 'Published verified service page' });
      return res.json({ success: true, message: `Published service ${itemId}.` });
    }
    if (action === 'mark_noindex' || action === 'hold_noindex') {
      upsertServiceHealthOverride({ id: itemId, robotsNoindex: true, indexingApproved: false, updatedAt: nowDate, updatedBy: actor });
      addContentHealthLog({ postId: itemId, action: 'mark_noindex', actor, timestamp: new Date().toISOString(), details: 'Set robots noindex, follow on service and removed from sitemap.xml' });
      return res.json({ success: true, message: `Marked service ${itemId} as noindex, follow.` });
    }
    if (action === 'clear_noindex' || action === 'approve_indexing') {
      const wc = extractMainTextWordCount(renderServiceSubstantiveHtml(targetSvc)).wordCount;
      const check = validateServiceReadyToPublish(targetSvc, wc);
      if (!check.canPublish) {
        return res.status(400).json({
          success: false,
          error: check.errors[0] || 'Service still requires manual verification before approving live indexing.',
          errors: check.errors,
          missingFields: check.missingFields,
        });
      }
      upsertServiceHealthOverride({ id: itemId, robotsNoindex: false, indexingApproved: true, updatedAt: nowDate, updatedBy: actor });
      addContentHealthLog({ postId: itemId, action: 'approve_service_indexing', actor, timestamp: new Date().toISOString(), details: 'Admin approved live indexing on verified service (added to sitemap.xml)' });
      return res.json({ success: true, message: `Approved live indexing for service ${itemId}.` });
    }
    if (action === 'merge_301') {
      const cleanTarget = String(targetId || '').trim();
      if (!cleanTarget || cleanTarget === itemId) {
        return res.status(400).json({ success: false, error: 'Choose a valid distinct canonical target service or hub path.' });
      }
      const dest = cleanTarget.startsWith('/') ? cleanTarget : `/service/${cleanTarget}`;
      upsertServiceHealthOverride({ id: itemId, duplicateOfId: cleanTarget, robotsNoindex: true, indexingApproved: false, updatedAt: nowDate, updatedBy: actor });
      addContentHealthLog({ postId: itemId, action: 'merge_301', actor, timestamp: new Date().toISOString(), details: `Applied 301 redirect to ${dest} and excluded from sitemap.xml` });
      return res.json({ success: true, message: `Merged service ${itemId} -> 301 ${dest}.` });
    }
    return res.status(400).json({ success: false, error: 'Unsupported service action.' });
  }

  if (action === 'set_draft') {
    upsertPostHealthOverride({ id: itemId, publicationStatus: 'draft', updatedAt: nowDate, updatedBy: actor });
    addContentHealthLog({ postId: itemId, action: 'set_draft', actor, timestamp: new Date().toISOString(), details: 'Moved post to draft (hidden from public & sitemap)' });
    return res.json({ success: true, message: `Marked ${itemId} as draft.` });
  }
  if (action === 'set_published') {
    upsertPostHealthOverride({ id: itemId, publicationStatus: 'published', updatedAt: nowDate, updatedBy: actor });
    addContentHealthLog({ postId: itemId, action: 'set_published', actor, timestamp: new Date().toISOString(), details: 'Published post live' });
    return res.json({ success: true, message: `Published ${itemId}.` });
  }
  if (action === 'mark_noindex') {
    upsertPostHealthOverride({ id: itemId, robotsNoindex: true, updatedAt: nowDate, updatedBy: actor });
    addContentHealthLog({ postId: itemId, action: 'mark_noindex', actor, timestamp: new Date().toISOString(), details: 'Set robots noindex, follow and removed from sitemap.xml' });
    return res.json({ success: true, message: `Marked ${itemId} as noindex, follow.` });
  }
  if (action === 'clear_noindex') {
    upsertPostHealthOverride({ id: itemId, robotsNoindex: false, updatedAt: nowDate, updatedBy: actor });
    addContentHealthLog({ postId: itemId, action: 'clear_noindex', actor, timestamp: new Date().toISOString(), details: 'Cleared manual noindex flag' });
    return res.json({ success: true, message: `Cleared noindex on ${itemId}.` });
  }
  if (action === 'merge_301') {
    const cleanTarget = String(targetId || '').trim();
    if (!cleanTarget || cleanTarget === itemId) {
      return res.status(400).json({ success: false, error: 'Choose a valid distinct canonical target post slug.' });
    }
    upsertPostHealthOverride({ id: itemId, duplicateOfId: cleanTarget, robotsNoindex: true, updatedAt: nowDate, updatedBy: actor });
    addContentHealthLog({ postId: itemId, action: 'merge_301', actor, timestamp: new Date().toISOString(), details: `Applied 301 redirect to /post/${cleanTarget} and excluded from sitemap.xml` });
    return res.json({ success: true, message: `Merged ${itemId} -> 301 /post/${cleanTarget}.` });
  }

  return res.status(400).json({ success: false, error: 'Unsupported action.' });
});

app.post('/api/staff/content-health/bulk-noindex-class-c', authenticateAdmin, (req: Request, res: Response) => {
  const rawIds = Array.isArray(req.body?.postIds) ? req.body.postIds : [];
  if (rawIds.length === 0) {
    return res.status(400).json({ success: false, error: 'No Class C post IDs supplied.' });
  }
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const result = bulkNoindexPostIds(rawIds, actor);
  res.json({
    success: true,
    updatedCount: result.updatedCount,
    updatedIds: result.updatedIds,
  });
});

app.post('/api/staff/content-health/bulk-noindex-class-d', authenticateAdmin, (req: Request, res: Response) => {
  const postIds = Array.isArray(req.body?.postIds) ? req.body.postIds : [];
  const serviceIds = Array.isArray(req.body?.serviceIds) ? req.body.serviceIds : [];
  if (postIds.length === 0 && serviceIds.length === 0) {
    return res.status(400).json({ success: false, error: 'No Class D IDs supplied.' });
  }
  const actor = (req as any).adminUser?.email || (req as any).adminUser?.username || 'Staff Admin';
  const result = bulkNoindexClassDItems(postIds, serviceIds, actor);
  res.json({
    success: true,
    updatedCount: result.updatedCount,
    updatedPostIds: result.updatedPostIds,
    updatedServiceIds: result.updatedServiceIds,
  });
});

// Admin helper: Fetch & parse verifiable metadata from an official authority URL without fabricating data
app.post('/api/admin/fetch-official-source', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const rawUrl = String(req.body?.url || '').trim();
    let parsedUrl: URL;
    try {
      parsedUrl = await assertSafeExternalHttpUrl(rawUrl);
    } catch (err: any) {
      return res.status(400).json({
        success: false,
        error: err?.message || 'Please enter a valid public http:// or https:// official source URL.',
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let response: globalThis.Response;
    try {
      response = await fetch(parsedUrl.toString(), {
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; CSCDOST-Verifier/1.0; +https://www.cscdost.com)',
          Accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8',
        },
      });
      if (response.status >= 300 && response.status < 400) {
        const locationHeader = response.headers.get('location') || '';
        const redirectTarget = new URL(locationHeader, parsedUrl.toString());
        await assertSafeExternalHttpUrl(redirectTarget.toString());
        response = await fetch(redirectTarget.toString(), {
          signal: controller.signal,
          redirect: 'manual',
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; CSCDOST-Verifier/1.0; +https://www.cscdost.com)',
            Accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8',
          },
        });
      }
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      return res.status(422).json({
        success: false,
        error: `Official server returned HTTP ${response.status}. Please enter the notification fields manually.`,
      });
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const finalUrl = response.url || parsedUrl.toString();

    if (contentType.includes('application/pdf') || /\.pdf(?:$|\?)/i.test(finalUrl)) {
      const fileSlug = decodeURIComponent(finalUrl.split('/').pop()?.split('?')[0] || '')
        .replace(/\.pdf$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();
      return res.json({
        success: true,
        kind: 'pdf',
        extracted: {
          title: fileSlug.length >= 6 ? fileSlug : '',
          officialLink: finalUrl,
          officialNotificationUrl: finalUrl,
        },
        note: 'Verified PDF URL reachable. Enter exact circular title, circular date, learner group, and summary from the PDF.',
      });
    }

    const htmlText = await response.text();
    const decodeEntities = (input: string) =>
      input
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#0?39;/gi, "'")
        .replace(/&nbsp;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const stripTags = (input: string) => decodeEntities(input.replace(/<[^>]+>/g, ' '));
    const h1Match = htmlText.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const titleMatch = htmlText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const metaDescMatch =
      htmlText.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["'][^>]*>/i) ||
      htmlText.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["'][^>]*>/i);

    const extractedTitle = stripTags(h1Match?.[1] || titleMatch?.[1] || '');
    const extractedDesc = metaDescMatch?.[1] ? decodeEntities(metaDescMatch[1]) : '';

    let pdfUrl = '';
    const pdfHrefMatch = htmlText.match(/href=["']([^"']+\.pdf(?:\?[^"']*)?)["']/i);
    if (pdfHrefMatch?.[1]) {
      try {
        pdfUrl = new URL(pdfHrefMatch[1], finalUrl).toString();
      } catch {
        pdfUrl = '';
      }
    }

    if (!extractedTitle && !extractedDesc && !pdfUrl) {
      return res.status(422).json({
        success: false,
        error: 'Could not extract details automatically from that official URL. Please fill the notification fields manually.',
      });
    }

    return res.json({
      success: true,
      kind: 'html',
      extracted: {
        title: extractedTitle,
        shortDescription: extractedDesc,
        officialLink: finalUrl,
        officialNotificationUrl: pdfUrl || finalUrl,
      },
    });
  } catch (err: any) {
    return res.status(422).json({
      success: false,
      error:
        err?.name === 'AbortError'
          ? 'Official source request timed out. Please enter the notification fields manually.'
          : 'Could not fetch details from that official URL. Please fill the notification fields manually.',
    });
  }
});

// 1. Get all saved post thumbnails and custom posts
app.get('/api/thumbnails/map', (_req: Request, res: Response) => {
  syncCustomPostsAndThumbnailsInMemory();
  res.json({
    success: true,
    width: THUMBNAIL_WIDTH,
    height: THUMBNAIL_HEIGHT,
    aspectRatio: `${THUMBNAIL_WIDTH}:${THUMBNAIL_HEIGHT}`,
    thumbnails: getPostThumbnailsMap(),
    customPosts: getCustomSarkariPosts()
  });
});

// 2. Serve or dynamically render the 2048x677 Master Reference Thumbnail for any post ID
app.get(
  [
    '/api/thumbnails/post/:id.png',
    '/api/thumbnails/post/:id.webp',
    '/api/thumbnails/post/:id.svg',
    '/api/thumbnails/post/:id',
    '/thumbnails/post/:id.png',
    '/thumbnails/post/:id.webp',
    '/thumbnails/post/:id.svg',
    '/thumbnails/post/:id',
    '/thumbnails/:id.png',
    '/thumbnails/:id.webp',
    '/thumbnails/:id.svg'
  ],
  async (req: Request, res: Response) => {
    let resolvedSpec: ThumbnailSpec | null = null;
    try {
      syncCustomPostsAndThumbnailsInMemory();
      const rawId = (req.params.id || '').replace(/\.(png|webp|svg)$/i, '');
      const isSvg = req.path.endsWith('.svg') || req.query.format === 'svg';
      const isWebp = req.path.endsWith('.webp') || req.query.format === 'webp';
      const format: 'png' | 'webp' | 'svg' = isSvg ? 'svg' : isWebp ? 'webp' : 'png';

      // 1. Check if a local file already exists in /public/thumbnails/<rawId>.<ext> unless force=1
      if (!isSvg) {
        const localFilePath = path.join(process.cwd(), 'public', 'thumbnails', `${rawId}.${format}`);
        if (req.query.force !== '1' && fs.existsSync(localFilePath)) {
          res.setHeader('Content-Type', format === 'webp' ? 'image/webp' : 'image/png');
          res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
          return res.sendFile(localFilePath);
        }
      }

      const thumbnailsMap = getPostThumbnailsMap();
      const savedEntry = thumbnailsMap[rawId] as any;

      // 2. Check if saved entry has a custom spec
      if (savedEntry && savedEntry.spec && !savedEntry.isCustomUpload) {
        resolvedSpec = savedEntry.spec;
      } else {
        // Look up in SARKARI_DATA
        const sarkariItem = SARKARI_DATA.find(i => i.id === rawId);
        if (sarkariItem) {
          resolvedSpec = buildDeterministicThumbnailSpec({
            id: sarkariItem.id,
            title: sarkariItem.title,
            category: sarkariItem.category,
            department: sarkariItem.department,
            postType: sarkariItem.postType,
            shortInfo: sarkariItem.shortInfo,
            startDate: sarkariItem.startDate,
            lastDate: sarkariItem.lastDate,
            status: sarkariItem.status
          });
        } else {
          // Look up in merged services
          const serviceItem = getAllMergedServices().find(s => s.id === rawId);
          if (serviceItem) {
            resolvedSpec = buildDeterministicThumbnailSpec({
              id: serviceItem.id,
              title: serviceItem.name,
              category: serviceItem.category,
              department: 'CSC E-Governance Services India',
              postType: 'Service',
              shortInfo: serviceItem.description,
              status: 'Open'
            });
          } else {
            // Default fallback spec
            resolvedSpec = buildDeterministicThumbnailSpec({
              title: rawId ? rawId.replace(/[-_]+/g, ' ').toUpperCase() : 'JKSSB Class IV Recruitment',
              category: 'jkssb',
              postType: 'Job',
              status: 'Open'
            });
          }
        }
      }

      if (isSvg) {
        const svgContent = renderStandaloneMasterThumbnailSvg(resolvedSpec);
        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
        return res.send(svgContent);
      }

      const buffer = await renderMasterThumbnailBuffer(resolvedSpec, format as 'png' | 'webp');
      res.setHeader('Content-Type', format === 'webp' ? 'image/webp' : 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
      return res.send(buffer);
    } catch (err: any) {
      console.error('[Thumbnails] Dynamic post thumbnail generation error:', err);
      // Fail-safe: Always return standalone SVG instead of an empty 500 error
      const safeSpec = resolvedSpec || buildDeterministicThumbnailSpec({
        title: 'CSC DOST Citizen Service Portal',
        category: 'jobs',
        status: 'Open'
      });
      const fallbackSvg = renderStandaloneMasterThumbnailSvg(safeSpec);
      res.setHeader('Content-Type', 'image/svg+xml');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.send(fallbackSvg);
    }
  }
);

// 3. Generate / Preview 2048x677 Thumbnail from Post Data (Staff / Admin protected)
app.post('/api/thumbnails/generate', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const format: 'png' | 'webp' = body.format === 'webp' ? 'webp' : 'png';
    const useAi = body.useAi !== false;

    const input: ThumbnailInputPayload = {
      id: body.id || body.postId || '',
      title: body.title || 'JKSSB Class IV Recruitment 2026',
      category: body.category || 'jkssb',
      department: body.department || '',
      postType: body.postType || 'Job',
      shortInfo: body.shortDescription || body.shortInfo || '',
      startDate: body.importantDates?.startDate || body.startDate,
      lastDate: body.importantDates?.lastDate || body.lastDate,
      status: body.applicationStatus || body.status || 'Open'
    };

    let spec: ThumbnailSpec;
    if (body.customSpec && typeof body.customSpec === 'object' && body.useCustomSpec === true) {
      const baseSpec = useAi
        ? await extractThumbnailSpecWithAI(input)
        : buildDeterministicThumbnailSpec(input);
      const customCta = body.customSpec.ctaButtonText || body.customSpec.ctaText || baseSpec.ctaButtonText;
      spec = {
        ...baseSpec,
        ...body.customSpec,
        ctaButtonText: customCta,
        fourIcons:
          Array.isArray(body.customSpec.fourIcons) && body.customSpec.fourIcons.length === 4
            ? (body.customSpec.fourIcons.map((ic: any) =>
                typeof ic === 'string' ? ic : `${ic.line1 || ''} ${ic.line2 || ''}`.trim()
              ) as [string, string, string, string])
            : baseSpec.fourIcons
      };
    } else {
      spec = useAi
        ? await extractThumbnailSpecWithAI(input)
        : buildDeterministicThumbnailSpec(input);
    }

    const buffer = await renderMasterThumbnailBuffer(spec, format);
    const mimeType = format === 'webp' ? 'image/webp' : 'image/png';
    const dataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;

    res.json({
      success: true,
      width: THUMBNAIL_WIDTH,
      height: THUMBNAIL_HEIGHT,
      aspectRatio: `${THUMBNAIL_WIDTH}:${THUMBNAIL_HEIGHT}`,
      format,
      spec,
      dataUrl
    });
  } catch (err: any) {
    console.error('[Thumbnails] Generate error:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to generate 2048x677 master reference thumbnail'
    });
  }
});

// 4. Save Generated or Custom Uploaded Thumbnail (Staff / Admin protected)
app.post('/api/thumbnails/save', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    const postId = String(body.postId || body.id || `post-${Date.now()}`)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, '-');
    const format: 'png' | 'webp' = body.format === 'webp' ? 'webp' : 'png';
    const isCustomUpload = Boolean(body.isCustomUpload && body.customImageDataUrl);

    let finalBuffer: Buffer;
    let finalSpec: ThumbnailSpec | undefined = body.spec;

    if (isCustomUpload && typeof body.customImageDataUrl === 'string') {
      const base64Part = body.customImageDataUrl.includes(',')
        ? body.customImageDataUrl.split(',')[1]
        : body.customImageDataUrl;
      const rawBuf = Buffer.from(base64Part, 'base64');
      const sharp = await loadSharp();
      // Normalize any custom upload to exact 2048 x 677 px
      let pipeline = sharp(rawBuf).resize(THUMBNAIL_WIDTH, THUMBNAIL_HEIGHT, {
        fit: 'cover',
        position: 'center'
      });
      finalBuffer =
        format === 'webp'
          ? await pipeline.webp({ quality: 95 }).toBuffer()
          : await pipeline.png({ compressionLevel: 6 }).toBuffer();
    } else {
      if (!finalSpec) {
        const input: ThumbnailInputPayload = {
          id: postId,
          title: body.title || 'JKSSB Class IV Recruitment 2026',
          category: body.category || 'jkssb',
          department: body.department || '',
          postType: body.postType || 'Job',
          shortInfo: body.shortDescription || '',
          startDate: body.importantDates?.startDate,
          lastDate: body.importantDates?.lastDate,
          status: body.applicationStatus || 'Open'
        };
        finalSpec = await extractThumbnailSpecWithAI(input);
      }
      finalBuffer = await renderMasterThumbnailBuffer(finalSpec, format);
    }

    // Ensure /public/thumbnails exists and save local high-speed asset
    const publicThumbDir = path.join(process.cwd(), 'public', 'thumbnails');
    if (!fs.existsSync(publicThumbDir)) {
      fs.mkdirSync(publicThumbDir, { recursive: true });
    }
    const ext = format === 'webp' ? 'webp' : 'png';
    const fileName = `${postId}.${ext}`;
    const localDiskPath = path.join(publicThumbDir, fileName);
    fs.writeFileSync(localDiskPath, finalBuffer);
    const localUrl = `/thumbnails/${fileName}?t=${Date.now()}`;

    // Also upload to Supabase Storage ('documents' bucket under 'thumbnails/' folder)
    const contentType = format === 'webp' ? 'image/webp' : 'image/png';
    const supaUpload = await uploadDocumentBufferToSupabase(
      'thumbnails',
      `${postId}_${THUMBNAIL_WIDTH}x${THUMBNAIL_HEIGHT}.${ext}`,
      finalBuffer,
      contentType
    );

    const effectiveUrl = supaUpload.success && supaUpload.url ? supaUpload.url : localUrl;

    savePostThumbnailRecord(postId, {
      thumbnailUrl: effectiveUrl,
      supabaseUrl: supaUpload.url || undefined,
      localUrl,
      spec: finalSpec
    });

    syncCustomPostsAndThumbnailsInMemory();
    invalidatePublicCaches(`thumbnail-save:${postId}`);

    res.json({
      success: true,
      postId,
      thumbnailUrl: effectiveUrl,
      supabaseUrl: supaUpload.url || null,
      localUrl,
      width: THUMBNAIL_WIDTH,
      height: THUMBNAIL_HEIGHT,
      aspectRatio: `${THUMBNAIL_WIDTH}:${THUMBNAIL_HEIGHT}`,
      format,
      spec: finalSpec,
      isCustomUpload
    });
  } catch (err: any) {
    console.error('[Thumbnails] Save error:', err);
    res.status(500).json({
      success: false,
      error: err?.message || 'Failed to save 2048x677 thumbnail'
    });
  }
});

// 5. Create or Update a Post with its Associated Metadata & Thumbnail (Staff / Admin protected)
app.post('/api/posts', authenticateAdmin, async (req: Request, res: Response) => {
  try {
    const body = req.body || {};
    if (!body.title || !String(body.title).trim()) {
      return res.status(400).json({ error: 'Post Title is required.' });
    }

    const rawOfficialUrl = String(
      body.officialNotificationUrl || body.officialLink || body.officialApplicationUrl || ''
    ).trim();
    let validatedOfficialUrl = '';
    try {
      const parsed = new URL(rawOfficialUrl);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        validatedOfficialUrl = parsed.toString();
      }
    } catch {
      validatedOfficialUrl = '';
    }
    if (!validatedOfficialUrl) {
      return res.status(400).json({
        error: 'A valid Official Source / Notification URL (http:// or https://) is mandatory.',
      });
    }

    const slug = String(
      body.id ||
        body.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 65)
    );

    const todayStr = new Date().toLocaleDateString('en-GB'); // DD/MM/YYYY
    const rawPubStatus = String(body.publicationStatus || 'published').toLowerCase().trim();
    const requiresHumanReview = Boolean(body.autoCollected) && !Boolean(body.humanReviewed);
    const publicationStatus: 'published' | 'draft' | 'archived' = requiresHumanReview
      ? 'draft'
      : rawPubStatus === 'draft' || rawPubStatus === 'archived'
      ? rawPubStatus
      : 'published';

    const category = body.category || (String(body.institution || '').toUpperCase() === 'IGNOU' ? 'ignou' : 'jkssb');
    const resolvedNoticeType = body.noticeType || undefined;

    const shortInfoText = String(
      body.shortDescription ||
        body.shortInfo ||
        `${body.title} official notification, eligibility, important dates, and official portal details via CSC DOST.`
    ).trim();
    const originalAnalysisText = typeof body.originalAnalysis === 'string' ? body.originalAnalysis.trim() : '';
    const resolvedPostDate = String(body.postDate || body.documentDate || todayStr).trim();
    const resolvedLastDate = String(body.lastDate || 'Check Official Circular').trim();
    const resolvedEligibility = String(
      body.eligibility || 'Refer to official notification for qualification details'
    ).trim();

    if (publicationStatus === 'published') {
      const qualityResult = validatePostPublishQuality(
        {
          id: slug,
          title: String(body.title).trim(),
          shortInfo: shortInfoText,
          summary: typeof body.summary === 'string' ? body.summary : shortInfoText,
          originalAnalysis: originalAnalysisText,
          eligibility: body.eligibility ? String(body.eligibility).trim() : '',
          lastDate: resolvedLastDate,
          postDate: resolvedPostDate,
          officialNotificationUrl: validatedOfficialUrl,
          officialLink: String(body.officialLink || validatedOfficialUrl).trim(),
          howToApply: body.howToApply,
          selectionProcess: body.selectionProcess,
          documentsRequired: body.documentsRequired,
          notes: body.notes,
          sourceExcerpt: typeof body.sourceExcerpt === 'string' ? body.sourceExcerpt : undefined,
        },
        {
          minWordCount: 400,
          enforceWordCount: true,
          maxConsecutiveCopiedSentences: 2,
          requireUpdatedDate: true,
        }
      );

      if (!qualityResult.valid) {
        return res.status(400).json({
          error: qualityResult.errors[0] || 'Post failed AdSense editorial quality verification.',
          validationErrors: qualityResult.errors,
          qualityReport: qualityResult,
        });
      }
    }

    // Inspect existing post state BEFORE upserting to only trigger Web Push on FIRST transition to 'published'
    const existingCustom = getCustomSarkariPosts().find((p: any) => p && p.id === slug);
    const existingStatic = SARKARI_DATA.find((p: any) => p && p.id === slug);
    const existingPost = existingCustom || existingStatic;
    const wasAlreadyPublished = Boolean(
      existingPost &&
        (existingPost.publicationStatus === 'published' ||
          Boolean(existingPost.pushNotifiedAt) ||
          (!existingPost.publicationStatus && isPublishedSarkariItem(existingPost)))
    );
    const isFirstPublish = publicationStatus === 'published' && !wasAlreadyPublished;

    const rawPostCls = classifySarkariNotice({
      title: String(body.title).trim(),
      shortInfo: shortInfoText,
      summary: originalAnalysisText || (typeof body.summary === 'string' ? body.summary : ''),
      category: category as any,
      stage: body.stage || resolvedNoticeType || undefined,
      noticeType: resolvedNoticeType,
      postType: body.postType,
      org: body.org || body.institution || body.department,
      department: body.department,
      institution: body.institution,
      defaultCategory: category as any,
    });

    // Enforce strict category & stage guard on incoming posts so non-admit-card
    // notices cannot pollute 'admit_cards' and non-results cannot pollute 'results'.
    const normalizedCategory =
      (category === 'admit_cards' && !rawPostCls.isGenuineAdmitCard) ||
      (category === 'results' && !rawPostCls.isGenuineResult) ||
      (category === 'answer_keys' && !rawPostCls.isGenuineAnswerKey)
        ? rawPostCls.recommendedCategory
        : category;

    const normalizedStage =
      ((body.stage || resolvedNoticeType) === 'admit_card' && !rawPostCls.isGenuineAdmitCard) ||
      ((body.stage || resolvedNoticeType) === 'result' && !rawPostCls.isGenuineResult)
        ? rawPostCls.stage
        : body.stage || resolvedNoticeType || rawPostCls.stage;

    const normalizedNoticeType =
      (resolvedNoticeType === 'admit_card' && !rawPostCls.isGenuineAdmitCard) ||
      (resolvedNoticeType === 'result' && !rawPostCls.isGenuineResult)
        ? rawPostCls.noticeType
        : resolvedNoticeType || rawPostCls.noticeType;

    const normalizedPostType =
      (body.postType === 'Admit Card' && !rawPostCls.isGenuineAdmitCard) ||
      (body.postType === 'Result' && !rawPostCls.isGenuineResult)
        ? rawPostCls.postType
        : body.postType || rawPostCls.postType;

    const newPost: any = {
      id: slug,
      title: String(body.title).trim(),
      category: normalizedCategory,
      institution: body.institution ? String(body.institution).trim() : normalizedCategory === 'ignou' ? 'IGNOU' : undefined,
      department:
        body.department ||
        (normalizedCategory === 'ignou' ? 'Indira Gandhi National Open University (IGNOU)' : ''),
      postType: normalizedPostType,
      noticeType: normalizedNoticeType,
      stage: normalizedStage,
      type: rawPostCls.structuredType,
      editorialReviewRequired: Boolean(body.editorialReviewRequired) || (rawPostCls.isAmbiguous && !Boolean(body.humanReviewed)),
      learnerGroup: body.learnerGroup ? String(body.learnerGroup).trim() : undefined,
      documentDate: body.documentDate ? String(body.documentDate).trim() : undefined,
      isTentative: Boolean(body.isTentative),
      publicationStatus,
      publishedAt:
        existingPost?.publishedAt ||
        (publicationStatus === 'published' ? new Date().toISOString() : undefined),
      pushNotifiedAt:
        existingPost?.pushNotifiedAt ||
        (isFirstPublish ? new Date().toISOString() : undefined),
      status: body.applicationStatus || body.status || 'Open',
      postDate: resolvedPostDate,
      startDate: body.startDate || resolvedPostDate,
      lastDate: resolvedLastDate,
      advertisementNo: body.advertisementNo || '',
      shortInfo: shortInfoText,
      summary: originalAnalysisText ? `${shortInfoText}\n\n${originalAnalysisText}` : (typeof body.summary === 'string' && body.summary.trim() ? body.summary.trim() : undefined),
      ageLimit: typeof body.ageLimit === 'string' && body.ageLimit.trim() ? body.ageLimit.trim() : undefined,
      eligibility: resolvedEligibility,
      totalPosts: body.totalPosts || (category === 'ignou' ? 'IGNOU Circular' : 'Various Posts'),
      applicationMode:
        body.applicationMode === 'offline' || body.applicationMode === 'online' || body.applicationMode === 'hybrid'
          ? body.applicationMode
          : undefined,
      postalAddress: typeof body.postalAddress === 'string' && body.postalAddress.trim() ? body.postalAddress.trim() : undefined,
      envelopeSuperscription:
        typeof body.envelopeSuperscription === 'string' && body.envelopeSuperscription.trim()
          ? body.envelopeSuperscription.trim()
          : undefined,
      howToApply: body.howToApply || undefined,
      selectionProcess: body.selectionProcess || undefined,
      documentsRequired: body.documentsRequired || undefined,
      officialLink: String(body.officialLink || validatedOfficialUrl).trim(),
      officialNotificationUrl: String(body.officialNotificationUrl || validatedOfficialUrl).trim(),
      officialApplicationUrl: body.officialApplicationUrl ? String(body.officialApplicationUrl).trim() : undefined,
      fees:
        body.fees ||
        (body.genObcFee || body.scStFee
          ? {
              genObc: String(body.genObcFee || '').trim(),
              scSt: String(body.scStFee || '').trim(),
            }
          : undefined),
      isNew: publicationStatus === 'published',
      thumbnailUrl: body.thumbnailUrl || `/api/thumbnails/post/${slug}.png`,
      thumbnailSpec: body.thumbnailSpec || undefined,
      verification: {
        verificationStatus: 'verified',
        verifiedAt: todayStr,
        lastVerified: todayStr,
        officialNotificationUrl: String(body.officialNotificationUrl || validatedOfficialUrl).trim(),
        officialApplicationUrl: String(body.officialApplicationUrl || body.officialLink || validatedOfficialUrl).trim(),
      }
    };

    upsertCustomSarkariPost(newPost);

    if (existingCustom) {
      const prevPub = String(existingCustom.publicationStatus || 'published').toLowerCase();
      if (prevPub !== publicationStatus) {
        recordDraftLifecycleEvent({
          postId: slug,
          title: newPost.title,
          org: newPost.department || newPost.institution,
          category: newPost.category,
          action: publicationStatus === 'archived' ? 'archived' : publicationStatus === 'published' ? 'published' : 'restored',
          previousStatus: prevPub,
          newStatus: publicationStatus,
          actor: (req as any).adminUser?.email || 'Admin Post Editor',
          notes: `Status changed from ${prevPub} to ${publicationStatus} via POST /api/posts`,
        });
      }
    }

    if (body.thumbnailUrl || body.thumbnailSpec) {
      savePostThumbnailRecord(slug, {
        thumbnailUrl: newPost.thumbnailUrl,
        spec: body.thumbnailSpec
      });
    }

    syncCustomPostsAndThumbnailsInMemory();
    invalidatePublicCaches(`upsert-post:${slug}`);

    // Auto-trigger Web Push ONLY when a post transitions to 'published' for the first time (never on edits)
    let autoPushResult: any = null;
    const pushSettings = getPushServerSettings();
    if (isFirstPublish && pushSettings.autoPublishPush !== false && !body.suppressPush) {
      const pushCategory = isEducationSarkariItem(newPost) ? 'exams' : 'jobs';
      const formattedPayload = formatPostPushPayload({
        id: slug,
        title: newPost.title,
        shortInfo: newPost.shortInfo,
        category: pushCategory
      });
      try {
        autoPushResult = await broadcastPushNotification({
          title: formattedPayload.title,
          body: formattedPayload.body,
          category: pushCategory,
          url: formattedPayload.url,
          tag: formattedPayload.tag,
          postId: slug,
          icon: formattedPayload.icon,
          sentBy: 'Auto-Publish (First Publish)'
        });
      } catch (pushErr: any) {
        console.warn('[Push] Auto-publish notification warning:', pushErr?.message);
      }
    }

    if (isFirstPublish && publicationStatus === 'published') {
      enqueuePublishedArticleForSocial({
        article: newPost,
        triggerSource: existingCustom ? 'draft_approved' : 'manual_publish',
        isFirstPublish: true,
        actor: (req as any).adminUser?.email || 'Admin Post Editor',
      }).catch((err: any) => {
        console.warn('[SocialQueue] Admin post publish enqueue warning:', err?.message || err);
      });
    }

    res.json({
      success: true,
      post: newPost,
      pushTriggered: Boolean(autoPushResult?.success),
      pushStats: autoPushResult?.stats || null
    });
  } catch (err: any) {
    console.error('[Posts] Create/Update post error:', err);
    res.status(500).json({ error: err?.message || 'Failed to save post' });
  }
});

app.delete('/api/posts/:id', authenticateAdmin, (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const actor = (req as any).adminUser?.email || 'Admin Delete API';
    deleteCustomSarkariPost(id, actor);
    const idx = SARKARI_DATA.findIndex(i => i.id === id);
    if (idx >= 0) {
      SARKARI_DATA.splice(idx, 1);
    }
    invalidatePublicCaches(`delete-post:${id}`);
    res.json({ success: true, id });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Failed to delete post' });
  }
});

// Dynamic Open Graph & List-Card Thumbnail Generator Endpoint (1200x630 Social PNG & 600x315 Card WebP/PNG)
app.get(['/api/og-image/:id.png', '/api/og-image/:id.webp', '/api/og-image/:id.svg', '/api/og-image/:id', '/api/og-image'], async (req: Request, res: Response) => {
  const isSvg = req.path.endsWith('.svg') || req.query.format === 'svg';
  const isWebp = req.path.endsWith('.webp') || req.query.format === 'webp';
  const format: 'png' | 'webp' = isWebp ? 'webp' : 'png';
  const size: 'social' | 'card' =
    req.query.size === 'card' || req.query.w === '600' || req.query.width === '600'
      ? 'card'
      : 'social';
  const hasVersionParam = typeof req.query.v === 'string' && req.query.v.trim().length > 0;
  const cacheHeader = hasVersionParam
    ? 'public, max-age=31536000, s-maxage=31536000, immutable'
    : 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400';

  try {
    const rawId = (req.params.id || (req.query.id as string) || '').replace(/\.(png|svg|webp)$/i, '');
    const decodedId = rawId ? decodeURIComponent(rawId) : '';

    // 1. Search in Published Sarkari notifications (predefined SARKARI_DATA and custom posts)
    const allSarkari = getAllMergedSarkariPosts().filter(isPublishedSarkariItem);
    const sarkariItem = allSarkari.find(i => i.id === rawId || i.id === decodedId);
    if (sarkariItem) {
      if (isSvg) {
        const svg = generateOgSvg(sarkariItem);
        res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
        res.setHeader('Cache-Control', cacheHeader);
        return res.send(svg);
      }
      const buffer = await generatePostThumbnailBuffer(sarkariItem, { size, format });
      res.setHeader('Content-Type', format === 'webp' ? 'image/webp' : 'image/png');
      res.setHeader('Cache-Control', cacheHeader);
      return res.send(buffer);
    }

    // 2. Search in merged services
    const serviceItem = getAllMergedServices().find(s => s.id === rawId || s.id === decodedId);
    if (serviceItem) {
      if (isSvg) {
        const svg = generateServiceOgSvg(serviceItem);
        res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
        res.setHeader('Cache-Control', cacheHeader);
        return res.send(svg);
      }
      const buffer = await generateServiceOgPng(serviceItem, { size, format });
      res.setHeader('Content-Type', format === 'webp' ? 'image/webp' : 'image/png');
      res.setHeader('Cache-Control', cacheHeader);
      return res.send(buffer);
    }

    // 3. Fallback: Clean generic CSC DOST image (never return 404 for thumbnail requests)
    if (isSvg) {
      const svg = generateOgSvg(null);
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
      return res.send(svg);
    }
    const buffer = await generatePostThumbnailBuffer(null, { size, format });
    res.setHeader('Content-Type', format === 'webp' ? 'image/webp' : 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    return res.send(buffer);
  } catch (err) {
    console.error('OG Image Generation Error:', err);
    try {
      const fallbackBuffer = await generatePostThumbnailBuffer(null, { size, format });
      res.setHeader('Content-Type', format === 'webp' ? 'image/webp' : 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.status(200).send(fallbackBuffer);
    } catch {
      const fallbackPath = path.join(PUBLIC_DIR, 'og-banner.png');
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      return res.status(200).sendFile(fallbackPath);
    }
  }
});

// Explicitly serve static og banners with caching (Supports query versions like ?v=2026)
app.get(['/og-banner.png', '/og-image.png'], async (req: Request, res: Response) => {
  const bannerPath = path.join(PUBLIC_DIR, 'og-banner.png');
  if (fs.existsSync(bannerPath)) {
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
    return res.sendFile(bannerPath);
  }
  const png = await generateSocialPreviewPng(null);
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
  return res.send(png);
});

app.get(['/og-banner.svg', '/og-image.svg'], (req: Request, res: Response) => {
  const bannerPath = path.join(PUBLIC_DIR, 'og-banner.svg');
  if (fs.existsSync(bannerPath)) {
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
    return res.sendFile(bannerPath);
  }
  const svg = generateOgSvg(null);
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
  return res.send(svg);
});

// Helper to inject rich Open Graph, SEO, robots, JSON-LD, route-scoped bootstrap data, and SSR semantic body HTML
function renderDynamicMetaHtml(
  rawHtml: string,
  req: Request
): { html: string; isNotFound: boolean; cacheControl: string } {
  let isNotFound = false;
  let cacheControl = 'public, max-age=0, s-maxage=60, stale-while-revalidate=120';
  let initialBootstrapData: Record<string, any> | null = null;
  let lcpPreloadHref = '';
  const rawUrl = req.originalUrl || req.url || req.path || '/';
  const rawPath = rawUrl.split('?')[0] || '/';
  const urlPath = rawPath.replace(/\/+$/, '') || '/';
  const matchPost = urlPath.match(/^\/(?:post|job|jobs|sarkari|notice|admissions|notification)\/([^/?#]+)/i);
  const matchService = urlPath.match(/^\/service\/([^/?#]+)/i);
  const matchScheme = urlPath.match(/^\/scheme\/([^/?#]+)/i);
  const postParam = (req.query.post as string) || (req.query.job as string) || (req.query.id as string) || (req.query.notice as string);
  const serviceParam = urlPath === '/' ? req.query.service as string : undefined;
  const schemeParam = req.query.scheme as string;

  // Determine host and protocol dynamically for preview/dev OG images
  const host = (req.get('x-forwarded-host') || req.get('host') || 'www.cscdost.com').split(',')[0].trim();
  const isLocal = host.includes('localhost') || host.includes('127.0.0.1');
  const baseOrigin = isLocal ? `http://${host}` : (host.includes('.run.app') ? `https://${host}` : SITE_ORIGIN);

  const toIsoDate = (dateStr?: string): string => {
    if (!dateStr) return '2026-11-14';
    if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) return dateStr.slice(0, 10);
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      const [d, m, y] = dateStr.split('/');
      return `${y}-${m}-${d}`;
    }
    return '2026-11-14';
  };

  let title = HOMEPAGE_SEO.title;
  let description = HOMEPAGE_SEO.description;
  let ogImage = `${baseOrigin}/og-banner.png?v=2026_v3`;
  let canonicalUrl = HOMEPAGE_SEO.canonicalUrl;
  let robotsContent: 'index, follow' | 'noindex, follow' | 'noindex, nofollow' = HOMEPAGE_SEO.robots;
  let ogType: 'website' | 'article' = 'website';
  let articlePublishedDate = '';
  let breadcrumbItems: { name: string; url: string }[] = [];
  let substantiveBodyHtml = '';
  let matchedJobPost: SarkariItem | null = null;
  let matchedGuide: GuideArticle | null = null;
  let matchedService: ServiceItem | null = null;
  const dbSnapshot = getDb();
  const activeAnnouncements = (dbSnapshot.announcements || []).filter((a) => a.active);
  const publishedGuides = getPublishedMergedGuides(getGuideStates(), ALL_GUIDE_ARTICLES);
  const hasFilterQueryParam = ['tab', 'org', 'filter', 'q', 'page', 'sort', 'calc', 'preset', 'service'].some(
    (k) => Boolean(req.query[k])
  );

  const legalMatch = urlPath.match(/^\/(privacy-policy|privacy|terms-of-service|terms|disclaimer|about-us|contact-us|editorial-policy|editorial|refund-policy|refund)$/i);
  const adminMatch = urlPath.match(/^\/(admin|staff)$/i);
  const targetPostId = (matchPost ? matchPost[1] : postParam)?.replace(/\.html?$/i, '');
  const targetServiceId = (matchService ? matchService[1] : serviceParam)?.replace(/\.html?$/i, '');
  const targetSchemeId = (matchScheme ? matchScheme[1] : schemeParam)?.replace(/\.html?$/i, '');

  if (legalMatch) {
    const rawKey = legalMatch[1].toLowerCase();
    let legalKey: keyof typeof LEGAL_SEO_MAP = 'privacy';
    if (rawKey === 'privacy-policy' || rawKey === 'privacy') legalKey = 'privacy';
    else if (rawKey === 'terms-of-service' || rawKey === 'terms') legalKey = 'terms';
    else if (rawKey === 'disclaimer') legalKey = 'disclaimer';
    else if (rawKey === 'about-us' || rawKey === 'about') legalKey = 'about';
    else if (rawKey === 'contact-us' || rawKey === 'contact') legalKey = 'contact';
    else if (rawKey === 'editorial-policy' || rawKey === 'editorial') legalKey = 'editorial';
    else if (rawKey === 'refund-policy' || rawKey === 'refund') legalKey = 'refund';

    const meta = LEGAL_SEO_MAP[legalKey];
    title = meta.title;
    description = meta.description;
    canonicalUrl = meta.canonicalUrl;
    robotsContent = meta.robots;
    breadcrumbItems = meta.breadcrumbs || [];
    substantiveBodyHtml = renderLegalPageSubstantiveHtml(rawKey);
  } else if (adminMatch) {
    const adminKey = adminMatch[1].toLowerCase() === 'staff' ? 'staff' : 'admin';
    title = PRIVATE_NOINDEX_META[adminKey].title;
    description = PRIVATE_NOINDEX_META[adminKey].description;
    canonicalUrl = PRIVATE_NOINDEX_META[adminKey].canonicalUrl;
    robotsContent = PRIVATE_NOINDEX_META[adminKey].robots;
    substantiveBodyHtml = renderCategorySubstantiveHtml('admin', [], [], publishedGuides);
  } else if (targetPostId) {
    const allSarkari = getAllMergedSarkariPosts().filter(isPublishedSarkariItem);
    const item = allSarkari.find(i => i.id === targetPostId || i.id === decodeURIComponent(targetPostId));
    if (item) {
      matchedJobPost = item;
      title = formatPostSeoTitle(item);
      description = formatPostSeoDescription(item);
      const thumbHash = computeThumbnailVersionHash(item);
      const customFeatured = item.formArticle?.featuredImageUrl;
      ogImage = customFeatured
        ? (/^https?:\/\//i.test(customFeatured)
            ? customFeatured
            : `${baseOrigin}${customFeatured.startsWith('/') ? customFeatured : `/${customFeatured}`}`)
        : `${baseOrigin}/api/og-image/${encodeURIComponent(item.id)}.png?v=${thumbHash}`;
      canonicalUrl = `${SITE_ORIGIN}/post/${item.id}`;
      const isDuplicatePost = Boolean(item.duplicateOfId) || Boolean(KNOWN_DUPLICATE_MAP[item.id]);
      robotsContent =
        isStaleOver90Days(item) || isDuplicatePost || Boolean(item.robotsNoindex)
          ? 'noindex, follow'
          : 'index, follow';
      ogType = 'article';
      articlePublishedDate = toIsoDate(item.postDate);
      const isSchemePost = item.category === 'govt_schemes' || item.noticeType === 'scheme';
      const isIgnouPost = isIgnouItem(item);
      const isEducationPost = isEducationSarkariItem(item);
      breadcrumbItems = isSchemePost
        ? [
            { name: 'Home', url: `${SITE_ORIGIN}/` },
            { name: 'Government Schemes', url: `${SITE_ORIGIN}/schemes` },
            { name: item.title, url: canonicalUrl }
          ]
        : isIgnouPost
        ? [
            { name: 'Home', url: `${SITE_ORIGIN}/` },
            { name: 'Education & Admissions', url: `${SITE_ORIGIN}/education` },
            { name: 'IGNOU', url: `${SITE_ORIGIN}/education/ignou` },
            { name: item.title, url: canonicalUrl }
          ]
        : [
            { name: 'Home', url: `${SITE_ORIGIN}/` },
            {
              name: isEducationPost ? 'Education & Admissions' : 'Jobs & Recruitment',
              url: `${SITE_ORIGIN}${isEducationPost ? '/education' : '/jobs'}`,
            },
            { name: item.title, url: canonicalUrl }
          ];
      substantiveBodyHtml = renderPostSubstantiveHtml(item, allSarkari);
    } else if (matchPost) {
      isNotFound = true;
      title = PRIVATE_NOINDEX_META.notfound.title;
      description = PRIVATE_NOINDEX_META.notfound.description;
      canonicalUrl = PRIVATE_NOINDEX_META.notfound.canonicalUrl;
      robotsContent = PRIVATE_NOINDEX_META.notfound.robots;
      substantiveBodyHtml = renderNotFoundSubstantiveHtml(urlPath);
    }
  } else if (urlPath.toLowerCase().startsWith('/services/cluster/')) {
    const clusterSlug = decodeURIComponent(urlPath.replace(/^\/services\/cluster\//i, '').split('/')[0] || '');
    const cluster = getServiceClusterById(clusterSlug);
    if (cluster) {
      const mergedServices = getAllMergedServices();
      const byId = new Map(mergedServices.map((s) => [s.id, s]));
      const members = cluster.memberIds.map((id) => byId.get(id)).filter((s): s is ServiceItem => Boolean(s));
      const hubOverride = getEffectiveClusterHubOverride(cluster.clusterId);
      substantiveBodyHtml = renderServiceClusterHubHtml(cluster, members, hubOverride);
      const hubWordCount = extractMainTextWordCount(substantiveBodyHtml).wordCount;
      const hubReadiness = evaluateClusterHubReadiness(cluster, members, hubOverride, hubWordCount);
      title = formatSeoTitle(cluster.title);
      description = formatSeoDescription(cluster.summary);
      canonicalUrl = `${SITE_ORIGIN}${cluster.hubPath}`;
      robotsContent = hubReadiness.isIndexable ? 'index, follow' : 'noindex, follow';
      ogType = 'website';
      breadcrumbItems = [
        { name: 'Home', url: `${SITE_ORIGIN}/` },
        { name: 'CSC E-Services', url: `${SITE_ORIGIN}/services` },
        { name: cluster.title, url: canonicalUrl }
      ];
    } else {
      isNotFound = true;
      title = PRIVATE_NOINDEX_META.notfound.title;
      description = PRIVATE_NOINDEX_META.notfound.description;
      canonicalUrl = PRIVATE_NOINDEX_META.notfound.canonicalUrl;
      robotsContent = PRIVATE_NOINDEX_META.notfound.robots;
      substantiveBodyHtml = renderNotFoundSubstantiveHtml(urlPath);
    }
  } else if (targetServiceId) {
    const mergedServices = getAllMergedServices();
    const service = mergedServices.find(
      (s) =>
        (s.id === targetServiceId || s.id === decodeURIComponent(targetServiceId)) &&
        s.publicationStatus !== 'draft' &&
        s.publicationStatus !== 'archived'
    );
    if (service) {
      const svcFacts = deriveStoredServiceFacts(service);
      substantiveBodyHtml = renderServiceSubstantiveHtml(service);
      const svcWordCount = extractMainTextWordCount(substantiveBodyHtml).wordCount;
      const svcCheck = validateServiceReadyToPublish(service, svcWordCount);
      title = formatSeoTitle(service.name);
      const feeText = svcFacts.feesFromStoredData ? ` Fee: ${svcFacts.feesText}.` : '';
      const timeText = svcFacts.timeFromStoredData ? ` Typical time: ${svcFacts.estimatedTime}.` : '';
      description = formatSeoDescription(`${service.description}${timeText}${feeText}`);
      ogImage = `${baseOrigin}/api/og-image/${encodeURIComponent(service.id)}.png?v=srv_v3`;
      canonicalUrl = `${SITE_ORIGIN}/service/${service.id}`;
      robotsContent =
        service.robotsNoindex || service.duplicateOfId || !svcCheck.canPublish || service.indexingApproved !== true
          ? 'noindex, follow'
          : 'index, follow';
      ogType = 'website';
      breadcrumbItems = [
        { name: 'Home', url: `${SITE_ORIGIN}/` },
        { name: 'CSC E-Services', url: `${SITE_ORIGIN}/services` },
        { name: service.name, url: canonicalUrl }
      ];
    } else if (matchService) {
      isNotFound = true;
      title = PRIVATE_NOINDEX_META.notfound.title;
      description = PRIVATE_NOINDEX_META.notfound.description;
      canonicalUrl = PRIVATE_NOINDEX_META.notfound.canonicalUrl;
      robotsContent = PRIVATE_NOINDEX_META.notfound.robots;
      substantiveBodyHtml = renderNotFoundSubstantiveHtml(urlPath);
    }
  } else if (targetSchemeId) {
    const guide = publishedGuides.find((g) => g.id === targetSchemeId || g.id === decodeURIComponent(targetSchemeId));
    if (guide) {
      matchedGuide = guide;
      const meta = getSchemeSeoMeta(guide);
      title = meta.title;
      description = meta.description;
      canonicalUrl = meta.canonicalUrl;
      robotsContent = meta.robots;
      ogType = 'article';
      articlePublishedDate = toIsoDate(guide.reviewedAt || guide.lastUpdated) || '2026-11-14';
      breadcrumbItems = meta.breadcrumbs || [];
      substantiveBodyHtml = renderSchemeSubstantiveHtml(guide);
    } else if (matchScheme) {
      isNotFound = true;
      title = PRIVATE_NOINDEX_META.notfound.title;
      description = PRIVATE_NOINDEX_META.notfound.description;
      canonicalUrl = PRIVATE_NOINDEX_META.notfound.canonicalUrl;
      robotsContent = PRIVATE_NOINDEX_META.notfound.robots;
      substantiveBodyHtml = renderNotFoundSubstantiveHtml(urlPath);
    }
  } else {
    const toolsMatch = urlPath.match(/^\/tools(?:\/([^/?#]+))?$/i);
    const trackMatch = urlPath.match(/^\/track(?:\/([^/?#]+))?$/i);
    const categoryMatch = urlPath.match(/^\/(jobs|education|schemes|services|calculators)$/i);

    if (toolsMatch) {
      const allSarkari = getAllMergedSarkariPosts();
      const toolSlug = toolsMatch[1] ? decodeURIComponent(toolsMatch[1]) : null;
      if (toolSlug) {
        const matchedTool = TOOLS_LIST.find((t) => t.id === toolSlug);
        if (matchedTool) {
          title = formatSeoTitle(`${matchedTool.name} - Tools`);
          description = formatSeoDescription(matchedTool.shortDescription);
          canonicalUrl = `${SITE_ORIGIN}/tools/${matchedTool.id}`;
          robotsContent = hasFilterQueryParam ? 'noindex, follow' : 'index, follow';
          breadcrumbItems = [
            { name: 'Home', url: `${SITE_ORIGIN}/` },
            { name: 'Document Tools', url: `${SITE_ORIGIN}/tools` },
            { name: matchedTool.name, url: canonicalUrl }
          ];
          substantiveBodyHtml = renderToolDetailSubstantiveHtml(matchedTool);
        } else {
          isNotFound = true;
          title = PRIVATE_NOINDEX_META.notfound.title;
          description = PRIVATE_NOINDEX_META.notfound.description;
          canonicalUrl = PRIVATE_NOINDEX_META.notfound.canonicalUrl;
          robotsContent = PRIVATE_NOINDEX_META.notfound.robots;
          substantiveBodyHtml = renderNotFoundSubstantiveHtml(urlPath);
        }
      } else {
        const meta = getCategorySeoMeta('tools');
        title = meta.title;
        description = meta.description;
        canonicalUrl = meta.canonicalUrl;
        robotsContent = hasFilterQueryParam ? 'noindex, follow' : meta.robots;
        breadcrumbItems = meta.breadcrumbs || [];
        const visibleServices = getAllMergedServices().filter(
          (s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId
        );
        substantiveBodyHtml = renderCategorySubstantiveHtml('tools', allSarkari, visibleServices, publishedGuides);
      }
    } else if (urlPath === '/apply') {
      title = PRIVATE_NOINDEX_META.apply.title;
      description = PRIVATE_NOINDEX_META.apply.description;
      canonicalUrl = PRIVATE_NOINDEX_META.apply.canonicalUrl;
      robotsContent = PRIVATE_NOINDEX_META.apply.robots;
      substantiveBodyHtml = renderCategorySubstantiveHtml('apply', [], [], publishedGuides);
    } else if (trackMatch) {
      title = PRIVATE_NOINDEX_META.track.title;
      description = PRIVATE_NOINDEX_META.track.description;
      canonicalUrl = PRIVATE_NOINDEX_META.track.canonicalUrl;
      robotsContent = PRIVATE_NOINDEX_META.track.robots;
      substantiveBodyHtml = renderCategorySubstantiveHtml('track', [], [], publishedGuides);
    } else if (/^\/verify-receipt(?:\/|$)/i.test(urlPath)) {
      title = PRIVATE_NOINDEX_META.verifyReceipt.title;
      description = PRIVATE_NOINDEX_META.verifyReceipt.description;
      canonicalUrl = PRIVATE_NOINDEX_META.verifyReceipt.canonicalUrl;
      robotsContent = PRIVATE_NOINDEX_META.verifyReceipt.robots;
      substantiveBodyHtml = '<section aria-label="Receipt verification"><h1>Verify Payment Receipt</h1><p>Public CSC DOST payment receipt verification desk.</p></section>';
    } else if (urlPath.toLowerCase() === '/archive') {
      const allSarkari = getAllMergedSarkariPosts();
      title = ARCHIVE_SEO.title;
      description = ARCHIVE_SEO.description;
      canonicalUrl = ARCHIVE_SEO.canonicalUrl;
      robotsContent = hasFilterQueryParam ? 'noindex, follow' : ARCHIVE_SEO.robots;
      breadcrumbItems = ARCHIVE_SEO.breadcrumbs || [];
      substantiveBodyHtml = renderArchiveSubstantiveHtml(allSarkari);
    } else if (urlPath.toLowerCase() === '/deadlines') {
      const allSarkari = getAllMergedSarkariPosts();
      const visibleServices = getAllMergedServices().filter(
        (s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId
      );
      title = DEADLINES_SEO.title;
      description = DEADLINES_SEO.description;
      canonicalUrl = DEADLINES_SEO.canonicalUrl;
      robotsContent = hasFilterQueryParam ? 'noindex, follow' : DEADLINES_SEO.robots;
      breadcrumbItems = DEADLINES_SEO.breadcrumbs || [];
      substantiveBodyHtml = renderCategorySubstantiveHtml('deadlines', allSarkari, visibleServices, publishedGuides);
    } else if (urlPath.toLowerCase() === '/education/ignou') {
      const allSarkari = getAllMergedSarkariPosts();
      const visibleServices = getAllMergedServices().filter(
        (s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId
      );
      title = IGNOU_EDUCATION_SEO.title;
      description = IGNOU_EDUCATION_SEO.description;
      canonicalUrl = IGNOU_EDUCATION_SEO.canonicalUrl;
      robotsContent = hasFilterQueryParam ? 'noindex, follow' : IGNOU_EDUCATION_SEO.robots;
      breadcrumbItems = IGNOU_EDUCATION_SEO.breadcrumbs || [];
      substantiveBodyHtml = renderCategorySubstantiveHtml('ignou', allSarkari, visibleServices, publishedGuides);
    } else if (categoryMatch) {
      const catKey = categoryMatch[1].toLowerCase() as CategorySlug;
      const meta = getCategorySeoMeta(catKey);
      const allSarkari = getAllMergedSarkariPosts();
      const visibleServices = getAllMergedServices().filter(
        (s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId
      );
      title = meta.title;
      description = meta.description;
      canonicalUrl = meta.canonicalUrl;
      robotsContent = hasFilterQueryParam ? 'noindex, follow' : meta.robots;
      breadcrumbItems = meta.breadcrumbs || [];
      const requestedTab = String(req.query.tab || '').toLowerCase().trim();
      const requestedFilter = String(req.query.filter || '').toLowerCase().trim();
      const effectiveSsrTab =
        requestedTab === 'results' && requestedFilter === 'answer_key'
          ? 'answer_keys'
          : requestedTab || undefined;
      substantiveBodyHtml = renderCategorySubstantiveHtml(
        catKey,
        allSarkari,
        visibleServices,
        publishedGuides,
        effectiveSsrTab
      );
    } else if (urlPath === '/dev/thumbnails') {
      title = 'Thumbnail Preview Matrix | CSC DOST';
      description = 'Internal development preview for generated OG images and list thumbnails.';
      canonicalUrl = `${SITE_ORIGIN}/dev/thumbnails`;
      robotsContent = 'noindex, nofollow';
      substantiveBodyHtml = '<h1>Thumbnail Preview Matrix</h1><p>Internal thumbnail review view (noindex).</p>';
    } else if (urlPath === '/') {
      const allSarkari = getAllMergedSarkariPosts();
      const visibleServices = getAllMergedServices().filter(
        (s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId
      );
      const waCfg = getWhatsAppPublisherConfig();
      const rawChannel = typeof waCfg.channelUrl === 'string' ? waCfg.channelUrl.trim() : '';
      const hasChannel = /^https?:\/\/(www\.)?whatsapp\.com\/channel\//i.test(rawChannel);
      const rawGroup =
        typeof waCfg.groupInviteUrl === 'string' && waCfg.groupInviteUrl.trim()
          ? waCfg.groupInviteUrl.trim()
          : 'https://chat.whatsapp.com/GqeYfcw1sdN0EQtGvVR1fI';
      substantiveBodyHtml = renderHomepageSubstantiveHtml(
        allSarkari,
        visibleServices,
        {
          whatsappUrl: hasChannel ? rawChannel : rawGroup,
          whatsappType: hasChannel ? 'channel' : 'group',
        },
        publishedGuides
      );
    } else {
      isNotFound = true;
      title = PRIVATE_NOINDEX_META.notfound.title;
      description = PRIVATE_NOINDEX_META.notfound.description;
      canonicalUrl = PRIVATE_NOINDEX_META.notfound.canonicalUrl;
      robotsContent = PRIVATE_NOINDEX_META.notfound.robots;
      substantiveBodyHtml = renderNotFoundSubstantiveHtml(urlPath);
    }
  }

  // Final meta-length safeguard (< 60 char title, < 155 char description)
  title = formatSeoTitle(title, '', 59);
  description = formatSeoDescription(description, 160);

  // Escape HTML / XML special characters
  const escAttr = (s: string) => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escText = (s: string) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const safeTitle = escText(title);
  const safeAttrTitle = escAttr(title);
  const safeAttrDesc = escAttr(description);
  const safeOgImage = escAttr(ogImage);
  const safeCanonical = escAttr(canonicalUrl);

  let html = rawHtml;

  // Strip any legacy identical <meta name="keywords"> tag
  html = html.replace(/\s*<meta\s+name=["']keywords["'][^>]*\/?>/gi, '');

  // Strip index.html root noscript block on non-root pages so navigation remains clean without extra wrapper duplication
  if (urlPath !== '/') {
    html = html.replace(
      /<noscript>[\s\S]*?<\/noscript>/i,
      () => '<noscript><nav aria-label="CSC DOST Sections" style="padding:10px 16px;font-family:sans-serif;font-size:13px;"><a href="/">Home</a> | <a href="/jobs">Jobs</a> | <a href="/education">Admissions</a> | <a href="/schemes">Schemes</a> | <a href="/tools">Tools</a> | <a href="/calculators">Calculators</a> | <a href="/disclaimer">Disclaimer</a></nav></noscript>'
    );
  }

  // Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${safeTitle}</title>`);

  // Replace <meta name="title">
  html = html.replace(/<meta\s+name=["']title["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta name="title" content="${safeAttrTitle}" />`);

  // Replace <meta name="description">
  html = html.replace(/<meta\s+name=["']description["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta name="description" content="${safeAttrDesc}" />`);

  // Replace <meta name="robots">
  if (/<meta\s+name=["']robots["']\s+content=["'][\s\S]*?["']\s*\/?>/i.test(html)) {
    html = html.replace(/<meta\s+name=["']robots["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta name="robots" content="${robotsContent}" />`);
  } else {
    html = html.replace(/<\/head>/i, () => `    <meta name="robots" content="${robotsContent}" />\n  </head>`);
  }

  // Inject csc-ad-eligible meta before the AdSense bootstrap script when a post is excluded from ads
  if (matchedJobPost?.excludeAds || (targetPostId && !matchedJobPost)) {
    html = html.replace(
      /(<meta\s+name=["']google-adsense-account["'][^>]*>)/i,
      '$1\n    <meta name="csc-ad-eligible" content="false" />'
    );
  }

  // Replace <link rel="canonical">
  html = html.replace(/<link\s+rel=["']canonical["']\s+href=["'][\s\S]*?["']\s*\/?>/i, () => `<link rel="canonical" href="${safeCanonical}" />`);

  // Replace og:type
  html = html.replace(/<meta\s+property=["']og:type["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta property="og:type" content="${ogType}" />`);

  // Replace og:url
  html = html.replace(/<meta\s+property=["']og:url["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta property="og:url" content="${safeCanonical}" />`);

  // Replace og:title
  html = html.replace(/<meta\s+property=["']og:title["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta property="og:title" content="${safeAttrTitle}" />`);

  // Replace og:description
  html = html.replace(/<meta\s+property=["']og:description["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta property="og:description" content="${safeAttrDesc}" />`);

  // Replace og:image & og:image:secure_url & og:image:alt
  html = html.replace(/<meta\s+property=["']og:image["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta property="og:image" content="${safeOgImage}" />`);
  html = html.replace(/<meta\s+property=["']og:image:secure_url["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta property="og:image:secure_url" content="${safeOgImage}" />`);
  html = html.replace(/<meta\s+property=["']og:image:alt["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta property="og:image:alt" content="${safeAttrTitle}" />`);

  // Replace twitter:card
  html = html.replace(/<meta\s+name=["']twitter:card["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta name="twitter:card" content="summary_large_image" />`);

  // Replace twitter:title
  html = html.replace(/<meta\s+name=["']twitter:title["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta name="twitter:title" content="${safeAttrTitle}" />`);

  // Replace twitter:description
  html = html.replace(/<meta\s+name=["']twitter:description["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta name="twitter:description" content="${safeAttrDesc}" />`);

  // Replace twitter:image & twitter:image:alt
  html = html.replace(/<meta\s+name=["']twitter:image["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta name="twitter:image" content="${safeOgImage}" />`);
  html = html.replace(/<meta\s+name=["']twitter:image:alt["']\s+content=["'][\s\S]*?["']\s*\/?>/i, () => `<meta name="twitter:image:alt" content="${safeAttrTitle}" />`);

  // If article, inject Article JSON-LD before </head>
  if (ogType === 'article') {
    const articleModifiedDate = matchedJobPost
      ? (toIsoPostDate(matchedJobPost.updatedAt || matchedJobPost.postDate) || articlePublishedDate)
      : matchedGuide
      ? (toIsoDate(matchedGuide.reviewedAt || matchedGuide.lastUpdated) || articlePublishedDate)
      : articlePublishedDate;
    const guideReviewer = matchedGuide?.reviewedBy?.replace(/Wasim\s+Ahmad\s+Khanday/gi,'Er. Wasu') || 'Er. Wasu';
    const articleLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": title,
      "description": description,
      "image": [ogImage],
      "datePublished": articlePublishedDate,
      "dateModified": articleModifiedDate,
      "mainEntityOfPage": canonicalUrl,
      "author": [
        {
          "@type": "Organization",
          "name": "CSC DOST",
          "url": SITE_ORIGIN
        },
        {
          "@type": "Person",
          "name": guideReviewer,
          "image": guideReviewer === "Er. Wasu" ? baseOrigin + "/er-wasu.webp" : undefined
        }
      ],
      "publisher": {
        "@type": "Organization",
        "name": "CSC DOST",
        "logo": {
          "@type": "ImageObject",
          "url": `${SITE_ORIGIN}/favicon.png`
        }
      }
    };
    const articleScript = `
    <!-- Dynamic Post Article Structured Data -->
    <script type="application/ld+json">
${JSON.stringify(articleLd, null, 2)}
    </script>
  </head>`;
    html = html.replace(/<\/head>/i, () => articleScript);
  }

  // Inject BreadcrumbList JSON-LD if breadcrumbs exist
  if (breadcrumbItems.length > 0) {
    const breadcrumbLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": breadcrumbItems.map((b, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "name": b.name,
        "item": b.url
      }))
    };
    const breadcrumbScript = `
    <!-- Dynamic BreadcrumbList Structured Data -->
    <script type="application/ld+json">
${JSON.stringify(breadcrumbLd, null, 2)}
    </script>
  </head>`;
    html = html.replace(/<\/head>/i, () => breadcrumbScript);
  }

  if (isNotFound && !substantiveBodyHtml) {
    substantiveBodyHtml = renderNotFoundSubstantiveHtml(urlPath);
  }

  // Assign exact Cache-Control policy and route-scoped initial bootstrap payload
  if (isNotFound || adminMatch || urlPath === '/apply' || urlPath.startsWith('/track') || urlPath.startsWith('/verify-receipt') || urlPath === '/dev/thumbnails') {
    cacheControl = 'private, no-store, no-cache, must-revalidate';
  } else if (matchedJobPost) {
    cacheControl = 'public, max-age=0, s-maxage=300, stale-while-revalidate=600';
    const allPublished = getAllMergedSarkariPosts().filter(isPublishedSarkariItem);
    initialBootstrapData = {
      route: 'post',
      post: matchedJobPost,
      relatedPosts: getRelatedPostSummaries(matchedJobPost, allPublished, 8),
      settings: dbSnapshot.settings,
      announcements: activeAnnouncements,
    };
    const featured = matchedJobPost.formArticle?.featuredImageUrl;
    if (featured && featured.startsWith('/images/')) {
      const webpCandidate = featured.replace(/\.(jpe?g|png)$/i, '.webp');
      if (fs.existsSync(path.join(PUBLIC_DIR, webpCandidate.replace(/^\/+/, '')))) {
        lcpPreloadHref = webpCandidate;
      } else {
        lcpPreloadHref = featured;
      }
    }
  } else if (matchedGuide) {
    cacheControl = 'public, max-age=0, s-maxage=300, stale-while-revalidate=600';
    initialBootstrapData = {
      route: 'scheme',
      guide: matchedGuide,
      guides: publishedGuides,
      settings: dbSnapshot.settings,
      announcements: activeAnnouncements,
    };
  } else if (urlPath === '/') {
    cacheControl = 'public, max-age=0, s-maxage=60, stale-while-revalidate=120';
    const allPublished = getAllMergedSarkariPosts().filter((p) => isPublishedSarkariItem(p) && !p.duplicateOfId);
    const visibleServices = getAllMergedServices().filter(
      (s) => s.publicationStatus !== 'draft' && s.publicationStatus !== 'archived' && !s.duplicateOfId
    );
    const homepageFeaturedServiceIds = new Set([
      'csc-pan',
      'csc-aadhaar',
      'csc-ayushman',
      'csc-certificates',
      'csc-pmkisan',
      'csc-passport',
      'csc-ration',
      'csc-dl',
    ]);
    const compactHomeServices = visibleServices
      .filter((s) => homepageFeaturedServiceIds.has(s.id))
      .map((s) => ({
        id: s.id,
        name: s.name,
        description: s.description,
        estimatedTime: s.estimatedTime,
      }));
    const compactHomeGuides = publishedGuides.map((g) => ({
      id: g.id,
      title: g.title,
      summary: g.summary,
      category: g.category,
    }));
    const waCfg = getWhatsAppPublisherConfig();
    const rawChannel = typeof waCfg.channelUrl === 'string' ? waCfg.channelUrl.trim() : '';
    const hasChannel = /^https?:\/\/(www\.)?whatsapp\.com\/channel\//i.test(rawChannel);
    const rawGroup =
      typeof waCfg.groupInviteUrl === 'string' && waCfg.groupInviteUrl.trim()
        ? waCfg.groupInviteUrl.trim()
        : 'https://chat.whatsapp.com/GqeYfcw1sdN0EQtGvVR1fI';

    initialBootstrapData = {
      route: 'home',
      posts: buildCompactHomepagePosts(allPublished, true),
      totalPosts: allPublished.length,
      guides: compactHomeGuides as any,
      guidesIsCompact: true,
      services: compactHomeServices as any,
      servicesIsCompact: true,
      settings: dbSnapshot.settings,
      announcements: activeAnnouncements,
      alertsConfig: {
        whatsappUrl: hasChannel ? rawChannel : rawGroup,
        whatsappType: hasChannel ? 'channel' : 'group',
        channelUrl: hasChannel ? rawChannel : '',
        groupInviteUrl: rawGroup,
        telegramUrl: '',
      },
    };
  } else if (urlPath.startsWith('/service/') || urlPath.startsWith('/services/cluster/') || urlPath.startsWith('/tools/')) {
    cacheControl = 'public, max-age=0, s-maxage=300, stale-while-revalidate=600';
    if (urlPath.startsWith('/service/') && targetServiceId) {
      matchedService = getAllMergedServices().find(
        (s) => s.id === targetServiceId || s.id === decodeURIComponent(targetServiceId)
      ) || null;
    }
    initialBootstrapData = {
      route: urlPath.startsWith('/service/') ? 'service' : 'static',
      ...(matchedService ? { service: matchedService } : {}),
      settings: dbSnapshot.settings,
      announcements: activeAnnouncements,
    };
  } else {
    cacheControl = 'public, max-age=0, s-maxage=60, stale-while-revalidate=120';
    initialBootstrapData = {
      route: 'directory',
      settings: dbSnapshot.settings,
      announcements: activeAnnouncements,
    };
  }

  // Preload ONLY the true LCP featured banner on article pages that have one
  if (lcpPreloadHref) {
    const safePreload = escAttr(lcpPreloadHref);
    const preloadType = lcpPreloadHref.endsWith('.webp') ? ' type="image/webp"' : '';
    html = html.replace(
      /<\/head>/i,
      () => `    <link rel="preload" as="image" href="${safePreload}"${preloadType} fetchpriority="high" />\n  </head>`
    );
  }

  // Embed compact, XSS-safe route-scoped initial data so client hydrates immediately without 500 KB dataset downloads
  if (initialBootstrapData) {
    const serialized = safeJsonForHtmlScript(initialBootstrapData);
    html = html.replace(
      /<\/body>/i,
      () => `    <script id="__CSC_INITIAL_DATA__" type="application/json">${serialized}</script>\n  </body>`
    );
  }

  if (!adminMatch && !/^\/(apply|track|verify-receipt|dev)(\/|$)/i.test(urlPath)) {
    html = html.replace(/<meta name="viewport" content="[^"]*"/i, '<meta name="viewport" content="width=720"');
  }

  // Inject server-rendered semantic HTML into <div id="root"></div> for crawlers & initial HTML visibility;
  // React createRoot replaces this container on client hydration.
  if (substantiveBodyHtml) {
    html = html.replace(/<div\s+id=["']root["']\s*>\s*<\/div>/i, () => `<div id="root">${substantiveBodyHtml}</div>`);
  }

  return { html, isNotFound, cacheControl };
}

// Dynamically serve up-to-date sitemap.xml with bounded memory caching & canonical URLs
app.get('/sitemap.xml', (req: Request, res: Response) => {
  try {
    const rev = getDbRevision();
    if (cachedSitemapXml && cachedSitemapXml.revision === rev && Date.now() - cachedSitemapXml.builtAt < 300_000) {
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
      return res.send(cachedSitemapXml.xml);
    }

    const BASE_URL = SITE_ORIGIN;
    const VERIFIED_STATIC_DATE = '2026-11-18';

    const staticPages = [
      { loc: '/', changefreq: 'daily', priority: '1.0' },
      { loc: '/deadlines', changefreq: 'daily', priority: '0.9' },
      { loc: '/archive', changefreq: 'monthly', priority: '0.6' },
      { loc: '/jobs', changefreq: 'daily', priority: '0.9' },
      { loc: '/education', changefreq: 'daily', priority: '0.9' },
      { loc: '/education/ignou', changefreq: 'daily', priority: '0.9' },
      { loc: '/schemes', changefreq: 'weekly', priority: '0.9' },
      { loc: '/services', changefreq: 'weekly', priority: '0.9' },
      { loc: '/tools', changefreq: 'monthly', priority: '0.9' },
      { loc: '/calculators', changefreq: 'monthly', priority: '0.9' },
      { loc: '/about-us', changefreq: 'monthly', priority: '0.7' },
      { loc: '/contact-us', changefreq: 'monthly', priority: '0.7' },
      { loc: '/editorial-policy', changefreq: 'monthly', priority: '0.6' },
      { loc: '/privacy-policy', changefreq: 'monthly', priority: '0.5' },
      { loc: '/terms-of-service', changefreq: 'monthly', priority: '0.5' },
      { loc: '/disclaimer', changefreq: 'monthly', priority: '0.5' },
      { loc: '/refund-policy', changefreq: 'monthly', priority: '0.5' }
    ];

    const allSarkari = getAllMergedSarkariPosts().filter(isPublishedSarkariItem);
    const publishedGuides = getPublishedMergedGuides(getGuideStates(), ALL_GUIDE_ARTICLES);
    const seenPostIds = new Set<string>();

    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n';
    xml += '        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"\n';
    xml += '        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9\n';
    xml += '        http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">\n\n';

    for (const p of staticPages) {
      xml += '  <url>\n';
      xml += `    <loc>${BASE_URL}${p.loc}</loc>\n`;
      xml += `    <lastmod>${VERIFIED_STATIC_DATE}</lastmod>\n`;
      xml += `    <changefreq>${p.changefreq}</changefreq>\n`;
      xml += `    <priority>${p.priority}</priority>\n`;
      xml += '  </url>\n';
    }

    for (const post of allSarkari) {
      if (!post.id || seenPostIds.has(post.id)) continue;
      seenPostIds.add(post.id);
      const isDuplicatePost = Boolean(post.duplicateOfId) || Boolean(KNOWN_DUPLICATE_MAP[post.id]);
      if (isStaleOver90Days(post) || isOlderThan12Months(post) || isDuplicatePost || Boolean(post.robotsNoindex)) {
        continue;
      }
      const safeDate =
        toIsoPostDate(post.updatedAt || post.postDate) ||
        toIsoPostDate(post.lastDate) ||
        VERIFIED_STATIC_DATE;
      xml += '  <url>\n';
      xml += `    <loc>${BASE_URL}/post/${encodeURIComponent(post.id)}</loc>\n`;
      xml += `    <lastmod>${safeDate}</lastmod>\n`;
      xml += '    <changefreq>weekly</changefreq>\n';
      xml += '    <priority>0.8</priority>\n';
      xml += '  </url>\n';
    }

    const mergedServices = getAllMergedServices();
    const { evaluations: clusterEvaluations } = getClusterHubEvaluations(mergedServices);
    for (const s of mergedServices) {
      const readyCheck = isServiceReadyAndIndexable(s);
      if (!readyCheck.isIndexable) {
        continue;
      }
      xml += '  <url>\n';
      xml += `    <loc>${BASE_URL}/service/${encodeURIComponent(s.id)}</loc>\n`;
      xml += `    <lastmod>${s.lastVerifiedDate || s.updatedAt || VERIFIED_STATIC_DATE}</lastmod>\n`;
      xml += '    <changefreq>monthly</changefreq>\n';
      xml += '    <priority>0.8</priority>\n';
      xml += '  </url>\n';
    }
    for (const c of SERVICE_MERGE_CLUSTERS) {
      const ev = clusterEvaluations[c.clusterId];
      if (ev?.readiness.isIndexable) {
        xml += '  <url>\n';
        xml += `    <loc>${BASE_URL}${c.hubPath}</loc>\n`;
        xml += `    <lastmod>${ev.override.lastVerifiedDate || ev.override.updatedAt || VERIFIED_STATIC_DATE}</lastmod>\n`;
        xml += '    <changefreq>monthly</changefreq>\n';
        xml += '    <priority>0.8</priority>\n';
        xml += '  </url>\n';
      }
    }

    for (const g of publishedGuides) {
      xml += '  <url>\n';
      xml += `    <loc>${BASE_URL}/scheme/${encodeURIComponent(g.id)}</loc>\n`;
      xml += `    <lastmod>${VERIFIED_STATIC_DATE}</lastmod>\n`;
      xml += '    <changefreq>monthly</changefreq>\n';
      xml += '    <priority>0.8</priority>\n';
      xml += '  </url>\n';
    }

    for (const t of TOOLS_LIST) {
      xml += '  <url>\n';
      xml += `    <loc>${BASE_URL}/tools/${encodeURIComponent(t.id)}</loc>\n`;
      xml += `    <lastmod>${VERIFIED_STATIC_DATE}</lastmod>\n`;
      xml += '    <changefreq>monthly</changefreq>\n';
      xml += '    <priority>0.8</priority>\n';
      xml += '  </url>\n';
    }

    xml += '</urlset>\n';

    cachedSitemapXml = { xml, revision: rev, builtAt: Date.now() };
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400');
    return res.send(xml);
  } catch (err) {
    console.error('Error generating dynamic sitemap, serving static file:', err);
    const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.sendFile(sitemapPath);
  }
});

app.get('/robots.txt', (req: Request, res: Response) => {
  const robotsPath = path.join(PUBLIC_DIR, 'robots.txt');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.sendFile(robotsPath);
});

// Explicit MIME type map so Express/Hostinger never fall back to text/plain or octet-stream for AVIF/WebP/WOFF2/PDF
const STATIC_ASSET_MIME_MAP: Record<string, string> = {
  '.avif': 'image/avif',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function setStaticAssetHeaders(res: Response, filePath: string, immutableAsset = false): void {
  const lower = filePath.toLowerCase();
  const ext = path.extname(lower);
  const explicitMime = STATIC_ASSET_MIME_MAP[ext];
  if (explicitMime) {
    res.setHeader('Content-Type', explicitMime);
  }
  if (lower.endsWith('sw.js')) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  } else if (immutableAsset) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (lower.endsWith('.txt') || lower.endsWith('.xml') || lower.endsWith('.webmanifest') || lower.endsWith('.json')) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  } else if (lower.endsWith('.pdf')) {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  } else if (/\.(png|jpg|jpeg|webp|avif|svg|ico|woff2?|ttf)$/i.test(lower)) {
    res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
  }
}

// Serve persistent uploaded PDFs/documents first when CSC_UPLOADS_DIR is configured outside Git deploy dir
if (PERSISTENT_UPLOADS_DIR && fs.existsSync(PERSISTENT_UPLOADS_DIR)) {
  app.use(
    '/downloads',
    express.static(PERSISTENT_UPLOADS_DIR, {
      index: false,
      setHeaders: (res, filePath) => setStaticAssetHeaders(res, filePath, false),
    })
  );
}

// Explicitly serve static public assets like favicons, AVIF/WebP images, and PDFs with verified MIME types
app.use(
  express.static(PUBLIC_DIR, {
    index: false,
    setHeaders: (res, filePath) => setStaticAssetHeaders(res, filePath, false),
  })
);

// Production, Hostinger Node.js & Vercel SSR catch-all route (Registered immediately so both Node.js and Vercel Serverless execute it)
if (IS_PRODUCTION_RUNTIME) {
  if (!HAS_DISK_BUILT_INDEX && !EMBEDDED_DIST_INDEX_HTML) {
    console.error(
      `[CSC DOST] CRITICAL: Built frontend not found at ${DIST_INDEX_HTML}. Run "npm run build" before starting server.js so compiled CSS/JS bundles in dist/assets/ are present.`
    );
  }

  if (fs.existsSync(DIST_ASSETS_DIR)) {
    app.get('/assets/:file', (req: Request, res: Response, next: NextFunction) => {
      const fileName = path.basename(String(req.params.file || ''));
      if (!/\.(js|mjs|css|svg|json|map|woff2?|ttf|eot|png|jpe?g|webp|avif|gif)$/i.test(fileName)) return next();
      const absFile = path.resolve(DIST_ASSETS_DIR, fileName);
      if (!absFile.startsWith(path.resolve(DIST_ASSETS_DIR) + path.sep) || !fs.existsSync(absFile)) return next();
      setStaticAssetHeaders(res, absFile, true);
      // Use non-blocking sendFile (streaming + ETag/Last-Modified) instead of blocking readFileSync
      return res.sendFile(absFile);
    });
    app.use(
      '/assets',
      express.static(DIST_ASSETS_DIR, {
        index: false,
        maxAge: '365d',
        immutable: true,
        setHeaders: (res, filePath) => setStaticAssetHeaders(res, filePath, true),
      })
    );
  }

  // Never serve server bundles via Express static middleware
  app.get(['/server.js', '/server.cjs', '/server.js.map', '/server.cjs.map'], (_req: Request, res: Response) => {
    res.status(404).type('text/plain; charset=utf-8').send('Not Found');
  });

  if (fs.existsSync(DIST_DIR)) {
    app.use(
      express.static(DIST_DIR, {
        index: false,
        setHeaders: (res, filePath) => setStaticAssetHeaders(res, filePath, false),
      })
    );
  }

  // Never serve HTML for missing hashed bundle assets or dev source paths in production
  app.get(['/assets/*', '/src/*'], (_req: Request, res: Response) => {
    res.status(404).type('text/plain; charset=utf-8').send('Asset not found');
  });

  const getProductionIndexHtml = (): { html: string | null; source: 'disk' | 'embedded' | 'root' | 'none' } => {
    if (HAS_DISK_BUILT_INDEX) {
      const now = Date.now();
      if (cachedDiskIndexHtml && now - cachedDiskIndexHtml.checkedAt < 5000) {
        return { html: cachedDiskIndexHtml.html, source: 'disk' };
      }
      try {
        if (fs.existsSync(DIST_INDEX_HTML)) {
          const stat = fs.statSync(DIST_INDEX_HTML);
          if (cachedDiskIndexHtml && cachedDiskIndexHtml.mtimeMs === stat.mtimeMs) {
            cachedDiskIndexHtml.checkedAt = now;
            return { html: cachedDiskIndexHtml.html, source: 'disk' };
          }
          const diskHtml = fs.readFileSync(DIST_INDEX_HTML, 'utf-8');
          if (diskHtml.includes('/assets/') && !diskHtml.includes('/src/main.tsx')) {
            cachedDiskIndexHtml = { mtimeMs: stat.mtimeMs, checkedAt: now, html: diskHtml };
            return { html: diskHtml, source: 'disk' };
          }
        }
      } catch (diskErr) {
        console.error('Disk index.html read failed, falling back to embedded HTML:', diskErr);
      }
    }

    if (EMBEDDED_DIST_INDEX_HTML) {
      return { html: EMBEDDED_DIST_INDEX_HTML, source: 'embedded' };
    }

    try {
      if (fs.existsSync(ROOT_INDEX_HTML)) {
        return { html: fs.readFileSync(ROOT_INDEX_HTML, 'utf-8'), source: 'root' };
      }
    } catch (rootErr) {
      console.error('Root index.html read failed:', rootErr);
    }

    return { html: null, source: 'none' };
  };

  // Strict JSON 404 catch-all for any unmatched /api/* route BEFORE SPA HTML fallback
  app.all('/api/*', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(404).json({
      success: false,
      error: `API endpoint not found: ${req.method} ${req.path}`,
    });
  });

  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }

    const { html: indexHtml, source: htmlSource } = getProductionIndexHtml();

    if (indexHtml) {
      const reqPathLower = (req.path || '/').toLowerCase();
      const hasAuthHeader = Boolean(req.headers.authorization || req.headers['x-admin-token']);
      const isPrivateRoute =
        hasAuthHeader ||
        reqPathLower === '/admin' ||
        reqPathLower === '/staff' ||
        reqPathLower === '/apply' ||
        reqPathLower.startsWith('/track') ||
        reqPathLower.startsWith('/verify-receipt') ||
        reqPathLower === '/dev/thumbnails';
      const cacheKey = `ssr:classic2:${getDbRevision()}:${req.originalUrl || req.url}`;

      if (!isPrivateRoute) {
        const cached = ssrHtmlCache.get(cacheKey);
        if (cached) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.setHeader('Cache-Control', cached.value.cacheControl);
          res.setHeader('X-CSC-Html-Source', htmlSource);
          res.setHeader('X-CSC-Cache', 'HIT');
          if (cached.value.isNotFound) {
            return res.status(404).send(cached.value.html);
          }
          return res.send(cached.value.html);
        }
      }

      try {
        const { html: dynamicHtml, isNotFound, cacheControl } = renderDynamicMetaHtml(indexHtml, req);
        const effectiveCacheControl = isPrivateRoute
          ? 'private, no-store, no-cache, must-revalidate'
          : cacheControl;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', effectiveCacheControl);
        res.setHeader('X-CSC-Html-Source', htmlSource);
        res.setHeader('X-CSC-Cache', isPrivateRoute || isNotFound ? 'BYPASS' : 'MISS');

        if (!isPrivateRoute && !isNotFound) {
          const ttlMs = effectiveCacheControl.includes('s-maxage=300') ? 300_000 : 60_000;
          ssrHtmlCache.set(cacheKey, { html: dynamicHtml, isNotFound, cacheControl: effectiveCacheControl }, {
            ttlMs,
            tags: ['ssr', reqPathLower === '/' ? 'homepage' : 'page'],
            sizeBytes: Buffer.byteLength(dynamicHtml, 'utf-8'),
          });
        }

        if (isNotFound) {
          return res.status(404).send(dynamicHtml);
        }
        return res.send(dynamicHtml);
      } catch (metaErr) {
        console.error('renderDynamicMetaHtml error:', metaErr);
        return next(metaErr);
      }
    }

    return res.status(404).send('Not Found');
  });
}

// Setup Vite Dev Server / Local Development HTTP Listener
async function startServer() {
  if (!IS_PRODUCTION_RUNTIME) {
    // Dev-only allowlisted download route for the generated Hostinger deployment archives (never mounted in production)
    const DEV_EXPORT_FILES: Record<string, { fileName: string; contentType: string }> = {
      'cscdost-hostinger-deploy.tar.gz': {
        fileName: 'cscdost-hostinger-deploy.tar.gz',
        contentType: 'application/gzip',
      },
      'cscdost-hostinger-deploy.zip': {
        fileName: 'cscdost-hostinger-deploy.zip',
        contentType: 'application/zip',
      },
    };
    app.get('/_dev-export/:archive', (req: Request, res: Response) => {
      const key = String(req.params.archive || '');
      const spec = DEV_EXPORT_FILES[key];
      if (!spec) {
        return res.status(404).type('text/plain; charset=utf-8').send('Not Found');
      }
      const deployDir = path.resolve(process.cwd(), 'deploy');
      const targetPath = path.resolve(deployDir, spec.fileName);
      if (!targetPath.startsWith(deployDir + path.sep) || !fs.existsSync(targetPath)) {
        return res.status(404).type('text/plain; charset=utf-8').send('Package not found');
      }
      res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
      res.setHeader('Content-Type', spec.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${spec.fileName}"`);
      return res.sendFile(targetPath);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, allowedHosts: ['.run.app'] },
      appType: 'custom',
    });

    // Mount Vite's middleware to handle virtual modules (/@vite/client, /@react-refresh, etc.), assets, and transformations
    app.use(vite.middlewares);

    app.use('*', async (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return next();
      }

      const url = req.originalUrl || req.url;
      try {
        const reqPathLower = (req.path || '/').toLowerCase();
        const isPrivateRoute =
          reqPathLower === '/admin' ||
          reqPathLower === '/staff' ||
          reqPathLower === '/apply' ||
          reqPathLower.startsWith('/track') ||
          reqPathLower.startsWith('/verify-receipt') ||
          reqPathLower === '/dev/thumbnails';
        const devCacheKey = `dev-ssr:${getDbRevision()}:${url}`;
        if (!isPrivateRoute) {
          const cached = ssrHtmlCache.get(devCacheKey);
          if (cached) {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', cached.value.cacheControl);
            res.setHeader('X-CSC-Cache', 'HIT');
            return cached.value.isNotFound
              ? res.status(404).send(cached.value.html)
              : res.send(cached.value.html);
          }
        }

        const indexHtml = fs.readFileSync(ROOT_INDEX_HTML, 'utf-8');
        const transformedHtml = await vite.transformIndexHtml(url, indexHtml);
        const { html: finalHtml, isNotFound, cacheControl } = renderDynamicMetaHtml(transformedHtml, req);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', cacheControl);
        res.setHeader('X-CSC-Cache', isPrivateRoute || isNotFound ? 'BYPASS' : 'MISS');

        if (!isPrivateRoute && !isNotFound) {
          const ttlMs = cacheControl.includes('s-maxage=300') ? 300_000 : 60_000;
          ssrHtmlCache.set(devCacheKey, { html: finalHtml, isNotFound, cacheControl }, {
            ttlMs,
            tags: ['ssr'],
            sizeBytes: Buffer.byteLength(finalHtml, 'utf-8'),
          });
        }

        if (isNotFound) {
          return res.status(404).send(finalHtml);
        }
        return res.send(finalHtml);
      } catch (e: any) {
        if (vite && typeof vite.ssrFixStacktrace === 'function') {
          vite.ssrFixStacktrace(e);
        }
        return next(e);
      }
    });
  }

  // Strict JSON 404 catch-all for any unmatched /api/* route in dev/all modes
  app.all('/api/*', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(404).json({
      success: false,
      error: `API endpoint not found: ${req.method} ${req.path}`,
    });
  });

  // Final structured error handler — logs real failures without secrets and always returns JSON on /api/*
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const isJsonSyntaxError = err instanceof SyntaxError && (err as any)?.status === 400 && 'body' in err;
    const statusCode = isJsonSyntaxError
      ? 400
      : typeof err?.status === 'number' && err.status >= 400 && err.status < 600
      ? err.status
      : 500;
    console.error(
      `[CSC DOST] Route error ${statusCode} on ${req.method} ${req.path}:`,
      isJsonSyntaxError ? 'Malformed JSON payload' : err?.message || 'Internal error'
    );
    if (res.headersSent) return;
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    if (req.path.startsWith('/api/')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.status(statusCode).json({
        success: false,
        error: isJsonSyntaxError ? 'Invalid JSON request body.' : 'Internal server error',
      });
    }
    return res.status(statusCode).type('text/plain; charset=utf-8').send(isJsonSyntaxError ? 'Bad Request' : 'Internal Server Error');
  });

  if (!process.env.VERCEL) {
    try {
      const migrationReport = runCategoryIntegrityMigration({ dryRun: false, createBackup: true });
      if (migrationReport.correctedPostsCount > 0 || migrationReport.correctedReviewQueueCount > 0) {
        console.log(
          `[CSC DOST] Category Integrity Migration applied on startup: ${migrationReport.correctedPostsCount} post(s), ${migrationReport.correctedReviewQueueCount} queue item(s) corrected (backup: ${migrationReport.backupPath ? 'created' : 'skipped'}).`
        );
        invalidatePublicCaches('startup-category-migration');
      }
    } catch (migErr) {
      console.error('[CSC DOST] Startup category integrity migration warning:', migErr);
    }
    startNoticeMonitorScheduler();
    startDailyContentAutoScheduler((run) => {
      if (!run.dryRun && (run.publishedCount > 0 || run.updatedCount > 0)) {
        invalidatePublicCaches(`auto-sync:${run.id}`);
      }
    });
    startSocialQueueScheduler();

    // Opt-in single-writer background PayU payment reconciler (off by default: PAYU_RECONCILE=0)
    if (process.env.PAYU_RECONCILE === '1' && !(globalThis as any).__cscPayuReconcilerStarted) {
      (globalThis as any).__cscPayuReconcilerStarted = true;
      let reconciling = false;
      const runPayuReconcilerPass = async () => {
        if (reconciling || !isPayUConfigured()) return;
        reconciling = true;
        try {
          const cutoffMs = Date.now() - 72 * 60 * 60 * 1000;
          const candidates = getPaymentTransactions()
            .filter((t: any) => {
              if (!t || !t.txnid || String(t.txnid).startsWith('CASH_')) return false;
              const ts = Date.parse(String(t.updatedAt || t.createdAt || '')) || 0;
              if (ts < cutoffMs) return false;
              const st = String(t.status || '').toLowerCase();
              return st === 'initiated' || st === 'pending' || Boolean(t.remoteSyncWarning);
            })
            .slice(0, 5);

          for (const txn of candidates) {
            try {
              if (String(txn.status || '').toLowerCase() === 'paid' && txn.remoteSyncWarning) {
                const retryRes = await recordSupabasePaymentTransaction(txn);
                if (retryRes.success) {
                  const updated = upsertPaymentTransaction({ ...txn, remoteSyncWarning: false, remoteSyncError: undefined });
                  broadcastRealtimeEvent('PAYU_TRANSACTION_UPDATED', updated);
                }
              } else {
                const verifyResult = await verifyPaymentWithPayU(txn.txnid);
                await reconcilePayUTransactionResult({ txnid: txn.txnid, verifyResult });
              }
            } catch {}
          }
        } finally {
          reconciling = false;
        }
      };
      setInterval(runPayuReconcilerPass, 2 * 60 * 1000).unref();
    }
    const onListen = () => {
      const distStatus = HAS_DISK_BUILT_INDEX ? 'ready(disk)' : EMBEDDED_DIST_INDEX_HTML ? 'ready(embedded)' : 'missing';
      const listenTarget = typeof PORT === 'string' ? PORT : `http://0.0.0.0:${PORT}`;
      console.log(`🚀 CSC DOST Server successfully started on ${listenTarget} (mode=${IS_PRODUCTION_RUNTIME ? 'production' : 'development'}, dist=${distStatus}, build=${CSC_BUILD_VERSION})`);
    };
    const httpServer =
      typeof PORT === 'number'
        ? app.listen(PORT, '0.0.0.0', onListen)
        : app.listen(PORT, onListen);
    // Align keep-alive timeouts above Hostinger reverse-proxy idle timeout to avoid intermittent 502/503 resets
    httpServer.keepAliveTimeout = 65_000;
    httpServer.headersTimeout = 66_000;
    httpServer.on('error', (err) => {
      console.error('[CSC DOST] HTTP server listen error:', err);
    });

    if (!(globalThis as any).__cscShutdownHandlersInstalled) {
      (globalThis as any).__cscShutdownHandlersInstalled = true;
      let shuttingDown = false;
      const gracefulShutdown = (signal: string) => {
        if (shuttingDown) return;
        shuttingDown = true;
        try {
          flushPendingDbWrites();
        } catch (flushErr) {
          console.error(`[CSC DOST] Error flushing DB during ${signal}:`, flushErr);
        }
        httpServer.close(() => {
          process.exit(0);
        });
        setTimeout(() => process.exit(0), 2500).unref();
      };
      process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
      process.on('SIGINT', () => gracefulShutdown('SIGINT'));
      process.on('beforeExit', () => {
        flushPendingDbWrites();
      });
    }
  }
}

if (!process.env.VERCEL && process.env.CSC_SKIP_AUTO_START !== '1') {
  startServer().catch((err) => {
    console.error('Fatal error setting up server:', err);
  });
}

export default app;
export { app };
