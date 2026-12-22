import {planRecovery, reviewedPosts, readerDescription, recoverClosing} from './recoveryV9';
import {saveReviewedDrafts} from '../dbServer';
import { createHash } from 'node:crypto';
import { timing, effectiveMode, oncePerScan, verifiedSummary } from './publishingV8';
import {context, scans, regional, report, publicUrl, setting} from './scanDiagnostics';
import {noticeDates,isoDay,istDay} from './noticeDates';
import {
  getDb,
  saveDb,
  withAutoSyncDbLock,
  recordDraftLifecycleEvent,
  getAutoSyncSettings,
  getAutoSyncState,
  saveAutoSyncState,
  addAutoSyncRunRecord,
  getAutoSyncSourceHealth,
  saveAutoSyncSourceHealth,
  commitAutoSyncPostAtomic,
  upsertReviewQueueItem,
  getReviewQueue,
  createAutomaticDbBackup,
  addAutoSyncNotification,
  getAutoSyncJobs,
  getAutoSyncJobById,
  getActiveAutoSyncJob,
  getResumableAutoSyncJob,
  upsertAutoSyncJob,
  getAutoSyncVerifiedDates,
  upsertAutoSyncVerifiedDates,
  getAutoSyncHttpCache,
  upsertAutoSyncHttpCache,
  getAutoSyncDeferredRetries,
  saveAutoSyncDeferredRetries,
  getCustomSarkariPosts,
  type AutoSyncRunRecord,
  type AutoSyncJobRecord,
  type AutoSyncItemLog,
  type AutoSyncFailedSourceLog,
  type AutoSyncBrokenLinkLog,
  type AutoSyncSourceHealth,
  type AutoSyncErrorCategory,
  type AutoSyncSettings,
  type AutoSyncPublishMode,
  type AutoSyncTriggerType,
  type AutoSyncSkippedSlotLog,
  type AutoSyncQueuedScan,
  type AutoSyncVerifiedDateRecord,
  type AutoSyncHttpCacheEntry as AutoSyncHttpCacheRecord,
  type AutoSyncDeferredRetryRecord as AutoSyncDeferredRetryItem,
  type ReviewQueueItem,
  getAutoSyncRuns,
} from '../dbServer';
import { SARKARI_DATA } from '../data/sarkariData';
import type { SarkariItem, PostStructuredType, TimelineStep, PostFaqItem } from '../data/sarkariMeta';
import {
  classifySarkariNotice, isVacancyStatement,
  auditAndNormalizePostCategory,
  detectProcurementOrVendorNotice,
} from '../utils/noticeClassification';
import {
  getAllVerifiedPortalSources,
  buildAllowedOfficialHostsSet,
  validateOutboundOfficialUrl,
  isPrivateOrReservedIp,
  isVerifiedNarrowExternalDestination,
  type OfficialPortalSource,
  type PortalParserType,
} from './portalSources';
import {
  buildExtractedNoticeCandidate,
  extractTextAndHashFromPdfBuffer,
  extractStructuredFieldsFromText,
  extractStrictPublicationDate,
  extractAdvertisementNumber,
  classifyNoticeStageAndType,
  stripHtmlToCleanText,
  stripNonPublicationDatePhrases,
  sanitizeExtractedNoticeTitle,
  decodeHtmlEntities,
  parseIndianDateString,
  ddMmYyyyToIstMidnightMs,
  inferUpperBoundHistoricalDateMs,
  getTodayIstDdMmYyyy,
  type RawDiscoveredNotice,
  type ExtractedNoticeCandidate,
  type PublishedDateSourceKind,
  type OfficialNoticeCategoryLabel,
} from './pdfExtractor';
import {
  loadFullExistingCorpus,
  evaluateCandidateAgainstDatabase,
  normalizeOfficialUrl,
  hashNormalizedUrl,
  computeTitleSimilarity,
  type ExistingCorpusSnapshot,
  type DedupEvaluationResult,
  type ReviewQueueFingerprintRecord,
} from './dedupEngine';
import {
  sanitizeAlertLogText,
  dispatchOwnerWhatsAppAlert,
  STAFF_REVIEW_URL,
} from './whatsappAlerts';
import { validateAutomatedArticleQuality } from '../utils/contentQualityValidator';
type QualityGateResult = ReturnType<typeof validateAutomatedArticleQuality>;
import {
  fetchWithTrustedTls,
  attemptVerifiedAiaIntermediateResolution,
} from './tlsTrust';
import { enqueuePublishedArticleForSocial } from './social/scheduler';
import crypto from 'crypto';

// Transparent, honest updater User-Agent without URL pattern (avoids false WAF blocks on NIC S3WaaS / UPSC while respecting robots.txt)
const USER_AGENT = 'CSCDost-OfficialUpdater/4.0';
const MAX_HTML_BYTES = 5_000_000; // 5 MB cap (supports IGNOU /announcements/0?nav=6 & large official notice tables)
export const DEFAULT_AUTO_SYNC_MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB bounded PDF limit per file
const ROBOTS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const PER_PORTAL_DETAIL_BUDGET_MS = 35_000; // Cap per-portal detail fetch time so 1 slow server never stalls a run

export function getAutoSyncMaxPdfBytes(): number {
  const raw = Number(process.env.AUTO_SYNC_MAX_PDF_BYTES || String(DEFAULT_AUTO_SYNC_MAX_PDF_BYTES));
  if (!Number.isFinite(raw) || raw <= 0) return DEFAULT_AUTO_SYNC_MAX_PDF_BYTES;
  return Math.max(1_048_576, Math.min(25 * 1024 * 1024, Math.round(raw)));
}

const pdfPreviewBytes = () => Math.max(getAutoSyncMaxPdfBytes(),setting('CSC_PDF_PREVIEW_MB',24,10,32)*1048576);

export function formatAutoSyncTriggerLabel(trigger: AutoSyncTriggerType | string | undefined): string {
  switch (trigger) {
    case 'external_cron':
      return 'Hostinger Cron';
    case 'scheduled_ist':
      return 'Internal Scheduler';
    case 'retry':
      return 'Retry';
    case 'dry_run':
      return 'Dry Run';
    case 'manual':
    default:
      return 'Manual';
  }
}

export function getAutoSyncRuntimeConfig(): {
  timeoutMs: number;
  concurrency: number;
  maxRetries: number;
  maxPdfBytes: number;
} {
  const rawTimeout = Number(process.env.AUTO_SYNC_TIMEOUT_MS || '18000');
  const rawConcurrency = Number(process.env.AUTO_SYNC_CONCURRENCY || '8');
  const rawRetries = Number(process.env.AUTO_SYNC_MAX_RETRIES || '2');
  return {
    timeoutMs: Number.isFinite(rawTimeout) ? Math.max(5000, Math.min(45000, Math.round(rawTimeout))) : 18000,
    concurrency: Number.isFinite(rawConcurrency) ? Math.max(1, Math.min(10, Math.round(rawConcurrency))) : 8,
    maxRetries: Number.isFinite(rawRetries) ? Math.max(1, Math.min(5, Math.round(rawRetries))) : 2,
    maxPdfBytes: getAutoSyncMaxPdfBytes(),
  };
}

/**
 * Per-domain concurrency semaphore & polite spacing (Phase 4 & 7):
 * Prevents simultaneous keep-alive bursts to sensitive university portals (e.g. Kashmir University & COEJU)
 * that reset TCP sockets with ECONNRESET under >1 concurrent connection.
 */
interface DomainSemaphoreState {
  active: number;
  lastCompletedAt: number;
  waiters: Array<() => void>;
}

const domainSemaphores = new Map<string, DomainSemaphoreState>();

function getDomainConcurrencyPolicy(hostname: string): { maxConcurrent: number; minSpacingMs: number } {
  const h = hostname.toLowerCase().replace(/^www\./, '');
  if (h.includes('kashmiruniversity.net') || h.includes('uok.edu.in') || h.includes('coeju.com')) {
    return { maxConcurrent: 1, minSpacingMs: 260 };
  }
  if (h.includes('jkssb.nic.in') || h.includes('cusrinagar.edu.in') || h.includes('ibps.in')) {
    return { maxConcurrent: 2, minSpacingMs: 120 };
  }
  return { maxConcurrent: 2, minSpacingMs: 40 };
}

export async function withDomainConcurrencySlot<T>(targetUrl: string, fn: () => Promise<T>): Promise<T> {
  let host = '';
  try {
    host = new URL(targetUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return fn();
  }
  if (!host) return fn();

  const { maxConcurrent, minSpacingMs } = getDomainConcurrencyPolicy(host);
  let state = domainSemaphores.get(host);
  if (!state) {
    state = { active: 0, lastCompletedAt: 0, waiters: [] };
    domainSemaphores.set(host, state);
  }

  if (state.active >= maxConcurrent) {
    await new Promise<void>((resolve) => {
      state!.waiters.push(resolve);
    });
  }
  state.active++;

  const elapsed = Date.now() - state.lastCompletedAt;
  if (state.lastCompletedAt > 0 && elapsed < minSpacingMs) {
    await new Promise((r) => setTimeout(r, minSpacingMs - elapsed));
  }

  try {
    return await fn();
  } finally {
    state.active = Math.max(0, state.active - 1);
    state.lastCompletedAt = Date.now();
    const next = state.waiters.shift();
    if (next) next();
  }
}

interface RobotsRuleCache {
  fetchedAt: number;
  disallowPaths: string[];
}

interface RunScanSharedContext {
  /** Per-run shared cache for central fallback feeds (e.g. rrb.indianrailways.gov.in fetched ONCE for all 21 RRBs) */
  sharedFetchCache: Map<string, Promise<SafeFetchResult>>;
  /** Per-run shared cache for notice detail pages & PDFs (avoids downloading the same central CEN PDF 21 times) */
  pdfReads: Map<string, ReturnType<typeof extractTextAndHashFromPdfBuffer>>;
  sharedDetailCache: Map<string, Promise<SafeFetchResult>>;
  /** Persistent verified publication dates loaded once per run + updated atomically */
  verifiedDates: Record<string, AutoSyncVerifiedDateRecord>;
  pendingVerifiedDateUpdates: Record<string, AutoSyncVerifiedDateRecord>;
  /** Persistent HTTP ETag / Last-Modified / PDF hash cache loaded once per run */
  httpCache: Record<string, AutoSyncHttpCacheRecord>;
  pendingHttpCacheUpdates: Record<string, AutoSyncHttpCacheRecord>;
  /** Transient PDF / network failures queued for end-of-run deferred retry */
  deferredRetryQueue: AutoSyncDeferredRetryItem[];
}

function createRunScanSharedContext(): RunScanSharedContext {
  return {
    sharedFetchCache: new Map(),
    sharedDetailCache: new Map(),
    pdfReads: new Map(),
    verifiedDates: getAutoSyncVerifiedDates(),
    pendingVerifiedDateUpdates: {},
    httpCache: getAutoSyncHttpCache(),
    pendingHttpCacheUpdates: {},
    deferredRetryQueue: [],
  };
}

function fetchViaSharedCache(
  cache: Map<string, Promise<SafeFetchResult>>,
  key: string,
  loader: () => Promise<SafeFetchResult>
): Promise<SafeFetchResult> {
  const existing = cache.get(key);
  if (existing) return existing;
  const promise = loader();
  cache.set(key, promise);
  return promise;
}

const robotsCache = new Map<string, RobotsRuleCache>();
const robotsInFlight = new Map<string, Promise<RobotsRuleCache>>();
let activeRunPromise: Promise<AutoSyncRunRecord> | null = null;
let activeBackgroundJobId: string | null = null;
let activeBackgroundJobPromise: Promise<void> | null = null;
const cancelRequestedJobIds = new Set<string>();
let registeredJobCompletedCallback: ((run: AutoSyncRunRecord) => void) | null = null;
let istSchedulerStarted = false;

export function isAutoSyncRunning(): boolean {
  return activeRunPromise !== null || activeBackgroundJobId !== null || Boolean(getActiveAutoSyncJob());
}

export function sanitizeJobForApi(job: AutoSyncJobRecord): Omit<
  AutoSyncJobRecord,
  | 'partialCandidates'
  | 'partialFailedSources'
  | 'partialRestrictedSources'
  | 'partialReachableEmptySources'
  | 'partialLoginOnlySources'
  | 'partialCentralFallbackSources'
  | 'partialBrokenLinks'
> & {
  percentComplete: number;
} {
  const {
    partialCandidates: _pc,
    partialFailedSources: _pf,
    partialRestrictedSources: _pr,
    partialReachableEmptySources: _pe,
    partialLoginOnlySources: _plo,
    partialCentralFallbackSources: _pcf,
    partialBrokenLinks: _pb,
    ...rest
  } = job;
  const percentComplete =
    job.totalPortals > 0 ? Math.min(100, Math.round((job.scannedPortals / job.totalPortals) * 100)) : 0;
  return {
    ...rest,
    triggerLabel: rest.triggerLabel || formatAutoSyncTriggerLabel(rest.trigger),
    directExtractedCount: rest.directExtractedCount ?? rest.extractedCount,
    centralFallbackCount: rest.centralFallbackCount ?? 0,
    lastError: rest.lastError ? sanitizeAlertLogText(rest.lastError) : undefined,
    percentComplete,
  };
}

/**
 * Unwraps Node/Undici fetch errors (including nested `err.cause` chains) so generic
 * "fetch failed" messages are replaced with precise DNS, TLS, Timeout, or Socket diagnostics.
 */
export function formatDetailedFetchError(
  err: any,
  url: string,
  timeoutMs?: number
): { category: AutoSyncErrorCategory; summary: string; underlyingCause: string; retryable: boolean; ipv4Candidate: boolean } {
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  })();

  const chain: Array<{ code?: string; name?: string; message?: string; syscall?: string }> = [];
  let cur: any = err;
  for (let i = 0; i < 5 && cur; i++) {
    chain.push({
      code: cur.code ? String(cur.code) : undefined,
      name: cur.name ? String(cur.name) : undefined,
      message: cur.message ? String(cur.message) : undefined,
      syscall: cur.syscall ? String(cur.syscall) : undefined,
    });
    cur = cur.cause;
  }

  const allCodes = chain
    .map((c) => {
      if (!c.code) return '';
      if (c.code === '20') return 'ABORT_ERR';
      return /^\d+$/.test(c.code) ? '' : c.code;
    })
    .filter(Boolean);
  const combinedMsg = chain.map((c) => `${c.code && !/^\d+$/.test(c.code) ? `[${c.code}] ` : ''}${c.message || ''}`).join(' | ');
  const underlyingCause = sanitizeAlertLogText(combinedMsg || 'Unknown network error').slice(0, 260);
  const primaryCode = allCodes.find((c) => c !== 'UND_ERR_ABORTED' && c !== 'ABORT_ERR') || allCodes[0] || '';

  // 0. Bounded PDF / Payload Size Limit (NEVER classify oversized downloads as network errors!)
  if (
    err?.__cscCapExceeded ||
    allCodes.includes('ERR_PAYLOAD_TOO_LARGE') ||
    /payload\s+exceeds\s+safety|exceeded\s+\d+\s*kb\s+safety|pdf\/payload\s+size/i.test(combinedMsg)
  ) {
    return {
      category: 'pdf_size_limit',
      summary: sanitizeAlertLogText(err?.message || `PDF/payload from ${host} exceeded configured size limit`),
      underlyingCause,
      retryable: false,
      ipv4Candidate: false,
    };
  }

  // 1. Timeout / Abort
  if (
    err?.name === 'AbortError' ||
    allCodes.includes('ABORT_ERR') ||
    allCodes.includes('ETIMEDOUT') ||
    allCodes.includes('UND_ERR_CONNECT_TIMEOUT') ||
    allCodes.includes('UND_ERR_HEADERS_TIMEOUT') ||
    allCodes.includes('UND_ERR_BODY_TIMEOUT') ||
    /aborted|timed?\s*out|timeout/i.test(combinedMsg)
  ) {
    const label = primaryCode ? ` (${primaryCode})` : '';
    const sec = timeoutMs ? ` after ${Math.round(timeoutMs / 1000)}s` : '';
    return {
      category: 'timeout',
      summary: `Connection timeout${sec} for ${host}${label}`,
      underlyingCause,
      retryable: true,
      ipv4Candidate: true,
    };
  }

  // 2. DNS Failures
  if (
    allCodes.includes('ENOTFOUND') ||
    allCodes.includes('EAI_AGAIN') ||
    allCodes.includes('ENODATA') ||
    allCodes.includes('ESERVFAIL') ||
    /ENOTFOUND|EAI_AGAIN|getaddrinfo/i.test(combinedMsg)
  ) {
    return {
      category: 'dns',
      summary: `DNS resolution failed for ${host} (${primaryCode || 'DNS_ERROR'})`,
      underlyingCause,
      retryable: primaryCode === 'EAI_AGAIN',
      ipv4Candidate: false,
    };
  }

  // 3. TLS / SSL Certificate or Handshake Failures (NEVER bypass certificate verification;
  //    exclude plain TCP socket disconnects like ECONNRESET before TLS completes so they are retried as network errors)
  const isSocketDisconnectBeforeTls =
    allCodes.includes('ECONNRESET') || /disconnected before secure TLS/i.test(combinedMsg);
  if (
    !isSocketDisconnectBeforeTls &&
    (allCodes.some((c) =>
      /CERT|TLS|SSL|DEPTH_ZERO|UNABLE_TO_VERIFY|UNABLE_TO_GET_ISSUER|SELF_SIGNED|ALTNAME|HANDSHAKE/i.test(c)
    ) ||
      /certificate|ssl|tls|issuer cert|self signed|altname/i.test(combinedMsg))
  ) {
    let tlsHint = 'TLS/SSL handshake or certificate validation failed';
    if (allCodes.includes('UNABLE_TO_GET_ISSUER_CERT_LOCALLY') || /unable to get local issuer/i.test(combinedMsg)) {
      tlsHint = 'TLS error: Portal server sent incomplete SSL intermediate certificate chain (UNABLE_TO_GET_ISSUER_CERT_LOCALLY)';
    } else if (allCodes.includes('CERT_HAS_EXPIRED') || /certificate has expired/i.test(combinedMsg)) {
      tlsHint = 'TLS error: Portal SSL certificate has expired (CERT_HAS_EXPIRED)';
    } else if (allCodes.includes('ERR_TLS_CERT_ALTNAME_INVALID')) {
      tlsHint = 'TLS error: Portal SSL certificate hostname mismatch (ERR_TLS_CERT_ALTNAME_INVALID)';
    } else if (allCodes.includes('DEPTH_ZERO_SELF_SIGNED_CERT') || allCodes.includes('SELF_SIGNED_CERT_IN_CHAIN')) {
      tlsHint = `TLS error: Portal uses untrusted/self-signed SSL certificate (${primaryCode})`;
    } else if (primaryCode) {
      tlsHint = `TLS/SSL handshake error (${primaryCode})`;
    }
    return {
      category: 'tls',
      summary: tlsHint,
      underlyingCause,
      retryable: allCodes.includes('ERR_SSL_UNEXPECTED_MESSAGE'),
      ipv4Candidate: false,
    };
  }

  // 4. Socket / TCP / Proxy Connection Reset or Refused
  if (
    allCodes.includes('ECONNRESET') ||
    allCodes.includes('ECONNREFUSED') ||
    allCodes.includes('EHOSTUNREACH') ||
    allCodes.includes('ENETUNREACH') ||
    allCodes.includes('EPIPE') ||
    allCodes.includes('UND_ERR_SOCKET') ||
    /socket|disconnected|other side closed|ECONNRESET|ECONNREFUSED|Proxy response/i.test(combinedMsg)
  ) {
    const codeTag = primaryCode || 'SOCKET_ERROR';
    const detail = /other side closed|disconnected before secure TLS/i.test(combinedMsg)
      ? `Connection closed/reset by remote server ${host} (${codeTag})`
      : /Proxy response \((\d+)\)/i.test(combinedMsg)
      ? `Upstream tunnel/network unreachable for ${host} (${combinedMsg.match(/Proxy response \(\d+\)/i)?.[0] || codeTag})`
      : `Network socket error connecting to ${host} (${codeTag})`;
    return {
      category: 'network',
      summary: detail,
      underlyingCause,
      retryable: true,
      ipv4Candidate: true,
    };
  }

  // 5. Fallback (always includes underlying cause, never bare "fetch failed")
  return {
    category: 'network',
    summary: `Network failure connecting to ${host}: ${underlyingCause}`,
    underlyingCause,
    retryable: true,
    ipv4Candidate: true,
  };
}

function getInitialCutoffMs(settings: AutoSyncSettings): number {
  const cutoffDateStr = settings.initialCutoffDateIst || '2026-12-11';
  const [y, m, d] = cutoffDateStr.split('-').map((n) => parseInt(n, 10));
  // 00:00:00 IST on cutoffDateStr
  return Date.UTC(y || 2026, (m || 12) - 1, d || 11, 0, 0, 0) - 5.5 * 3600 * 1000;
}

/**
 * Computes the effective global IST scan window start according to Rule 1:
 * - Website is updated through 10 December 2026 -> initial cutoff = 11 December 2026 00:00:00 IST.
 * - After the first successful scan -> max(initialCutoff, lastSuccessfulScanAt - 48h overlap).
 */
export function computeScanWindowStartIso(now: Date = new Date()): {
  windowStartMs: number;
  windowStartIso: string;
  windowEndIso: string;
} {
  const settings = getAutoSyncSettings();
  const state = getAutoSyncState();
  const initialCutoffMs = getInitialCutoffMs(settings);

  let windowStartMs = initialCutoffMs;
  if (state.lastSuccessfulScanAt) {
    const lastSuccessMs = Date.parse(state.lastSuccessfulScanAt);
    if (!Number.isNaN(lastSuccessMs)) {
      const overlapMs = (settings.overlapHours || 48) * 3600 * 1000;
      windowStartMs = Math.max(initialCutoffMs, lastSuccessMs - overlapMs);
    }
  }

  return {
    windowStartMs,
    windowStartIso: new Date(windowStartMs).toISOString(),
    windowEndIso: now.toISOString(),
  };
}

/**
 * Computes an independent scan window cursor PER PORTAL so a failing or empty portal
 * preserves its own lastSuccessfulExtractionAt (or initial 11 Dec 2026 cutoff if never extracted)
 * and catches up ALL missed notifications once it recovers.
 */
export function computePortalWindowStartMs(
  sourceId: string,
  settings: AutoSyncSettings,
  sourceHealth: Record<string, AutoSyncSourceHealth>
): { windowStartMs: number; windowStartIso: string } {
  const initialCutoffMs = getInitialCutoffMs(settings);
  const portalHealth = sourceHealth[sourceId];
  let windowStartMs = initialCutoffMs;

  const lastExtractedIso = portalHealth?.lastSuccessfulExtractionAt || portalHealth?.lastSuccessAt;
  if (lastExtractedIso) {
    const portalLastOkMs = Date.parse(lastExtractedIso);
    if (!Number.isNaN(portalLastOkMs)) {
      const overlapMs = (settings.overlapHours || 48) * 3600 * 1000;
      windowStartMs = Math.max(initialCutoffMs, portalLastOkMs - overlapMs);
    }
  }

  return {
    windowStartMs,
    windowStartIso: new Date(windowStartMs).toISOString(),
  };
}

/**
 * Checks robots.txt for the target host and respects Disallow directives.
 */
async function isPathAllowedByRobots(
  targetUrl: URL,
  allowedHosts: Set<string>,
  fetchImpl: typeof fetch
): Promise<boolean> {
  const origin = targetUrl.origin;
  const cached = robotsCache.get(origin);
  const now = Date.now();
  let rules = cached;

  if (!rules || now - rules.fetchedAt > ROBOTS_CACHE_TTL_MS) {
    let inflight = robotsInFlight.get(origin);
    if (!inflight) {
      inflight = (async (): Promise<RobotsRuleCache> => {
        const disallowPaths: string[] = [];
        const robotsUrl = `${origin}/robots.txt`;
        const check = await validateOutboundOfficialUrl(robotsUrl, allowedHosts);
        if (check.ok) {
          const controller = new AbortController();
          const t = setTimeout(() => controller.abort(), 3000);
          try {
            const res = await fetchImpl(robotsUrl, {
              method: 'GET',
              headers: { 'User-Agent': USER_AGENT },
              redirect: 'manual',
              signal: controller.signal,
            });
            if (res.ok) {
              const text = (await res.text()).slice(0, 64_000);
              let applies = false;
              for (const rawLine of text.split(/\r?\n/)) {
                const line = rawLine.replace(/#.*$/, '').trim();
                if (!line) continue;
                const ua = line.match(/^user-agent\s*:\s*(.+)$/i);
                if (ua) {
                  const agent = ua[1].trim().toLowerCase();
                  applies = agent === '*' || agent.includes('cscdost');
                  continue;
                }
                if (applies) {
                  const dis = line.match(/^disallow\s*:\s*(.*)$/i);
                  if (dis && dis[1].trim()) {
                    disallowPaths.push(dis[1].trim());
                  }
                }
              }
            }
          } catch {
            // Missing/unreachable robots.txt defaults to allowed
          } finally {
            clearTimeout(t);
          }
        }
        const computed: RobotsRuleCache = { fetchedAt: Date.now(), disallowPaths };
        robotsCache.set(origin, computed);
        return computed;
      })().finally(() => {
        robotsInFlight.delete(origin);
      });
      robotsInFlight.set(origin, inflight);
    }
    rules = await inflight;
  }

  const pathname = targetUrl.pathname || '/';
  for (const dis of rules.disallowPaths) {
    if (dis === '/') return false;
    if (pathname.startsWith(dis)) return false;
  }
  return true;
}

interface SafeFetchResult {
  ok: boolean;
  status?: number;
  notModified?: boolean;
  etag?: string;
  contentType?: string;
  lastModified?: string;
  finalUrl: string;
  buffer?: Buffer;
  text?: string;
  attempts: number;
  robotsBlocked?: boolean;
  restricted?: boolean;
  usedIpv4Fallback?: boolean;
  usedVerifiedCaChain?: boolean;
  usedFreshSocketRetry?: boolean;
  errorCategory?: AutoSyncErrorCategory;
  underlyingCause?: string;
  error?: string;
}

/**
 * Fetches an official portal URL or PDF safely with:
 * - SSRF / DNS private-IP validation on initial URL AND every redirect hop
 * - robots.txt enforcement (never bypassed)
 * - Per-domain concurrency semaphore & polite spacing (prevents ECONNRESET on Kashmir Univ / COEJU)
 * - Conditional HTTP headers (`If-None-Match` / `If-Modified-Since`) with 304 Not Modified support
 * - Strict SSL/TLS certificate validation ALWAYS enabled (`rejectUnauthorized: true`)
 * - Fresh-socket `Connection: close` retry on ECONNRESET / UND_ERR_SOCKET
 * - Exponential backoff retry on transient network / 5xx failures (respecting 401/403/404/451)
 */
async function safeFetchOfficialResource(params: {
  url: string;
  allowedHosts: Set<string>;
  maxBytes: number;
  method?: 'GET' | 'POST';
  body?: string;
  extraHeaders?: Record<string, string>;
  conditionalCache?: AutoSyncHttpCacheRecord;
  forceFreshSocket?: boolean;
  expectBinary?: boolean;
  maxAttempts?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<SafeFetchResult> {
  const runtimeCfg = getAutoSyncRuntimeConfig();
  const isCustomFetch = Boolean(params.fetchImpl && params.fetchImpl !== globalThis.fetch);
  const fetchImpl = params.fetchImpl || globalThis.fetch;
  const ctx=scans.getStore();
  const army=ctx?.id==='indian-army' && !params.expectBinary;
  const jar=army?ctx.jar:undefined;
  const maxAttempts = params.maxAttempts ?? runtimeCfg.maxRetries;
  const budget=setting('CSC_ARMY_BUDGET_MS',30000,3000,120000);
  let attempted=0;
  const timeoutMs = params.timeoutMs ?? runtimeCfg.timeoutMs;
  const reqMethod = params.method || 'GET';

  let lastError = 'Unknown network failure';
  let lastErrorCategory: AutoSyncErrorCategory = 'network';
  let lastUnderlyingCause: string | undefined;
  let lastStatus: number | undefined;
  let lastFinalUrl = params.url;
  let usedIpv4Fallback = false;
  let usedVerifiedCaChain = false;
  let usedFreshSocketRetry = Boolean(params.forceFreshSocket);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    attempted=attempt;
    let currentUrl = params.url;
    let exhausted=false;
    let attemptRetryable = true;

    try {
      const visited = new Set<string>();
      for (let hop = 0; hop <= 3; hop++) {
        if(army && Date.now()-ctx.start>=budget) return {ok:false,finalUrl:currentUrl,attempts:attempt-1,errorCategory:'timeout',error:'Army session budget reached'};
        const cookie=jar?.getCookieStringSync(currentUrl)||'';
        const key = currentUrl.split('#')[0]+' '+cookie;
        if (visited.has(key)) {
          ctx?.trace.push({attempt,hop,url:publicUrl(currentUrl),stop:'redirect_loop'});
          return {ok:false, finalUrl:currentUrl, attempts:attempt, errorCategory:'http_error',
            error:'Redirect loop detected. Check the official source URL.'};
        }
        visited.add(key);
        lastFinalUrl = currentUrl;
        const check = await validateOutboundOfficialUrl(currentUrl, params.allowedHosts);
        if (!check.ok || !check.url) {
          return {
            ok: false,
            finalUrl: currentUrl,
            attempts: attempt,
            errorCategory: check.errorCategory || 'allowlist',
            underlyingCause: check.errorCode ? `${check.errorCode}: ${check.reason}` : check.reason,
            error: check.reason || 'URL blocked by official allowlist',
          };
        }

        const robotsOk = await isPathAllowedByRobots(check.url, params.allowedHosts, fetchImpl);
        if (!robotsOk) {
          return {
            ok: false,
            finalUrl: currentUrl,
            attempts: attempt,
            robotsBlocked: true,
            restricted: true,
            errorCategory: 'robots',
            error: 'Disallowed by portal robots.txt (respected)',
          };
        }

        let resStatus = 0;
        let resLocation: string | null = null;
        let resContentType = '';
        let resContentLength = 0;
        let resLastModified: string | undefined;
        let resEtag: string | undefined;
        let resBuffer: Buffer | undefined;

        const hasProxy = Boolean(process.env.HTTP_PROXY || process.env.HTTPS_PROXY);
        const conditionalHeaders: Record<string, string> = {};
        if (reqMethod === 'GET' && hop === 0 && params.conditionalCache) {
          if (params.conditionalCache.etag) {
            conditionalHeaders['If-None-Match'] = params.conditionalCache.etag;
          }
          if (params.conditionalCache.lastModified) {
            conditionalHeaders['If-Modified-Since'] = params.conditionalCache.lastModified;
          }
        }

        const useCloseHeader = Boolean(params.forceFreshSocket || attempt >= 2);
        const cookiesSet:string[]=[];
        let challengeHeader=false;
        const requestHeaders: Record<string, string> = {
          'User-Agent': army||ctx?.id.startsWith('rrb-') ? 'Mozilla/5.0 (compatible; CSCDost/7.0; +https://cscdost.com/)' : USER_AGENT,
          ...(cookie?{Cookie:cookie}:{}),
          ...(army?{'Upgrade-Insecure-Requests':'1','Cache-Control':'no-cache'}:{}),
          Accept: params.expectBinary
            ? 'application/pdf,application/octet-stream,*/*;q=0.8'
            : 'text/html,application/xhtml+xml,application/json,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-IN,en;q=0.9',
          ...(useCloseHeader ? { Connection: 'close' } : {}),
          ...conditionalHeaders,
          ...(params.extraHeaders || {}),
        };

        const runNetworkCall = async () => {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), army?Math.min(timeoutMs,Math.max(1,budget-(Date.now()-ctx.start))):timeoutMs);
          try {
            if (!army && !isCustomFetch && !hasProxy && (params.forceFreshSocket || (attempt >= 2 && lastErrorCategory === 'network'))) {
              clearTimeout(timer);
              usedFreshSocketRetry = true;
              const tlsRes = await fetchWithTrustedTls({
                targetUrl: check.url!,
                method: reqMethod,
                headers: { ...conditionalHeaders, ...(params.extraHeaders || {}), Connection: 'close' },
                body: reqMethod === 'POST' ? params.body : undefined,
                maxBytes: params.maxBytes,
                expectBinary: params.expectBinary,
                timeoutMs,
                userAgent: USER_AGENT,
              });
              resStatus = tlsRes.status;
              resLocation = tlsRes.headers.location || null;
              resContentType = tlsRes.headers['content-type'] || '';
              resContentLength = Number(tlsRes.headers['content-length'] || '0');
              resLastModified = tlsRes.headers['last-modified'];
              resEtag = tlsRes.headers.etag;
              resBuffer = tlsRes.buffer;
              return;
            }

            const res = await fetchImpl(currentUrl, {
              method: reqMethod,
              redirect: 'manual',
              headers: requestHeaders,
              ...(reqMethod === 'POST' && params.body !== undefined ? { body: params.body } : {}),
              signal: controller.signal,
            });
            resStatus = res.status;
            if(jar){
              challengeHeader=res.headers.get('cf-mitigated')==='challenge';
              for(const line of res.headers.getSetCookie?.()??[res.headers.get('set-cookie')||'']){
                const stored=jar.setCookieSync(line,currentUrl,{ignoreError:true});
                if(stored)cookiesSet.push(stored.key.slice(0,64));
              }
            }
            if(resStatus>=300)await res.body?.cancel().catch(()=>{});
            resLocation = res.headers.get('location');
            resContentType = res.headers.get('content-type') || '';
            resContentLength = Number(res.headers.get('content-length') || '0');
            resLastModified = res.headers.get('last-modified') || undefined;
            resEtag = res.headers.get('etag') || undefined;

            if (resStatus >= 200 && resStatus < 300) {
              if (resContentLength > params.maxBytes) {
                if (res.body && typeof res.body.cancel === 'function') {
                  await res.body.cancel().catch(() => {});
                }
                throw Object.assign(
                  new Error(
                    `PDF/payload size (${Math.round(resContentLength / 1024)} KB) exceeds ${Math.round(params.maxBytes / 1024)} KB safety limit`
                  ),
                  {
                    code: 'ERR_PAYLOAD_TOO_LARGE',
                    __cscCapExceeded: true,
                    __cscStatus: resStatus,
                  }
                );
              }
              if (res.body && typeof res.body.getReader === 'function') {
                const reader = res.body.getReader();
                const chunks: Buffer[] = [];
                let receivedBytes = 0;
                try {
                  while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    if (value && value.byteLength > 0) {
                      receivedBytes += value.byteLength;
                      if (receivedBytes > params.maxBytes) {
                        await reader.cancel().catch(() => {});
                        controller.abort();
                        throw Object.assign(
                          new Error(
                            `Downloaded PDF/payload (${Math.round(receivedBytes / 1024)} KB+) exceeded ${Math.round(params.maxBytes / 1024)} KB safety limit`
                          ),
                          {
                            code: 'ERR_PAYLOAD_TOO_LARGE',
                            __cscCapExceeded: true,
                            __cscStatus: resStatus,
                          }
                        );
                      }
                      chunks.push(Buffer.from(value));
                    }
                  }
                } finally {
                  try {
                    reader.releaseLock();
                  } catch {}
                }
                resBuffer = Buffer.concat(chunks);
              } else {
                const arrBuf = await res.arrayBuffer();
                if (arrBuf.byteLength > params.maxBytes) {
                  throw Object.assign(
                    new Error(
                      `Downloaded PDF/payload (${Math.round(arrBuf.byteLength / 1024)} KB) exceeded ${Math.round(params.maxBytes / 1024)} KB safety limit`
                    ),
                    {
                      code: 'ERR_PAYLOAD_TOO_LARGE',
                      __cscCapExceeded: true,
                      __cscStatus: resStatus,
                    }
                  );
                }
                resBuffer = Buffer.from(arrBuf);
              }
            }
          } finally {
            clearTimeout(timer);
          }
        };

        try {
          await withDomainConcurrencySlot(currentUrl, runNetworkCall);
        } catch (fetchErr: any) {
          if(ctx && (army||ctx.id.startsWith('rrb-'))&&!params.expectBinary&&ctx.trace.length<48)
            ctx.trace.push({attempt,hop,url:publicUrl(currentUrl),status:null,error:formatDetailedFetchError(fetchErr,currentUrl,timeoutMs).category});
          if (fetchErr?.__cscCapExceeded || fetchErr?.code === 'ERR_PAYLOAD_TOO_LARGE') {
            return {
              ok: false,
              status: fetchErr.__cscStatus || 200,
              finalUrl: currentUrl,
              attempts: attempt,
              errorCategory: 'pdf_size_limit',
              underlyingCause: fetchErr.message,
              error: fetchErr.message,
            };
          }

          const diag = formatDetailedFetchError(fetchErr, currentUrl, timeoutMs);

          const isIncompleteChainTls =
            !isCustomFetch &&
            check.url.protocol === 'https:' &&
            diag.category === 'tls' &&
            /UNABLE_TO_GET_ISSUER_CERT_LOCALLY|UNABLE_TO_VERIFY_LEAF_SIGNATURE|unable to get local issuer/i.test(
              `${diag.summary} ${diag.underlyingCause}`
            );

          const isSocketReset =
            !isCustomFetch &&
            !hasProxy &&
            diag.category === 'network' &&
            /ECONNRESET|UND_ERR_SOCKET|other side closed|disconnected before secure TLS/i.test(
              `${diag.summary} ${diag.underlyingCause}`
            );

          const verifiedIpv4 =
            !isCustomFetch &&
            Array.isArray(check.ipv4Addresses) &&
            check.ipv4Addresses.length > 0 &&
            !isPrivateOrReservedIp(check.ipv4Addresses[0])
              ? check.ipv4Addresses[0]
              : undefined;

          if (isSocketReset) {
            // Immediate fresh-socket Connection: close retry on TCP/keep-alive resets (e.g. Kashmir Univ PDFs)
            try {
              await new Promise((r) => setTimeout(r, 350));
              const freshRes = await withDomainConcurrencySlot(currentUrl, () =>
                fetchWithTrustedTls({
                  targetUrl: check.url!,
                  method: reqMethod,
                  headers: { ...conditionalHeaders, ...(params.extraHeaders || {}), Connection: 'close' },
                  body: reqMethod === 'POST' ? params.body : undefined,
                  verifiedIpv4,
                  maxBytes: params.maxBytes,
                  expectBinary: params.expectBinary,
                  timeoutMs: Math.min(timeoutMs, 18000),
                  userAgent: USER_AGENT,
                })
              );
              usedFreshSocketRetry = true;
              resStatus = freshRes.status;
              resLocation = freshRes.headers.location || null;
              resContentType = freshRes.headers['content-type'] || '';
              resContentLength = Number(freshRes.headers['content-length'] || '0');
              resLastModified = freshRes.headers['last-modified'];
              resEtag = freshRes.headers.etag;
              resBuffer = freshRes.buffer;
            } catch (freshErr: any) {
              const freshDiag = formatDetailedFetchError(freshErr, currentUrl, timeoutMs);
              lastError = `${diag.summary} (fresh-socket retry failed: ${freshDiag.summary})`;
              lastErrorCategory = 'network';
              lastUnderlyingCause = `${diag.underlyingCause} | FreshSocket: ${freshDiag.underlyingCause}`;
              attemptRetryable = true;
              break;
            }
          } else if (isIncompleteChainTls) {
            // Strict TLS retry #1: use verified CA trust bundle (Node roots + OS CA store + verified ISRG Root YR/YE)
            try {
              const tlsRes = await fetchWithTrustedTls({
                targetUrl: check.url,
                method: reqMethod,
                headers: { ...conditionalHeaders, ...(params.extraHeaders || {}) },
                body: reqMethod === 'POST' ? params.body : undefined,
                maxBytes: params.maxBytes,
                expectBinary: params.expectBinary,
                timeoutMs,
                userAgent: USER_AGENT,
              });
              usedVerifiedCaChain = true;
              resStatus = tlsRes.status;
              resLocation = tlsRes.headers.location || null;
              resContentType = tlsRes.headers['content-type'] || '';
              resContentLength = Number(tlsRes.headers['content-length'] || '0');
              resLastModified = tlsRes.headers['last-modified'];
              resEtag = tlsRes.headers.etag;
              resBuffer = tlsRes.buffer;
            } catch (tlsRetryErr: any) {
              // Strict TLS retry #2: inspect peer AIA CA Issuer URL (read-only) and verify missing public intermediate
              const aiaResult = await attemptVerifiedAiaIntermediateResolution(
                check.url.hostname,
                Number(check.url.port || 443),
                verifiedIpv4
              );
              if (aiaResult.resolved) {
                try {
                  const aiaTlsRes = await fetchWithTrustedTls({
                    targetUrl: check.url,
                    method: reqMethod,
                    headers: { ...conditionalHeaders, ...(params.extraHeaders || {}) },
                    body: reqMethod === 'POST' ? params.body : undefined,
                    maxBytes: params.maxBytes,
                    expectBinary: params.expectBinary,
                    timeoutMs,
                    userAgent: USER_AGENT,
                  });
                  usedVerifiedCaChain = true;
                  resStatus = aiaTlsRes.status;
                  resLocation = aiaTlsRes.headers.location || null;
                  resContentType = aiaTlsRes.headers['content-type'] || '';
                  resContentLength = Number(aiaTlsRes.headers['content-length'] || '0');
                  resLastModified = aiaTlsRes.headers['last-modified'];
                  resEtag = aiaTlsRes.headers.etag;
                  resBuffer = aiaTlsRes.buffer;
                } catch (postAiaErr: any) {
                  const postAiaDiag = formatDetailedFetchError(postAiaErr, currentUrl, timeoutMs);
                  lastError = `${postAiaDiag.summary} (${aiaResult.note})`;
                  lastErrorCategory = postAiaDiag.category;
                  lastUnderlyingCause = `${postAiaDiag.underlyingCause} | AIA: ${aiaResult.note}`;
                  attemptRetryable = false;
                  break;
                }
              } else {
                const retryDiag = formatDetailedFetchError(tlsRetryErr, currentUrl, timeoutMs);
                lastError = `${retryDiag.summary} (${aiaResult.note})`;
                lastErrorCategory = retryDiag.category;
                lastUnderlyingCause = `${retryDiag.underlyingCause} | AIA: ${aiaResult.note}`;
                attemptRetryable = false;
                break;
              }
            }
          } else if (
            diag.ipv4Candidate &&
            verifiedIpv4 &&
            !hasProxy &&
            attempt === 1 &&
            (check.hasIpv6 || /ENETUNREACH|EHOSTUNREACH/i.test(diag.underlyingCause))
          ) {
            // Controlled IPv4 fallback ONLY when dual-stack IPv6 is present or route unreachable
            try {
              const ipv4Res = await fetchWithTrustedTls({
                targetUrl: check.url,
                method: reqMethod,
                headers: { ...conditionalHeaders, ...(params.extraHeaders || {}) },
                body: reqMethod === 'POST' ? params.body : undefined,
                verifiedIpv4,
                maxBytes: params.maxBytes,
                expectBinary: params.expectBinary,
                timeoutMs: Math.min(timeoutMs, 12000),
                userAgent: USER_AGENT,
              });
              usedIpv4Fallback = true;
              resStatus = ipv4Res.status;
              resLocation = ipv4Res.headers.location || null;
              resContentType = ipv4Res.headers['content-type'] || '';
              resContentLength = Number(ipv4Res.headers['content-length'] || '0');
              resLastModified = ipv4Res.headers['last-modified'];
              resEtag = ipv4Res.headers.etag;
              resBuffer = ipv4Res.buffer;
            } catch (ipv4Err: any) {
              const ipv4Diag = formatDetailedFetchError(ipv4Err, currentUrl, timeoutMs);
              lastError = `${diag.summary} (IPv4 fallback also failed: ${ipv4Diag.summary})`;
              lastErrorCategory = diag.category;
              lastUnderlyingCause = `${diag.underlyingCause} | IPv4: ${ipv4Diag.underlyingCause}`;
              attemptRetryable = diag.category === 'timeout' ? false : diag.retryable || ipv4Diag.retryable;
              break;
            }
          } else {
            lastError = diag.summary;
            lastErrorCategory = diag.category;
            lastUnderlyingCause = diag.underlyingCause;
            attemptRetryable = diag.category === 'timeout' ? attempt < 2 : diag.retryable;
            break;
          }
        }

        if(ctx && (army||ctx.id.startsWith('rrb-')&&!params.expectBinary) && ctx.trace.length<48)
          ctx.trace.push({url:publicUrl(currentUrl),status:resStatus,attempt,hop,cookiesSet,sentCookies:!!cookie,challengeHeader,
            request:{agent:requestHeaders['User-Agent'],accept:requestHeaders.Accept,language:requestHeaders['Accept-Language']},
            location:resLocation?publicUrl(resLocation,currentUrl):null,contentType:resContentType.split(';')[0]});
        lastStatus = resStatus;

        // Handle 304 Not Modified cleanly for conditional caching (Phase 7)
        if (resStatus === 304) {
          return {
            ok: true,
            status: 304,
            notModified: true,
            etag: resEtag || params.conditionalCache?.etag,
            lastModified: resLastModified || params.conditionalCache?.lastModified,
            finalUrl: currentUrl,
            attempts: attempt,
            usedIpv4Fallback,
            usedVerifiedCaChain,
            usedFreshSocketRetry,
          };
        }

        // Handle safe redirects manually so every redirect target is SSRF-validated
        if (resStatus >= 300 && resStatus < 400) {
          if (!resLocation) {
            return {
              ok: false,
              status: resStatus,
              finalUrl: currentUrl,
              attempts: attempt,
              usedIpv4Fallback,
              usedVerifiedCaChain,
              errorCategory: 'http_error',
              error: `HTTP ${resStatus} redirect without Location header`,
            };
          }
          exhausted=hop===3;
          currentUrl = new URL(resLocation, currentUrl).toString();
          continue;
        }

        // Respect permanent WAF/geo/access restrictions cleanly without hammering or bypassing
        if (resStatus === 401 || resStatus === 403 || resStatus === 451) {
          return {
            ok: false,
            status: resStatus,
            finalUrl: currentUrl,
            attempts: attempt,
            usedIpv4Fallback,
            usedVerifiedCaChain,
            restricted: true,
            errorCategory: 'http_restricted',
            error: `HTTP ${resStatus} Restricted (portal firewall/access policy blocked automated access — respected)`,
          };
        }

        if (resStatus === 404 || resStatus === 410) {
          return {
            ok: false,
            status: resStatus,
            finalUrl: currentUrl,
            attempts: attempt,
            usedIpv4Fallback,
            usedVerifiedCaChain,
            errorCategory: 'http_error',
            error: `HTTP ${resStatus} Not Found (official URL path moved or unavailable)`,
          };
        }

        if (resStatus === 429 || resStatus >= 500) {
          if(challengeHeader)return {ok:false,finalUrl:currentUrl,status:resStatus,attempts:attempt,restricted:true,errorCategory:'http_restricted',error:'Browser challenge indicated by response header'};
          lastError = `HTTP ${resStatus} (${resStatus === 429 ? 'Rate limited' : 'Remote server error'})`;
          lastErrorCategory = resStatus === 429 ? 'http_restricted' : 'http_error';
          attemptRetryable = resStatus !== 429;
          break;
        }

        if (resStatus < 200 || resStatus >= 300 || !resBuffer) {
          return {
            ok: false,
            status: resStatus,
            finalUrl: currentUrl,
            attempts: attempt,
            usedIpv4Fallback,
            usedVerifiedCaChain,
            errorCategory: 'http_error',
            error: `HTTP ${resStatus}`,
          };
        }

        return {
          ok: true,
          status: resStatus,
          etag: resEtag,
          contentType: resContentType,
          lastModified: resLastModified,
          finalUrl: currentUrl,
          buffer: resBuffer,
          text: params.expectBinary ? undefined : resBuffer.toString('utf8'),
          attempts: attempt,
          usedIpv4Fallback,
          usedVerifiedCaChain,
          usedFreshSocketRetry,
        };
      }
      if(exhausted) return {
        ok: false,
        status: lastStatus || 302,
        finalUrl: currentUrl,
        attempts: attempt,
        usedIpv4Fallback,
        usedVerifiedCaChain,
        usedFreshSocketRetry,
        errorCategory: 'http_error',
        error: 'Exceeded maximum safe redirect limit (3 hops)',
      };
    } catch (err: any) {
      const diag = formatDetailedFetchError(err, currentUrl, timeoutMs);
      lastError = diag.summary;
      lastErrorCategory = diag.category;
      lastUnderlyingCause = diag.underlyingCause;
      attemptRetryable = diag.retryable;
    }

    if (!attemptRetryable || attempt >= maxAttempts) {
      break;
    }

    const backoffMs = Math.min(4500, 600 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 250));
    await new Promise((r) => setTimeout(r, backoffMs));
  }

  return {
    ok: false,
    status: lastStatus,
    finalUrl: lastFinalUrl,
    attempts: attempted,
    usedIpv4Fallback,
    usedVerifiedCaChain,
    usedFreshSocketRetry,
    errorCategory: lastErrorCategory,
    underlyingCause: lastUnderlyingCause,
    error: lastError,
  };
}

const RELEVANT_NOTICE_REGEX =
  /\b(advt|advertisement|recruitment|vacanc|notification|notice|corrigendum|addendum|(?:date|deadline|last\s*date)\s*extension|extended\s*(?:till|up\s*to|date)|admit\s*card|hall\s*ticket|call\s*letter|city\s*intimation|exam\s*city|correction\s*window|result|selection\s*list|merit\s*list|shortlist|answer\s*key|objection|syllabus|date\s*sheet|datesheet|exam(?:ination)?\s*(?:form|schedule|calendar)|admission|counselling|scholarship|document\s*verification|dv\s*schedule|cen\s*\d|provisional|final\s*list|cut[\s-]?off|re-?evaluation|backlog)\b/i;

const NOISE_ANCHOR_REGEX =
  /^(home|about\s*us|contact\s*us|login|sign\s*in|register|sitemap|privacy\s*policy|terms|copyright|feedback|rti|help|faq|gallery|tenders?|archive|skip\s*to|screen\s*reader|hindi|english|urdu|read\s*more|view\s*all|click\s*here|more|download|apply\s*online|examination\s*schedule|national\s*scholarship\s*portal|notices?|notifications?|announcements?|results?|admit\s*cards?|admissions?|scholarships?|candidate\s*login|student\s*login|applicant\s*login|examination\s*portal|registration\s*portal|result\s*portal|online\s*portal|official\s*portal|download\s+(?:cee\s+)?admit\s*card|download\s+hall\s*ticket|check\s+your\s+exam\s*results?|result@jkbose(?:\s+check\s+your\s+exam\s*results?)?|\d+)$/i;

// Generic portal navigation / login / utility button titles that are NEVER standalone official notice articles (Phase 2)
export const FALSE_POSITIVE_GENERIC_TITLE_REGEX =
  /^(?:result@\w+\b.*|check\s+your\s+exam\s+results?|download\s+(?:cee\s+|online\s+)?(?:admit\s*card|hall\s*ticket|e-?admit\s*card|score\s*card)(?:\s+here)?|admission\s+policy|candidate\s+login|student\s+login|applicant\s+login|user\s+login|examination\s+portal|exam\s+portal|registration\s+portal|re-?registration\s+portal|online\s+registration\s+portal|result\s+portal|online\s+application\s+portal|click\s+here\s+to\s+(?:login|apply|register|download\s+admit\s*card))$/i;

export const GENERIC_LOGIN_OR_PORTAL_URL_REGEX =
  /\/(?:login(?:\.(?:html?|php|aspx?|jsp))?|candidatelogin|studentlogin|authentication\.aspx|signin|results?(?:\.(?:html?|php|aspx?))?|admissions?\/?$|admission[-_]?policy(?:\.(?:html?|pdf))?)(?:$|\?)/i;

// Static administrative / policy / directory / evergreen utility pages & PDFs that are NEVER live notice articles
const BOILERPLATE_LINK_REGEX =
  /\b(admission\s*policy|admissions?\s*policy|general\s*guidelines|scheme\s*guidelines?|schemeguidelines|specifications?\b|policy\s*document|ordinances?\b|statutes?\b|academic\s*calendar|holiday\s*list|list\s*of\s*holidays|fee\s*structure|anti[\s-]?ragging|naac\b|iqac\b|nirf\b|handbook|brochure|information\s*brochure|common\s*prospectus|prospectus\b|proforma|specimen\s*form|blank\s*format|chairman'?s?\s*message|vice[\s-]?chancellor'?s?\s*message|dy\.?\s*rd'?s?\s*desk|regional\s*director'?s?\s*desk|telephone\s*directory|contact\s*directory|study\s*material\s*catalogue|grievance\s*redressal|abc\s*registration\s*guidelines|how\s*to\s*fill\s*(?:the\s*)?(?:online\s*)?registration\s*form|archive\s*notice|archived\s*notices?|old\s*notices?|pay\s*online\s*fee|directorates?\s*of\s*admission|user\s*manual|citizen\s*charter|right\s*to\s*information|annual\s*report|list\s*of\s*study\s*centres?|regional\s*centres?\s*list|tender\s*notice|e-?nit\b|quotation|niq\b|frequently\s*asked\s*questions|helpdesk\s*contact|vision\s*&?\s*mission|org(?:anization|anisation)\s*chart|photo\s*gallery|vigilance\s*awareness|school\s*of\s+[a-z\s]+studies|disclaimer|privacy\s*policy|terms\s*(?:&|and)\s*conditions|accessibility\s*statement|web\s*information\s*manager|copyright\s*policy)\b/i;

/**
 * Checks whether a raw title/URL pair is a Phase 2 false positive (generic navigation button,
 * login shell, admission policy, result portal shortcut, or broken HTML attribute fragment).
 */
export function isIbpsInteractivePage(url: string): boolean {
  try {
    const u = new URL(url);
    return /^https?:$/.test(u.protocol) && u.hostname === 'ibpsreg.ibps.in' &&
      /\/(?:login|index)\.php$/i.test(u.pathname);
  } catch { return false; }
}

export function isFalsePositivePortalLink(
  title: string,
  url: string,
  snippet?: string
): { reject: boolean; reason?: string; isProcurement?: boolean } {
  if (/(?:<\/?(?:script|style|iframe|spa(?:n)?|div|img|a)(?:\s|>|$)|^\s*(?:pan>|>\s*Advertisement\s*\|)|^\s*Portal Update Detected on\b|Result@JKBOSE\s+Check your exam results)/i.test(title || '')) {
    return { reject: true, reason: 'Markup fragment or generic portal change — requires a specific notice' };
  }
  const cleanTitle = sanitizeExtractedNoticeTitle(title || '');
  if (/^https?:\/\/(?:www\.)?rrbbnc\.gov\.in\/index_org\.html(?:[?#].*)?$/i.test(url) &&
      /\bold\b/i.test(cleanTitle) && /\bwebsite\b/i.test(cleanTitle)) {
    return {reject:true,reason:'Legacy RRB website navigation'};
  }
  // Only the two undated navigation entries. Preserve actual PDFs and dated notices.
  if (/^https?:\/\/(?:www\.)?upsc\.gov\.in\/(?:status-of-recruitment-cases-advertisement-wise\/recruitment-cases-kept-on-hold-on-account-of-pending-litigations|recruitment-representation-on-question-papers)\/?$/i.test(url) &&
      /^(?:Recruitment Cases kept on hold on account of Pending Litigations|Recruitment Representation on Question Papers)$/i.test(cleanTitle)) {
    return {reject:true, reason:'Undated UPSC section navigation'};
  }
  if (!cleanTitle || cleanTitle.length < 14) {
    return { reject: true, reason: 'Title too short or generic' };
  }
  if (/^[a-z0-9_-]{1,20}\s*=\s*["']|["']\s*>|style\s*=\s*["']|color\s*:\s*#[0-9a-f]{3,6}/i.test(title || '')) {
    if (cleanTitle.length < 18) {
      return { reject: true, reason: 'Malformed HTML attribute fragment in anchor text' };
    }
  }
  const procCheck = detectProcurementOrVendorNotice({
    title: cleanTitle,
    officialNotificationUrl: url,
    shortInfo: snippet,
  });
  if (procCheck.isProcurement) {
    return {
      reject: true,
      isProcurement: true,
      reason: procCheck.reason || 'Excluded procurement / tender / vendor / software licence notice',
    };
  }
  if (NOISE_ANCHOR_REGEX.test(cleanTitle) || FALSE_POSITIVE_GENERIC_TITLE_REGEX.test(cleanTitle)) {
    return { reject: true, reason: 'Generic portal button, login link, or result shortcut (not an official notice)' };
  }
  if (BOILERPLATE_LINK_REGEX.test(cleanTitle) || BOILERPLATE_LINK_REGEX.test(url || '')) {
    return { reject: true, reason: 'Static policy, brochure, directory, or non-notice page' };
  }
  // Reject generic login/result portal URLs when the title lacks concrete exam/year/advt specificity
  if (GENERIC_LOGIN_OR_PORTAL_URL_REGEX.test(url || '')) {
    const hasSpecificNoticeMarkers =
      /\b(?:advt|cen|notification\s*no|202[6-9]|crp[-\s]|cgl|chsl|mts|neet|jee|csir|ugc|jkssb|jkbose|upsc|ibps|phase|tier|session|semester|batch)\b/i.test(
        cleanTitle
      ) && cleanTitle.split(/\s+/).length >= 5;
    if (!hasSpecificNoticeMarkers) {
      return { reject: true, reason: 'Generic login or portal navigation URL without specific notice details' };
    }
  }
  // Reject bare "Download Admit Card" / "Check Result" phrases even with minor modifiers when no exam/cycle/org detail exists
  if (
    /^(?:click\s+here\s+to\s+)?(?:download|check|view)\s+(?:your\s+)?(?:cee\s+|online\s+)?(?:admit\s*card|hall\s*ticket|exam\s*results?|results?|score\s*card)(?:\s+now|\s+here)?$/i.test(
      cleanTitle
    )
  ) {
    return { reject: true, reason: 'Generic download/result shortcut without specific notice identity' };
  }
  return { reject: false };
}

/**
 * Detects whether an HTTP 200 HTML response is actually an empty client-side JS SPA shell
 * or login/portal wrapper with no server-rendered notice content.
 */
export function detectJsRenderedShell(html: string): boolean {
  const sample = html.slice(0, 12_000);
  const anchorCount = (html.match(/<a\b[^>]*href=/gi) || []).length;
  if (anchorCount >= 8) return false;
  if (
    /<app-root\b|<div[^>]+id=["'](?:root|app|__next)["'][^>]*>\s*<\/div>|<noscript[^>]*>[\s\S]{0,200}(?:enable\s+javascript|javascript\s+required)/i.test(
      sample
    )
  ) {
    return true;
  }
  const visibleTextLen = stripHtmlToCleanText(html).length;
  return anchorCount <= 2 && visibleTextLen < 350;
}

/**
 * Rejects generic pages, admission policies, evergreen guidelines, login links, and completely undated
 * static documents so they NEVER become published posts or review drafts (Phase 2).
 */
export function isStaticOrUndatedNonNotice(
  candidate: ExtractedNoticeCandidate,
  fetchedText: string
): { reject: boolean; reason?: string } {
  const fpCheck = isFalsePositivePortalLink(candidate.title, candidate.officialNotificationUrl);
  if (fpCheck.reject) {
    return fpCheck;
  }

  const cleanTitle = candidate.title.trim();
  if (/^(?:click\s+here|view\s+more|read\s+more|download\s+(?:here|now|pdf)|more\s+details|view\s+details)$/i.test(cleanTitle)) {
    return { reject: true, reason: 'Generic non-descriptive link anchor' };
  }

  // Strictly block completely undated static documents (no authoritative verified publication date).
  // Never fall back to crawl dates, website header clocks, or HTTP Last-Modified!
  if (candidate.publishedDateMs === undefined) {
    const hasActiveCycleRef =
      Boolean(candidate.advertisementNo) && /\b202[6-9]\b/.test(`${cleanTitle} ${candidate.advertisementNo || ''}`);
    const hasVerifiedCurrentDeadline = Boolean(
      (candidate.lastDate && /\/202[6-9]$/.test(candidate.lastDate)) ||
        (candidate.eventDate && /\/202[6-9]$/.test(candidate.eventDate))
    );
    if (!hasActiveCycleRef || !hasVerifiedCurrentDeadline) {
      return { reject: true, reason: 'Undated static page or notice without verifiable publication date' };
    }
  }

  // Reject HTML pages whose extracted body is predominantly login/captcha/policy boilerplate with no notice markers
  if (
    fetchedText.length > 0 &&
    /\b(?:admission\s+policy|cookie\s+policy|privacy\s+policy|sign\s+in\s+to\s+continue|enter\s+captcha|please\s+enter\s+complete\s+correct\s+url|forgot\s+password)\b/i.test(
      fetchedText.slice(0, 450)
    ) &&
    !RELEVANT_NOTICE_REGEX.test(cleanTitle)
  ) {
    return { reject: true, reason: 'Login or static policy page body' };
  }

  return { reject: false };
}

/**
 * Extracts official notification anchors & dates from HTML noticeboards, RSS/Atom feeds, or Sitemaps.
 */
export function extractLinksFromPortalHtml(
  html: string,
  baseUrl: string,
  source: OfficialPortalSource
): RawDiscoveredNotice[] {
  const discovered: RawDiscoveredNotice[] = [];
  const seenUrls = new Set<string>();
  const displayPortalUrl = source.publicPortalUrl || source.url;

  // 1. RSS / Atom XML detection
  if (/<(?:rss|feed)\b/i.test(html.slice(0, 800))) {
    const itemRegex = /<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi;
    let m: RegExpExecArray | null;
    while ((m = itemRegex.exec(html)) !== null && discovered.length < 30) {
      const block = m[1];
      const titleM = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const descM = block.match(/<(?:description|summary)[^>]*>([\s\S]*?)<\/(?:description|summary)>/i);
      const guidM = block.match(/<guid[^>]*>([\s\S]*?)<\/guid>/i);
      const linkM = block.match(/<link[^>]*href=["']([^"']+)["']/i) || block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
      const dateM = block.match(/<(?:pubDate|updated|published)[^>]*>([\s\S]*?)<\/(?:pubDate|updated|published)>/i);
      const baseTitle = sanitizeExtractedNoticeTitle(
        stripHtmlToCleanText((titleM?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''))
      );
      const descText = sanitizeExtractedNoticeTitle(
        stripHtmlToCleanText((descM?.[1] || guidM?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''))
      );
      // Combine generic org title (e.g. UPSC RSS "<title>Union Public Service Commission</title>") with specific notice description
      const isGenericOrgTitle =
        !baseTitle ||
        baseTitle.length < 36 &&
        descText.length >= 10 &&
        !baseTitle.toLowerCase().includes(descText.toLowerCase().slice(0, 16)) &&
        /^(?:union\s+public\s+service\s+commission|upsc|ssc|ibps|jkssb|nta|ignou)/i.test(baseTitle);
      const title = isGenericOrgTitle ? `${baseTitle} — ${descText}` : baseTitle;
      const rawHref = decodeHtmlEntities((linkM?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '')).trim();
      if (!title || title.length < 14 || !rawHref) continue;
      if (NOISE_ANCHOR_REGEX.test(title) || BOILERPLATE_LINK_REGEX.test(title) || BOILERPLATE_LINK_REGEX.test(rawHref)) continue;
      const rawPubDate = dateM?.[1]?.trim();
      // Skip malformed epoch-zero RSS placeholders (e.g. UPSC RSS emits empty duplicate items dated Thu, 01 Jan 1970)
      if (rawPubDate && !Number.isNaN(Date.parse(rawPubDate)) && Date.parse(rawPubDate) < Date.UTC(2024, 0, 1)) {
        continue;
      }
      const parsedPubDate =
        parseIndianDateString(rawPubDate) ||
        (rawPubDate && !Number.isNaN(Date.parse(rawPubDate)) && Date.parse(rawPubDate) >= Date.UTC(2024, 0, 1)
          ? getTodayIstDdMmYyyy(new Date(rawPubDate))
          : undefined);
      try {
        const absUrl = new URL(rawHref, baseUrl).toString();
        if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
        if (isFalsePositivePortalLink(title, absUrl, descText).reject) continue;
        seenUrls.add(absUrl);
        discovered.push({
          sourceId: source.id,
          sourceName: source.name,
          org: source.org,
          defaultCategory: source.defaultCategory,
          jkDomicile: source.jkDomicile,
          rrbRegionTag: source.rrbRegionTag,
          title: title.slice(0, 240),
          noticeUrl: absUrl,
          portalUrl: displayPortalUrl,
          publishedDateHint: parsedPubDate || rawPubDate,
          publishedDateHintSource: 'api_or_feed',
          isPdfUrl: /\.pdf(?:$|\?)/i.test(absUrl),
        });
      } catch {}
    }
    if (discovered.length > 0) return discovered;
  }

  // 2. XML Sitemap (<urlset>) detection for portals exposing sitemaps
  if (/<urlset\b/i.test(html.slice(0, 800))) {
    const urlBlockRegex = /<url\b[^>]*>([\s\S]*?)<\/url>/gi;
    let m: RegExpExecArray | null;
    while ((m = urlBlockRegex.exec(html)) !== null && discovered.length < 30) {
      const block = m[1];
      const locM = block.match(/<loc[^>]*>([\s\S]*?)<\/loc>/i);
      const modM = block.match(/<lastmod[^>]*>([\s\S]*?)<\/lastmod>/i);
      const rawHref = decodeHtmlEntities((locM?.[1] || '').trim());
      if (!rawHref) continue;
      try {
        const parsed = new URL(rawHref, baseUrl);
        const absUrl = parsed.toString();
        if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
        const slugPart = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || '')
          .replace(/\.(?:html?|php|aspx?|pdf)$/i, '')
          .replace(/[-_]+/g, ' ')
          .trim();
        const title = sanitizeExtractedNoticeTitle(slugPart);
        if (!title || title.length < 14) continue;
        if (!RELEVANT_NOTICE_REGEX.test(title) || isFalsePositivePortalLink(title, absUrl).reject) continue;
        seenUrls.add(absUrl);
        discovered.push({
          sourceId: source.id,
          sourceName: source.name,
          org: source.org,
          defaultCategory: source.defaultCategory,
          jkDomicile: source.jkDomicile,
          rrbRegionTag: source.rrbRegionTag,
          title: title.slice(0, 240),
          noticeUrl: absUrl,
          portalUrl: displayPortalUrl,
          publishedDateHint: modM?.[1]?.trim(),
          publishedDateHintSource: 'api_or_feed',
          isPdfUrl: /\.pdf(?:$|\?)/i.test(absUrl),
        });
      } catch {}
    }
    if (discovered.length > 0) return discovered;
  }

  // 3. HTML Anchor extraction with tag-boundary-safe surrounding context (prevents mid-tag HTML leakage on IBPS!)
  const extractSafeEnclosingContext = (fullHtml: string, matchStart: number, matchEnd: number): string => {
    const before = fullHtml.slice(Math.max(0, matchStart - 240), matchStart);
    const after = fullHtml.slice(matchEnd, Math.min(fullHtml.length, matchEnd + 240));
    // Clamp to nearest block boundary (<li, <p, <td, <div, <tr) so adjacent notices never bleed together!
    const lastBlockOpenIdx = Math.max(
      before.lastIndexOf('<li'),
      before.lastIndexOf('<p'),
      before.lastIndexOf('<td'),
      before.lastIndexOf('<div'),
      before.lastIndexOf('<tr')
    );
    const clampedBefore = lastBlockOpenIdx >= 0 ? before.slice(lastBlockOpenIdx) : before.replace(/^[^<]*>/, '');
    const nextBlockCloseMatch = after.match(/<\/(?:li|p|td|div|tr)\b/i);
    const clampedAfter = nextBlockCloseMatch?.index !== undefined ? after.slice(0, nextBlockCloseMatch.index) : after.replace(/<[^>]*$/, '');
    const rawSlice = `${clampedBefore} ${fullHtml.slice(matchStart, matchEnd)} ${clampedAfter}`;
    return stripHtmlToCleanText(rawSlice);
  };

  const anchorRegex = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null && discovered.length < 40) {
    const rawHref = decodeHtmlEntities(match[1]).trim();
    if (!rawHref || /^(?:javascript:|mailto:|tel:|data:)/i.test(rawHref)) continue;

    let anchorText = sanitizeExtractedNoticeTitle(stripHtmlToCleanText(match[2]));
    const surroundingText = extractSafeEnclosingContext(html, match.index, match.index + match[0].length);

    let absUrl: string;
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawHref, baseUrl);
      absUrl = parsedUrl.toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
    // A bare portal root ("/") with no query parameters is a website homepage link, not an official notification
    if ((parsedUrl.pathname === '/' || parsedUrl.pathname === '') && !parsedUrl.search) continue;

    const isPdfUrl = /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/foldermanager\/notification\/|\/attachment\//i.test(absUrl);

    // Classic Indian govt & Regional RRB pages often wrap "Click Here" / "View" / "Download" inside <li>/<p>/<td>.
    // Use ONLY the safe enclosing block text (never concatenating adjacent notices or partial HTML attributes).
    if (!anchorText || anchorText.length < 14 || GENERIC_ACTION_LINK_REGEX.test(anchorText)) {
      const cleanedContext = sanitizeExtractedNoticeTitle(
        surroundingText
          .replace(/\b(?:click\s*here(?:\s*to\s*(?:view|download|apply))?|download\s*pdf|view\s*details?|read\s*more|new!?)\b/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      );
      if (
        cleanedContext.length >= 16 &&
        cleanedContext.length <= 240 &&
        (isPdfUrl || Boolean(source.rrbRegionTag) || RELEVANT_NOTICE_REGEX.test(cleanedContext))
      ) {
        anchorText = cleanedContext;
      }
    }

    if (!anchorText || anchorText.length < 14 || anchorText.length > 260) continue;
    if (isFalsePositivePortalLink(anchorText, absUrl).reject) continue;

    if (!isPdfUrl && !RELEVANT_NOTICE_REGEX.test(anchorText)) continue;
    // Require non-PDF anchors to look like real notices (at least 4 words OR contain a date/year/advt no.)
    const wordCount = anchorText.split(/\s+/).filter(Boolean).length;
    if (!isPdfUrl && wordCount < 4 && !/\b(?:202\d|advt|cen|no\.?\s*\d|\d{2}[/-]\d{2})\b/i.test(anchorText)) {
      continue;
    }

    const dateHint = parseIndianDateString(stripNonPublicationDatePhrases(surroundingText));

    seenUrls.add(absUrl);
    discovered.push({
      sourceId: source.id,
      sourceName: source.name,
      org: source.org,
      defaultCategory: source.defaultCategory,
      jkDomicile: source.jkDomicile,
      rrbRegionTag: source.rrbRegionTag,
      title: anchorText,
      noticeUrl: absUrl,
      portalUrl: displayPortalUrl,
      publishedDateHint: dateHint,
      publishedDateHintSource: dateHint ? 'surrounding_text' : undefined,
      snippet: surroundingText.slice(0, 320),
      isPdfUrl,
    });
  }

  // 4. Classic onclick="window.open('...pdf')" / location.href handlers (common on Regional RRB & NIC portals)
  if (discovered.length < 35) {
    const onclickRegex =
      /onclick\s*=\s*["'][^"']*(?:window\.open|location\.href\s*=)\s*\(?\s*['"]([^'"]+(?:\.pdf|notice|result|cen|notif|download|circular|order)[^'"]*)['"]/gi;
    let ocMatch: RegExpExecArray | null;
    while ((ocMatch = onclickRegex.exec(html)) !== null && discovered.length < 40) {
      const rawTarget = decodeHtmlEntities(ocMatch[1]).trim();
      if (!rawTarget || /^(?:javascript:|mailto:|tel:|#)/i.test(rawTarget)) continue;
      let absUrl: string;
      try {
        absUrl = new URL(rawTarget, baseUrl).toString();
      } catch {
        continue;
      }
      if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
      const startIdx = Math.max(0, ocMatch.index - 220);
      const endIdx = Math.min(html.length, ocMatch.index + ocMatch[0].length + 220);
      const surroundingText = stripHtmlToCleanText(html.slice(startIdx, endIdx));
      const title = sanitizeExtractedNoticeTitle(
        surroundingText.replace(/\b(?:click\s*here|view|download|new!?)\b/gi, ' ')
      );
      if (!title || title.length < 14 || title.length > 260) continue;
      if (isFalsePositivePortalLink(title, absUrl, surroundingText).reject) continue;
      const isPdfUrl = /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/attachment\//i.test(absUrl);
      if (!isPdfUrl && !RELEVANT_NOTICE_REGEX.test(title)) continue;
      const dateHint = parseIndianDateString(stripNonPublicationDatePhrases(surroundingText));
      seenUrls.add(absUrl);
      discovered.push({
        sourceId: source.id,
        sourceName: source.name,
        org: source.org,
        defaultCategory: source.defaultCategory,
        jkDomicile: source.jkDomicile,
        rrbRegionTag: source.rrbRegionTag,
        title: title.slice(0, 240),
        noticeUrl: absUrl,
        portalUrl: displayPortalUrl,
        publishedDateHint: dateHint,
        publishedDateHintSource: dateHint ? 'surrounding_text' : undefined,
        snippet: surroundingText.slice(0, 320),
        isPdfUrl,
      });
    }
  }

  return discovered;
}

/**
 * Extracts up to 2 same-origin notice/announcement/update <iframe> URLs from classic Indian
 * government & regional RRB websites that embed scrolling noticeboards inside iframes.
 * Strictly same-hostname only (never follows external/third-party iframes).
 */
export function extractSameOriginNoticeIframeUrls(html: string, baseUrl: string): string[] {
  const urls: string[] = [];
  const seen = new Set<string>();
  let baseNormHost = '';
  try {
    baseNormHost = getNormalizedHostname(baseUrl);
  } catch {
    return urls;
  }
  if (!baseNormHost) return urls;

  const iframeRegex = /<iframe\b[^>]*src\s*=\s*["']([^"'#]+)["'][^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = iframeRegex.exec(html)) !== null && urls.length < 2) {
    const rawSrc = decodeHtmlEntities(m[1]).trim();
    if (!rawSrc || /^(?:javascript:|about:|data:)/i.test(rawSrc)) continue;
    try {
      const resolved = new URL(rawSrc, baseUrl);
      if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') continue;
      if (getNormalizedHostname(resolved.toString()) !== baseNormHost) continue;
      if (/youtube|maps|facebook|twitter|captcha|analytics|banner|header|footer|counter/i.test(resolved.pathname)) {
        continue;
      }
      if (!/(?:notice|news|whats|update|scroll|cen|recruit|result|latest|notif|marquee|board|announc|bulletin|order|circular)/i.test(resolved.pathname + resolved.search)) {
        continue;
      }
      const abs = resolved.toString();
      if (!seen.has(abs) && abs !== baseUrl) {
        seen.add(abs);
        urls.push(abs);
      }
    } catch {}
  }
  return urls;
}

const GENERIC_ACTION_LINK_REGEX =
  /^(?:view\s*details?|view\s*more|view|download(?:\s*pdf|\s*here|\s*notice)?|click\s*here|read\s*more|open|pdf|link|more|here|file)$/i;

/**
 * Structured HTML table adapter for official government & university noticeboards
 * (JKSSB Whatsnew/SelectionList, Cluster University Srinagar AJAX partials, IGNOU announcements table,
 * NTA NoticeBoardArchive, J&K Bank, and Regional RRB notice tables).
 * Extracts descriptive title from sibling `<td>` cells when anchor text is "View Detail" / "Download"
 * and captures authoritative row date columns (`publishedDateHintSource: 'table_column'`).
 */
export function extractNoticesFromHtmlTable(
  html: string,
  baseUrl: string,
  source: OfficialPortalSource
): RawDiscoveredNotice[] {
  const discovered: RawDiscoveredNotice[] = [];
  const seenUrls = new Set<string>();
  const displayPortalUrl = source.publicPortalUrl || source.url;
  const isDedicatedNoticeTable =
    source.parserType === 'cusrinagar_partial' ||
    source.id === 'jkssb-main' ||
    source.id === 'portal-ignou-ac-in' ||
    source.id === 'nta-central' ||
    Boolean(source.rrbRegionTag);

  const rowRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let rowMatch: RegExpExecArray | null;
  while ((rowMatch = rowRegex.exec(html)) !== null && discovered.length < 45) {
    const rowHtml = rowMatch[1];
    if (!/<td\b/i.test(rowHtml)) continue;
    // CRITICAL PHASE 1 FIX: Skip outer page-layout wrapper rows containing nested <table> or <tr>
    // (Prevents website header clock dates in outer layout tables from bleeding into nested notice links like coeju.com/onlinerrportal.pdf!)
    if (/<(?:table|tr)\b/i.test(rowHtml)) continue;

    const cells: Array<{ html: string; text: string }> = [];
    const tdRegex = /<td\b[^>]*>([\s\S]*?)<\/td>/gi;
    let tdMatch: RegExpExecArray | null;
    while ((tdMatch = tdRegex.exec(rowHtml)) !== null) {
      cells.push({
        html: tdMatch[1],
        text: sanitizeExtractedNoticeTitle(stripHtmlToCleanText(tdMatch[1])),
      });
    }
    if (cells.length === 0) continue;

    // Collect candidate links inside this table row
    const rowLinks: Array<{ href: string; text: string; isPdf: boolean }> = [];
    const aRegex = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let aMatch: RegExpExecArray | null;
    while ((aMatch = aRegex.exec(rowHtml)) !== null) {
      const rawHref = decodeHtmlEntities(aMatch[1]).trim();
      if (!rawHref || /^(?:javascript:|mailto:|tel:|data:)/i.test(rawHref)) continue;
      const text = sanitizeExtractedNoticeTitle(stripHtmlToCleanText(aMatch[2]));
      const isPdf = /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/foldermanager\/notification\/|\/attachment\//i.test(rawHref);
      rowLinks.push({ href: rawHref, text, isPdf });
    }
    if (rowLinks.length === 0) continue;

    // Prefer PDF or notice-detail link in the row
    const chosenLink =
      rowLinks.find((l) => l.isPdf) ||
      rowLinks.find((l) => /notification|result|notice|detail|download|advt|view|exam/i.test(l.href)) ||
      rowLinks[0];

    let absUrl: string;
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(chosenLink.href, baseUrl);
      absUrl = parsedUrl.toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
    if ((parsedUrl.pathname === '/' || parsedUrl.pathname === '') && !parsedUrl.search) continue;

    // Determine best title: use anchor text if descriptive, otherwise pick longest descriptive sibling <td> cell
    let title = chosenLink.text;
    if (!title || title.length < 14 || GENERIC_ACTION_LINK_REGEX.test(title)) {
      const descriptiveCells = cells
        .map((c) => c.text)
        .filter(
          (t) =>
            t.length >= 14 &&
            !GENERIC_ACTION_LINK_REGEX.test(t) &&
            !/^\d{1,4}$/.test(t) &&
            !/^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}$/.test(t) &&
            !/^\d{1,2}\s+[a-z]{3,9}[,\s]+\d{4}$/i.test(t)
        )
        .sort((a, b) => b.length - a.length);
      if (descriptiveCells.length > 0) {
        title = descriptiveCells[0];
      }
    }

    title = sanitizeExtractedNoticeTitle(title);
    if (!title || title.length < 14 || title.length > 260) continue;
    if (isFalsePositivePortalLink(title, absUrl).reject) continue;

    const isPdfUrl =
      chosenLink.isPdf ||
      /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/foldermanager\/notification\/|\/attachment\//i.test(absUrl);
    if (!isDedicatedNoticeTable && !isPdfUrl && !RELEVANT_NOTICE_REGEX.test(title)) continue;

    // Look for a dedicated date column in the row (short cell containing a pure date, NEVER an exam/deadline/clock cell)
    let tableDateHint: string | undefined;
    let tableDateSource: RawDiscoveredNotice['publishedDateHintSource'];
    for (const cell of cells) {
      if (
        cell.text.length <= 45 &&
        !/\b(?:last\s*date|closing|deadline|exam(?:ination)?\s*date|scheduled|commenc|extended|interview|start\s*date|opening|submission|today|current\s*date|last\s*updated|server\s*time|visitor)\b/i.test(
          cell.text
        ) &&
        !/\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:am|pm|ist)\b/i.test(cell.text)
      ) {
        const parsed = parseIndianDateString(cell.text);
        if (parsed) {
          tableDateHint = parsed;
          tableDateSource = 'table_column';
          break;
        }
      }
    }
    const rowPlainText = cells.map((c) => c.text).filter(Boolean).join(' | ');
    if (!tableDateHint) {
      const cleanedRowText = stripNonPublicationDatePhrases(rowPlainText);
      const fallbackDate = parseIndianDateString(cleanedRowText);
      if (fallbackDate) {
        tableDateHint = fallbackDate;
        tableDateSource = 'surrounding_text';
      }
    }

    seenUrls.add(absUrl);
    discovered.push({
      sourceId: source.id,
      sourceName: source.name,
      org: source.org,
      defaultCategory: source.defaultCategory,
      jkDomicile: source.jkDomicile,
      rrbRegionTag: source.rrbRegionTag,
      title: title.slice(0, 240),
      noticeUrl: absUrl,
      portalUrl: displayPortalUrl,
      publishedDateHint: tableDateHint,
      publishedDateHintSource: tableDateSource,
      snippet: rowPlainText.slice(0, 320),
      isPdfUrl,
    });
  }

  return discovered;
}

/**
 * Extracts official examination & result popup notices from University of Jammu / COEJU (`coeju.com`),
 * where official links are rendered as `<a href="javascript:void(0);" onclick=window.open('det.aspx?type=1&id=...')>Title</a>`.
 */
export function extractNoticesFromCoejuOnClick(
  html: string,
  baseUrl: string,
  source: OfficialPortalSource
): RawDiscoveredNotice[] {
  const discovered: RawDiscoveredNotice[] = [];
  const seenUrls = new Set<string>();
  const displayPortalUrl = source.publicPortalUrl || source.url;

  const onclickRegex =
    /<a\b[^>]*onclick\s*=\s*["']?[^"'>]*window\.open\(\s*['"]([^'"]+)['"][^)]*\)[^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = onclickRegex.exec(html)) !== null && discovered.length < 40) {
    const rawRelUrl = decodeHtmlEntities(match[1]).trim();
    const title = sanitizeExtractedNoticeTitle(stripHtmlToCleanText(match[2]));
    if (!rawRelUrl || !title || title.length < 14 || title.length > 260) continue;
    if (NOISE_ANCHOR_REGEX.test(title) || BOILERPLATE_LINK_REGEX.test(title)) continue;

    let absUrl: string;
    try {
      absUrl = new URL(rawRelUrl, baseUrl).toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
    if (isFalsePositivePortalLink(title, absUrl).reject) continue;

    const startIdx = Math.max(0, match.index - 160);
    const endIdx = Math.min(html.length, match.index + match[0].length + 160);
    const surroundingText = stripHtmlToCleanText(html.slice(startIdx, endIdx));
    const dateHint = parseIndianDateString(surroundingText);

    seenUrls.add(absUrl);
    discovered.push({
      sourceId: source.id,
      sourceName: source.name,
      org: source.org,
      defaultCategory: source.defaultCategory,
      jkDomicile: source.jkDomicile,
      rrbRegionTag: source.rrbRegionTag,
      title: title.slice(0, 240),
      noticeUrl: absUrl,
      portalUrl: displayPortalUrl,
      publishedDateHint: dateHint,
      publishedDateHintSource: dateHint ? 'surrounding_text' : undefined,
      snippet: surroundingText.slice(0, 320),
      isPdfUrl: /\.pdf(?:$|\?)/i.test(absUrl),
    });
  }

  return discovered;
}

/**
 * Extracts official notices from SSC's public JSON NoticeBoard API
 * (`/api/general-website/portal/notice-boards?page=1&limit=30&attributes=headline&contentType=notice-boards`).
 * Prefers English notices to avoid duplicate Hindi/English entries and builds verified attachment PDF URLs.
 */
export function extractNoticesFromSscApiJson(jsonText: string, source: OfficialPortalSource): RawDiscoveredNotice[] {
  try {
    const parsed = JSON.parse(jsonText);
    const rows: any[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.data)
      ? parsed.data
      : Array.isArray(parsed?.records)
      ? parsed.records
      : [];
    const displayPortalUrl = source.publicPortalUrl || 'https://ssc.gov.in/';
    const seenUrls = new Set<string>();

    // Prefer English notices when both English & Hindi exist for the same exam notice
    const englishRows = rows.filter((r) => String(r?.language || '').toLowerCase() !== 'hindi');
    const selectedRows = (englishRows.length > 0 ? englishRows : rows).slice(0, 35);

    const out: RawDiscoveredNotice[] = [];
    for (const row of selectedRows) {
      const rawTitle = String(row?.headline || row?.title || row?.noticeTitle || row?.subject || '').trim();
      const title = sanitizeExtractedNoticeTitle(rawTitle);
      if (!title || title.length < 14) continue;
      if (BOILERPLATE_LINK_REGEX.test(title)) continue;

      let rawPath = String(row?.filePath || row?.pdfUrl || row?.attachmentUrl || row?.url || '').trim();
      if (!rawPath && Array.isArray(row?.attachments) && row.attachments.length > 0) {
        const att = row.attachments.find((a: any) => a?.path) || row.attachments[0];
        if (att?.path) {
          const normalizedAttPath = String(att.path).replace(/\\/g, '/').replace(/^\/+/, '');
          rawPath = `api/attachment/${normalizedAttPath}`;
        }
      }

      const noticeUrl = rawPath
        ? /^https?:\/\//i.test(rawPath)
          ? rawPath
          : `https://ssc.gov.in/${encodeURI(rawPath.replace(/^\/+/, ''))}`
        : displayPortalUrl;

      if (seenUrls.has(noticeUrl) && noticeUrl !== displayPortalUrl) continue;
      if (isFalsePositivePortalLink(title, noticeUrl).reject) continue;
      seenUrls.add(noticeUrl);

      const rawDate = String(row?.createdAt || row?.publishDate || row?.noticeDate || row?.date || '').trim();
      const parsedDate =
        parseIndianDateString(rawDate) ||
        (rawDate && !Number.isNaN(Date.parse(rawDate)) ? getTodayIstDdMmYyyy(new Date(rawDate)) : undefined);

      out.push({
        sourceId: source.id,
        sourceName: source.name,
        org: source.org,
        defaultCategory: source.defaultCategory,
        rrbRegionTag: source.rrbRegionTag,
        title: title.slice(0, 240),
        noticeUrl,
        portalUrl: displayPortalUrl,
        publishedDateHint: parsedDate || rawDate,
        publishedDateHintSource: 'api_or_feed',
        isPdfUrl: /\.pdf(?:$|\?)|\/api\/attachment\//i.test(noticeUrl),
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Dedicated WordPress REST API adapter (e.g. IBPS `/index.php/wp-json/wp/v2/posts?per_page=20`).
 */
export function extractNoticesFromWpJson(
  jsonText: string,
  baseUrl: string,
  source: OfficialPortalSource
): RawDiscoveredNotice[] {
  try {
    const parsed = JSON.parse(jsonText);
    const posts: any[] = Array.isArray(parsed) ? parsed : [];
    const displayPortalUrl = source.publicPortalUrl || source.url;
    const seenUrls = new Set<string>();
    const out: RawDiscoveredNotice[] = [];

    for (const post of posts.slice(0, 30)) {
      const rawTitle = stripHtmlToCleanText(String(post?.title?.rendered || post?.title || ''));
      const title = sanitizeExtractedNoticeTitle(rawTitle);
      const rawLink = String(post?.link || '').trim();
      if (!title || title.length < 14 || !rawLink) continue;
      if (NOISE_ANCHOR_REGEX.test(title) || BOILERPLATE_LINK_REGEX.test(title)) continue;

      let absUrl: string;
      try {
        absUrl = new URL(rawLink, baseUrl).toString();
      } catch {
        continue;
      }
      if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
      seenUrls.add(absUrl);

      const excerpt = stripHtmlToCleanText(String(post?.excerpt?.rendered || '')).slice(0, 320);
      const fpCheck = isFalsePositivePortalLink(title, absUrl, excerpt);
      if (fpCheck.reject) continue;

      const rawDate = String(post?.date_gmt || post?.date || post?.modified_gmt || '').trim();
      const parsedDate =
        parseIndianDateString(rawDate) ||
        (rawDate && !Number.isNaN(Date.parse(rawDate)) ? getTodayIstDdMmYyyy(new Date(rawDate)) : undefined);

      out.push({
        sourceId: source.id,
        sourceName: source.name,
        org: source.org,
        defaultCategory: source.defaultCategory,
        jkDomicile: source.jkDomicile,
        rrbRegionTag: source.rrbRegionTag,
        title: title.slice(0, 240),
        noticeUrl: absUrl,
        portalUrl: displayPortalUrl,
        publishedDateHint: parsedDate || rawDate,
        publishedDateHintSource: 'api_or_feed',
        snippet: excerpt,
        isPdfUrl: /\.pdf(?:$|\?)/i.test(absUrl),
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Dedicated NTA / NIC S3WaaS Public Notice Adapter (NEET, JEE Main, CSIR NET, UGC NET `ugcnet.nta.nic.in`, Exams NTA NIC).
 * Extracts live S3WaaS PDFs (`cdnbbsr.s3waas.gov.in`) & official notice links, parses compact `YYYYMMDD` PDF filenames
 * into authoritative publication dates, and prioritizes current 2026/2027 notices ahead of archived navbar links!
 */
export function extractNoticesFromS3WaaSHtml(
  html: string,
  baseUrl: string,
  source: OfficialPortalSource
): RawDiscoveredNotice[] {
  const discovered: RawDiscoveredNotice[] = [];
  const seenUrls = new Set<string>();
  const displayPortalUrl = source.publicPortalUrl || source.url;

  const anchorRegex = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null && discovered.length < 80) {
    const rawHref = decodeHtmlEntities(match[1]).trim();
    if (!rawHref || /^(?:javascript:|mailto:|tel:|data:)/i.test(rawHref)) continue;

    const anchorText = sanitizeExtractedNoticeTitle(stripHtmlToCleanText(match[2]));
    if (!anchorText || anchorText.length < 14 || anchorText.length > 260) continue;
    if (NOISE_ANCHOR_REGEX.test(anchorText)) continue;
    if (BOILERPLATE_LINK_REGEX.test(anchorText) || BOILERPLATE_LINK_REGEX.test(rawHref)) continue;

    let parsedUrl: URL;
    let absUrl: string;
    try {
      parsedUrl = new URL(rawHref, baseUrl);
      absUrl = parsedUrl.toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
    if ((parsedUrl.pathname === '/' || parsedUrl.pathname === '') && !parsedUrl.search) continue;
    if (isFalsePositivePortalLink(anchorText, absUrl).reject) continue;

    const isS3WaaSPdf = /cdnbbsr\.s3waas\.gov\.in|\.pdf(?:$|\?)/i.test(absUrl);
    const isActiveExamAction =
      /\b(admit\s*card|city\s*intimation|public\s*notice|answer\s*key|result|score\s*card|correction\s*window|application\s*form|registration|schedule|date\s*sheet|inviting\s*online|extension|corrigendum|jee|neet|csir|ugc[\s-]?net|cuet)\b/i.test(
        anchorText
      );
    if (!isS3WaaSPdf && !isActiveExamAction) continue;

    // Filter out clearly archived 2018-2024 navbar archive items so current 2026/2027 notices stay at the top
    if (/\b20(?:1\d|2[0-4])\b/.test(anchorText) && !/\b202[5-9]\b/.test(anchorText)) {
      continue;
    }

    const urlDate = parseIndianDateString(absUrl);
    const startIdx = Math.max(0, match.index - 160);
    const endIdx = Math.min(html.length, match.index + match[0].length + 160);
    const surroundingText = stripHtmlToCleanText(html.slice(startIdx, endIdx));
    const textDate = parseIndianDateString(stripNonPublicationDatePhrases(surroundingText));

    seenUrls.add(absUrl);
    discovered.push({
      sourceId: source.id,
      sourceName: source.name,
      org: source.org,
      defaultCategory: source.defaultCategory,
      jkDomicile: source.jkDomicile,
      rrbRegionTag: source.rrbRegionTag,
      title: anchorText,
      noticeUrl: absUrl,
      portalUrl: displayPortalUrl,
      publishedDateHint: urlDate || textDate,
      publishedDateHintSource: urlDate ? 'api_or_feed' : textDate ? 'surrounding_text' : undefined,
      snippet: surroundingText.slice(0, 320),
      isPdfUrl: isS3WaaSPdf,
    });
  }

  return prioritizeDiscoveredNoticesForScanning(discovered);
}

/**
 * Dedicated National Scholarship Portal (NSP) Adapter (`ViewMoreAnnouncement`, `student-announcements`, `All-Scholarships`).
 * Extracts official scholarship deadline announcements and AY 2026-27 active scheme cards directly from server HTML.
 */
export function extractNoticesFromNspHtml(
  html: string,
  baseUrl: string,
  source: OfficialPortalSource
): RawDiscoveredNotice[] {
  const discovered: RawDiscoveredNotice[] = [];
  const seenKeys = new Set<string>();
  const displayPortalUrl = source.publicPortalUrl || 'https://scholarships.gov.in/';

  // 1. Standard linked notices / PDFs if present
  for (const item of extractNoticesFromHtmlTable(html, baseUrl, source)) {
    if (!seenKeys.has(item.noticeUrl)) {
      seenKeys.add(item.noticeUrl);
      discovered.push(item);
    }
  }
  for (const item of extractLinksFromPortalHtml(html, baseUrl, source)) {
    if (!seenKeys.has(item.noticeUrl)) {
      seenKeys.add(item.noticeUrl);
      discovered.push(item);
    }
  }

  // 2. NSP Announcement cards/paragraphs (ViewMoreAnnouncement / student-announcements render plain text announcements)
  const blockRegex = /<(?:li|p|div|span)\b[^>]*>([\s\S]{35,900}?)<\/(?:li|p|div|span)>/gi;
  let m: RegExpExecArray | null;
  while ((m = blockRegex.exec(html)) !== null && discovered.length < 30) {
    if (/<(?:table|form|nav|header|footer|ul|ol|script|style)\b/i.test(m[1])) continue;
    const rawText = stripHtmlToCleanText(m[1]);
    if (rawText.length < 35 || rawText.length > 520) continue;
    if (
      !/\b(scholarship|scheme|pm-?usp|post[\s-]?matric|pre[\s-]?matric|nmms|ishan\s*uday|pragati|saksham|top\s*class|fellowship|last\s*date|application\s*open|academic\s*year\s*202[5-7])\b/i.test(
        rawText
      )
    ) {
      continue;
    }
    if (BOILERPLATE_LINK_REGEX.test(rawText) || detectProcurementOrVendorNotice({ title: rawText.slice(0, 200), shortInfo: rawText }).isProcurement) continue;

    // Must mention either a 2026/2027 cycle or a verifiable 2026/2027 date
    const hasCurrentCycle = /\b202[6-7]\b/.test(rawText);
    if (!hasCurrentCycle) continue;

    const cleanHeadline = sanitizeExtractedNoticeTitle(rawText.split(/(?:\.\s+|\s+Last\s+date)/i)[0] || rawText).slice(0, 210);
    if (cleanHeadline.length < 18) continue;

    const slugKey = cleanHeadline
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64);
    if (!slugKey || seenKeys.has(slugKey)) continue;
    seenKeys.add(slugKey);

    const noticeUrl = `${baseUrl.split('#')[0]}#nsp-${slugKey}`;
    const openFromMatch = rawText.match(/(?:scheme\s+open\s+from|open\s+from|dated|published\s+on)\s*[:\-]?\s*(\d{1,2}[-/.]\d{1,2}[-/.]202\d)/i);
    const pubDateHint = openFromMatch ? parseIndianDateString(openFromMatch[1]) : undefined;

    discovered.push({
      sourceId: source.id,
      sourceName: source.name,
      org: source.org,
      defaultCategory: 'scholarships',
      jkDomicile: source.jkDomicile,
      title: cleanHeadline.includes('Scholarship') || cleanHeadline.includes('Scheme') ? cleanHeadline : `NSP Scholarship Update: ${cleanHeadline}`,
      noticeUrl,
      portalUrl: displayPortalUrl,
      publishedDateHint: pubDateHint,
      publishedDateHintSource: pubDateHint ? 'api_or_feed' : undefined,
      snippet: rawText.slice(0, 420),
      isPdfUrl: false,
    });
  }

  return discovered;
}

/**
 * Dedicated Apprenticeship India (NAPS) Public Opportunities JSON API + MSDE Official HTML Adapter.
 */
export function extractNoticesFromNapsApiJson(
  bodyText: string,
  baseUrl: string,
  source: OfficialPortalSource
): RawDiscoveredNotice[] {
  const trimmed = bodyText.trimStart();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(bodyText);
      const rows: any[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.data)
        ? parsed.data
        : Array.isArray(parsed?.opportunities)
        ? parsed.opportunities
        : [];
      const displayPortalUrl = source.publicPortalUrl || 'https://www.apprenticeshipindia.gov.in/';
      const out: RawDiscoveredNotice[] = [];
      const seen = new Set<string>();

      for (const row of rows.slice(0, 20)) {
        const oppName = sanitizeExtractedNoticeTitle(String(row?.name || row?.title || ''));
        const estName = sanitizeExtractedNoticeTitle(
          String(row?.establishment?.establishment_name || row?.establishment_name || '')
        );
        const oppId = String(row?.id || row?.code || '').trim();
        if (!oppName || oppName.length < 8) continue;
        const title = estName ? `Apprenticeship Opportunity: ${oppName} — ${estName}` : `NAPS Apprenticeship: ${oppName}`;
        const noticeUrl = oppId
          ? `https://www.apprenticeshipindia.gov.in/apprenticeship/opportunity-view/${encodeURIComponent(oppId)}`
          : displayPortalUrl;
        if (seen.has(noticeUrl)) continue;
        seen.add(noticeUrl);

        const rawDate = String(row?.updated_at || row?.created_at || '').trim();
        const parsedDate =
          parseIndianDateString(rawDate) ||
          (rawDate && !Number.isNaN(Date.parse(rawDate)) ? getTodayIstDdMmYyyy(new Date(rawDate)) : undefined);

        out.push({
          sourceId: source.id,
          sourceName: source.name,
          org: source.org,
          defaultCategory: 'jobs',
          title: title.slice(0, 240),
          noticeUrl,
          portalUrl: displayPortalUrl,
          publishedDateHint: parsedDate || rawDate,
          publishedDateHintSource: 'api_or_feed',
          snippet: `${title}. Vacancies: ${row?.number_of_vacancies || 'Check portal'}. Location: ${row?.locations?.[0]?.address?.city || 'India'}.`,
          isPdfUrl: false,
        });
      }
      if (out.length > 0) return out;
    } catch {
      // Fall through to HTML parsing
    }
  }

  const tableFound = extractNoticesFromHtmlTable(bodyText, baseUrl, source);
  return tableFound.length > 0 ? tableFound : extractLinksFromPortalHtml(bodyText, baseUrl, source);
}

/**
 * Sorts discovered notices by recency so current 2026/2027 notices and dated PDFs always come before
 * archived navigation links before slicing for detail extraction.
 */
function prioritizeDiscoveredNoticesForScanning(items: RawDiscoveredNotice[]): RawDiscoveredNotice[] {
  const scoreNotice = (item: RawDiscoveredNotice): number => {
    let score = 0;
    const hintMs = ddMmYyyyToIstMidnightMs(parseIndianDateString(item.publishedDateHint));
    if (hintMs !== undefined) {
      // Strongly prefer recent dates (2026/2027)
      score += hintMs / 1e10;
    }
    const text = `${item.title} ${item.noticeUrl}`;
    if (/\b202[6-7]\b/.test(text)) score += 25;
    if (/202612|12\/2026|12-2026|dec(?:ember)?[\s_-]*2026/i.test(text)) score += 40;
    if (item.isPdfUrl) score += 8;
    if (/\b20(?:1\d|2[0-4])\b/.test(text) && !/\b202[5-9]\b/.test(text)) score -= 80;
    return score;
  };
  return [...items].sort((a, b) => scoreNotice(b) - scoreNotice(a));
}

/**
 * Builds a complete, SEO-compliant SarkariItem matching CSCDost's exact professional article format.
 * Every field is grounded strictly in verified extracted official notice details (zero fabricated dates/posts).
 */
export function buildSarkariItemFromCandidate(params: {
  slug: string;
  candidate: ExtractedNoticeCandidate;
  publicationStatus: 'published' | 'draft';
  relatedParentPostId?: string;
  now: Date;
}): SarkariItem {
  const { slug, candidate, publicationStatus, relatedParentPostId, now } = params;
  const todayIst = getTodayIstDdMmYyyy(now);
  // NEVER invent a publication date from the crawl clock! Preserve verified date only (empty string if unverified).
  const postDate = candidate.postDate || '';

  // Enforce single shared strict notice classification so date_sheet / exam_city /
  // exam_centre / correction / dv are NEVER assigned postType: 'Admit Card' or category: 'admit_cards'.
  const strictCls = classifySarkariNotice({
    title: candidate.title,
    shortInfo: candidate.shortInfo,
    summary: candidate.summary,
    sourceExcerpt: candidate.sourceExcerpt,
    org: candidate.org,
    defaultCategory: candidate.category,
  });

  const resolvedCategory: SarkariItem['category'] =
    candidate.category === 'admit_cards' && !strictCls.isGenuineAdmitCard
      ? strictCls.recommendedCategory
      : candidate.category === 'results' && !strictCls.isGenuineResult
      ? strictCls.recommendedCategory
      : candidate.category === 'answer_keys' && !strictCls.isGenuineAnswerKey
      ? strictCls.recommendedCategory
      : strictCls.recommendedCategory;
  const resolvedStage = strictCls.stage;
  const resolvedNoticeType = strictCls.noticeType;
  const resolvedNoticeCategoryLabel = strictCls.noticeCategoryLabel;
  const postType: SarkariItem['postType'] = strictCls.postType;

  const section: SarkariItem['section'] =
    resolvedCategory === 'academic_calendar' || resolvedCategory === 'university_notices' ||
    resolvedCategory === 'admissions' ||
    resolvedCategory === 'scholarships' ||
    resolvedCategory === 'exam_forms' ||
    resolvedCategory === 'cluster_univ' ||
    resolvedCategory === 'ignou' ||
    resolvedCategory === 'nta'
      ? 'education'
      : 'jobs';

  const structuredType: PostStructuredType = strictCls.structuredType;

  const status: SarkariItem['status'] =
    resolvedStage === 'result' || resolvedStage === 'grade_card' ? 'Result' : 'Open';

  const sourceHistory: string[] = [
    `Automatically discovered on ${todayIst} from ${candidate.sourceName} (${candidate.officialNotificationUrl}).`,
  ];
  if (candidate.pdfSha256) {
    sourceHistory.push(`Official PDF SHA-256 verified: ${candidate.pdfSha256}`);
  }
  if (relatedParentPostId) {
    sourceHistory.push(`Separate examination stage linked to existing recruitment post: /post/${relatedParentPostId}`);
  }

  const cleanTitleForSeo = candidate.title.replace(/\s+/g, ' ').trim();
  const categoryBadgeLabel = candidate.noticeCategoryLabel || postType;
  const seoTitle =
    cleanTitleForSeo.length <= 52
      ? `${cleanTitleForSeo} | CSC DOST`
      : `${cleanTitleForSeo.slice(0, 49).trim()}... | CSC DOST`;
  const seoDescriptionParts = [
    `${candidate.org} ${categoryBadgeLabel}${candidate.advertisementNo ? ` (${candidate.advertisementNo})` : ''}`,
    postDate ? `Notice dated ${postDate}` : '',
    candidate.lastDate ? `Last date ${candidate.lastDate}` : '',
    candidate.eventDate ? `Exam/schedule ${candidate.eventDate}` : '',
    candidate.totalPosts ? `Vacancies: ${candidate.totalPosts}` : '',
    'Check official details & direct link on CSC DOST.',
  ].filter(Boolean);
  const seoDescription = seoDescriptionParts.join('. ').slice(0, 158);
  const seoKeywords = Array.from(
    new Set(
      [
        candidate.org,
        cleanTitleForSeo,
        categoryBadgeLabel,
        candidate.advertisementNo || '',
        candidate.examYear || '',
        candidate.examSession || '',
        `${candidate.org} ${categoryBadgeLabel}`,
        candidate.jkDomicile ? 'Jammu and Kashmir' : '',
        'Official Notification',
        'CSC DOST',
      ].filter(Boolean)
    )
  );

  // Build grounded timeline steps exclusively from real extracted dates
  const timelineSteps: TimelineStep[] = [];
  if (postDate) {
    timelineSteps.push({ label: 'Official Notice Issued', date: postDate, status: 'done' });
  }
  if (candidate.startDate) {
    timelineSteps.push({ label: 'Application / Portal Opens', date: candidate.startDate, status: 'done' });
  }
  if (candidate.lastDate) {
    timelineSteps.push({ label: 'Last Date / Closing Deadline', date: candidate.lastDate, status: 'active' });
  }
  if (candidate.feeDeadline) {
    timelineSteps.push({ label: 'Fee Payment Deadline', date: candidate.feeDeadline, status: 'upcoming' });
  }
  if (candidate.correctionWindow) {
    timelineSteps.push({ label: 'Application Correction Window', date: candidate.correctionWindow, status: 'upcoming' });
  }
  if (candidate.eventDate) {
    const evtLabel =
      candidate.noticeCategoryLabel === 'Exam City Information'
        ? 'Scheduled Examination Date'
        : candidate.stage === 'admit_card' || candidate.stage === 'date_sheet' || candidate.stage === 'examination'
        ? 'Examination / Schedule Date'
        : candidate.stage === 'document_verification'
        ? 'Document Verification Date'
        : 'Scheduled Event Date';
    timelineSteps.push({ label: evtLabel, date: candidate.eventDate, status: 'upcoming' });
  }

  // Stage-appropriate official document checklist (Phase 9)
  const documentsRequired: string[] =
    candidate.noticeCategoryLabel === 'Exam City Information'
      ? [
          'Application Number and Date of Birth / Password',
          'Printed Copy of Advance Exam City Intimation Slip (for travel planning; not the final admit card)',
        ]
      : candidate.stage === 'correction' || candidate.noticeCategoryLabel === 'Correction Window'
      ? [
          'Submitted Application Number and Registered Login Credentials',
          'Supporting Documents for Permitted Field Corrections (Name / Category / Photo / Signature)',
          'Online Payment Method if Category/Fee Difference Applies',
        ]
      : candidate.stage === 'admit_card'
      ? [
          'Registration / Roll Number and Date of Birth',
          'Printed Official Admit Card / Hall Ticket',
          'Valid Original Photo ID Proof (Aadhaar / Voter ID / Driving Licence)',
        ]
      : candidate.stage === 'result' || candidate.stage === 'answer_key'
      ? [
          'Application / Roll Number for checking official selection list, scorecard, or answer key',
          'Copy of Official Notification / Result PDF for future reference',
        ]
      : [
          'Valid Photo Identity Proof (Aadhaar Card / Voter ID / Passport)',
          'Relevant Educational Qualification Marksheets & Certificates',
          'Recent Passport-Size Photograph and Scanned Signature',
          ...(candidate.jkDomicile
            ? ['Jammu & Kashmir Domicile / Category Certificate (if applicable)']
            : ['Category / Reservation Certificate (if applicable)']),
        ];

  const isPdfLink = /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/attachment\//i.test(
    candidate.officialNotificationUrl
  );
  const notificationPdfUrl =
    candidate.pdfSha256 || isPdfLink ? candidate.officialNotificationUrl : undefined;

  // Stage-tailored official guidance steps (zero generic filler)
  const howToApplySteps: string[] =
    candidate.noticeCategoryLabel === 'Exam City Information'
      ? [
          `Open the official ${candidate.org} portal (${candidate.officialLink}) and select the Exam City Intimation link.`,
          'Log in using your Application Number, Date of Birth, and Security Pin.',
          'Check your allotted examination city and exam date carefully; remember the city slip is separate from the final admit card.',
          `Download the official public notice (${candidate.officialNotificationUrl}) for reporting instructions and admit card release schedule.`,
        ]
      : candidate.stage === 'correction' || candidate.noticeCategoryLabel === 'Correction Window'
      ? [
          `Visit the official ${candidate.org} candidate portal (${candidate.officialLink}) during the active correction window.`,
          'Sign in with your Application Number and Password to open your submitted form.',
          'Edit only the permitted correction fields specified in the official notice and verify all details carefully before final submission.',
          candidate.lastDate
            ? `Submit any changes and pay applicable fee differences before the closing deadline (${candidate.lastDate}), then save the updated confirmation page.`
            : 'Submit any permitted changes within the official deadline and save the revised confirmation page.',
        ]
      : candidate.howToApply && candidate.howToApply.length >= 3
      ? candidate.howToApply
      : [
          `Open the official ${candidate.org} website (${candidate.officialLink}).`,
          `Read the complete official notification (${candidate.officialNotificationUrl}) to verify eligibility, dates, and instructions.`,
          'Complete the required application, download, or verification step strictly through the official government/university portal.',
          'Save a PDF copy or printout of your confirmation/notice for future reference.',
        ];

  // Grounded FAQs built strictly from verified extracted fields
  const faq: PostFaqItem[] = [
    {
      question: `Which authority issued ${cleanTitleForSeo}?`,
      answer: `This official ${categoryBadgeLabel.toLowerCase()} update was published by ${candidate.org}${candidate.advertisementNo ? ` (${candidate.advertisementNo})` : ''} on ${postDate}.`,
    },
    ...(candidate.lastDate
      ? [
          {
            question: `What is the official closing date / deadline for this notice?`,
            answer: `As per the verified official notice, the closing date is ${candidate.lastDate}. Always check the official ${candidate.org} portal for final submission timings.`,
          },
        ]
      : []),
    ...(candidate.eventDate
      ? [
          {
            question: `When is the examination or scheduled event date?`,
            answer: `The verified official notice specifies the scheduled date as ${candidate.eventDate}. Candidates should confirm shift/venue updates on ${candidate.officialLink}.`,
          },
        ]
      : []),
    ...(candidate.eligibility
      ? [
          {
            question: `What is the eligibility criteria for ${candidate.org} ${categoryBadgeLabel}?`,
            answer: candidate.eligibility,
          },
        ]
      : []),
    {
      question: `Where can I open the official notification PDF or portal link?`,
      answer: `Use the verified official source link (${candidate.officialNotificationUrl}) provided in the Important Links section on this page.`,
    },
  ];

  const item: SarkariItem & {
    pdfSha256?: string;
    autoSyncedAt?: string;
    autoSyncSourceId?: string;
    noticeCategoryLabel?: OfficialNoticeCategoryLabel;
    examSession?: string;
    publishedDateSource?: PublishedDateSourceKind;
    officialPublicationDate?: string;
    documentDate?: string;
    isImageOnlyPdf?: boolean;
  } = {
    id: slug,
    slug,
    title: candidate.title,
    ...{verifiedDates:candidate.verifiedDates,ocrConfidence:candidate.ocrConfidence,ocrUsed:candidate.ocrUsed},
    category: resolvedCategory,
    section,
    type: structuredType,
    org: candidate.org,
    institution: candidate.org,
    department: candidate.org,
    stage: resolvedStage,
    noticeType: resolvedNoticeType,
    noticeCategoryLabel: resolvedNoticeCategoryLabel,
    examSession: candidate.examSession,
    publishedDateSource: candidate.publishedDateSource,
    officialPublicationDate: candidate.officialPublicationDate || (postDate || undefined),
    documentDate: candidate.documentDate,
    isImageOnlyPdf: candidate.isImageOnlyPdf,
    postType,
    status,
    publicationStatus,
    isNew: true,
    jkDomicile: candidate.jkDomicile,
    postDate,
    postedAt: postDate,
    updatedAt: todayIst,
    startDate: candidate.startDate,
    applyStart: candidate.startDate,
    lastDate: candidate.lastDate,
    applyEnd: candidate.lastDate,
    eventDate: candidate.eventDate,
    feeDeadline: candidate.feeDeadline,
    correctionWindow: candidate.correctionWindow,
    advertisementNo: candidate.advertisementNo,
    recruitmentYear: candidate.examYear,
    totalPosts: candidate.totalPosts,
    posts: candidate.totalPosts,
    ageLimit: candidate.ageLimit,
    eligibility: candidate.eligibility,
    qualification: candidate.eligibility,
    fees: candidate.fees,
    howToApply: howToApplySteps,
    documentsRequired,
    documents: documentsRequired,
    timelineSteps,
    faq,
    shortInfo: candidate.shortInfo,
    summary: candidate.summary,
    officialLink: candidate.officialLink,
    officialUrl: candidate.officialLink,
    officialNotificationUrl: candidate.officialNotificationUrl,
    officialApplicationUrl: candidate.officialApplicationUrl || candidate.officialLink,
    notificationPdfUrl,
    sourceExcerpt: candidate.sourceExcerpt,
    seoTitle,
    seoDescription,
    seoKeywords,
    verificationStatus: publicationStatus === 'published' ? 'verified' : 'needs_verification',
    editorialReviewRequired: publicationStatus === 'draft' || strictCls.isAmbiguous,
    editorialNotes:
      candidate.uncertainReasons.length > 0
        ? `Auto-Sync flagged for review: ${candidate.uncertainReasons.join('; ')}`
        : undefined,
    verification: {
      status: publicationStatus === 'published' ? 'verified' : 'needs_verification',
      verificationStatus: publicationStatus === 'published' ? 'verified' : 'needs_verification',
      verifiedAt: todayIst,
      lastVerified: todayIst,
      officialNotificationUrl: candidate.officialNotificationUrl,
      officialApplicationUrl: candidate.officialApplicationUrl || candidate.officialLink,
      advertisementNo: candidate.advertisementNo,
      recruitmentYear: candidate.examYear,
      verifiedOpeningDate: candidate.startDate,
      verifiedClosingDate: candidate.lastDate,
      sourceHistory,
    },
    pdfSha256: candidate.pdfSha256,
    autoSyncedAt: now.toISOString(),
    autoSyncSourceId: candidate.sourceId,
  };

  return item;
}

const AUTHORITATIVE_AUTO_PUBLISH_DATE_SOURCES = new Set<PublishedDateSourceKind>([
  'verified_preserved',
  'explicit_label',
  'ocr_printed_date',
  'api_or_feed',
  'table_column',
  'url_date',
]);

export interface SmartAutoPublishGateResult {
  eligible: boolean;
  mode: AutoSyncPublishMode;
  failedChecks: string[];
  passedChecks: string[];
}

/**
 * Phase 11 — Safe Automatic Publishing 9-Point Validation Gate:
 * Auto-publishes ONLY when publishMode === 'smart_auto_publish' AND ALL 9 mandatory conditions pass:
 * 1. Confidence >= 95% (or configured floor >= 95%)
 * 2. All factual & quality validation checks pass
 * 3. Authoritative verified publication date (NEVER crawl/header/HTTP Last-Modified/undated)
 * 4. Validated official source & zero broken links for this notice URL
 * 5. Confirmed non-generic notice category & classification
 * 6. Clean duplicate verification (zero manual similarity conflict)
 * 7. Verified deadlines where required by stage (recruitment/admission/exam_form/correction)
 * 8. Complete, original article (zero placeholders, >= 160 words, valid steps & FAQs)
 * 9. Zero unresolved review flags or un-OCR'd image-only PDFs
 */
function smartPreview(gate: SmartAutoPublishGateResult, c: ExtractedNoticeCandidate): string {
  const evidence = c.ocrUsed ? 'OCR used' : c.isImageOnlyPdf ? 'Scanned PDF, no OCR text' : '';
  return [gate.eligible ? 'Smart preview: eligible' : 'Smart preview: hold', evidence,
    ...gate.failedChecks].filter(Boolean).join(' • ');
}

// Decision support only. Never flatten several advertised dates into one verified lastDate.
export function noticeReviewWarnings(title: string, text: string): string[] {
  const warnings: string[] = [];
  const dates = new Set(Array.from((title + ' ' + text).matchAll(/\bdated\s*[:.-]?\s*(\d{1,2})[-/.](\d{1,2})[-/.](20\d\d)\b/gi),
    m => [m[1].padStart(2,'0'),m[2].padStart(2,'0'),m[3]].join('/')));
  if (dates.size > 1) warnings.push('Several dates labelled Dated: ' + [...dates].join(', ') + '. Verify the issue date against the signed notice and listing.');
  if (!/\bextension\b/i.test(title)) return warnings;
  const groups = text.split(/\bposts?\s+advertised\s+(?:vide|under)\s+advertisement\s+notice\s+no\.?\s*/i).slice(1);
  const multi = /\b(?:notices?|nos?\.?)\s*(?:nos?\.?\s*)?\d+\s*(?:&|,|and)\s*\d+/i.test(title) || groups.length > 1;
  if (multi || (/hard\s*cop/i.test(text) && /online\s+(?:application|forms?)/i.test(text))) {
    warnings.push('Multiple submission deadlines. Check each advertisement and submission method manually. Single-date repair blocked.');
    for (const g of groups.slice(0,12)) {
      const id = g.match(/^(\d{1,5}\s+of\s+20\d\d)\b/i)?.[1];
      if (!id) continue;
      for (const m of g.matchAll(/last\s+date\s+(?:for|of)\s+submission\s+of\s+(online\s+(?:application\s+)?forms?|hard\s+cop(?:y|ies))\s*[:.-]?\s*(\d{1,2})\s*(?:st|nd|rd|th)?\s+([a-z]{3,9}),?\s+(20\d\d)\b/gi)) {
        warnings.push('Check advertisement ' + id + ' — ' + m[1] + ': ' + [m[2],m[3],m[4]].join(' '));
      }
    }
  }
  return warnings;
}

export function evaluateSmartAutoPublishEligibility(params: {
  candidate: ExtractedNoticeCandidate;
  qualityGate: QualityGateResult;
  evalRes: DedupEvaluationResult;
  brokenLinkUrls: Set<string>;
  oversizedUrls?: Set<string>;
  settings: AutoSyncSettings;
  combinedUncertainReasons: string[];
  articleWordCount: number;
}): SmartAutoPublishGateResult {
  const { candidate, qualityGate, evalRes, brokenLinkUrls, settings, combinedUncertainReasons, articleWordCount } = params;
  const mode: AutoSyncPublishMode =
    settings.publishMode || (settings.autoPublishEnabled ? 'smart_auto_publish' : 'draft_only');
  const failedChecks: string[] = [];
  const passedChecks: string[] = [];
  if (isIbpsInteractivePage(candidate.officialNotificationUrl || '')) failedChecks.push('IBPS interactive login needs manual official-source verification');
  if (candidate.isImageOnlyPdf && !candidate.ocrUsed) failedChecks.push('Scanned PDF needs manual text verification');
  failedChecks.push(...noticeReviewWarnings(candidate.title, candidate.sourceExcerpt || ''));

  if (mode !== 'smart_auto_publish') {
    failedChecks.push(`Publish mode is "${mode}" (Smart Auto-Publish disabled — Draft Only default)`);
  }

  // 1. Confidence >= 95%
  const minConf = Math.max(95, settings.minAutoPublishConfidence || 95);
  if (candidate.confidence >= minConf) {
    passedChecks.push(`Confidence ${candidate.confidence}% >= ${minConf}%`);
  } else {
    failedChecks.push(`Confidence ${candidate.confidence}% is below required ${minConf}% threshold`);
  }

  // 2. Quality & factual checks pass
  if (qualityGate.passed && !qualityGate.blockAutoPublish && qualityGate.errors.length === 0) {
    passedChecks.push('Factual & article quality validation passed');
  } else {
    failedChecks.push(
      `Article quality checks failed: ${[...qualityGate.errors, ...qualityGate.warnings].slice(0, 3).join('; ') || 'blocked'}`
    );
  }

  // 3. Verified authoritative publication date
  if (
    candidate.postDate &&
    candidate.publishedDateMs !== undefined &&
    AUTHORITATIVE_AUTO_PUBLISH_DATE_SOURCES.has(candidate.publishedDateSource)
  ) {
    passedChecks.push(`Verified publication date ${candidate.postDate} (${candidate.publishedDateSource})`);
  } else {
    failedChecks.push(
      `Publication date not from an authoritative source (${candidate.publishedDateSource || 'none'})`
    );
  }

  // 4. Validated official source & zero broken links
  const normUrl = normalizeOfficialUrl(candidate.officialNotificationUrl);
  const isBrokenUrl = Boolean(normUrl && brokenLinkUrls.has(normUrl));
  if (normUrl && params.oversizedUrls?.has(normUrl)) {
    failedChecks.push('PDF exceeds processing limit. Verify the document manually before publication.');
  } else if (!isBrokenUrl && /^https:\/\//i.test(candidate.officialNotificationUrl || '')) {
    passedChecks.push('Official notification link validated with zero broken-link errors');
  } else {
    failedChecks.push('Official notification URL failed live verification or is listed in broken links');
  }

  // 5. Confirmed category, strict Admit Card / Results separation, procurement exclusion & non-false-positive
  //    CRITICAL: Reject procurement notices, ambiguous classifications, repeated amendments,
  //    unverified dates, and broken links unconditionally REGARDLESS of confidence score!
  const procurementCheck = detectProcurementOrVendorNotice({
    title: candidate.title,
    shortInfo: candidate.shortInfo,
    summary: candidate.summary,
    sourceExcerpt: candidate.sourceExcerpt,
    officialNotificationUrl: candidate.officialNotificationUrl,
    officialLink: candidate.officialLink,
  });
  const fpCheck = isFalsePositivePortalLink(
    candidate.title,
    candidate.officialNotificationUrl,
    candidate.shortInfo
  );
  const strictCls = classifySarkariNotice({
    title: candidate.title,
    shortInfo: candidate.shortInfo,
    summary: candidate.summary,
    sourceExcerpt: candidate.sourceExcerpt,
    org: candidate.org,
    defaultCategory: candidate.category,
    officialNotificationUrl: candidate.officialNotificationUrl,
  });
  const admitCategoryMismatch =
    (candidate.category === 'admit_cards' || candidate.stage === 'admit_card') &&
    !strictCls.isGenuineAdmitCard;
  const resultCategoryMismatch =
    (candidate.category === 'results' || candidate.stage === 'result') &&
    !strictCls.isGenuineResult;

  if (candidate.isProcurementOrVendor || procurementCheck.isProcurement || strictCls.isProcurementOrVendor) {
    failedChecks.push(
      procurementCheck.reason ||
        candidate.procurementReason ||
        'Procurement / tender / vendor notice permanently blocked from Smart Auto-Publish regardless of confidence'
    );
  } else if (fpCheck.reject) {
    failedChecks.push(fpCheck.reason || 'Generic or false-positive portal link');
  } else if (strictCls.isAmbiguous || candidate.isAmbiguous) {
    failedChecks.push(
      strictCls.ambiguityReason ||
        candidate.ambiguityReason ||
        'Ambiguous notification type/stage — routed to manual editorial review'
    );
  } else if (admitCategoryMismatch) {
    failedChecks.push(
      `Strict Admit Cards guard blocked non-admit-card notice ("${strictCls.canonicalType}" / "${strictCls.noticeCategoryLabel}")`
    );
  } else if (resultCategoryMismatch) {
    failedChecks.push(
      `Strict Results guard blocked non-result notice ("${strictCls.canonicalType}" / "${strictCls.noticeCategoryLabel}")`
    );
  } else if (candidate.category && candidate.noticeCategoryLabel) {
    passedChecks.push(
      `Confirmed strict category: ${strictCls.noticeCategoryLabel} (${strictCls.recommendedCategory}, stage=${strictCls.stage})`
    );
  } else {
    failedChecks.push('Unconfirmed notice category or generic link');
  }

  // 6. Clean duplicate & repeated-amendment verification
  if (evalRes.isRepeatedAmendment) {
    failedChecks.push(
      evalRes.reason || 'Repeated amendment with identical PDF/URL blocked from Smart Auto-Publish'
    );
  } else if (!evalRes.manualDedupReviewFlag && evalRes.decision !== 'duplicate_skip') {
    passedChecks.push('Passed multi-signal duplicate & amendment verification with zero conflicts');
  } else {
    failedChecks.push(
      evalRes.suspectedSimilarPostId
        ? `Manual similarity review required against "${evalRes.suspectedSimilarPostId}"`
        : 'Duplicate or repeated amendment check requires manual verification'
    );
  }

  // 7. Verified deadlines where applicable to active submission/correction stages
  const v8ManualOnly = [candidate.sourceId, candidate.sourceName, candidate.org, candidate.title, candidate.category, candidate.stage, candidate.canonicalType, candidate.noticeType, candidate.noticeCategoryLabel, candidate.officialNotificationUrl, candidate.officialLink].join(" ").replace(/[_-]/g," ");
  if (candidate.rrbRegionTag || /\b(?:rrb[a-z0-9]*|railway recruitment boards?|(?:join\s*)?indian\s*army|jobs?|recruitment|vacancies|vacancy|hiring|apprenticeships?|apprentices?|for the posts? of)\b/i.test(v8ManualOnly)) {
    failedChecks.push("Manual approval required for RRB, Indian Army and jobs");
  }
  const policy = timing({ ...candidate, canonicalType: strictCls.canonicalType, stage: strictCls.stage });
  failedChecks.push(...policy.issues);
  if (!policy.issues.length) passedChecks.push('Notice timing checked');
  if (!candidate.v8VerifiedDetail || candidate.ocrUsed || candidate.ocrError ||
      !['result','answer_key','exam_schedule','admit_card'].includes(strictCls.canonicalType) ||
      strictCls.stage !== candidate.stage || strictCls.recommendedCategory !== candidate.category ||
      strictCls.isAmendmentOrExtension || evalRes.decision !== 'publish_new') {
    failedChecks.push('Selective publishing requires a fresh verified document and a matching, new result, key, schedule or admit card');
  }

  // Independent of older helper versions. Do not allow protected feeds through regional mirrors.
  const origin = [candidate.sourceId,candidate.sourceName,candidate.org,candidate.officialLink,
    candidate.officialNotificationUrl,candidate.title,candidate.category,candidate.stage,strictCls.canonicalType]
    .join(' ').replace(/[_-]/g,' ');
  if (candidate.rrbRegionTag || /\b(?:rrb[a-z0-9]*|railway recruitment boards?|(?:join\s*)?indian\s*army|jobs?|recruitment|vacancies|vacancy|hiring|apprenticeships?|apprentices?)\b/i.test(origin)) {
    if (!failedChecks.some(x=>x.startsWith('Manual approval required')))
      failedChecks.push('Manual approval required for RRB, Indian Army and jobs');
  }
  // 8. Complete, original article
  if (articleWordCount >= 140 && candidate.shortInfo.length >= 90 && !candidate.isImageOnlyPdf) {
    passedChecks.push(`Complete structured article (${articleWordCount} words, readable source text)`);
  } else {
    failedChecks.push(
      candidate.isImageOnlyPdf
        ? 'Image-only PDF requires human verification before auto-publish'
        : `Article body too brief (${articleWordCount} words) for Smart Auto-Publish`
    );
  }

  // 9. Zero unresolved review conflicts
  if (combinedUncertainReasons.length === 0) {
    passedChecks.push('Zero unresolved review or uncertainty flags');
  } else {
    failedChecks.push(`Unresolved review flags: ${combinedUncertainReasons.slice(0, 2).join('; ')}`);
  }

  return {
    eligible: mode === 'smart_auto_publish' && failedChecks.length === 0,
    mode,
    failedChecks,
    passedChecks,
  };
}

export interface DraftAuditFinding {
  v9Hold?: string;
  postId: string;
  title: string;
  org: string;
  currentCategory: string;
  currentNoticeCategoryLabel?: string;
  suggestedCategory?: string;
  suggestedNoticeCategoryLabel?: OfficialNoticeCategoryLabel;
  categoryMismatch: boolean;
  postDate?: string;
  lastDate?: string;
  officialUrl: string;
  liveLinkStatus?: number | string;
  issues: string[];
  duplicateOfId?: string;
  duplicateReason?: string;
  isFalsePositive: boolean;
  isProcurementNotice?: boolean;
  procurementReason?: string;
  isPreCutoffOrUndated: boolean;
  recommendation:
    | 'ready_to_publish'
    | 'fix_metadata_then_publish'
    | 'merge_into_existing'
    | 'discard_false_positive'
    | 'discard_outdated_or_duplicate';
}

export interface DraftAuditReport {
  snapshot: string;
  auditedAt: string;
  totalDraftsAudited: number;
  summary: {
    readyToPublish: number;
    fixMetadataThenPublish: number;
    mergeIntoExisting: number;
    discardFalsePositive: number;
    discardOutdatedOrDuplicate: number;
    categoryMismatches: number;
    procurementNoticesCount: number;
    brokenOrInvalidLinks: number;
  };
  drafts: DraftAuditFinding[];
}

/**
 * Phase 10 — Non-Destructive Existing Draft Re-Audit Engine:
 * Inspects every draft in persistent storage (`publicationStatus === 'draft'`) against
 * publication date accuracy, cutoff (>= 11/12/2026), Phase 2 false-positive rules,
 * Phase 3 exact category mapping, Phase 4 link validity, and Phase 6 duplicate detection.
 * NEVER auto-deletes or auto-publishes any draft — strictly advisory for Admin approval.
 */
export async function auditExistingAutoSyncDrafts(options?: {
  liveCheckUrls?: boolean;
  liveIndex?: number;
  expectedSnapshot?: string;
  fetchImpl?: typeof fetch;
}): Promise<DraftAuditReport> {
  const settings = getAutoSyncSettings();
  const initialCutoffFloorMs = getInitialCutoffMs(settings);
  const customPosts = (getCustomSarkariPosts() as SarkariItem[]) || [];
  const snapshot = crypto.createHash('sha256').update(JSON.stringify(customPosts)).digest('hex');
  const drafts = customPosts.filter((p) => p && p.publicationStatus === 'draft');
  if (options?.liveIndex !== undefined && (options.expectedSnapshot !== snapshot ||
      !Number.isSafeInteger(options.liveIndex) || !drafts[options.liveIndex])) {
    throw new Error('DRAFT_AUDIT_CHANGED');
  }
  const publishedPosts: SarkariItem[] = [
    ...customPosts.filter((p) => p && p.publicationStatus !== 'draft'),
    ...SARKARI_DATA,
  ];

  const allSources = getAllVerifiedPortalSources();
  const allowedHosts = buildAllowedOfficialHostsSet(allSources);
  const findings: DraftAuditFinding[] = [];
  const seenDraftUrls = new Map<string, string>();
  const seenDraftPdfHashes = new Map<string, string>();

  for (const [index, draft] of drafts.entries()) {
    if (options?.liveIndex !== undefined && index > options.liveIndex) break;
    try {
    const issues: string[] = [];
    const officialUrl = draft.officialNotificationUrl || draft.notificationPdfUrl || draft.officialLink || '';
    const normUrl = normalizeOfficialUrl(officialUrl);
    const pdfHash = (draft as any).pdfSha256 as string | undefined;

    // For an individual check, index earlier identities without re-auditing their content.
    if (options?.liveIndex !== undefined && index < options.liveIndex) {
      if (normUrl && !seenDraftUrls.has(normUrl)) seenDraftUrls.set(normUrl, draft.id);
      if (pdfHash && !seenDraftPdfHashes.has(pdfHash)) seenDraftPdfHashes.set(pdfHash, draft.id);
      continue;
    }

    // 1. Procurement / tender / false positive / corrupted HTML check (READ-ONLY advisory warning badge)
    const procurementCheck = detectProcurementOrVendorNotice({
      title: draft.title,
      shortInfo: draft.shortInfo,
      summary: draft.summary,
      sourceExcerpt: draft.sourceExcerpt,
      officialNotificationUrl: officialUrl,
      officialLink: draft.officialLink,
    });
    const fpCheck = isFalsePositivePortalLink(draft.title || '', officialUrl, draft.shortInfo);
    const hasCorruptedHtmlTitle =
      /[a-z0-9_-]{1,20}\s*=\s*["']|["']\s*>|color\s*:\s*#[0-9a-f]{3,6}|📊/i.test(draft.title || '');
    if (procurementCheck.isProcurement) {
      issues.push(
        `Procurement / Tender Warning (Manual Dismissal Recommended): ${procurementCheck.reason}`
      );
    } else if (fpCheck.reject) {
      issues.push(`False positive: ${fpCheck.reason}`);
    }
    if (hasCorruptedHtmlTitle) {
      issues.push('Title contains corrupted HTML attributes or emoji symbols');
    }

    // 2. Publication date & cutoff check
    const parsedDate = parseIndianDateString(draft.postDate || (draft as any).officialPublicationDate);
    const dateMs = ddMmYyyyToIstMidnightMs(parsedDate);
    let isPreCutoffOrUndated = false;
    if (!parsedDate || dateMs === undefined) {
      isPreCutoffOrUndated = true;
      issues.push('Missing or unparseable verified publication date');
    } else if (dateMs < initialCutoffFloorMs) {
      isPreCutoffOrUndated = true;
      issues.push(`Publication date (${parsedDate}) is before active cutoff (11/12/2026)`);
    }
    if ((draft as any).isImageOnlyPdf) {
      issues.push(
        (draft as any).ocrUsed
          ? 'Scanned PDF processed via OCR — verify printed date & deadlines manually'
          : 'Source PDF is image-only/scanned — run Preview Metadata Repair (OCR) or verify printed details manually'
      );
    }

    // 3. Shared strict classification re-audit (Admit Cards, Results, Exam Schedule, City Slips, Correction Windows)
    issues.push(...noticeReviewWarnings(draft.title || '', draft.sourceExcerpt || ''));
    const auditRes = auditAndNormalizePostCategory(draft);
    const classified = {
      stage: auditRes.classification.stage,
      noticeType: auditRes.classification.noticeType,
      category: auditRes.classification.recommendedCategory,
      noticeCategoryLabel: auditRes.classification.noticeCategoryLabel,
      isAmbiguous: auditRes.classification.isAmbiguous,
      ambiguityReason: auditRes.classification.ambiguityReason,
    };
    const categoryMismatch = !procurementCheck.isProcurement && !fpCheck.reject && (
      auditRes.needsCorrection ||
      classified.category !== draft.category ||
      ((draft as any).noticeCategoryLabel &&
        (draft as any).noticeCategoryLabel !== classified.noticeCategoryLabel));
    if (categoryMismatch) {
      issues.push(
        auditRes.correctionReasons.length > 0
          ? auditRes.correctionReasons.join(' ')
          : `Category mismatch: currently "${draft.category}"${
              (draft as any).noticeCategoryLabel ? ` (${(draft as any).noticeCategoryLabel})` : ''
            }, should be "${classified.category}" (${classified.noticeCategoryLabel})`
      );
    }
    if (classified.isAmbiguous) {
      issues.push(
        `Ambiguous notice requiring manual review: ${classified.ambiguityReason || 'Verify stage/category before publishing'}`
      );
    }

    // 4. Stage-aware deadline check (required only for active application/recruitment/admission/correction stages)
    const policy = timing({ ...draft, stage: classified.stage, canonicalType: auditRes.classification.canonicalType,
      verifiedDates: (draft as any).verifiedDates });
    issues.push(...policy.issues);

    // 5. Duplicate check against published articles & earlier drafts
    let duplicateOfId: string | undefined;
    let duplicateReason: string | undefined;
    if (pdfHash && seenDraftPdfHashes.has(pdfHash)) {
      duplicateOfId = seenDraftPdfHashes.get(pdfHash);
      duplicateReason = `Identical PDF SHA-256 hash as draft "${duplicateOfId}"`;
      issues.push(duplicateReason);
    } else if (normUrl && seenDraftUrls.has(normUrl)) {
      duplicateOfId = seenDraftUrls.get(normUrl);
      duplicateReason = `Duplicate official URL as draft "${duplicateOfId}"`;
      issues.push(duplicateReason);
    } else {
      for (const pub of publishedPosts) {
        if (!pub?.id || pub.id === draft.id) continue;
        const pubUrls = [pub.officialNotificationUrl, pub.notificationPdfUrl, pub.officialLink]
          .filter(Boolean)
          .map((u) => normalizeOfficialUrl(u));
        const pubPdfHash = (pub as any).pdfSha256;
        if (pdfHash && pubPdfHash && pdfHash === pubPdfHash) {
          duplicateOfId = pub.id;
          duplicateReason = `Identical PDF SHA-256 hash as published post "${pub.id}"`;
          issues.push(duplicateReason);
          break;
        }
        if (normUrl && pubUrls.includes(normUrl)) {
          duplicateOfId = pub.id;
          duplicateReason = `Exact official URL already published on "${pub.id}"`;
          issues.push(duplicateReason);
          break;
        }
        const sim = computeTitleSimilarity(draft.title || '', pub.title || '');
        if (sim >= 0.92) {
          duplicateOfId = pub.id;
          duplicateReason = `Near-identical title (${Math.round(sim * 100)}%) matches published post "${pub.id}"`;
          issues.push(duplicateReason);
          break;
        }
      }
    }
    if (normUrl && !seenDraftUrls.has(normUrl)) seenDraftUrls.set(normUrl, draft.id);
    if (pdfHash && !seenDraftPdfHashes.has(pdfHash)) seenDraftPdfHashes.set(pdfHash, draft.id);

    // 6. Official link validation (syntax + allowlist + optional live HTTP check)
    let liveLinkStatus: number | string | undefined;
    let linkBroken = false;
    if (!officialUrl || !/^https?:\/\//i.test(officialUrl)) {
      linkBroken = true;
      liveLinkStatus = 'missing';
      issues.push('Missing or malformed official notification URL');
    } else {
      try {
        const u = new URL(officialUrl);
        const isNarrow = isVerifiedNarrowExternalDestination(u).allowed;
        const hostOk =
          allowedHosts.has(u.hostname.toLowerCase()) ||
          allowedHosts.has(u.hostname.toLowerCase().replace(/^www\./, '')) ||
          /\.(gov|nic|edu|ac|res|bank)\.in$/i.test(u.hostname) ||
          isNarrow;
        if (!hostOk) {
          linkBroken = true;
          liveLinkStatus = 'outside_allowlist';
          issues.push(`Official URL host (${u.hostname}) is outside verified official allowlist`);
        } else if (options?.liveCheckUrls && (options.liveIndex === undefined || options.liveIndex === index)) {
          const expectPdf = /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/attachment\//i.test(officialUrl);
          const res = await safeFetchOfficialResource({
            url: officialUrl,
            allowedHosts,
            maxBytes: expectPdf ? pdfPreviewBytes() : MAX_HTML_BYTES,
            expectBinary: expectPdf,
            maxAttempts: 2,
            timeoutMs: 11000,
            fetchImpl: options.fetchImpl,
          });
          if (res.ok && res.buffer && res.buffer.length > getAutoSyncMaxPdfBytes()) {
            issues.push('Oversized PDF reachable. Only a limited preview is available. Verify all pages.');
          }
          liveLinkStatus = res.status || (res.ok ? 200 : res.errorCategory || 'error');
          if (!res.ok || res.restricted) {
            liveLinkStatus = res.restricted ? 'restricted' : res.errorCategory || res.status || 'unverified';
            linkBroken = res.errorCategory !== 'pdf_size_limit';
            issues.push(`Official link check failed (${res.errorCategory || 'error'}): ${res.error || `HTTP ${res.status || 'error'}`}`);
          }
        }
      } catch {
        linkBroken = true;
        liveLinkStatus = 'invalid_url';
        issues.push('Invalid official URL syntax');
      }
    }

    // 7. Thin content check
    if (!linkBroken && liveLinkStatus === undefined) issues.push('Live official URL verification required');
    const bodyWordCount = `${draft.shortInfo || ''} ${draft.summary || ''}`
      .split(/\s+/)
      .filter(Boolean).length;
    if (bodyWordCount < 25) {
      issues.push(`Thin summary (${bodyWordCount} words) — needs verified official details before publishing`);
    }

    const hold = (draft as any).v9Hold;
    if (hold) issues.push('In recovery '+hold+'. Restore before reviewing for publication.');
    // Compute clear non-destructive recommendation
    let recommendation: DraftAuditFinding['recommendation'] = 'ready_to_publish';
    if (fpCheck.reject || procurementCheck.isProcurement) {
      recommendation = 'discard_false_positive';
    } else if (classified.noticeCategoryLabel === 'Existing Article Update' && duplicateOfId) {
      recommendation = 'merge_into_existing';
    } else if (isPreCutoffOrUndated || duplicateOfId) {
      recommendation = 'discard_outdated_or_duplicate';
    } else if (issues.length > 0 || linkBroken) {
      recommendation = 'fix_metadata_then_publish';
    }

    findings.push({
      v9Hold: hold,
      postId: draft.id,
      title: draft.title || draft.id,
      org: draft.org || draft.institution || 'Official Portal',
      currentCategory: draft.category || 'jobs',
      currentNoticeCategoryLabel: (draft as any).noticeCategoryLabel,
      suggestedCategory: classified.category,
      suggestedNoticeCategoryLabel: classified.noticeCategoryLabel,
      categoryMismatch: Boolean(categoryMismatch),
      postDate: draft.postDate,
      lastDate: draft.lastDate,
      officialUrl,
      liveLinkStatus,
      issues,
      duplicateOfId,
      duplicateReason,
      isFalsePositive: fpCheck.reject || procurementCheck.isProcurement,
      isProcurementNotice: procurementCheck.isProcurement,
      procurementReason: procurementCheck.reason,
      isPreCutoffOrUndated,
      recommendation,
    });
    } catch (error) {
      if (options?.liveIndex !== undefined && index < options.liveIndex) continue;
      console.error('[DraftAudit] review failed', index, error instanceof Error ? error.name : 'unknown');
      findings.push({
        postId: String(draft.id || ''), title: String(draft.title || 'Draft requires review'),
        org: String(draft.org || ''), currentCategory: String(draft.category || ''),
        categoryMismatch:false, officialUrl:'', liveLinkStatus:'audit_error',
        issues:['Draft could not be evaluated. Check the saved metadata manually.'],
        isFalsePositive:false, isPreCutoffOrUndated:false, recommendation:'fix_metadata_then_publish',
      });
    }
  }

  return {
    snapshot,
    auditedAt: new Date().toISOString(),
    totalDraftsAudited: findings.length,
    summary: {
      readyToPublish: findings.filter((f) => f.recommendation === 'ready_to_publish').length,
      fixMetadataThenPublish: findings.filter((f) => f.recommendation === 'fix_metadata_then_publish').length,
      mergeIntoExisting: findings.filter((f) => f.recommendation === 'merge_into_existing').length,
      discardFalsePositive: findings.filter((f) => f.recommendation === 'discard_false_positive').length,
      discardOutdatedOrDuplicate: findings.filter((f) => f.recommendation === 'discard_outdated_or_duplicate').length,
      categoryMismatches: findings.filter((f) => f.categoryMismatch).length,
      procurementNoticesCount: findings.filter((f) => f.isProcurementNotice).length,
      brokenOrInvalidLinks: findings.filter(
        (f) => f.liveLinkStatus === 'missing' || f.liveLinkStatus === 'outside_allowlist' || f.liveLinkStatus === 'invalid_url' || (typeof f.liveLinkStatus === 'number' && f.liveLinkStatus >= 400)
      ).length,
    },
    drafts: findings,
  };
}

/**
 * Builds an in-place update payload for Rule 4 (corrigendum / deadline extension),
 * strictly preserving the existing post's slug, URL, canonical SEO fields, and original postDate.
 */
function buildExistingPostUpdatePatch(params: {
  existing: SarkariItem;
  candidate: ExtractedNoticeCandidate;
  now: Date;
}): { merged: SarkariItem; changes: string[] } {
  const { existing, candidate, now } = params;
  const todayIst = getTodayIstDdMmYyyy(now);
  const changes: string[] = [];

  const merged: SarkariItem = {
    ...existing,
    id: existing.id, // Preserve URL & slug 100%
    slug: existing.slug || existing.id,
    seoTitle: existing.seoTitle,
    seoDescription: existing.seoDescription,
    postDate: existing.postDate,
    updatedAt: todayIst,
    isNew: true,
  };

  if (candidate.lastDate && candidate.lastDate !== existing.lastDate) {
    changes.push(`Last Date updated: ${existing.lastDate || 'N/A'} → ${candidate.lastDate}`);
    merged.lastDate = candidate.lastDate;
    merged.applyEnd = candidate.lastDate;
  }
  if (candidate.eventDate && candidate.eventDate !== existing.eventDate) {
    changes.push(`Exam/Event Date updated: ${existing.eventDate || 'N/A'} → ${candidate.eventDate}`);
    merged.eventDate = candidate.eventDate;
  }
  if (candidate.feeDeadline && candidate.feeDeadline !== existing.feeDeadline) {
    changes.push(`Fee Deadline updated: ${existing.feeDeadline || 'N/A'} → ${candidate.feeDeadline}`);
    merged.feeDeadline = candidate.feeDeadline;
  }
  if (candidate.correctionWindow && candidate.correctionWindow !== existing.correctionWindow) {
    changes.push(`Correction Window updated: ${candidate.correctionWindow}`);
    merged.correctionWindow = candidate.correctionWindow;
  }

  const prevAmendmentUrls = existing.verification?.amendmentUrls || [];
  const nextAmendmentUrls = prevAmendmentUrls.includes(candidate.officialNotificationUrl)
    ? prevAmendmentUrls
    : [...prevAmendmentUrls, candidate.officialNotificationUrl];

  const existingPrimaryHash = (existing as any)?.pdfSha256 || (existing as any)?.autoSyncMeta?.pdfSha256;
  const prevAmendmentPdfHashes = existing.verification?.amendmentPdfHashes || [];
  const amendHashSet = new Set(prevAmendmentPdfHashes.filter(Boolean));
  if (candidate.pdfSha256) amendHashSet.add(candidate.pdfSha256);
  if (existingPrimaryHash && candidate.pdfSha256 && existingPrimaryHash !== candidate.pdfSha256) {
    // Preserve the original article's primary PDF hash in history when the same URL swaps to a new binary
    amendHashSet.add(existingPrimaryHash);
  }
  const nextAmendmentPdfHashes = Array.from(amendHashSet);

  const pdfAlreadyRecordedOnPost = Boolean(
    candidate.pdfSha256 &&
      (existingPrimaryHash === candidate.pdfSha256 || prevAmendmentPdfHashes.includes(candidate.pdfSha256))
  );
  const urlAlreadyRecordedOnPost = prevAmendmentUrls
    .map((u) => normalizeOfficialUrl(u))
    .includes(normalizeOfficialUrl(candidate.officialNotificationUrl));

  const prevCorrectionHistory = existing.verification?.correctionHistory || [];
  const historyNote = `${todayIst}: ${candidate.title}${changes.length ? ` (${changes.join('; ')})` : ''} [${candidate.officialNotificationUrl}]${candidate.pdfSha256 ? ` [sha256:${candidate.pdfSha256.slice(0, 12)}]` : ''}`;

  const isNewPdfRevisionAtSameUrl = Boolean(
    candidate.pdfSha256 && existingPrimaryHash && existingPrimaryHash !== candidate.pdfSha256 && !pdfAlreadyRecordedOnPost
  );

  if (!pdfAlreadyRecordedOnPost && (!urlAlreadyRecordedOnPost || isNewPdfRevisionAtSameUrl)) {
    if (!prevCorrectionHistory.some((h) => h.includes(candidate.officialNotificationUrl) && (!candidate.pdfSha256 || h.includes(candidate.pdfSha256.slice(0, 12))))) {
      changes.push(
        isNewPdfRevisionAtSameUrl
          ? `Detected genuine official PDF revision (${existingPrimaryHash.slice(0, 10)}… → ${candidate.pdfSha256!.slice(0, 10)}…): ${candidate.title}`
          : `Added official amendment/extension notice: ${candidate.title}`
      );
    }
  }

  merged.verification = {
    ...(existing.verification || {}),
    lastVerified: todayIst,
    verifiedClosingDate: merged.lastDate || existing.verification?.verifiedClosingDate,
    amendmentUrls: nextAmendmentUrls,
    amendmentPdfHashes: nextAmendmentPdfHashes,
    correctionHistory: changes.length > 0 ? [...prevCorrectionHistory, historyNote].slice(-12) : prevCorrectionHistory,
  };
  if (isNewPdfRevisionAtSameUrl && candidate.pdfSha256) {
    (merged as any).pdfSha256 = candidate.pdfSha256;
  }

  return { merged, changes };
}

export interface RunDailyAutoSyncOptions {
  trigger: AutoSyncTriggerType;
  dryRun?: boolean;
  sourceIds?: string[]; // Optional filter to retry specific failed sources
  slotKey?: string;
  now?: Date;
  // Optional test-only injection for deterministic dry-run / duplicate-prevention verification
  injectedCandidates?: ExtractedNoticeCandidate[];
  fetchImpl?: typeof fetch;
}

/**
 * Executes the complete Automated Daily Content Update scan across all verified portals.
 */
export async function runDailyContentAutoSync(
  options: RunDailyAutoSyncOptions
): Promise<AutoSyncRunRecord> {
  // Serialize overlapping scans cleanly so concurrent triggers never race
  if (activeRunPromise) {
    return activeRunPromise;
  }

  const runPromise = executeDailyContentAutoSyncInternal(options);
  activeRunPromise = runPromise;
  try {
    return await runPromise;
  } finally {
    activeRunPromise = null;
  }
}

interface SinglePortalScanOutcome {
  outcome: 'extracted' | 'central_fallback' | 'reachable_no_notices' | 'login_only' | 'restricted' | 'failing';
  updatedHealth: AutoSyncSourceHealth;
  httpStatus?: number;
  errorMessage?: string;
  failedLog?: AutoSyncFailedSourceLog;
  restrictedLog?: AutoSyncFailedSourceLog;
  reachableEmptyLog?: AutoSyncFailedSourceLog;
  centralFallbackLog?: AutoSyncFailedSourceLog;
  loginOnlyLog?: AutoSyncFailedSourceLog;
  brokenLinks: AutoSyncBrokenLinkLog[];
  candidates: ExtractedNoticeCandidate[];
  rawDiscoveredCount: number;
  /** Canonical URLs discovered on this portal so run-level counters deduplicate shared central fallback mirrors cleanly */
  discoveredNoticeUrls: string[];
}

function getNormalizedHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return '';
  }
}

async function scanSinglePortal(params:Parameters<typeof scanPortalInner>[0]):Promise<SinglePortalScanOutcome>{
  const {src,prevHealth:prev,now,runId}=params;
  const ctx=context(src.id);
  const army=src.id==='indian-army';
  const until=(prev as any)?.v7?.openUntil;
  if(army && prev && Date.parse(until)>+now && !params.dryRun){
    return {outcome:'failing',updatedHealth:Object.assign({...prev,lastRunId:runId},{v7:{skipped:true,openUntil:until,trace:[]}}),
      failedLog:{sourceId:src.id,sourceName:src.name,url:src.url,attempts:0,statusCode:prev.lastHttpStatus,
        error:prev.lastError||'Circuit open',errorCategory:prev.lastErrorCategory},
      brokenLinks:[],candidates:[],rawDiscoveredCount:0,discoveredNoticeUrls:[]};
  }
  return scans.run(ctx,async()=>{
    const result=await scanPortalInner(params);
    const health=result.updatedHealth;
    const open=army && !params.dryRun && health.lastStatus==='failing' &&
      health.consecutiveFailures>=setting('CSC_ARMY_FAILURES',2,1,10);
    const {jar,start,...metrics}=ctx;
    Object.assign(health,{v7:{...metrics,openUntil:params.dryRun?until:open?
      new Date(+now+setting('CSC_ARMY_COOLDOWN_MIN',60,0,1440)*60000).toISOString():undefined}});
    return result;
  });
}

async function scanPortalInner(params: {
  src: OfficialPortalSource;
  dryRun: boolean;
  now: Date;
  settings: AutoSyncSettings;
  prevHealth?: AutoSyncSourceHealth;
  allowedHosts: Set<string>;
  runtimeCfg: { timeoutMs: number; concurrency: number; maxRetries: number };
  fetchImpl: typeof fetch;
  sharedCtx?: RunScanSharedContext;
  runId?: string;
}): Promise<SinglePortalScanOutcome> {
  const { src, dryRun, now, settings, allowedHosts, runtimeCfg, fetchImpl, sharedCtx, runId } = params;
  const portalStartedAtMs = Date.now();
  const prevHealthBase: AutoSyncSourceHealth = params.prevHealth || {
    sourceId: src.id,
    name: src.name,
    url: src.publicPortalUrl || src.url,
    group: src.group,
    category: src.defaultCategory,
    portalRole: src.portalRole || 'notice_feed',
    lastStatus: 'pending',
    consecutiveFailures: 0,
  };

  // Phase 5: Cleanly handle verified candidate login / application shells (cnr.nic.in, onlinerr.ignou.ac.in)
  // Never misreport login-only portals as failed/empty feeds or inflate direct extraction counts!
  if (src.portalRole === 'login_only') {
    const probeRes = await safeFetchOfficialResource({
      url: src.url,
      allowedHosts,
      maxBytes: 200_000,
      expectBinary: false,
      maxAttempts: 1,
      timeoutMs: Math.min(runtimeCfg.timeoutMs, 10000),
      fetchImpl,
    });
    const elapsedMs = Date.now() - portalStartedAtMs;
    const detailNote = probeRes.ok
      ? `Verified candidate login/application portal (HTTP ${probeRes.status || 200}) — intentionally excluded from public notice feed extraction`
      : `Verified candidate login/application portal (${probeRes.error || 'login shell'}) — intentionally excluded from public notice feed extraction`;
    const loginOnlyLog: AutoSyncFailedSourceLog = {
      sourceId: src.id,
      sourceName: src.name,
      url: src.publicPortalUrl || src.url,
      attempts: probeRes.attempts || 1,
      statusCode: probeRes.status || 200,
      error: detailNote,
      errorCategory: 'parse_empty',
    };
    const updatedHealth: AutoSyncSourceHealth = {
      ...prevHealthBase,
      name: src.name,
      url: src.publicPortalUrl || src.url,
      portalRole: 'login_only',
      lastRunId: runId || prevHealthBase.lastRunId,
      lastCheckedAt: now.toISOString(),
      lastReachableAt: probeRes.ok ? now.toISOString() : prevHealthBase.lastReachableAt,
      lastStatus: 'login_only',
      lastHttpStatus: probeRes.status || 200,
      lastDurationMs: elapsedMs,
      successfulEndpointUrl: undefined,
      successfulHttpStatus: undefined,
      lastFailedEndpointUrl: undefined,
      lastFailedHttpStatus: undefined,
      lastErrorCategory: undefined,
      lastDiagnosticDetail: detailNote,
      lastError: undefined,
      lastDirectError: undefined,
      usedCentralFallback: false,
      extractionMethodUsed: src.extractionMethodLabel || 'Candidate Login / Application Portal (Login-Only)',
      consecutiveFailures: 0,
      rawLinksDiscoveredLastRun: 0,
      uniqueDirectLinksLastRun: 0,
      itemsFoundLastRun: 0,
    };
    return {
      outcome: 'login_only',
      updatedHealth,
      httpStatus: probeRes.status || 200,
      loginOnlyLog,
      brokenLinks: [],
      candidates: [],
      rawDiscoveredCount: 0,
      discoveredNoticeUrls: [],
    };
  }

  const sourceHealthMap: Record<string, AutoSyncSourceHealth> = params.prevHealth
    ? { [src.id]: params.prevHealth }
    : {};
  const { windowStartMs: portalWindowStartMs } = computePortalWindowStartMs(
    src.id,
    settings,
    sourceHealthMap
  );
  // Strict hard cutoff floor: NEVER allow any pre-11-Dec-2026 notice to leak through
  const hardFloorMs = Math.max(getInitialCutoffMs(settings), portalWindowStartMs);

  const primaryUrls = [src.url, ...(src.additionalUrls || [])];
  const postEndpoints = src.postEndpoints || [];
  const fallbackUrls = src.id==='indian-army' && process.env.CSC_ARMY_FALLBACK==='0'?[]:src.fallbackUrls || [];
  const primaryNormHost = getNormalizedHostname(src.publicPortalUrl || src.url);

  let anyHttp200 = false;
  let lastHttpStatus: number | undefined;
  let successfulEndpointUrl: string | undefined;
  let successfulHttpStatus: number | undefined;
  let lastFailedEndpointUrl: string | undefined;
  let lastFailedHttpStatus: number | undefined;
  let usedIpv4Fallback = false;
  let usedVerifiedCaChain = false;
  let usedCentralFallback = false;
  let extractionMethodUsed = src.extractionMethodLabel || src.parserType;
  let sawJsShell = false;
  let lastFail: AutoSyncFailedSourceLog | null = null;
  let directFailureLog: AutoSyncFailedSourceLog | null = null;
  const rawDiscovered: RawDiscoveredNotice[] = [];
  const seenNoticeUrls = new Set<string>();
  const discoveredNoticeIframes = new Set<string>();
  const brokenLinks: AutoSyncBrokenLinkLog[] = [];
  const extractedCandidates: ExtractedNoticeCandidate[] = [];

  const centralFilterRegex = src.centralFallbackFilterPattern
    ? new RegExp(src.centralFallbackFilterPattern, 'i')
    : null;

  const collectFromResponse = (
    bodyText: string,
    contentType: string,
    finalUrl: string,
    parserOverride?: PortalParserType,
    isCentralFallback = false,
    responseHttpStatus = 200
  ) => {
    const isJson =
      contentType.includes('application/json') ||
      bodyText.trimStart().startsWith('{') ||
      bodyText.trimStart().startsWith('[');
    const activeParser = parserOverride || src.parserType;

    let found: RawDiscoveredNotice[] = [];
    if (activeParser === 'ssc_api' && isJson) {
      found = extractNoticesFromSscApiJson(bodyText, src);
      if (found.length > 0) {
        extractionMethodUsed = isCentralFallback
          ? 'SSC Central JSON API (Permitted Fallback)'
          : 'SSC Central JSON API';
      }
    } else if (activeParser === 'wp_json_or_html') {
      if (isJson) {
        found = extractNoticesFromWpJson(bodyText, finalUrl, src);
      }
      if (found.length === 0) {
        found = extractLinksFromPortalHtml(bodyText, finalUrl, src);
      }
      if (found.length === 0) {
        found = extractNoticesFromHtmlTable(bodyText, finalUrl, src);
      }
      if (found.length > 0) {
        extractionMethodUsed = isJson
          ? isCentralFallback
            ? 'WP REST API (Permitted Fallback)'
            : 'Official WP REST JSON API'
          : isCentralFallback
          ? 'Official Portal RSS/HTML (Permitted Fallback)'
          : src.extractionMethodLabel || 'WP RSS/HTML Adapter';
      }
    } else if (activeParser === 'nta_s3waas') {
      found = extractNoticesFromS3WaaSHtml(bodyText, finalUrl, src);
      if (found.length === 0) {
        found = extractNoticesFromHtmlTable(bodyText, finalUrl, src);
      }
      if (found.length > 0) {
        extractionMethodUsed = isCentralFallback
          ? 'NTA Central Board (Permitted Fallback)'
          : 'NTA Official S3WaaS Public Notices Adapter';
      }
    } else if (activeParser === 'nsp_scholarships') {
      found = extractNoticesFromNspHtml(bodyText, finalUrl, src);
      if (found.length > 0) {
        extractionMethodUsed = 'NSP Dedicated Announcements & Schemes Adapter';
      }
    } else if (activeParser === 'naps_api') {
      found = extractNoticesFromNapsApiJson(bodyText, finalUrl, src);
      if (found.length > 0) {
        extractionMethodUsed = isJson
          ? 'NAPS Official Public Opportunities API'
          : isCentralFallback
          ? 'MSDE Official Portal (Permitted Fallback)'
          : src.extractionMethodLabel || 'NAPS Portal Adapter';
      }
    } else if (activeParser === 'cusrinagar_partial') {
      found = extractNoticesFromHtmlTable(bodyText, finalUrl, src);
      if (found.length > 0) {
        extractionMethodUsed = 'Official AJAX Partial Table (POST)';
      }
    } else if (activeParser === 'coeju_onclick') {
      const onclickFound = extractNoticesFromCoejuOnClick(bodyText, finalUrl, src);
      const tableFound = extractNoticesFromHtmlTable(bodyText, finalUrl, src);
      const linkFound = extractLinksFromPortalHtml(bodyText, finalUrl, src);
      found = [...onclickFound, ...tableFound, ...linkFound];
      if (onclickFound.length > 0) {
        extractionMethodUsed = 'COEJU onclick/HTML Adapter';
      } else if (found.length > 0) {
        extractionMethodUsed = 'HTML Table/Link Adapter';
      }
    } else if (activeParser === 'html_table') {
      const tableFound = extractNoticesFromHtmlTable(bodyText, finalUrl, src);
      found =
        tableFound.length >= 4
          ? tableFound
          : [...tableFound, ...extractLinksFromPortalHtml(bodyText, finalUrl, src)];
      if (found.length > 0) {
        extractionMethodUsed = isCentralFallback
          ? 'Official Central Portal (Permitted Fallback)'
          : src.extractionMethodLabel || 'HTML Table Adapter';
      }
    } else {
      found = extractLinksFromPortalHtml(bodyText, finalUrl, src);
      if (found.length === 0) {
        found = extractNoticesFromHtmlTable(bodyText, finalUrl, src);
      }
      if (found.length > 0) {
        extractionMethodUsed = isCentralFallback
          ? 'Official Central Portal (Permitted Fallback)'
          : src.extractionMethodLabel || 'HTML/RSS/Sitemap Adapter';
      }
    }

    if(src.group==='rrb_regional' && !isCentralFallback && !isJson){
      const parsed=regional(bodyText,finalUrl,src);
      if(parsed.length)extractionMethodUsed='RRB regional DOM';
      found=[...parsed,...found];
    }
    if (found.length === 0 && !isJson) {
      if (detectJsRenderedShell(bodyText)) {
        sawJsShell = true;
      }
      if (!isCentralFallback) {
        for (const iframeUrl of extractSameOriginNoticeIframeUrls(bodyText, finalUrl)) {
          discoveredNoticeIframes.add(iframeUrl);
        }
      }
    }

    let addedCount = 0;
    let addedFromFallback = 0;
    for (const item of found) {
      if (isCentralFallback) {
        if (centralFilterRegex && !centralFilterRegex.test(`${item.title} ${item.snippet || ''} ${item.noticeUrl}`)) {
          continue;
        }
        item.discoveredViaCentralFallback = true;
      }
      if (!seenNoticeUrls.has(item.noticeUrl)) {
        seenNoticeUrls.add(item.noticeUrl);
        rawDiscovered.push(item);
        if(src.id.startsWith('rrb-'))scans.getStore()?.links.push({
          url:publicUrl(item.noticeUrl),title:item.title.slice(0,300),central:isCentralFallback||src.id==='rrb-apply'});
        addedCount++;
        if (isCentralFallback) addedFromFallback++;
      }
    }
    if (addedCount > 0) {
      if (!isCentralFallback) {
        // Record the actual successful DIRECT endpoint & its HTTP 200 status (never overwritten by secondary 404s!)
        if (!successfulEndpointUrl || usedCentralFallback) {
          successfulEndpointUrl = finalUrl;
          successfulHttpStatus = responseHttpStatus || 200;
        }
      } else if (!successfulEndpointUrl) {
        successfulEndpointUrl = finalUrl;
        successfulHttpStatus = responseHttpStatus || 200;
      }
    }
    if (isCentralFallback && addedFromFallback > 0) {
      usedCentralFallback = true;
    }
  };

  // 1. Permitted official public AJAX partial POST endpoints (e.g., CUSrinagar NotificationListPartial & ResultNotificationList)
  for (const ep of postEndpoints) {
    const res = await safeFetchOfficialResource({
      url: ep.url,
      method: 'POST',
      body: ep.body,
      extraHeaders: {
        'Content-Type': ep.contentType || 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
      },
      allowedHosts,
      maxBytes: MAX_HTML_BYTES,
      expectBinary: false,
      maxAttempts: runtimeCfg.maxRetries,
      timeoutMs: runtimeCfg.timeoutMs,
      fetchImpl,
    });

    if (res.usedIpv4Fallback) usedIpv4Fallback = true;
    if (res.usedVerifiedCaChain) usedVerifiedCaChain = true;
    if (res.status) lastHttpStatus = res.status;

    if (!res.ok) {
      lastFailedEndpointUrl = ep.url;
      lastFailedHttpStatus = res.status;
      lastFail = {
        sourceId: src.id,
        sourceName: src.name,
        url: ep.url,
        attempts: res.attempts,
        statusCode: res.status,
        error: res.error || 'Unknown network failure',
        errorCategory: res.errorCategory || 'network',
        underlyingCause: res.underlyingCause,
        usedIpv4Fallback: res.usedIpv4Fallback,
        usedVerifiedCaChain: res.usedVerifiedCaChain,
        robotsBlocked: res.robotsBlocked,
        restricted: res.restricted,
      };
      if (!directFailureLog) directFailureLog = lastFail;
      continue;
    }

    anyHttp200 = true;
    collectFromResponse(res.text || '', res.contentType || '', res.finalUrl, 'cusrinagar_partial', false, res.status || 200);
  }

  // 2. Fetch primary URL + any configured additional notice/result subpages
  //    (Skip redundant empty wrapper HTML when dedicated POST partials already yielded notices,
  //     and short-circuit extra subpaths on the exact same hostname if a transport-level
  //     failure — DNS/TLS/timeout/socket — already proved that host unreachable right now.)
  const deadExactHosts = new Set<string>();
  const getExactHost = (u: string): string => {
    try {
      return new URL(u).hostname.toLowerCase();
    } catch {
      return '';
    }
  };
  const isTransportFailure = (cat?: AutoSyncErrorCategory): boolean =>
    cat === 'dns' || cat === 'tls' || cat === 'timeout' || cat === 'network';

  const hasCentralFallbackBackup = Boolean(src.rrbRegionTag || (src.fallbackUrls && src.fallbackUrls.length > 0));
  const primaryTimeoutMs = hasCentralFallbackBackup
    ? Math.min(runtimeCfg.timeoutMs, 12_000)
    : runtimeCfg.timeoutMs;
  const primaryMaxAttempts = hasCentralFallbackBackup
    ? Math.min(runtimeCfg.maxRetries, 2)
    : runtimeCfg.maxRetries;

  const shouldFetchPrimaryUrls = postEndpoints.length === 0 || rawDiscovered.length === 0;
  if (shouldFetchPrimaryUrls) {
    for (const tryUrl of primaryUrls) {
      const exactHost = getExactHost(tryUrl);
      if (exactHost && deadExactHosts.has(exactHost)) {
        continue;
      }

      const res = await safeFetchOfficialResource({
        url: tryUrl,
        allowedHosts,
        maxBytes: MAX_HTML_BYTES,
        expectBinary: false,
        maxAttempts: src.id==='indian-army'?Math.max(primaryMaxAttempts,2):primaryMaxAttempts,
        timeoutMs: primaryTimeoutMs,
        fetchImpl,
      });

      if (res.usedIpv4Fallback) usedIpv4Fallback = true;
      if (res.usedVerifiedCaChain) usedVerifiedCaChain = true;
      if (res.status) lastHttpStatus = res.status;

      if (!res.ok) {
        if (exactHost && isTransportFailure(res.errorCategory)) {
          deadExactHosts.add(exactHost);
        }
        lastFailedEndpointUrl = tryUrl;
        lastFailedHttpStatus = res.status;
        lastFail = {
          sourceId: src.id,
          sourceName: src.name,
          url: tryUrl,
          attempts: res.attempts,
          statusCode: res.status,
          error: res.error || 'Unknown network failure',
          errorCategory: res.errorCategory || 'network',
          underlyingCause: res.underlyingCause,
          usedIpv4Fallback: res.usedIpv4Fallback,
          usedVerifiedCaChain: res.usedVerifiedCaChain,
          robotsBlocked: res.robotsBlocked,
          restricted: res.restricted,
        };
        if (!directFailureLog) directFailureLog = lastFail;
        continue;
      }

      anyHttp200 = true;
      collectFromResponse(res.text || '', res.contentType || '', res.finalUrl, undefined, false, res.status || 200);
    }
  }

  // 2b. If direct HTTP 200 homepage yielded 0 notices but embedded same-origin notice <iframe>(s)
  //     (common on classic 21 Regional RRB & NIC portals), fetch those same-origin iframes directly!
  if (rawDiscovered.length === 0 && discoveredNoticeIframes.size > 0) {
    for (const iframeUrl of Array.from(discoveredNoticeIframes).slice(0, 2)) {
      const iframeHost = getExactHost(iframeUrl);
      if (iframeHost && deadExactHosts.has(iframeHost)) continue;
      const res = await safeFetchOfficialResource({
        url: iframeUrl,
        allowedHosts,
        maxBytes: MAX_HTML_BYTES,
        expectBinary: false,
        maxAttempts: 1,
        timeoutMs: Math.min(runtimeCfg.timeoutMs, 12000),
        fetchImpl,
      });
      if (res.usedIpv4Fallback) usedIpv4Fallback = true;
      if (res.usedVerifiedCaChain) usedVerifiedCaChain = true;
      if (res.ok) {
        anyHttp200 = true;
        collectFromResponse(res.text || '', res.contentType || '', res.finalUrl, undefined, false, res.status || 200);
        if (rawDiscovered.length > 0) break;
      }
    }
  }

  // 3. Try verified fallback URLs ONLY when primary yielded 0 notices.
  //    Distinguish same-host mirror aliases (direct) from shared central fallbacks (cached ONCE per run!).
  if (rawDiscovered.length === 0 && fallbackUrls.length > 0) {
    for (const fbUrl of fallbackUrls) {
      const fbExactHost = getExactHost(fbUrl);
      if (fbExactHost && deadExactHosts.has(fbExactHost)) {
        continue;
      }
      const fbNormHost = getNormalizedHostname(fbUrl);
      const isSamePortalHostAlias = (src.group==='rrb_regional' && src.additionalUrls?.some(u=>getNormalizedHostname(u)===fbNormHost)) || Boolean(primaryNormHost && fbNormHost && fbNormHost === primaryNormHost);
      const isSharedCentralUrl =
        !isSamePortalHostAlias &&
        Boolean(
          src.rrbRegionTag ||
            src.centralFallbackFilterPattern ||
            /ssc\.gov\.in|nta\.ac\.in|exams\.nta\.nic\.in|rrb\.indianrailways\.gov\.in|rrbapply\.gov\.in|ignou\.ac\.in|msde\.gov\.in|dgt\.gov\.in|fcsca\.jk\.gov\.in|joinindiancoastguard\.cdac\.in/i.test(
              fbUrl
            )
        );

      const loadFallback = () =>
        safeFetchOfficialResource({
          url: fbUrl,
          allowedHosts,
          maxBytes: MAX_HTML_BYTES,
          expectBinary: false,
          // Fast single attempt for www/non-www same-host mirrors so unreachable regional hosts never stall scans
          maxAttempts: isSamePortalHostAlias ? 1 : Math.max(1, runtimeCfg.maxRetries - 1),
          timeoutMs: isSamePortalHostAlias ? Math.min(runtimeCfg.timeoutMs, 10000) : runtimeCfg.timeoutMs,
          fetchImpl,
        });

      const res =
        isSharedCentralUrl && sharedCtx
          ? await fetchViaSharedCache(sharedCtx.sharedFetchCache, fbUrl, loadFallback)
          : await loadFallback();

      if (!res.ok && fbExactHost && isTransportFailure(res.errorCategory)) {
        deadExactHosts.add(fbExactHost);
      }

      if (res.usedIpv4Fallback) usedIpv4Fallback = true;
      if (res.usedVerifiedCaChain) usedVerifiedCaChain = true;
      if (res.status) lastHttpStatus = res.status;

      if (!res.ok) {
        if (!lastFailedEndpointUrl) {
          lastFailedEndpointUrl = fbUrl;
          lastFailedHttpStatus = res.status;
        }
        if (!lastFail) {
          lastFail = {
            sourceId: src.id,
            sourceName: src.name,
            url: fbUrl,
            attempts: res.attempts,
            statusCode: res.status,
            error: res.error || 'Unknown network failure',
            errorCategory: res.errorCategory || 'network',
            underlyingCause: res.underlyingCause,
            usedIpv4Fallback: res.usedIpv4Fallback,
            usedVerifiedCaChain: res.usedVerifiedCaChain,
            robotsBlocked: res.robotsBlocked,
            restricted: res.restricted,
          };
        }
        continue;
      }

      anyHttp200 = true;
      const parserForFallback = isSamePortalHostAlias ? src.parserType : src.fallbackParserType;
      collectFromResponse(
        res.text || '',
        res.contentType || '',
        res.finalUrl,
        parserForFallback,
        isSharedCentralUrl,
        res.status || 200
      );
      if (rawDiscovered.length > 0) break;
    }
  }

  const prevHealth: AutoSyncSourceHealth = params.prevHealth || {
    sourceId: src.id,
    name: src.name,
    url: src.publicPortalUrl || src.url,
    group: src.group,
    category: src.defaultCategory,
    lastStatus: 'pending',
    consecutiveFailures: 0,
  };

  // Case A: Portal was NOT reachable (HTTP 401/403/451, robots.txt, DNS, TLS, timeout, socket error)
  if (!anyHttp200) {
    const failRecord: AutoSyncFailedSourceLog = directFailureLog || lastFail || {
      sourceId: src.id,
      sourceName: src.name,
      url: src.url,
      attempts: runtimeCfg.maxRetries,
      error: 'Portal unreachable',
      errorCategory: 'network',
    };

    const isRestricted = Boolean(
      failRecord.restricted ||
        failRecord.robotsBlocked ||
        failRecord.errorCategory === 'http_restricted' ||
        failRecord.errorCategory === 'robots' ||
        failRecord.statusCode === 401 ||
        failRecord.statusCode === 403 ||
        failRecord.statusCode === 451
    );

    const updatedHealth: AutoSyncSourceHealth = {
      ...prevHealth,
      name: src.name,
      url: src.publicPortalUrl || src.url,
      portalRole: src.portalRole || 'notice_feed',
      lastRunId: runId || prevHealth.lastRunId,
      lastCheckedAt: now.toISOString(),
      lastStatus: isRestricted ? 'restricted' : 'failing',
      lastHttpStatus: failRecord.statusCode,
      lastDurationMs: Date.now() - portalStartedAtMs,
      successfulEndpointUrl: undefined,
      successfulHttpStatus: undefined,
      lastFailedEndpointUrl: failRecord.url || lastFailedEndpointUrl,
      lastFailedHttpStatus: failRecord.statusCode ?? lastFailedHttpStatus,
      lastErrorCategory: failRecord.errorCategory || (isRestricted ? 'http_restricted' : 'network'),
      lastDiagnosticDetail: failRecord.underlyingCause || failRecord.error,
      lastDirectError: failRecord.error,
      usedIpv4Fallback,
      usedVerifiedCaChain,
      usedCentralFallback: false,
      extractionMethodUsed,
      consecutiveFailures: dryRun ? prevHealth.consecutiveFailures || 0 : (prevHealth.consecutiveFailures || 0) + 1,
      lastError: failRecord.error,
      rawLinksDiscoveredLastRun: 0,
      uniqueDirectLinksLastRun: 0,
      itemsFoundLastRun: 0,
    };

    return {
      outcome: isRestricted ? 'restricted' : 'failing',
      updatedHealth,
      httpStatus: failRecord.statusCode,
      errorMessage: `${src.name}: ${failRecord.error}`,
      // Restricted sources go strictly to restrictedLog (NEVER duplicated into failedLog!)
      failedLog: isRestricted ? undefined : { ...failRecord, restricted: false },
      restrictedLog: isRestricted ? { ...failRecord, restricted: true } : undefined,
      brokenLinks,
      candidates: extractedCandidates,
      rawDiscoveredCount: 0,
      discoveredNoticeUrls: [],
    };
  }

  // Case B: Portal returned HTTP 200 OK, BUT 0 valid official notices were extracted
  if (rawDiscovered.length === 0) {
    const emptyCategory: AutoSyncErrorCategory = sawJsShell ? 'empty_js_shell' : 'parse_empty';
    const emptyReason = sawJsShell
      ? 'HTTP 200 OK — Client-side JavaScript SPA shell detected (0 server-rendered notices extracted)'
      : 'HTTP 200 OK — Portal reachable, but 0 valid notification links matched extraction rules';

    const emptyLog: AutoSyncFailedSourceLog = {
      sourceId: src.id,
      sourceName: src.name,
      url: src.publicPortalUrl || src.url,
      attempts: 1,
      statusCode: lastHttpStatus || 200,
      error: emptyReason,
      errorCategory: emptyCategory,
      usedIpv4Fallback,
      usedVerifiedCaChain,
    };

    const updatedHealth: AutoSyncSourceHealth = {
      ...prevHealth,
      name: src.name,
      url: src.publicPortalUrl || src.url,
      portalRole: src.portalRole || 'notice_feed',
      lastRunId: runId || prevHealth.lastRunId,
      lastCheckedAt: now.toISOString(),
      lastReachableAt: now.toISOString(),
      lastStatus: 'reachable_no_notices',
      lastHttpStatus: lastHttpStatus || 200,
      lastDurationMs: Date.now() - portalStartedAtMs,
      successfulEndpointUrl: undefined,
      successfulHttpStatus: undefined,
      lastFailedEndpointUrl,
      lastFailedHttpStatus,
      lastErrorCategory: emptyCategory,
      lastDiagnosticDetail: emptyReason,
      lastDirectError: directFailureLog?.error,
      usedIpv4Fallback,
      usedVerifiedCaChain,
      usedCentralFallback: false,
      extractionMethodUsed,
      consecutiveFailures: dryRun ? prevHealth.consecutiveFailures || 0 : (prevHealth.consecutiveFailures || 0) + 1,
      lastError: emptyReason,
      rawLinksDiscoveredLastRun: 0,
      uniqueDirectLinksLastRun: 0,
      itemsFoundLastRun: 0,
    };

    return {
      outcome: 'reachable_no_notices',
      updatedHealth,
      httpStatus: lastHttpStatus || 200,
      reachableEmptyLog: emptyLog,
      brokenLinks,
      candidates: extractedCandidates,
      rawDiscoveredCount: 0,
      discoveredNoticeUrls: [],
    };
  }

  // Case C: Portal yielded >= 1 validated official notice link (either directly or via permitted central fallback)
  // Prioritize recent 2026/2027 notices so archived links never crowd out active Dec 2026 notifications
  const prioritizedRaw = prioritizeDiscoveredNoticesForScanning(rawDiscovered);
  const selectedRaw = prioritizedRaw.slice(0, 14);
  let keptFromSource = 0;

  // Fetch notice detail pages & PDFs with controlled micro-concurrency (3) + shared per-run detail cache
  const detailQueue = selectedRaw.filter((raw) => {
    // Fast pre-filter ONLY when listing has an authoritative API/RSS/table date column older than hardFloorMs
    if (raw.publishedDateHintSource === 'api_or_feed' || raw.publishedDateHintSource === 'table_column') {
      const hintDate = parseIndianDateString(raw.publishedDateHint);
      const hintMs = ddMmYyyyToIstMidnightMs(hintDate);
      if (hintMs !== undefined && hintMs < hardFloorMs) {
        return false;
      }
    } else {
      const upperHistoricalMs = inferUpperBoundHistoricalDateMs(`${raw.title} ${raw.noticeUrl}`);
      if (upperHistoricalMs !== undefined && upperHistoricalMs < hardFloorMs) {
        return false;
      }
    }
    return true;
  });

  let detailCursor = 0;
  const detailPhaseStartedAtMs = Date.now();
  const detailWorker = async () => {
    while (detailCursor < detailQueue.length) {
      if (Date.now() - detailPhaseStartedAtMs > PER_PORTAL_DETAIL_BUDGET_MS) {
        break;
      }
      const raw = detailQueue[detailCursor++];
      let fetchedText = raw.snippet || '';
      let verifiedDetail=false;
      let limitedPreview=false;
      let pdfSha256: string | undefined;
      let pdfCreationDate: string | undefined;
      let isImageOnlyPdf = false;
      let ocrUsed = false;
      let ocrConfidence: number | undefined;
      let ocrLanguages: string[] | undefined;
      let ocrError: string | undefined;
      let httpLastModified: string | undefined;

      const noticeUrlNoHash = raw.noticeUrl.split('#')[0];
      const normNoticeUrl = normalizeOfficialUrl(raw.noticeUrl);

      // Phase 4 (IBPS HTTP 500 login.php fix): Skip scraping interactive ibpsreg.ibps.in login forms
      // as detail notice pages (they return HTTP 500 to automated GETs while IBPS notices live on www.ibps.in)
      const isInteractiveIbpsLoginForm = isIbpsInteractivePage(raw.noticeUrl);

      const shouldFetchDetail =
        !isInteractiveIbpsLoginForm &&
        noticeUrlNoHash !== src.url &&
        noticeUrlNoHash !== src.publicPortalUrl &&
        !(raw.noticeUrl.includes('#nsp-') && fetchedText.length >= 40);

      if (shouldFetchDetail) {
        const cachedHttpRecord = normNoticeUrl ? sharedCtx?.httpCache[normNoticeUrl] : undefined;
        const maxPdfBytes = pdfPreviewBytes();
        const loadDetail = () =>
          safeFetchOfficialResource({
            url: raw.noticeUrl,
            allowedHosts,
            maxBytes: raw.isPdfUrl ? maxPdfBytes : MAX_HTML_BYTES,
            expectBinary: raw.isPdfUrl,
            // Re-fetch a failed scan on the next run instead of replaying empty text via HTTP 304.
            conditionalCache: cachedHttpRecord?.ocrError ? undefined : cachedHttpRecord,
            maxAttempts: 2,
            timeoutMs: Math.min(runtimeCfg.timeoutMs, 15_000),
            fetchImpl,
          });

        const detailRes = sharedCtx
          ? await fetchViaSharedCache(sharedCtx.sharedDetailCache, raw.noticeUrl, loadDetail)
          : await loadDetail();

        if (detailRes.usedVerifiedCaChain) usedVerifiedCaChain = true;
        if (detailRes.ok) {
          httpLastModified = detailRes.lastModified;

          if (detailRes.notModified && cachedHttpRecord) {
            // Phase 7: Reuse cached PDF SHA-256, creation date & text excerpt on HTTP 304 Not Modified!
            pdfSha256 = cachedHttpRecord.pdfSha256;
            pdfCreationDate = cachedHttpRecord.pdfCreationDate;
            isImageOnlyPdf = Boolean(cachedHttpRecord.isImageOnlyPdf);
            ocrUsed = Boolean(cachedHttpRecord.ocrUsed);
            ocrConfidence = cachedHttpRecord.ocrConfidence;
            ocrLanguages = cachedHttpRecord.ocrLanguages;
            ocrError = cachedHttpRecord.ocrError;
            if (cachedHttpRecord.extractedTextSnippet) {
              fetchedText = cachedHttpRecord.extractedTextSnippet;
            }
          } else {
            const isPdfResponse =
              raw.isPdfUrl ||
              (detailRes.contentType || '').toLowerCase().includes('application/pdf') ||
              (detailRes.buffer && detailRes.buffer.subarray(0, 8).toString('latin1').includes('%PDF-'));

            if (isPdfResponse && detailRes.buffer) {
              const large=detailRes.buffer.length>getAutoSyncMaxPdfBytes();
              limitedPreview=large;
              const start=Date.now();
              const limit=large?setting('CSC_PDF_PREVIEW_PAGES',2,1,3):undefined;
              const buffer = detailRes.buffer;
              const read = async () => {
                const parsedPdf = await extractTextAndHashFromPdfBuffer(buffer,limit);
                const url=publicUrl(raw.noticeUrl);
                scans.getStore()?.pdfs.push({url,elapsedMs:Date.now()-start,confidence:parsedPdf.ocrConfidence??null,
                method:parsedPdf.extractionMethod,previewLimit:limit,oversized:large,ocr:parsedPdf.metrics??null,
                pagesProcessed:parsedPdf.metrics?.pagesProcessed??(parsedPdf.extractionMethod==='pdfjs'?Math.min(parsedPdf.pages,limit??15):0)});
                return parsedPdf;
              };
              const parsedPdf = sharedCtx ? await oncePerScan(sharedCtx.pdfReads,
                createHash('sha256').update(buffer).digest('hex'), read) : await read();
              const url=publicUrl(raw.noticeUrl);
              verifiedDetail = !large && parsedPdf.extractionMethod === 'pdfjs' && !!parsedPdf.text.trim() &&
                parsedPdf.pages > 0 && parsedPdf.completeText === true;
              if(large){
                sharedCtx?.sharedDetailCache.delete(raw.noticeUrl);
                brokenLinks.push({sourceId:src.id,sourceName:src.name,title:raw.title,url:raw.noticeUrl,statusCode:200,
                  errorCategory:'pdf_size_limit',error:parsedPdf.text?'Oversized PDF: limited preview, review whole file':'Oversized PDF: preview unavailable',deferredRetryQueued:false});
              }else if(parsedPdf.text&&!parsedPdf.ocrError)scans.getStore()?.checked.push(url);
              pdfSha256 = parsedPdf.sha256;
              pdfCreationDate = parsedPdf.pdfCreationDate;
              isImageOnlyPdf = parsedPdf.isImageOnlyPdf;
              ocrUsed = parsedPdf.ocrUsed;
              ocrConfidence = parsedPdf.ocrConfidence;
              ocrLanguages = parsedPdf.ocrLanguages;
              ocrError = parsedPdf.ocrError;
              if (parsedPdf.text) fetchedText = parsedPdf.text;
              if (parsedPdf.isImageOnlyPdf && !parsedPdf.ocrUsed && parsedPdf.ocrError) {
                brokenLinks.push({
                  sourceId: src.id,
                  sourceName: src.name,
                  title: raw.title,
                  url: raw.noticeUrl,
                  statusCode: detailRes.status || 200,
                  error: parsedPdf.ocrError,
                  errorCategory: 'ocr_failed',
                  deferredRetryQueued: false,
                });
              }
            } else if (detailRes.text) {
              fetchedText = stripHtmlToCleanText(detailRes.text).slice(0, 25_000);
            }

            if (sharedCtx && (detailRes.buffer?.length||0)<=getAutoSyncMaxPdfBytes() && normNoticeUrl && (detailRes.etag || detailRes.lastModified || pdfSha256)) {
              const nextCacheRec: AutoSyncHttpCacheRecord = {
                url: raw.noticeUrl,
                etag: detailRes.etag,
                lastModified: detailRes.lastModified,
                pdfSha256,
                pdfCreationDate,
                isImageOnlyPdf,
                ocrUsed,
                ocrConfidence,
                ocrLanguages,
                ocrError,
                extractedTextSnippet: fetchedText ? fetchedText.slice(0, 3200) : undefined,
                checkedAt: now.toISOString(),
              };
              sharedCtx.httpCache[normNoticeUrl] = nextCacheRec;
              sharedCtx.pendingHttpCacheUpdates[normNoticeUrl] = nextCacheRec;
            }
          }
        } else if (!detailRes.robotsBlocked && !detailRes.restricted) {
          if(detailRes.errorCategory==='pdf_size_limit')scans.getStore()?.pdfs.push({url:publicUrl(raw.noticeUrl),oversized:true,skipped:true,pagesProcessed:0,reason:detailRes.error});
          const isTransientRetryable =
            detailRes.errorCategory !== 'pdf_size_limit' &&
            (detailRes.errorCategory === 'network' ||
              detailRes.errorCategory === 'timeout' ||
              (typeof detailRes.status === 'number' && detailRes.status >= 500));

          if (sharedCtx && isTransientRetryable) {
            const nowIso = now.toISOString();
            sharedCtx.deferredRetryQueue.push({
              url: raw.noticeUrl,
              sourceId: src.id,
              sourceName: src.name,
              title: raw.title,
              error: detailRes.error || 'Transient network/socket error',
              errorCategory: detailRes.errorCategory,
              attempts: detailRes.attempts || 1,
              firstFailedAt: nowIso,
              lastTriedAt: nowIso,
              nextRetryAfter: new Date(now.getTime() + 15 * 60_000).toISOString(),
            });
          }

          brokenLinks.push({
            sourceId: src.id,
            sourceName: src.name,
            title: raw.title,
            url: raw.noticeUrl,
            statusCode: detailRes.status,
            error: detailRes.error || 'Official link unreachable',
            errorCategory: detailRes.errorCategory,
            deferredRetryQueued: isTransientRetryable,
          });
        }
      }

      // Phase 1: Look up previously verified publication date (locked by PDF SHA-256 first, then URL)
      const pdfDateKey = pdfSha256 ? `pdf:${pdfSha256}` : '';
      const urlDateKey = normNoticeUrl ? `url:${normNoticeUrl}` : '';
      const lockedDateRec =
        (pdfDateKey ? sharedCtx?.verifiedDates[pdfDateKey] : undefined) ||
        (urlDateKey ? sharedCtx?.verifiedDates[urlDateKey] : undefined);

      const candidate = buildExtractedNoticeCandidate({
        raw,
        fetchedText,
        pdfSha256,
        pdfCreationDate,
        isImageOnlyPdf,
        ocrUsed,
        ocrConfidence,
        ocrLanguages,
        ocrError,
        lockedVerifiedDate: lockedDateRec
          ? {
              ...lockedDateRec,
              source: lockedDateRec.source as PublishedDateSourceKind,
            }
          : undefined,
        httpLastModified,
        now,
      });

      candidate.v8VerifiedDetail = verifiedDetail;
      if (verifiedDetail && candidate.postDate && AUTHORITATIVE_AUTO_PUBLISH_DATE_SOURCES.has(candidate.publishedDateSource)
          && !candidate.isAmbiguous && !candidate.isProcurementOrVendor) {
        if (['admission','exam_form','re_registration','recruitment'].includes(candidate.stage) &&
            !candidate.lastDate && !candidate.verifiedDates?.multiple) {
          const recovered = recoverClosing(fetchedText,now);
          if (recovered) {
            candidate.lastDate = recovered.value;
            const evidence=noticeDates('Last date '+recovered.value,now);
            if (evidence.selected) {
              evidence.selected.snippet=recovered.snippet;
              evidence.evidence=[...(candidate.verifiedDates?.evidence||[]),evidence.selected];
              candidate.verifiedDates=evidence;
            }
            // Never use a newly recovered date to promote an item automatically.
            candidate.uncertainReasons=candidate.uncertainReasons.filter(x=>!x.startsWith('Closing/deadline date'));
            candidate.uncertainReasons.push('Check the recovered application deadline against the official document.');
          }
        }
        const description = readerDescription(candidate.title,candidate.org,fetchedText,candidate.canonicalType);
        if (description && candidate.shortInfo.trim().split(/\s+/).length<15) candidate.shortInfo=description;
        const lead = description ? undefined : verifiedSummary(candidate, candidate.org, now);
        if (lead) candidate.summary = [lead, candidate.summary].filter(Boolean).join(' ');
      }
      if(limitedPreview){
        candidate.lastDate=undefined;
        if(candidate.verifiedDates)Object.assign(candidate.verifiedDates,{selected:null,deadline:null,status:'unverified'});
      }
      if(candidate.verifiedDates?.evidence.length)scans.getStore()?.dates.push({url:publicUrl(raw.noticeUrl),...candidate.verifiedDates});
      // Persist newly verified authoritative publication dates so future scans NEVER drift them!
      if (
        sharedCtx &&
        candidate.postDate &&
        AUTHORITATIVE_AUTO_PUBLISH_DATE_SOURCES.has(candidate.publishedDateSource)
      ) {
        const record: AutoSyncVerifiedDateRecord = {
          postDate: candidate.postDate,
          documentDate: candidate.documentDate,
          officialPublicationDate: candidate.officialPublicationDate,
          source: candidate.publishedDateSource,
          pdfSha256,
          verifiedAt: lockedDateRec?.verifiedAt || now.toISOString(),
        };
        if (pdfDateKey) {
          sharedCtx.verifiedDates[pdfDateKey] = record;
          sharedCtx.pendingVerifiedDateUpdates[pdfDateKey] = record;
        }
        if (urlDateKey) {
          sharedCtx.verifiedDates[urlDateKey] = record;
          sharedCtx.pendingVerifiedDateUpdates[urlDateKey] = record;
        }
      }

      // Permanently exclude procurement / tender / RFP / EOI / software licence renewal notices
      // (catches both title-level and PDF-body-level administrative tenders like IBPS Red Hat licence renewals!)
      if (
        candidate.isProcurementOrVendor ||
        detectProcurementOrVendorNotice({
          title: candidate.title,
          shortInfo: candidate.shortInfo,
          summary: candidate.summary,
          sourceExcerpt: fetchedText.slice(0, 2400),
          officialNotificationUrl: candidate.officialNotificationUrl,
          officialLink: candidate.officialLink,
        }).isProcurement
      ) {
        continue;
      }

      const staticCheck = isStaticOrUndatedNonNotice(candidate, fetchedText);
      if (staticCheck.reject) {
        continue;
      }

      // Strict publication-date cutoff enforcement (NEVER include notices dated before 11 Dec 2026 or undated!)
      const initialCutoffFloorMs = getInitialCutoffMs(settings);
      const docDateMs = candidate.documentDate ? ddMmYyyyToIstMidnightMs(candidate.documentDate) : undefined;
      if (docDateMs !== undefined && docDateMs < initialCutoffFloorMs) {
        continue;
      }
      const effectiveDateMs =
        candidate.publishedDateMs ??
        inferUpperBoundHistoricalDateMs(`${candidate.title} ${fetchedText.slice(0, 400)}`);
      if (effectiveDateMs === undefined || effectiveDateMs < hardFloorMs || effectiveDateMs < initialCutoffFloorMs) {
        continue;
      }

      extractedCandidates.push(candidate);
      keptFromSource++;
    }
  };

  await Promise.all(Array.from({ length: Math.min(2, Math.max(1, detailQueue.length)) }, () => detailWorker()));

  const detailTags: string[] = [];
  if (usedVerifiedCaChain) detailTags.push('verified CA chain');
  if (usedCentralFallback) detailTags.push('central official fallback');
  if (usedIpv4Fallback) detailTags.push('IPv4 fallback');

  const discoveredUrlsList = rawDiscovered.map((r) => normalizeOfficialUrl(r.noticeUrl)).filter(Boolean);
  const elapsedMs = Date.now() - portalStartedAtMs;

  if (usedCentralFallback) {
    const directReason =
      directFailureLog?.error ||
      'Primary regional/microsite portal unreachable or empty; extracted common notices via verified central fallback';
    const centralFallbackLog: AutoSyncFailedSourceLog = {
      sourceId: src.id,
      sourceName: src.name,
      url: src.publicPortalUrl || src.url,
      attempts: directFailureLog?.attempts || 1,
      statusCode: directFailureLog?.statusCode,
      error: `Direct portal unavailable (${directReason}) — extracted ${rawDiscovered.length} notice(s) via central fallback`,
      errorCategory: directFailureLog?.errorCategory || 'network',
      underlyingCause: directFailureLog?.underlyingCause,
      usedIpv4Fallback,
      usedVerifiedCaChain,
    };

    const updatedHealth: AutoSyncSourceHealth = {
      ...prevHealth,
      name: src.name,
      url: src.publicPortalUrl || src.url,
      portalRole: src.portalRole || 'notice_feed',
      lastRunId: runId || prevHealth.lastRunId,
      lastCheckedAt: now.toISOString(),
      // Preserve lastSuccessAt / lastSuccessfulExtractionAt / lastDirectSuccessAt UNCHANGED!
      lastSuccessAt: prevHealth.lastSuccessAt,
      lastSuccessfulExtractionAt: prevHealth.lastSuccessfulExtractionAt,
      lastDirectSuccessAt: prevHealth.lastDirectSuccessAt,
      lastCentralFallbackAt: now.toISOString(),
      lastStatus: 'central_fallback',
      lastHttpStatus: successfulHttpStatus || 200,
      lastDurationMs: elapsedMs,
      successfulEndpointUrl: successfulEndpointUrl || undefined,
      successfulHttpStatus: successfulHttpStatus || 200,
      lastFailedEndpointUrl: directFailureLog?.url || lastFailedEndpointUrl,
      lastFailedHttpStatus: directFailureLog?.statusCode ?? lastFailedHttpStatus,
      lastErrorCategory: directFailureLog?.errorCategory,
      lastDirectError: directReason,
      lastError: `Central fallback active (direct error: ${directReason})`,
      lastDiagnosticDetail: `Central fallback (${successfulEndpointUrl || 'official mirror'} HTTP ${successfulHttpStatus || 200}) extracted ${rawDiscovered.length} link(s); ${keptFromSource} in window. Direct regional timestamp preserved (${detailTags.join(', ')})`,
      usedIpv4Fallback,
      usedVerifiedCaChain,
      usedCentralFallback: true,
      extractionMethodUsed,
      consecutiveFailures: prevHealth.consecutiveFailures || 0,
      rawLinksDiscoveredLastRun: rawDiscovered.length,
      uniqueDirectLinksLastRun: 0,
      itemsFoundLastRun: keptFromSource,
    };

    return {
      outcome: 'central_fallback',
      updatedHealth,
      httpStatus: successfulHttpStatus || 200,
      centralFallbackLog,
      brokenLinks,
      candidates: extractedCandidates,
      rawDiscoveredCount: rawDiscovered.length,
      discoveredNoticeUrls: discoveredUrlsList,
    };
  }

  // Genuine DIRECT extraction success — advance independent portal extraction cursor ONLY on real (non-dry-run) scans!
  const nextDirectExtractionIso = dryRun
    ? prevHealth.lastDirectSuccessAt || prevHealth.lastSuccessfulExtractionAt || prevHealth.lastSuccessAt
    : now.toISOString();

  // Always report the ACTUAL successful direct endpoint's HTTP status (200), NEVER a failed secondary subpage's 404!
  const verifiedDirectHttpStatus = successfulHttpStatus || 200;
  const secondaryNote =
    lastFailedEndpointUrl && lastFailedEndpointUrl !== successfulEndpointUrl
      ? `; secondary URL ${lastFailedEndpointUrl} returned HTTP ${lastFailedHttpStatus || 'error'}`
      : '';

  const updatedHealth: AutoSyncSourceHealth = {
    ...prevHealth,
    name: src.name,
    url: src.publicPortalUrl || src.url,
    portalRole: src.portalRole || 'notice_feed',
    lastRunId: runId || prevHealth.lastRunId,
    lastCheckedAt: now.toISOString(),
    lastReachableAt: now.toISOString(),
    lastSuccessAt: nextDirectExtractionIso,
    lastSuccessfulExtractionAt: nextDirectExtractionIso,
    lastDirectSuccessAt: nextDirectExtractionIso,
    lastStatus: 'extracted',
    lastHttpStatus: verifiedDirectHttpStatus,
    lastDurationMs: elapsedMs,
    successfulEndpointUrl: successfulEndpointUrl || src.url,
    successfulHttpStatus: verifiedDirectHttpStatus,
    lastFailedEndpointUrl: lastFailedEndpointUrl !== successfulEndpointUrl ? lastFailedEndpointUrl : undefined,
    lastFailedHttpStatus: lastFailedEndpointUrl !== successfulEndpointUrl ? lastFailedHttpStatus : undefined,
    lastErrorCategory: undefined,
    lastDirectError: undefined,
    lastDiagnosticDetail: `Directly extracted ${rawDiscovered.length} notice link(s) from ${successfulEndpointUrl || src.url} (HTTP ${verifiedDirectHttpStatus}); ${keptFromSource} in active window${
      detailTags.length ? ` (${detailTags.join(', ')})` : ''
    }${secondaryNote}`,
    usedIpv4Fallback,
    usedVerifiedCaChain,
    usedCentralFallback: false,
    extractionMethodUsed,
    consecutiveFailures: dryRun ? prevHealth.consecutiveFailures || 0 : 0,
    lastError: undefined,
    rawLinksDiscoveredLastRun: rawDiscovered.length,
    uniqueDirectLinksLastRun: rawDiscovered.length,
    itemsFoundLastRun: keptFromSource,
  };

  return {
    outcome: 'extracted',
    updatedHealth,
    httpStatus: verifiedDirectHttpStatus,
    brokenLinks,
    candidates: extractedCandidates,
    rawDiscoveredCount: rawDiscovered.length,
    discoveredNoticeUrls: discoveredUrlsList,
  };
}

/**
 * Phase 4 Deferred Retry Pass: Re-attempts up to 6 transient ECONNRESET / timeout official notice links
 * sequentially using fresh `Connection: close` sockets with 450ms spacing so intermittent university
 * PDF resets recover cleanly instead of remaining broken links.
 */
async function runDeferredLinkRetryPass(params: {
  sharedCtx: RunScanSharedContext;
  brokenLinks: AutoSyncBrokenLinkLog[];
  allowedHosts: Set<string>;
  fetchImpl: typeof fetch;
  dryRun: boolean;
}): Promise<{ recoveredCount: number; remainingQueued: AutoSyncDeferredRetryItem[] }> {
  const { sharedCtx, brokenLinks, allowedHosts, fetchImpl, dryRun } = params;
  const dedupByUrl = new Map<string, AutoSyncDeferredRetryItem>();
  for (const item of [...sharedCtx.deferredRetryQueue, ...getAutoSyncDeferredRetries()]) {
    if (!item?.url) continue;
    const key = normalizeOfficialUrl(item.url);
    if (!key) continue;
    if (!dedupByUrl.has(key)) dedupByUrl.set(key, item);
  }
  const toRetry = Array.from(dedupByUrl.values()).slice(0, 6);
  const remaining: AutoSyncDeferredRetryItem[] = [];
  let recoveredCount = 0;

  for (const item of toRetry) {
    await new Promise((r) => setTimeout(r, 450));
    const itemIsPdf = /\.pdf(?:$|\?|#)/i.test(item.url);
    const res = await safeFetchOfficialResource({
      url: item.url,
      allowedHosts,
      maxBytes: itemIsPdf ? pdfPreviewBytes() : MAX_HTML_BYTES,
      expectBinary: itemIsPdf,
      forceFreshSocket: true,
      maxAttempts: 1,
      timeoutMs: 14_000,
      fetchImpl,
    });
    if (res.ok && res.buffer && res.buffer.length > getAutoSyncMaxPdfBytes()) {
      for (const b of brokenLinks) if (normalizeOfficialUrl(b.url) === normalizeOfficialUrl(item.url)) {
        b.errorCategory = 'pdf_size_limit';
        b.error = 'Oversized PDF recovered. Verify all pages manually.';
        b.deferredRetryQueued = false;
      }
    } else if (res.ok) {
      recoveredCount++;
      const normKey = normalizeOfficialUrl(item.url);
      for (let i = brokenLinks.length - 1; i >= 0; i--) {
        if (normalizeOfficialUrl(brokenLinks[i].url) === normKey) {
          brokenLinks.splice(i, 1);
        }
      }
    } else if (
      (item.attempts || 1) < 3 &&
      !res.restricted &&
      !res.robotsBlocked &&
      res.errorCategory !== 'pdf_size_limit' &&
      res.errorCategory !== 'allowlist'
    ) {
      const retryNow = new Date();
      remaining.push({
        ...item,
        attempts: (item.attempts || 1) + 1,
        error: res.error || item.error,
        errorCategory: res.errorCategory || item.errorCategory,
        lastTriedAt: retryNow.toISOString(),
        nextRetryAfter: new Date(retryNow.getTime() + 30 * 60_000).toISOString(),
      });
    }
  }

  if (!dryRun) {
    saveAutoSyncDeferredRetries(remaining);
  }
  return { recoveredCount, remainingQueued: remaining };
}

function flushRunSharedCaches(sharedCtx: RunScanSharedContext, dryRun: boolean): void {
  if (dryRun) return;
  if (Object.keys(sharedCtx.pendingVerifiedDateUpdates).length > 0) {
    upsertAutoSyncVerifiedDates(sharedCtx.pendingVerifiedDateUpdates);
  }
  if (Object.keys(sharedCtx.pendingHttpCacheUpdates).length > 0) {
    upsertAutoSyncHttpCache(sharedCtx.pendingHttpCacheUpdates);
  }
}

async function executeDailyContentAutoSyncInternal(
  options: RunDailyAutoSyncOptions
): Promise<AutoSyncRunRecord> {
  const now = options.now || new Date();
  const startedAtMs = Date.now();
  const startedAt = now.toISOString();
  const dryRun = Boolean(options.dryRun || options.trigger === 'dry_run');
  const isPartialRetry = Boolean(Array.isArray(options.sourceIds) && options.sourceIds.length > 0);
  const effectiveTrigger: AutoSyncTriggerType =
    options.trigger === 'manual' && isPartialRetry && !dryRun ? 'retry' : options.trigger;
  const runId = `autosync_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  const settings = getAutoSyncSettings();
  const { windowStartIso, windowEndIso } = computeScanWindowStartIso(now);

  const allSources = getAllVerifiedPortalSources();
  const targetSources = isPartialRetry
    ? allSources.filter((s) => options.sourceIds!.includes(s.id))
    : allSources.filter((s) => s.enabled);

  const allowedHosts = buildAllowedOfficialHostsSet(allSources);
  const sourceHealth = getAutoSyncSourceHealth();
  const runtimeCfg = getAutoSyncRuntimeConfig();
  const sharedCtx = createRunScanSharedContext();

  const failedSources: AutoSyncFailedSourceLog[] = [];
  const restrictedSources: AutoSyncFailedSourceLog[] = [];
  const reachableEmptySources: AutoSyncFailedSourceLog[] = [];
  const centralFallbackSources: AutoSyncFailedSourceLog[] = [];
  const loginOnlySources: AutoSyncFailedSourceLog[] = [];
  const brokenLinks: AutoSyncBrokenLinkLog[] = [];
  const extractedCandidates: ExtractedNoticeCandidate[] = [];
  const seenRawLinkUrls = new Set<string>();
  let sourcesDirectExtracted = 0;
  let sourcesCentralFallback = 0;
  let sourcesReachableNoNotices = 0;
  let sourcesLoginOnly = 0;
  let sourcesRestricted = 0;
  let rawLinksDiscovered = 0;
  let rawLinksBeforeFallbackDedup = 0;
  let deferredRetriesQueuedCount = 0;

  const normalizeDiscoveredLinkKey = (rawUrl: string): string => {
    try {
      const u = new URL(rawUrl.trim());
      u.hash = '';
      return `${u.hostname.toLowerCase().replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}${u.search}`;
    } catch {
      return rawUrl.trim().toLowerCase();
    }
  };

  if (Array.isArray(options.injectedCandidates)) {
    extractedCandidates.push(...options.injectedCandidates);
    sourcesDirectExtracted = targetSources.length;
    for (const c of options.injectedCandidates) {
      const k = normalizeDiscoveredLinkKey(c.officialNotificationUrl || c.officialLink || c.title);
      seenRawLinkUrls.add(k);
    }
    rawLinksBeforeFallbackDedup = options.injectedCandidates.length;
    rawLinksDiscovered = seenRawLinkUrls.size;
  } else {
    const CONCURRENCY = runtimeCfg.concurrency;
    let cursor = 0;

    const worker = async () => {
      while (cursor < targetSources.length) {
        const src = targetSources[cursor++];
        const res = await scanSinglePortal({
          src,
          dryRun,
          now,
          settings,
          prevHealth: sourceHealth[src.id],
          allowedHosts,
          runtimeCfg,
          fetchImpl,
          sharedCtx,
          runId,
        });
        sourceHealth[src.id] = res.updatedHealth;
        rawLinksBeforeFallbackDedup += res.rawDiscoveredCount;
        for (const u of res.discoveredNoticeUrls) {
          seenRawLinkUrls.add(normalizeDiscoveredLinkKey(u));
        }
        if (res.outcome === 'extracted') sourcesDirectExtracted++;
        else if (res.outcome === 'central_fallback') sourcesCentralFallback++;
        else if (res.outcome === 'reachable_no_notices') sourcesReachableNoNotices++;
        else if (res.outcome === 'login_only') sourcesLoginOnly++;
        else if (res.outcome === 'restricted') sourcesRestricted++;
        if (res.failedLog) failedSources.push(res.failedLog);
        if (res.restrictedLog) restrictedSources.push(res.restrictedLog);
        if (res.reachableEmptyLog) reachableEmptySources.push(res.reachableEmptyLog);
        if (res.centralFallbackLog) centralFallbackSources.push(res.centralFallbackLog);
        if (res.loginOnlyLog) loginOnlySources.push(res.loginOnlyLog);
        if (res.brokenLinks.length) brokenLinks.push(...res.brokenLinks);
        if (res.candidates.length) extractedCandidates.push(...res.candidates);
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, targetSources.length)) }, () => worker()));
    rawLinksDiscovered = seenRawLinkUrls.size;

    if (sharedCtx.deferredRetryQueue.length > 0) {
      const retryRes = await runDeferredLinkRetryPass({
        sharedCtx,
        brokenLinks,
        allowedHosts,
        fetchImpl,
        dryRun,
      });
      deferredRetriesQueuedCount = retryRes.remainingQueued.length;
    }
    flushRunSharedCaches(sharedCtx, dryRun);
  }

  return finalizeAutoSyncRun({
    runId,
    trigger: effectiveTrigger,
    dryRun,
    isPartialRetry,
    slotKey: options.slotKey,
    now,
    startedAt,
    startedAtMs,
    windowStartIso,
    windowEndIso,
    settings,
    targetSourcesCount: targetSources.length,
    sourcesDirectExtracted,
    sourcesCentralFallback,
    sourcesReachableNoNotices,
    sourcesLoginOnly,
    sourcesRestricted,
    rawLinksDiscovered,
    rawLinksBeforeFallbackDedup,
    deferredRetriesQueuedCount,
    failedSources,
    restrictedSources,
    reachableEmptySources,
    centralFallbackSources,
    loginOnlySources,
    brokenLinks,
    extractedCandidates,
    sourceHealth: Array.isArray(options.injectedCandidates) ? undefined : sourceHealth,
  });
}

// Only recover a missing checkpoint record from health stamped by this scan.
export function reconcileLoginOnly(runId: string, health: Record<string, AutoSyncSourceHealth>, logs: AutoSyncFailedSourceLog[]) {
  const entries = new Map(logs.map(log => [log.sourceId, log]));
  for (const [id, h] of Object.entries(health)) {
    if (h.lastRunId !== runId || h.lastStatus !== 'login_only' || entries.has(id)) continue;
    entries.set(id, {sourceId:id, sourceName:h.name, url:h.url, attempts:1,
      statusCode:h.lastHttpStatus, error:h.lastDiagnosticDetail || 'Login-only portal excluded from notice feeds'});
  }
  return [...entries.values()];
}

export function splitScanDiagnostics(diagnostics: AutoSyncBrokenLinkLog[]) {
  const ocrIssues = diagnostics.filter(b => b.errorCategory === 'ocr_failed');
  const sizeIssues = diagnostics.filter(b => b.errorCategory === 'pdf_size_limit');
  const brokenLinks = diagnostics.filter(b => b.errorCategory !== 'ocr_failed' && b.errorCategory !== 'pdf_size_limit');
  return {ocrIssues, sizeIssues, brokenLinks};
}

export function claimNoticeKey(seen: Set<string>, key: string) {
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}

async function finalizeAutoSyncRun(params: {
  runId: string;
  trigger: AutoSyncTriggerType;
  dryRun: boolean;
  isPartialRetry?: boolean;
  slotKey?: string;
  now: Date;
  startedAt: string;
  startedAtMs: number;
  windowStartIso: string;
  windowEndIso: string;
  settings: AutoSyncSettings;
  targetSourcesCount: number;
  sourcesDirectExtracted: number;
  sourcesCentralFallback: number;
  sourcesReachableNoNotices: number;
  sourcesLoginOnly?: number;
  sourcesRestricted: number;
  rawLinksDiscovered: number;
  rawLinksBeforeFallbackDedup?: number;
  deferredRetriesQueuedCount?: number;
  failedSources: AutoSyncFailedSourceLog[];
  restrictedSources: AutoSyncFailedSourceLog[];
  reachableEmptySources: AutoSyncFailedSourceLog[];
  centralFallbackSources: AutoSyncFailedSourceLog[];
  loginOnlySources?: AutoSyncFailedSourceLog[];
  brokenLinks: AutoSyncBrokenLinkLog[];
  extractedCandidates: ExtractedNoticeCandidate[];
  sourceHealth?: Record<string, AutoSyncSourceHealth>;
}): Promise<AutoSyncRunRecord> {
  const {
    runId,
    trigger,
    dryRun,
    isPartialRetry,
    slotKey,
    now,
    startedAt,
    startedAtMs,
    windowStartIso,
    windowEndIso,
    settings,
    targetSourcesCount,
    sourcesDirectExtracted,
    sourcesCentralFallback,
    sourcesReachableNoNotices,
    sourcesLoginOnly: reportedLoginCount = 0,
    sourcesRestricted,
    rawLinksDiscovered,
    rawLinksBeforeFallbackDedup,
    deferredRetriesQueuedCount = 0,
    failedSources,
    restrictedSources,
    reachableEmptySources,
    centralFallbackSources,
    loginOnlySources: loginLogs = [],
    brokenLinks: diagnostics,
    extractedCandidates,
    sourceHealth,
  } = params;
  const loginOnlySources = reconcileLoginOnly(runId, sourceHealth ?? {}, loginLogs);
  const sourcesLoginOnly = Math.max(reportedLoginCount, loginOnlySources.length);
  const {ocrIssues, sizeIssues, brokenLinks} = splitScanDiagnostics(diagnostics);
  // A saved preference alone cannot activate V8. Amendments remain manual.
  const activePublishMode = effectiveMode(settings.publishMode);
  const oversizedUrls = new Set(sizeIssues.map(b => normalizeOfficialUrl(b.url)).filter(Boolean));
  const brokenLinkUrlSet = new Set(brokenLinks.map((b) => normalizeOfficialUrl(b.url)).filter(Boolean));

  // Evaluate every candidate against the FULL database (published + drafts + archived + unique index)
  const publishedItems: AutoSyncItemLog[] = [];
  const updatedItems: AutoSyncItemLog[] = [];
  const draftItems: AutoSyncItemLog[] = [];
  const duplicateItems: AutoSyncItemLog[] = [];

  // Defense-in-depth strict cutoff guard: NEVER allow undated or pre-11-Dec-2026 notices through!
  const initialCutoffFloorMs =
    ddMmYyyyToIstMidnightMs(settings.initialCutoffDateIst || '11/12/2026') ?? Date.UTC(2026, 11, 10, 18, 30, 0);
  let repeatedInRunCount = 0;
  const uniqueVerifiedNoticeKeys = new Set<string>();
  let validWindowCandidatesCount = 0;

  // Reload fresh corpus snapshot and keep updating it in-memory during this run so cross-portal duplicates
  // (e.g., 21 Regional RRBs posting the same CEN notice simultaneously) are deduplicated immediately!
  const corpus: ExistingCorpusSnapshot = loadFullExistingCorpus();
  const priorLiveRuns = getAutoSyncRuns(50).filter((r) => r && !r.dryRun);
  let committedMutationsThisRun = 0;
  let backupCreatedPath: string | null = null;

  const ensurePreMutationBackup = () => {
    if (!dryRun && !backupCreatedPath) {
      backupCreatedPath = createAutomaticDbBackup('pre-autosync');
    }
  };

  // Pre-compute read-only run-log hash lookup maps for pre-queue idempotency checks
  const preQueueRunHashesByPostAndUrl = new Map<string, Set<string>>();
  const preQueueRunHashesByUrlHash = new Map<string, Set<string>>();
  const preQueueRunHashesByPostId = new Map<string, Set<string>>();
  const addPreQueueRunHash = (map: Map<string, Set<string>>, key: string, val: string) => {
    if (!key || !val) return;
    let s = map.get(key);
    if (!s) {
      s = new Set<string>();
      map.set(key, s);
    }
    s.add(val);
  };
  for (const run of priorLiveRuns) {
    for (const item of run.draftItems || []) {
      if (!item || item.dryRunSimulated) continue;
      const h = String(item.pdfSha256 || '').trim().toLowerCase();
      if (!h) continue;
      const uh = hashNormalizedUrl(item.officialUrl);
      const pk = String(item.postId || '').trim().toLowerCase();
      if (pk && uh) addPreQueueRunHash(preQueueRunHashesByPostAndUrl, `${pk}|${uh}`, h);
      if (uh) addPreQueueRunHash(preQueueRunHashesByUrlHash, uh, h);
      if (pk) addPreQueueRunHash(preQueueRunHashesByPostId, pk, h);
    }
  }

  const findPendingOrRecordedRevisionConflict = (
    targetPost: SarkariItem,
    candidate: ExtractedNoticeCandidate,
    propId: string
  ): string | null => {
    const candHash = String(candidate.pdfSha256 || '').trim().toLowerCase();
    const candUrlHash = hashNormalizedUrl(candidate.officialNotificationUrl);
    const targetPostKey = targetPost.id.toLowerCase();

    const matchesKnown = (known: string): boolean => {
      const k = known.trim().toLowerCase();
      if (!k || !candHash) return false;
      if (k.length >= 64) return candHash === k;
      return k.length >= 10 && candHash.startsWith(k);
    };

    // 1. Check original article's stored hashes and correctionHistory markers
    if (candHash) {
      const primaryHash = String((targetPost as any)?.pdfSha256 || (targetPost as any)?.autoSyncMeta?.pdfSha256 || '').trim().toLowerCase();
      if (primaryHash && matchesKnown(primaryHash)) {
        return `Revision PDF SHA-256 (${candHash.slice(0, 12)}…) matches original post "${targetPost.id}"`;
      }
      for (const ah of targetPost.verification?.amendmentPdfHashes || []) {
        if (matchesKnown(String(ah || ''))) {
          return `Revision PDF SHA-256 (${candHash.slice(0, 12)}…) already recorded on post "${targetPost.id}"`;
        }
      }
      for (const hist of targetPost.verification?.correctionHistory || []) {
        const regex = /\[sha256:([a-f0-9]{10,64})\]/gi;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(String(hist || ''))) !== null) {
          if (matchesKnown(m[1])) {
            return `Revision PDF SHA-256 (${candHash.slice(0, 12)}…) already recorded in correctionHistory on "${targetPost.id}"`;
          }
        }
      }
    }

    // 2. Check live review queue (pending, approved, AND dismissed) + read-only legacy run logs
    for (const r of getReviewQueue()) {
      if (!r || !r.id) continue;
      if (r.id === propId) {
        return `Update proposal "${r.id}" (${r.status}) already exists in Staff Review Queue — skipping without rewriting`;
      }
      const rPostKey = String(r.postId || '').trim().toLowerCase();
      const rUrlHash = hashNormalizedUrl(r.officialNotificationUrl || r.sourceUrl);
      const samePost = Boolean(rPostKey && rPostKey === targetPostKey);
      const sameUrl = Boolean(candUrlHash && rUrlHash && candUrlHash === rUrlHash);
      if (!samePost && !sameUrl) continue;

      const rHashes = new Set<string>();
      const directHash = String(r.pdfSha256 || '').trim().toLowerCase();
      if (directHash) {
        rHashes.add(directHash);
      } else {
        const correlated =
          (rPostKey && rUrlHash ? preQueueRunHashesByPostAndUrl.get(`${rPostKey}|${rUrlHash}`) : undefined) ||
          (rUrlHash ? preQueueRunHashesByUrlHash.get(rUrlHash) : undefined) ||
          (rPostKey ? preQueueRunHashesByPostId.get(rPostKey) : undefined);
        if (correlated) {
          for (const ch of correlated) rHashes.add(ch);
        }
        const idSuffix = r.id.match(/^upd_.+_([a-f0-9]{10,64})$/i)?.[1];
        if (idSuffix) rHashes.add(idSuffix.toLowerCase());
      }

      if (candHash && Array.from(rHashes).some((rh) => matchesKnown(rh))) {
        return `Revision PDF SHA-256 (${candHash.slice(0, 12)}…) already ${r.status} in review queue "${r.id}" — skipping repeated revision`;
      }
      if (r.status === 'pending' && sameUrl && rHashes.size === 0) {
        return `Legacy pending revision "${r.id}" already awaiting review at identical URL — skipping repeated queue entry`;
      }
      if (!candHash && sameUrl) {
        return `Official URL already present in review queue "${r.id}" (${r.status}) without binary PDF hash`;
      }
    }

    return null;
  };

  for (const candidate of extractedCandidates) {
    // Defense-in-depth: reject any notice missing a verified publication date or dated before 11 Dec 2026 IST
    const parsedPostDate = parseIndianDateString(candidate.officialPublicationDate || candidate.postDate);
    const effectiveDateMs = candidate.publishedDateMs ?? ddMmYyyyToIstMidnightMs(parsedPostDate);
    const parsedDocDate = parseIndianDateString(candidate.documentDate);
    const docDateMs = ddMmYyyyToIstMidnightMs(parsedDocDate);
    if (
      effectiveDateMs === undefined ||
      effectiveDateMs < initialCutoffFloorMs ||
      (docDateMs !== undefined && docDateMs < initialCutoffFloorMs)
    ) {
      continue;
    }

    validWindowCandidatesCount++;
    const normalizedNoticeUrl = (() => {
      try {
        const u = new URL((candidate.officialNotificationUrl || candidate.officialLink || '').trim());
        u.hash = '';
        return `${u.hostname.toLowerCase().replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}${u.search}`;
      } catch {
        return (candidate.officialNotificationUrl || candidate.officialLink || '').trim().toLowerCase();
      }
    })();
    const canonicalNoticeKey = candidate.pdfSha256
      ? `pdf:${candidate.pdfSha256}`
      : normalizedNoticeUrl
      ? `url:${normalizedNoticeUrl}`
      : `meta:${(candidate.org || '').toLowerCase()}|${(candidate.advertisementNo || '').toLowerCase()}|${(candidate.stage || '').toLowerCase()}|${candidate.title.toLowerCase().slice(0, 80)}`;
    if (committedMutationsThisRun >= (settings.maxPostsPerRun || 40)) {
      break;
    }

    // One outcome per identity, even when two feeds return the same PDF.
    if (!claimNoticeKey(uniqueVerifiedNoticeKeys, canonicalNoticeKey)) {
      repeatedInRunCount++;
      continue;
    }

    // Defense-in-depth: permanently skip procurement / tender / vendor / licence renewal candidates
    // before deduplication or draft/amendment creation (even for injected or fallback candidates!)
    if (
      candidate.isProcurementOrVendor ||
      detectProcurementOrVendorNotice({
        title: candidate.title,
        shortInfo: candidate.shortInfo,
        summary: candidate.summary,
        sourceExcerpt: candidate.sourceExcerpt,
        officialNotificationUrl: candidate.officialNotificationUrl,
        officialLink: candidate.officialLink,
      }).isProcurement
    ) {
      continue;
    }

    const evalRes = evaluateCandidateAgainstDatabase(candidate, corpus);

    if (evalRes.decision === 'duplicate_skip') {
      duplicateItems.push({
        postId: evalRes.matchedPostId,
        title: candidate.title,
        category: candidate.category,
        noticeCategoryLabel: candidate.noticeCategoryLabel,
        org: candidate.org,
        stage: candidate.stage,
        postDate: candidate.postDate,
        documentDate: candidate.documentDate,
        officialPublicationDate: candidate.officialPublicationDate,
        examinationDate: candidate.eventDate,
        deadlineDate: candidate.lastDate,
        publishedDateSource: candidate.publishedDateSource,
        sourceId: candidate.sourceId,
        sourceName: candidate.sourceName,
        officialUrl: candidate.officialNotificationUrl,
        pdfSha256: candidate.pdfSha256,
        confidence: candidate.confidence,
        reason: evalRes.reason,
        action: 'duplicate_skipped',
        dryRunSimulated: dryRun,
      });
      continue;
    }

    if (evalRes.decision === 'update_existing' && evalRes.matchedPost) {
      const { merged, changes } = buildExistingPostUpdatePatch({
        existing: evalRes.matchedPost,
        candidate,
        now,
      });

      // If nothing materially changed, skip as duplicate
      if (changes.length === 0) {
        duplicateItems.push({
          postId: evalRes.matchedPost.id,
          title: candidate.title,
          category: candidate.category,
          noticeCategoryLabel: candidate.noticeCategoryLabel,
          org: candidate.org,
          stage: candidate.stage,
          postDate: candidate.postDate,
          publishedDateSource: candidate.publishedDateSource,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          officialUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          reason: `Amendment already recorded on existing post "${evalRes.matchedPost.id}"`,
          action: 'duplicate_skipped',
          dryRunSimulated: dryRun,
        });
        continue;
      }

      // Enforce full Smart Auto-Publish safety gate on amendments too (reject procurement, ambiguous,
      // repeated amendments, unverified dates, and broken links regardless of confidence score!)
      const updateQualityGate = validateAutomatedArticleQuality({
        title: merged.title,
        shortInfo: merged.shortInfo,
        summary: merged.summary,
        eligibility: merged.eligibility,
        postDate: candidate.postDate || merged.postDate,
        startDate: merged.startDate,
        lastDate: merged.lastDate,
        officialLink: merged.officialLink,
        officialNotificationUrl: candidate.officialNotificationUrl,
        howToApply: merged.howToApply,
        documentsRequired: merged.documentsRequired,
        faq: merged.faq,
        sourceExcerpt: candidate.sourceExcerpt,
        minAllowedPostDateDdMmYyyy: '11/12/2026',
      });
      const updateSmartGate = evaluateSmartAutoPublishEligibility({
        candidate,
        qualityGate: updateQualityGate,
        evalRes,
        brokenLinkUrls: brokenLinkUrlSet, oversizedUrls,
        settings: dryRun ? { ...settings, publishMode: 'smart_auto_publish', autoPublishEnabled: true } : settings,
        combinedUncertainReasons: candidate.uncertainReasons || [],
        articleWordCount: [merged.title, merged.shortInfo, merged.summary, ...(merged.howToApply || []),
          ...(merged.documentsRequired || []), ...(merged.faq || []).map(f => f.question + ' ' + f.answer)]
          .filter(Boolean).join(' ').split(/\s+/).filter(Boolean).length,
      });

      // Deterministic idempotency key per (postId + PDF SHA-256 or URL hash) so identical PDFs
      // NEVER create or rewrite repeated update_proposal queue entries across runs!
      const proposalFingerprint = (
        candidate.pdfSha256 ||
        hashNormalizedUrl(candidate.officialNotificationUrl) ||
        'rev'
      ).slice(0, 12);
      const propId = `upd_${merged.id}_${proposalFingerprint}`;

      // Pre-queue pending / original / dismissed revision guard: skip cleanly BEFORE backup,
      // upsertReviewQueueItem, commitAutoSyncPostAtomic, counter increments, or alerts!
      const preQueueSkipReason = findPendingOrRecordedRevisionConflict(evalRes.matchedPost, candidate, propId);
      if (preQueueSkipReason) {
        duplicateItems.push({
          postId: evalRes.matchedPost.id,
          title: candidate.title,
          category: candidate.category,
          noticeCategoryLabel: candidate.noticeCategoryLabel,
          org: candidate.org,
          stage: candidate.stage,
          postDate: candidate.postDate,
          documentDate: candidate.documentDate,
          officialPublicationDate: candidate.officialPublicationDate,
          examinationDate: candidate.eventDate,
          deadlineDate: candidate.lastDate,
          publishedDateSource: candidate.publishedDateSource,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          officialUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          reason: preQueueSkipReason,
          action: 'duplicate_skipped',
          dryRunSimulated: dryRun,
        });
        continue;
      }

      if (!dryRun && updateSmartGate.eligible) {
        ensurePreMutationBackup();
        await commitAutoSyncPostAtomic({
          mode: 'update',
          post: merged,
          urlHashes: evalRes.urlHashes,
          pdfSha256: candidate.pdfSha256,
          compositeKeys: evalRes.compositeKeys,
        });
        // Keep in-run corpus synchronized
        const idx = corpus.allPosts.findIndex((p) => p.id === merged.id);
        if (idx !== -1) corpus.allPosts[idx] = merged;
        for (const h of evalRes.urlHashes) corpus.uniqueIndex.urlHashes[h] = merged.id;
        if (candidate.pdfSha256) corpus.uniqueIndex.pdfHashes[candidate.pdfSha256] = merged.id;
        committedMutationsThisRun++;
      } else if (!dryRun) {
        ensurePreMutationBackup();
        const prop: ReviewQueueItem = {
          id: propId,
          kind: 'update_proposal',
          postId: merged.id,
          title: candidate.title,
          category: merged.category,
          sourceId: candidate.sourceId,
          sourceUrl: candidate.officialLink,
          officialNotificationUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          validationFlags: candidate.uncertainReasons.length
            ? candidate.uncertainReasons
            : updateSmartGate.failedChecks.length > 0
            ? updateSmartGate.failedChecks.slice(0, 3)
            : ['Draft-Only mode active — review amendment before applying'],
          shortInfo: `${changes.join(' | ')}`,
          lastDate: candidate.lastDate,
          sourceExcerpt: candidate.sourceExcerpt,
          reviewStatus: 'unreviewed',
          status: 'pending',
          detectedAt: now.toISOString(),
        };
        upsertReviewQueueItem(prop);

        // Synchronize in-run corpus reviewQueue maps immediately so same-run duplicates are caught too
        const notifHash = hashNormalizedUrl(candidate.officialNotificationUrl);
        const rqFp: ReviewQueueFingerprintRecord = {
          id: propId,
          kind: 'update_proposal',
          status: 'pending',
          postId: merged.id,
          pdfSha256: candidate.pdfSha256,
          resolvedPdfHashes: candidate.pdfSha256 ? [candidate.pdfSha256.toLowerCase()] : [],
          officialUrl: candidate.officialNotificationUrl,
        };
        if (notifHash) {
          corpus.reviewQueueUrls.add(notifHash);
          const urlList = corpus.reviewQueueByUrlHash?.get(notifHash) || [];
          urlList.push(rqFp);
          corpus.reviewQueueByUrlHash?.set(notifHash, urlList);
        }
        const postList = corpus.reviewQueueByPostId?.get(merged.id.toLowerCase()) || [];
        postList.push(rqFp);
        corpus.reviewQueueByPostId?.set(merged.id.toLowerCase(), postList);
        if (candidate.pdfSha256) {
          const normSha = candidate.pdfSha256.toLowerCase();
          corpus.reviewQueuePdfHashes?.set(normSha, rqFp);
          corpus.allKnownPdfHashes?.set(normSha, {
            id: merged.id,
            source: 'review_queue',
            status: 'update_proposal:pending',
          });
        }

        draftItems.push({
          postId: merged.id,
          title: candidate.title,
          category: merged.category,
          noticeCategoryLabel: candidate.noticeCategoryLabel,
          org: candidate.org,
          stage: candidate.stage,
          postDate: candidate.postDate,
          publishedDateSource: candidate.publishedDateSource,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          officialUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          reason: `Queued update for manual review (${changes.join('; ')})`,
          changes,
          action: 'draft',
          dryRunSimulated: false,
        });
        continue;
      } else if (activePublishMode !== 'smart_auto_publish' || !updateSmartGate.eligible) {
        // Dry Run with Auto-Publish OFF: report as simulated draft update proposal (not saved)
        draftItems.push({
          postId: merged.id,
          title: candidate.title,
          category: merged.category,
          noticeCategoryLabel: candidate.noticeCategoryLabel,
          org: candidate.org,
          stage: candidate.stage,
          postDate: candidate.postDate,
          publishedDateSource: candidate.publishedDateSource,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          officialUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          reason: smartPreview(updateSmartGate, candidate),
          changes,
          action: 'draft',
          dryRunSimulated: true,
        });
        continue;
      }

      updatedItems.push({
        postId: merged.id,
        title: candidate.title,
        category: merged.category,
        noticeCategoryLabel: candidate.noticeCategoryLabel,
        org: candidate.org,
        stage: candidate.stage,
        postDate: candidate.postDate,
        documentDate: candidate.documentDate,
        officialPublicationDate: candidate.officialPublicationDate,
        examinationDate: candidate.eventDate,
        deadlineDate: candidate.lastDate,
        publishedDateSource: candidate.publishedDateSource,
        sourceId: candidate.sourceId,
        sourceName: candidate.sourceName,
        officialUrl: candidate.officialNotificationUrl,
        pdfSha256: candidate.pdfSha256,
        confidence: candidate.confidence,
        reason: dryRun ? `Simulated update (Dry Run — not saved; ${evalRes.reason})` : evalRes.reason,
        changes,
        action: 'updated',
        dryRunSimulated: dryRun,
      });
      continue;
    }

    // New post OR genuinely new examination stage (Rule 5)
    // Run strict Automated Article Quality Gate before deciding Draft vs Publish
    const draftPreviewPost = buildSarkariItemFromCandidate({
      slug: evalRes.proposedSlug,
      candidate,
      publicationStatus: 'draft',
      relatedParentPostId: evalRes.relatedParentPostId,
      now,
    });
    const qualityGate = validateAutomatedArticleQuality({
      title: draftPreviewPost.title,
      shortInfo: draftPreviewPost.shortInfo,
      summary: draftPreviewPost.summary,
      eligibility: draftPreviewPost.eligibility,
      postDate: draftPreviewPost.postDate,
      startDate: draftPreviewPost.startDate,
      lastDate: draftPreviewPost.lastDate,
      officialLink: draftPreviewPost.officialLink,
      officialNotificationUrl: draftPreviewPost.officialNotificationUrl,
      howToApply: draftPreviewPost.howToApply,
      documentsRequired: draftPreviewPost.documentsRequired,
      faq: draftPreviewPost.faq,
      sourceExcerpt: draftPreviewPost.sourceExcerpt,
      minAllowedPostDateDdMmYyyy: '11/12/2026',
    });
    const qualityFlags = [...qualityGate.errors, ...qualityGate.warnings];
    const dedupReviewFlags = evalRes.manualDedupReviewFlag
      ? [
          evalRes.suspectedSimilarityScore == null ? evalRes.reason : `Manual similarity review: ${Math.round((evalRes.suspectedSimilarityScore || 0) * 100)}% overlap with "${evalRes.suspectedSimilarPostId}" (different URL/PDF — preserved as draft)`,
        ]
      : [];
    const combinedUncertainReasons = Array.from(
      new Set([...candidate.uncertainReasons, ...qualityFlags, ...dedupReviewFlags])
    );

    const articleWordCount = [
      draftPreviewPost.title,
      draftPreviewPost.shortInfo,
      draftPreviewPost.summary,
      ...(draftPreviewPost.howToApply || []),
      ...(draftPreviewPost.documentsRequired || []),
      ...(draftPreviewPost.faq || []).map((f) => `${f.question} ${f.answer}`),
    ]
      .filter(Boolean)
      .join(' ')
      .split(/\s+/)
      .filter(Boolean).length;

    const smartGate = evaluateSmartAutoPublishEligibility({
      candidate,
      qualityGate,
      evalRes,
      brokenLinkUrls: brokenLinkUrlSet, oversizedUrls,
      settings: dryRun ? { ...settings, publishMode: 'smart_auto_publish', autoPublishEnabled: true } : settings,
      combinedUncertainReasons,
      articleWordCount,
    });

    const willAutoPublish = smartGate.eligible && activePublishMode === 'smart_auto_publish';
    const publicationStatus: 'published' | 'draft' = willAutoPublish ? 'published' : 'draft';

    const draftGateSummary =
      combinedUncertainReasons.length > 0
        ? combinedUncertainReasons.join('; ')
        : activePublishMode === 'smart_auto_publish' && smartGate.failedChecks.length > 0
        ? smartGate.failedChecks.join('; ')
        : undefined;

    const newPost =
      publicationStatus === 'draft'
        ? {
            ...draftPreviewPost,
            editorialNotes: draftGateSummary
              ? `Auto-Sync Draft Gate: ${draftGateSummary}`
              : draftPreviewPost.editorialNotes,
          }
        : buildSarkariItemFromCandidate({
            slug: evalRes.proposedSlug,
            candidate,
            publicationStatus,
            relatedParentPostId: evalRes.relatedParentPostId,
            now,
          });

    if (!dryRun) {
      ensurePreMutationBackup();
      const commitRes = await commitAutoSyncPostAtomic({
        mode: 'insert',
        post: newPost,
        urlHashes: evalRes.urlHashes,
        pdfSha256: candidate.pdfSha256,
        compositeKeys: evalRes.compositeKeys,
      });

      if (!commitRes.committed) {
        duplicateItems.push({
          postId: commitRes.conflictPostId,
          title: candidate.title,
          category: candidate.category,
          noticeCategoryLabel: candidate.noticeCategoryLabel,
          org: candidate.org,
          stage: candidate.stage,
          postDate: candidate.postDate,
          publishedDateSource: candidate.publishedDateSource,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          officialUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          reason: commitRes.conflictReason || 'Database uniqueness conflict',
          action: 'duplicate_skipped',
          dryRunSimulated: false,
        });
        continue;
      }

      if (publicationStatus === 'draft') {
        const newDraftQueueId = `draft_${newPost.id}`;
        upsertReviewQueueItem({
          id: newDraftQueueId,
          kind: 'new_draft',
          postId: newPost.id,
          title: newPost.title,
          category: newPost.category,
          sourceId: candidate.sourceId,
          sourceUrl: candidate.officialLink,
          officialNotificationUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          validationFlags:
            combinedUncertainReasons.length > 0
              ? combinedUncertainReasons
              : activePublishMode === 'smart_auto_publish' && smartGate.failedChecks.length > 0
              ? smartGate.failedChecks
              : ['Draft-Only mode active — ready for staff review & publish'],
          shortInfo: newPost.shortInfo,
          eligibility: newPost.eligibility,
          lastDate: newPost.lastDate,
          sourceExcerpt: candidate.sourceExcerpt,
          reviewStatus: 'unreviewed',
          status: 'pending',
          detectedAt: now.toISOString(),
        });

        // Synchronize in-run corpus reviewQueue maps for new_draft too
        const notifHash = hashNormalizedUrl(candidate.officialNotificationUrl);
        const rqFp: ReviewQueueFingerprintRecord = {
          id: newDraftQueueId,
          kind: 'new_draft',
          status: 'pending',
          postId: newPost.id,
          pdfSha256: candidate.pdfSha256,
          resolvedPdfHashes: candidate.pdfSha256 ? [candidate.pdfSha256.toLowerCase()] : [],
          officialUrl: candidate.officialNotificationUrl,
        };
        if (notifHash) {
          corpus.reviewQueueUrls.add(notifHash);
          const urlList = corpus.reviewQueueByUrlHash?.get(notifHash) || [];
          urlList.push(rqFp);
          corpus.reviewQueueByUrlHash?.set(notifHash, urlList);
        }
        const postList = corpus.reviewQueueByPostId?.get(newPost.id.toLowerCase()) || [];
        postList.push(rqFp);
        corpus.reviewQueueByPostId?.set(newPost.id.toLowerCase(), postList);
        if (candidate.pdfSha256) {
          const normSha = candidate.pdfSha256.toLowerCase();
          corpus.reviewQueuePdfHashes?.set(normSha, rqFp);
          corpus.allKnownPdfHashes?.set(normSha, {
            id: newPost.id,
            source: 'review_queue',
            status: 'new_draft:pending',
            post: newPost,
          });
        }
      }
      committedMutationsThisRun++;
      if (publicationStatus === 'published') {
        enqueuePublishedArticleForSocial({
          article: newPost,
          triggerSource: 'auto_sync',
          isFirstPublish: true,
          actor: 'Auto-Sync Updater',
        }).catch((err: any) => {
          console.warn('[SocialQueue] Auto-Sync enqueue warning:', err?.message || err);
        });
      }
    }

    // Update in-run corpus so later items in the SAME run (even in dry-run!) catch cross-portal duplicates
    corpus.allPosts.unshift(newPost);
    corpus.uniqueIndex.slugs[newPost.id.toLowerCase()] = newPost.id;
    for (const h of evalRes.urlHashes) corpus.uniqueIndex.urlHashes[h] = newPost.id;
    if (candidate.pdfSha256) corpus.uniqueIndex.pdfHashes[candidate.pdfSha256.toLowerCase()] = newPost.id;
    for (const ck of evalRes.compositeKeys) corpus.uniqueIndex.compositeKeys[ck] = newPost.id;

    const logEntry: AutoSyncItemLog = {
      postId: newPost.id,
      title: newPost.title,
      category: newPost.category,
      noticeCategoryLabel: candidate.noticeCategoryLabel,
      org: candidate.org,
      stage: candidate.stage,
      postDate: candidate.postDate,
      documentDate: candidate.documentDate,
      officialPublicationDate: candidate.officialPublicationDate,
      examinationDate: candidate.eventDate,
      deadlineDate: candidate.lastDate,
      publishedDateSource: candidate.publishedDateSource,
      sourceId: candidate.sourceId,
      sourceName: candidate.sourceName,
      officialUrl: candidate.officialNotificationUrl,
      pdfSha256: candidate.pdfSha256,
      confidence: candidate.confidence,
      reason: dryRun
        ? smartPreview(smartGate, candidate)
        : publicationStatus === 'draft'
        ? draftGateSummary
          ? `Saved as draft (review gate: ${draftGateSummary.slice(0, 140)})`
          : 'Saved as draft (Draft-Only mode active)'
        : `Smart Auto-Published (passed all 9 checks; ${evalRes.reason})`,
      action: publicationStatus === 'published' ? 'published' : 'draft',
      dryRunSimulated: dryRun,
    };

    if (publicationStatus === 'published') publishedItems.push(logEntry);
    else draftItems.push(logEntry);
  }

  const completedAt = new Date().toISOString();
  const sourcesTotalExtracting = sourcesDirectExtracted + sourcesCentralFallback;
  // NEVER count central fallback success as direct portal success!
  const sourcesExtracted = sourcesDirectExtracted;
  const sourcesSucceeded = sourcesDirectExtracted;
  const nonRestrictedFailures = failedSources.filter((f) => !f.restricted);
  const status: AutoSyncRunRecord['status'] =
    sourcesTotalExtracting === 0 && targetSourcesCount > 0
      ? 'failed'
      : nonRestrictedFailures.length > 0 ||
        reachableEmptySources.length > 0 ||
        sourcesCentralFallback > 0 ||
        diagnostics.length > 0
      ? 'partial'
      : 'ok';

  // Phase 8: Plain-English explanation whenever a run completes as "partial" or "failed"
  const partialReasonParts: string[] = [];
  if (nonRestrictedFailures.length > 0) partialReasonParts.push(`${nonRestrictedFailures.length} portal failure(s)`);
  if (sourcesCentralFallback > 0) partialReasonParts.push(`${sourcesCentralFallback} served via central fallback`);
  if (reachableEmptySources.length > 0) partialReasonParts.push(`${reachableEmptySources.length} reachable-empty feed(s)`);
  if (sourcesRestricted > 0) partialReasonParts.push(`${sourcesRestricted} restricted`);
  if (sizeIssues.length) partialReasonParts.push(sizeIssues.length + ' PDF(s) above size limit, manual review required');
  if (ocrIssues.length) partialReasonParts.push(ocrIssues.length + ' scanned PDF(s) need OCR review');
  if (brokenLinks.length > 0) partialReasonParts.push(`${brokenLinks.length} broken/timed-out link(s)`);
  if (sourcesLoginOnly > 0) partialReasonParts.push(`${sourcesLoginOnly} verified login-only portal(s) excluded from feeds`);
  const partialReason =
    status === 'ok'
      ? sourcesLoginOnly > 0
        ? `All active notice feeds extracted directly (${sourcesLoginOnly} verified login-only portal(s) skipped cleanly)`
        : 'All monitored notice feeds extracted directly with zero errors'
      : partialReasonParts.join('; ');

  const triggerLabel = formatAutoSyncTriggerLabel(trigger);
  const newlyDiscoveredCount = publishedItems.length + updatedItems.length + draftItems.length;
  const previouslyProcessedCount = duplicateItems.length;

  const runRecord: AutoSyncRunRecord = {
    id: runId,
    startedAt,
    completedAt,
    durationMs: Date.now() - startedAtMs,
    trigger,
    triggerLabel,
    publishMode: activePublishMode,
    dryRun,
    isPartialRetry: Boolean(isPartialRetry),
    slotKey,
    status,
    partialReason,
    windowStartIso,
    windowEndIso,
    sourcesChecked: targetSourcesCount,
    sourcesDirectExtracted,
    sourcesCentralFallback,
    sourcesTotalExtracting,
    sourcesExtracted,
    sourcesReachableNoNotices,
    sourcesLoginOnly,
    sourcesRestricted,
    sourcesSucceeded,
    sourcesFailed: nonRestrictedFailures.length,
    rawLinksDiscovered,
    rawLinksBeforeFallbackDedup: rawLinksBeforeFallbackDedup ?? rawLinksDiscovered,
    uniqueVerifiedNoticesCount: uniqueVerifiedNoticeKeys.size,
    newlyDiscoveredCount,
    previouslyProcessedCount,
    candidatesExtracted: validWindowCandidatesCount,
    publishedCount: publishedItems.length,
    updatedCount: updatedItems.length,
    draftsCount: draftItems.length,
    simulatedDraftCandidatesCount: dryRun ? draftItems.length : 0,
    actualDraftsSavedCount: dryRun ? 0 : draftItems.length,
    duplicatesSkippedCount: duplicateItems.length,
    deferredRetriesQueuedCount,
    publishedItems: publishedItems.slice(0, 50),
    updatedItems: updatedItems.slice(0, 50),
    draftItems: draftItems.slice(0, 50),
    duplicateItems: duplicateItems.slice(0, 50),
    failedSources: nonRestrictedFailures.slice(0, 60),
    restrictedSources: restrictedSources.slice(0, 60),
    reachableEmptySources: reachableEmptySources.slice(0, 60),
    centralFallbackSources: centralFallbackSources.slice(0, 60),
    loginOnlySources: loginOnlySources.slice(0, 20),
    brokenLinks: brokenLinks.slice(0, 50),
    repeatedInRunCount,
    sizeIssues: sizeIssues.slice(0, 50),
    ocrIssues: ocrIssues.slice(0, 50),
    backupPath: backupCreatedPath || undefined,
    storageMode: 'db.json',
  };

  const prior=priorLiveRuns.find(r=>!r.isPartialRetry);
  const v7=report(Object.values(sourceHealth||{}).filter(h=>h.lastRunId===runId),
    {ocrIssues,brokenLinks,sizeIssues},(prior as any)?.v7?.active);
  Object.assign(runRecord,{v7});
  // Save portal diagnostic health on BOTH live runs and dry runs (dry runs & central fallbacks preserve lastDirectSuccessAt untouched)
  if (sourceHealth) {
    saveAutoSyncSourceHealth(sourceHealth);
  }

  addAutoSyncRunRecord(runRecord);

  // Update cumulative persistent state (never advance lastSuccessfulScanAt during dry runs!)
  const prevState = getAutoSyncState();
  const isScheduledAutoTrigger = trigger === 'scheduled_ist' || trigger === 'external_cron';
  const scanHadSuccess = !dryRun && sourcesTotalExtracting > 0;
  saveAutoSyncState({
    ...prevState,
    lastScanAt: completedAt,
    lastDryRunAt: dryRun ? completedAt : prevState.lastDryRunAt,
    lastSuccessfulScanAt:
      scanHadSuccess && (!isPartialRetry || !prevState.lastSuccessfulScanAt)
        ? completedAt
        : prevState.lastSuccessfulScanAt,
    lastSuccessfulAutoScanAt:
      scanHadSuccess && isScheduledAutoTrigger ? completedAt : prevState.lastSuccessfulAutoScanAt,
    lastSuccessfulAutoTrigger:
      scanHadSuccess && isScheduledAutoTrigger ? trigger : prevState.lastSuccessfulAutoTrigger,
    lastScheduledSlotKey:
      scanHadSuccess && slotKey ? slotKey : prevState.lastScheduledSlotKey,
    totalAutoPublished: prevState.totalAutoPublished + (dryRun ? 0 : publishedItems.length),
    totalAutoUpdated: prevState.totalAutoUpdated + (dryRun ? 0 : updatedItems.length),
    totalDuplicatesSkipped: prevState.totalDuplicatesSkipped + duplicateItems.length,
    totalDraftsQueued: prevState.totalDraftsQueued + (dryRun ? 0 : draftItems.length),
  });

  // Requirement 9: Persistent Admin Dashboard notifications + optional owner WhatsApp alert
  // (Skipped on dry runs so dry runs never spam alerts or pollute unread inbox)
  if (!dryRun) {
    if (!isPartialRetry && v7.changes.length) {
      addAutoSyncNotification({severity:status==='failed'?'error':v7.changes.every(c=>c.startsWith('Recovered'))?'info':'warning',
        type:'scan_failed',title:v7.changes.length+' source or document status changes',
        message:v7.changes.slice(0,3).join(' • '),details:v7.changes,runId});

      if (isScheduledAutoTrigger && status === 'failed') {
        dispatchOwnerWhatsAppAlert({
          type: 'failure',
          cooldownKey: `autosync_fail_${completedAt.slice(0, 10)}`,
          message: `CSC DOST Auto-Sync failed: ${nonRestrictedFailures.length}/${targetSourcesCount} portals unreachable. Check Admin Dashboard: ${STAFF_REVIEW_URL}`,
          now,
        }).catch(() => {});
      }
    }

    const totalNewOrUpdated = publishedItems.length + updatedItems.length + draftItems.length;
    if (totalNewOrUpdated > 0) {
      addAutoSyncNotification({
        severity: 'info',
        type: 'new_posts',
        title: `Auto-Sync Found ${totalNewOrUpdated} New Official Update${totalNewOrUpdated === 1 ? '' : 's'}`,
        message: `Published: ${publishedItems.length} • Updated: ${updatedItems.length} • Drafts queued: ${draftItems.length} • Duplicates skipped: ${duplicateItems.length}.`,
        runId,
        details: [...publishedItems, ...updatedItems, ...draftItems]
          .slice(0, 8)
          .map((item) => `[${item.category}] ${item.title}`),
      });

      if (isScheduledAutoTrigger) {
        dispatchOwnerWhatsAppAlert({
          type: 'summary',
          message: `CSC DOST Auto-Sync: ${publishedItems.length} published, ${updatedItems.length} updated, ${draftItems.length} drafts, ${nonRestrictedFailures.length} failed, ${sourcesCentralFallback} fallback. Review: ${STAFF_REVIEW_URL}`,
          summaryCounts: {
            newDrafts: draftItems.length + publishedItems.length,
            updateProposals: updatedItems.length,
            carefulReview: draftItems.length,
            sourcesFailing: nonRestrictedFailures.length,
          },
          now,
        }).catch(() => {});
      }
    }


  }

  return runRecord;
}

/**
 * Computes the next scheduled IST scan slot (08:00 AM, 02:00 PM, or 08:00 PM IST).
 */
export function getNextScheduledIstSlotInfo(now: Date = new Date()): {
  scheduleHoursIst: number[];
  nextSlotIstLabel: string;
  nextSlotIso: string;
} {
  const settings = getAutoSyncSettings();
  const hours = [...(settings.scheduleHoursIst || [8, 14, 20])].sort((a, b) => a - b);
  const istNow = new Date(now.getTime() + 19_800_000);
  const curHour = istNow.getUTCHours();
  const curMin = istNow.getUTCMinutes();

  let targetDayOffset = 0;
  let targetHour = hours[0];
  const upcomingToday = hours.find((h) => h > curHour || (h === curHour && curMin < 1));
  if (upcomingToday !== undefined) {
    targetHour = upcomingToday;
  } else {
    targetDayOffset = 1;
    targetHour = hours[0];
  }

  const nextIstUtcMs =
    Date.UTC(
      istNow.getUTCFullYear(),
      istNow.getUTCMonth(),
      istNow.getUTCDate() + targetDayOffset,
      targetHour,
      0,
      0
    ) - 19_800_000;

  const ampm = targetHour >= 12 ? 'PM' : 'AM';
  const h12 = targetHour % 12 === 0 ? 12 : targetHour % 12;
  const nextIstDate = new Date(nextIstUtcMs + 19_800_000);
  const dateLabel = `${String(nextIstDate.getUTCDate()).padStart(2, '0')}/${String(nextIstDate.getUTCMonth() + 1).padStart(2, '0')}/${nextIstDate.getUTCFullYear()}`;

  return {
    scheduleHoursIst: hours,
    nextSlotIstLabel: `${dateLabel} at ${String(h12).padStart(2, '0')}:00 ${ampm} IST`,
    nextSlotIso: new Date(nextIstUtcMs).toISOString(),
  };
}

/**
 * Evaluates whether the current IST timestamp falls inside an unexecuted scheduled slot
 * (08:00, 14:00, or 20:00 IST, with a 90-minute missed-slot recovery window so restarts or
 * overlapping manual scans never silently drop a scheduled slot).
 */
export function evaluateScheduledIstSlot(
  now: Date = new Date(),
  scheduledHours: number[] = [8, 14, 20],
  lastScheduledSlotKey = '',
  recoveryWindowMinutes = 90
): { shouldRun: boolean; slotKey: string; istHour: number; istMinute: number; minutesPastSlot: number; isRecovery: boolean } {
  const ist = new Date(now.getTime() + 19_800_000);
  const dateKey = ist.toISOString().slice(0, 10);
  const istHour = ist.getUTCHours();
  const istMinute = ist.getUTCMinutes();
  const currentTotalMin = istHour * 60 + istMinute;

  const sortedHours = [...scheduledHours].sort((a, b) => a - b);
  let matchedHour: number | null = null;
  let minutesPastSlot = 9999;

  for (const h of sortedHours) {
    const diff = currentTotalMin - h * 60;
    if (diff >= 0 && diff < recoveryWindowMinutes && diff < minutesPastSlot) {
      matchedHour = h;
      minutesPastSlot = diff;
    }
  }

  if (matchedHour === null) {
    const fallbackSlotKey = `${dateKey}-${String(istHour).padStart(2, '0')}-IST`;
    return {
      shouldRun: false,
      slotKey: fallbackSlotKey,
      istHour,
      istMinute,
      minutesPastSlot: -1,
      isRecovery: false,
    };
  }

  const slotKey = `${dateKey}-${String(matchedHour).padStart(2, '0')}-IST`;
  const shouldRun = lastScheduledSlotKey !== slotKey;

  return {
    shouldRun,
    slotKey,
    istHour,
    istMinute,
    minutesPastSlot,
    isRecovery: minutesPastSlot >= 5,
  };
}

function appendSkippedSlotLog(entry: AutoSyncSkippedSlotLog): void {
  const state = getAutoSyncState();
  const prev = Array.isArray(state.skippedSlotLogs) ? state.skippedSlotLogs : [];
  saveAutoSyncState({
    ...state,
    skippedSlotLogs: [entry, ...prev].slice(0, 25),
  });
}

export interface ScheduledOverlapDecision {
  accepted: boolean;
  started: boolean;
  queued: boolean;
  coalesced: boolean;
  alreadyRunning: boolean;
  slotKey: string;
  trigger: 'external_cron' | 'scheduled_ist';
  triggerLabel: string;
  reason: string;
  jobId?: string;
  job?: ReturnType<typeof sanitizeJobForApi>;
  queuedScan?: AutoSyncQueuedScan;
}

/**
 * Reliable overlap-safe scheduler & Hostinger Cron entrypoint (Deliverable 6):
 * - Prevents duplicate concurrent scans.
 * - If a Manual FULL LIVE scan is already running (e.g. started 1:55 PM IST overlapping 2:00 PM Cron)
 *   or completed within the last 35 minutes, coalesces the slot cleanly and records the reason.
 * - If a Dry Run or Partial Retry is running when Cron arrives, queues the scheduled live scan in persistent
 *   state so it launches automatically the moment the active Dry Run/Retry completes!
 * - Recovers missed slots automatically within a 90-minute IST window if a prior scan failed or Hostinger restarted.
 */
export function handleScheduledTriggerWithOverlap(params: {
  trigger: 'external_cron' | 'scheduled_ist';
  now?: Date;
  fetchImpl?: typeof fetch;
  onCompleted?: (run: AutoSyncRunRecord) => void;
}): ScheduledOverlapDecision {
  const now = params.now || new Date();
  const nowIso = now.toISOString();
  const trigger = params.trigger;
  const triggerLabel = formatAutoSyncTriggerLabel(trigger);
  const settings = getAutoSyncSettings();
  const state = getAutoSyncState();
  const scheduledHours = settings.scheduleHoursIst || [8, 14, 20];
  const evaluation = evaluateScheduledIstSlot(now, scheduledHours, state.lastScheduledSlotKey || '', 90);
  const slotKey = evaluation.slotKey;

  if (trigger === 'external_cron') {
    saveAutoSyncState({
      ...getAutoSyncState(),
      lastCronTriggerAt: nowIso,
    });
  }

  // Phase 11: Respect admin "Pause Automation" mode cleanly without disrupting cron endpoint health
  if (settings.publishMode === 'paused') {
    const reason = `Automation paused by admin (publishMode = paused) — skipped scheduled ${triggerLabel} slot ${slotKey}`;
    appendSkippedSlotLog({
      timestamp: nowIso,
      slotKey,
      trigger,
      triggerLabel,
      action: 'skipped_duplicate_slot',
      reason,
    });
    return {
      accepted: true,
      started: false,
      queued: false,
      coalesced: false,
      alreadyRunning: false,
      slotKey,
      trigger,
      triggerLabel,
      reason,
    };
  }

  // 1. Duplicate slot guard: if this exact scheduled IST slot already ran/coalesced, skip cleanly
  const isInsideScheduledWindow = evaluation.minutesPastSlot >= 0;
  if (isInsideScheduledWindow && state.lastScheduledSlotKey === slotKey) {
    const reason = `Scheduled slot ${slotKey} was already satisfied (duplicate trigger skipped)`;
    appendSkippedSlotLog({
      timestamp: nowIso,
      slotKey,
      trigger,
      triggerLabel,
      action: 'skipped_duplicate_slot',
      reason,
    });
    return {
      accepted: true,
      started: false,
      queued: false,
      coalesced: false,
      alreadyRunning: false,
      slotKey,
      trigger,
      triggerLabel,
      reason,
    };
  }

  // 2. Check if another scan job is currently active
  const existing = getResumableAutoSyncJob();
  if (existing) {
    if (activeBackgroundJobId !== existing.jobId) {
      resumeBackgroundAutoSyncJob(existing.jobId, params.fetchImpl);
    }
    const existingLabel = existing.triggerLabel || formatAutoSyncTriggerLabel(existing.trigger);
    const isExistingFullLiveScan = !existing.dryRun && !existing.isPartialRetry;

    if (isExistingFullLiveScan) {
      // Example: Manual full scan started at 1:55 PM IST and is still running at 2:00 PM Hostinger Cron!
      // Coalesce cleanly instead of launching a redundant duplicate full scan.
      const reason = `Slot ${slotKey} coalesced with active ${existingLabel} full scan (job ${existing.jobId}, ${existing.scannedPortals}/${existing.totalPortals} portals)`;
      const curState = getAutoSyncState();
      saveAutoSyncState({
        ...curState,
        lastScheduledSlotKey: isInsideScheduledWindow ? slotKey : curState.lastScheduledSlotKey,
        queuedScheduledScan: null,
        skippedSlotLogs: [
          {
            timestamp: nowIso,
            slotKey,
            trigger,
            triggerLabel,
            action: 'coalesced_recent_full_scan' as const,
            reason,
            activeJobId: existing.jobId,
          },
          ...(curState.skippedSlotLogs || []),
        ].slice(0, 25),
      });
      return {
        accepted: true,
        started: false,
        queued: false,
        coalesced: true,
        alreadyRunning: true,
        slotKey,
        trigger,
        triggerLabel,
        reason,
        jobId: existing.jobId,
        job: sanitizeJobForApi(existing),
      };
    }

    // Active job is a Dry Run or Partial Retry — do NOT drop the scheduled live scan!
    // Persist it to queuedScheduledScan so it starts automatically as soon as the Dry Run/Retry ends.
    const reason = `${triggerLabel} (${slotKey}) queued to run immediately after active ${existingLabel} job (${existing.jobId}) finishes`;
    const queuedScan: AutoSyncQueuedScan = {
      trigger,
      triggerLabel,
      slotKey,
      requestedAt: nowIso,
      reason,
    };
    const curState = getAutoSyncState();
    saveAutoSyncState({
      ...curState,
      queuedScheduledScan: queuedScan,
      skippedSlotLogs: [
        {
          timestamp: nowIso,
          slotKey,
          trigger,
          triggerLabel,
          action: 'queued_after_active' as const,
          reason,
          activeJobId: existing.jobId,
        },
        ...(curState.skippedSlotLogs || []),
      ].slice(0, 25),
    });
    return {
      accepted: true,
      started: false,
      queued: true,
      coalesced: false,
      alreadyRunning: true,
      slotKey,
      trigger,
      triggerLabel,
      reason,
      jobId: existing.jobId,
      job: sanitizeJobForApi(existing),
      queuedScan,
    };
  }

  // 3. Check if a FULL LIVE scan completed very recently (within 35 minutes) covering this same scheduled window
  const recentRuns = getAutoSyncRuns(10);
  const recentFullLiveRun = recentRuns.find(
    (r) =>
      !r.dryRun &&
      !r.isPartialRetry &&
      r.status !== 'failed' &&
      r.sourcesChecked >= 20 &&
      now.getTime() - Date.parse(r.completedAt) >= 0 &&
      now.getTime() - Date.parse(r.completedAt) <= 35 * 60 * 1000
  );
  if (isInsideScheduledWindow && recentFullLiveRun) {
    const minsAgo = Math.max(1, Math.round((now.getTime() - Date.parse(recentFullLiveRun.completedAt)) / 60000));
    const recentLabel = recentFullLiveRun.triggerLabel || formatAutoSyncTriggerLabel(recentFullLiveRun.trigger);
    const reason = `Slot ${slotKey} coalesced: ${recentLabel} full scan (${recentFullLiveRun.id}) already completed ${minsAgo} min ago`;
    const curState = getAutoSyncState();
    saveAutoSyncState({
      ...curState,
      lastScheduledSlotKey: slotKey,
      queuedScheduledScan: null,
      skippedSlotLogs: [
        {
          timestamp: nowIso,
          slotKey,
          trigger,
          triggerLabel,
          action: 'coalesced_recent_full_scan' as const,
          reason,
        },
        ...(curState.skippedSlotLogs || []),
      ].slice(0, 25),
    });
    return {
      accepted: true,
      started: false,
      queued: false,
      coalesced: true,
      alreadyRunning: false,
      slotKey,
      trigger,
      triggerLabel,
      reason,
    };
  }

  // 4. Launch scheduled live scan now (recording missed-slot recovery if > 5 minutes past scheduled slot)
  const curState = getAutoSyncState();
  const nextLogs = [...(curState.skippedSlotLogs || [])];
  if (evaluation.isRecovery) {
    nextLogs.unshift({
      timestamp: nowIso,
      slotKey,
      trigger,
      triggerLabel,
      action: 'recovered_missed_slot',
      reason: `Recovered missed scheduled slot ${slotKey} (${evaluation.minutesPastSlot} min after scheduled hour)`,
    });
  }
  saveAutoSyncState({
    ...curState,
    lastScheduledSlotKey: isInsideScheduledWindow ? slotKey : curState.lastScheduledSlotKey,
    queuedScheduledScan: null,
    skippedSlotLogs: nextLogs.slice(0, 25),
  });

  const startedRes = startBackgroundAutoSyncJob({
    trigger,
    dryRun: false,
    slotKey,
    fetchImpl: params.fetchImpl,
    onCompleted: params.onCompleted || registeredJobCompletedCallback || undefined,
  });

  return {
    accepted: true,
    started: startedRes.started,
    queued: false,
    coalesced: false,
    alreadyRunning: startedRes.alreadyRunning,
    slotKey,
    trigger,
    triggerLabel,
    reason: evaluation.isRecovery
      ? `Recovered missed slot ${slotKey} and started ${triggerLabel} background job`
      : `Started ${triggerLabel} background job for slot ${slotKey}`,
    jobId: startedRes.job.jobId,
    job: startedRes.job,
  };
}

/**
 * Checks if a scheduled scan was queued behind an overlapping Dry Run / Partial Retry and launches it immediately.
 */
export function drainQueuedScheduledScanIfReady(fetchImpl?: typeof fetch): ReturnType<typeof startBackgroundAutoSyncJob> | null {
  if (isAutoSyncRunning()) return null;
  const state = getAutoSyncState();
  const queued = state.queuedScheduledScan;
  if (!queued) return null;

  console.log(
    `[AutoSync] Launching queued ${queued.triggerLabel} scan for slot ${queued.slotKey} (requested at ${queued.requestedAt})`
  );
  saveAutoSyncState({
    ...state,
    lastScheduledSlotKey: queued.slotKey,
    queuedScheduledScan: null,
  });

  return startBackgroundAutoSyncJob({
    trigger: queued.trigger,
    dryRun: false,
    slotKey: queued.slotKey,
    fetchImpl,
    onCompleted: registeredJobCompletedCallback || undefined,
  });
}

/**
 * Starts (or attaches to) a persistent, resumable background scan job.
 * Returns immediately with a jobId (< 50ms) so Hostinger reverse proxies never time out.
 */
export function startBackgroundAutoSyncJob(options: {
  trigger: AutoSyncTriggerType;
  dryRun?: boolean;
  sourceIds?: string[];
  slotKey?: string;
  fetchImpl?: typeof fetch;
  onCompleted?: (run: AutoSyncRunRecord) => void;
}): {
  started: boolean;
  alreadyRunning: boolean;
  job: ReturnType<typeof sanitizeJobForApi>;
} {
  if (options.onCompleted) {
    registeredJobCompletedCallback = options.onCompleted;
  }

  // Prevent overlapping or duplicate scans (attach cleanly to existing live or resumable job)
  const existing = getResumableAutoSyncJob();
  if (existing) {
    if (activeBackgroundJobId !== existing.jobId) {
      resumeBackgroundAutoSyncJob(existing.jobId, options.fetchImpl);
    }
    return {
      started: false,
      alreadyRunning: true,
      job: sanitizeJobForApi(existing),
    };
  }

  const allSources = getAllVerifiedPortalSources();
  const validSourceSet = new Set(allSources.map((s) => s.id));
  const isPartialRetry = Boolean(Array.isArray(options.sourceIds) && options.sourceIds.length > 0);
  const targetSources = isPartialRetry
    ? allSources.filter((s) => options.sourceIds!.includes(s.id) && validSourceSet.has(s.id))
    : allSources.filter((s) => s.enabled);

  const dryRun = Boolean(options.dryRun || options.trigger === 'dry_run');
  const effectiveTrigger: AutoSyncTriggerType =
    options.trigger === 'manual' && isPartialRetry && !dryRun ? 'retry' : options.trigger;
  const triggerLabel = formatAutoSyncTriggerLabel(effectiveTrigger);
  const nowIso = new Date().toISOString();
  const jobId = `asjob_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const preAssignedRunId = `autosync_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const job: AutoSyncJobRecord = {
    jobId,
    status: 'queued',
    trigger: effectiveTrigger,
    triggerLabel,
    dryRun,
    isPartialRetry,
    slotKey: options.slotKey,
    requestedSourceIds: isPartialRetry ? targetSources.map((s) => s.id) : undefined,
    targetSourceIds: targetSources.map((s) => s.id),
    completedSourceIds: [],
    currentBatchSourceIds: [],
    currentPortalName: targetSources[0]?.name || 'Preparing scan…',
    totalPortals: targetSources.length,
    scannedPortals: 0,
    extractedCount: 0,
    directExtractedCount: 0,
    centralFallbackCount: 0,
    reachableEmptyCount: 0,
    restrictedCount: 0,
    failedCount: 0,
    noticesDiscovered: 0,
    publishedCount: 0,
    updatedCount: 0,
    draftsCount: 0,
    duplicatesSkippedCount: 0,
    estimatedRemainingSec: Math.max(5, Math.ceil(targetSources.length * 1.8)),
    startedAt: nowIso,
    updatedAt: nowIso,
    resumedCount: 0,
    runId: preAssignedRunId,
    partialFailedSources: [],
    partialRestrictedSources: [],
    partialReachableEmptySources: [],
    partialLoginOnlySources: [],
    partialCentralFallbackSources: [],
    partialBrokenLinks: [],
    partialCandidates: [],
  };

  upsertAutoSyncJob(job);
  console.log(
    `[AutoSync] Queued background job ${job.jobId} (trigger=${job.triggerLabel}, dryRun=${job.dryRun}, portals=${job.totalPortals})`
  );

  launchBackgroundJobWorker(job.jobId, options.fetchImpl);

  return {
    started: true,
    alreadyRunning: false,
    job: sanitizeJobForApi(job),
  };
}

export function resumeBackgroundAutoSyncJob(jobId: string, fetchImpl?: typeof fetch): boolean {
  if (activeBackgroundJobId === jobId) return true;
  const job = getAutoSyncJobById(jobId);
  if (!job || (job.status !== 'queued' && job.status !== 'running')) return false;

  const updated: AutoSyncJobRecord = {
    ...job,
    status: 'running',
    resumedCount: (job.resumedCount || 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  upsertAutoSyncJob(updated);
  console.log(
    `[AutoSync] Resuming background job ${job.jobId} from ${job.scannedPortals}/${job.totalPortals} portals (resume #${updated.resumedCount})`
  );
  launchBackgroundJobWorker(job.jobId, fetchImpl);
  return true;
}

export function cancelAutoSyncJob(jobId: string): ReturnType<typeof sanitizeJobForApi> | null {
  const job = getAutoSyncJobById(jobId);
  if (!job) return null;
  if (job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled') {
    return sanitizeJobForApi(job);
  }
  cancelRequestedJobIds.add(jobId);
  const cancelled: AutoSyncJobRecord = {
    ...job,
    status: 'cancelled',
    currentBatchSourceIds: [],
    currentPortalName: '',
    estimatedRemainingSec: 0,
    completedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastError: 'Cancelled by staff operator',
    partialCandidates: undefined,
  };
  upsertAutoSyncJob(cancelled);
  console.log(`[AutoSync] Cancelled background job ${jobId} at ${job.scannedPortals}/${job.totalPortals} portals`);
  return sanitizeJobForApi(cancelled);
}

export function getAutoSyncJobStatus(jobId: string): {
  job: ReturnType<typeof sanitizeJobForApi>;
  run?: AutoSyncRunRecord;
} | null {
  const job = getAutoSyncJobById(jobId);
  if (!job) return null;
  // Auto-heal if the job was queued/running on disk after a restart and no in-memory worker is processing it
  if ((job.status === 'queued' || job.status === 'running') && activeBackgroundJobId !== job.jobId) {
    resumeBackgroundAutoSyncJob(job.jobId);
  }
  return {
    job: sanitizeJobForApi(job),
  };
}

export function getActiveOrLatestAutoSyncJobs(): {
  activeJob: ReturnType<typeof sanitizeJobForApi> | null;
  recentJobs: Array<ReturnType<typeof sanitizeJobForApi>>;
} {
  const resumable = getResumableAutoSyncJob();
  if (resumable && activeBackgroundJobId !== resumable.jobId) {
    resumeBackgroundAutoSyncJob(resumable.jobId);
  }
  const jobs = getAutoSyncJobs(10);
  const activeRaw = jobs.find((j) => j.status === 'queued' || j.status === 'running') || null;
  return {
    activeJob: activeRaw ? sanitizeJobForApi(activeRaw) : null,
    recentJobs: jobs.map(sanitizeJobForApi),
  };
}

function launchBackgroundJobWorker(jobId: string, fetchImpl?: typeof fetch): void {
  if (activeBackgroundJobId === jobId) return;
  activeBackgroundJobId = jobId;
  activeBackgroundJobPromise = new Promise<void>((resolve) => {
    setImmediate(async () => {
      try {
        await processBackgroundJobBatches(jobId, fetchImpl || globalThis.fetch);
      } catch (err: any) {
        const msg = sanitizeAlertLogText(err?.message || 'Unexpected background worker failure');
        console.error(`[AutoSync] Background job ${jobId} failed:`, msg);
        const cur = getAutoSyncJobById(jobId);
        if (cur && (cur.status === 'queued' || cur.status === 'running')) {
          upsertAutoSyncJob({
            ...cur,
            status: 'failed',
            currentBatchSourceIds: [],
            currentPortalName: '',
            estimatedRemainingSec: 0,
            completedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            lastError: msg,
            partialCandidates: undefined,
          });
        }
      } finally {
        cancelRequestedJobIds.delete(jobId);
        if (activeBackgroundJobId === jobId) {
          activeBackgroundJobId = null;
          activeBackgroundJobPromise = null;
        }
        resolve();
        // Immediately drain any scheduled Hostinger Cron / IST scan queued while this Dry Run or Retry was running
        setImmediate(() => {
          try {
            drainQueuedScheduledScanIfReady(fetchImpl);
          } catch (drainErr: any) {
            console.warn('[AutoSync] Queued scan drain warning:', sanitizeAlertLogText(drainErr?.message || 'error'));
          }
        });
      }
    });
  });
}

async function processBackgroundJobBatches(jobId: string, fetchImpl: typeof fetch): Promise<void> {
  const allSources = getAllVerifiedPortalSources();
  const sourceById = new Map(allSources.map((s) => [s.id, s]));
  const allowedHosts = buildAllowedOfficialHostsSet(allSources);
  const runtimeCfg = getAutoSyncRuntimeConfig();
  // Phase 7: Continuous worker pool (eliminates lock-step batch stalling where 5 workers wait 400s for 1 slow portal!)
  const poolConcurrency = Math.max(2, Math.min(runtimeCfg.concurrency, 8));
  const sharedCtx = createRunScanSharedContext();

  let job = getAutoSyncJobById(jobId);
  if (!job || (job.status !== 'queued' && job.status !== 'running')) return;

  const runId = job.runId || `autosync_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const settings = getAutoSyncSettings();
  const startedAtMs = Date.parse(job.startedAt) || Date.now();
  const loopStartedAtMs = Date.now();
  const initialCompletedCount = job.completedSourceIds.length;
  const completedSet = new Set<string>(job.completedSourceIds || []);

  const failedSources: AutoSyncFailedSourceLog[] = [...(job.partialFailedSources || [])];
  const restrictedSources: AutoSyncFailedSourceLog[] = [...(job.partialRestrictedSources || [])];
  const reachableEmptySources: AutoSyncFailedSourceLog[] = [...(job.partialReachableEmptySources || [])];
  const centralFallbackSources: AutoSyncFailedSourceLog[] = [...(job.partialCentralFallbackSources || [])];
  const loginOnlySources: AutoSyncFailedSourceLog[] = [...(job.partialLoginOnlySources || [])];
  const brokenLinks: AutoSyncBrokenLinkLog[] = [...(job.partialBrokenLinks || [])];
  const extractedCandidates: ExtractedNoticeCandidate[] = [...((job.partialCandidates as ExtractedNoticeCandidate[]) || [])];
  const seenRawLinkUrls = new Set<string>();
  let rawLinksBeforeFallbackDedup = job.noticesDiscovered || 0;
  let sourcesLoginOnly = loginOnlySources.length;

  const normalizeBatchLinkKey = (rawUrl: string): string => {
    try {
      const u = new URL(rawUrl.trim());
      u.hash = '';
      return `${u.hostname.toLowerCase().replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}${u.search}`;
    } catch {
      return rawUrl.trim().toLowerCase();
    }
  };

  const remainingSources = job.targetSourceIds
    .filter((id) => !completedSet.has(id))
    .map((id) => sourceById.get(id))
    .filter((s): s is OfficialPortalSource => Boolean(s));

  const sourceHealth = getAutoSyncSourceHealth();
  const inFlightNames = new Map<string, string>();
  let lastError = job.lastError;
  let lastHttp = job.lastHttpStatus;
  let completedSinceFlush = 0;
  let lastFlushAtMs = Date.now();
  let cursor = 0;

  const flushJobCheckpoint = (force = false) => {
    const nowMs = Date.now();
    if (!force && completedSinceFlush < 4 && nowMs - lastFlushAtMs < 4000) return;
    completedSinceFlush = 0;
    lastFlushAtMs = nowMs;

    saveAutoSyncSourceHealth(sourceHealth);
    const scannedNow = completedSet.size;
    const processedThisSession = Math.max(1, scannedNow - initialCompletedCount);
    const remainingCount = Math.max(0, job!.totalPortals - scannedNow);
    const msPerPortal = (nowMs - loopStartedAtMs) / processedThisSession;
    const estimatedRemainingSec =
      remainingCount === 0 ? 0 : Math.max(1, Math.round((msPerPortal * remainingCount) / 1000));

    job = upsertAutoSyncJob({
      ...job!,
      status: 'running',
      runId,
      completedSourceIds: Array.from(completedSet),
      currentBatchSourceIds: Array.from(inFlightNames.keys()),
      currentPortalName: Array.from(inFlightNames.values()).slice(0, 4).join(' • ') || 'Finalizing…',
      scannedPortals: scannedNow,
      lastError,
      lastHttpStatus: lastHttp,
      estimatedRemainingSec,
      updatedAt: new Date().toISOString(),
      partialFailedSources: failedSources.slice(0, 60),
      partialRestrictedSources: restrictedSources.slice(0, 60),
      partialReachableEmptySources: reachableEmptySources.slice(0, 60),
      partialLoginOnlySources: loginOnlySources.slice(),
      partialCentralFallbackSources: centralFallbackSources.slice(0, 60),
      partialBrokenLinks: brokenLinks.slice(0, 50),
      partialCandidates: extractedCandidates.slice(0, 120),
    });

    console.log(
      `[AutoSync] Job ${jobId} progress: ${scannedNow}/${job.totalPortals} ` +
        `(direct=${job.directExtractedCount || 0}, fallback=${job.centralFallbackCount || 0}, empty=${job.reachableEmptyCount}, loginOnly=${sourcesLoginOnly}, restricted=${job.restrictedCount}, failed=${job.failedCount}, uniqueRawLinks=${job.noticesDiscovered})`
    );
  };

  job = upsertAutoSyncJob({
    ...job,
    status: 'running',
    runId,
    updatedAt: new Date().toISOString(),
  });

  const poolWorker = async () => {
    while (cursor < remainingSources.length) {
      if (cancelRequestedJobIds.has(jobId)) return;
      const freshCheck = getAutoSyncJobById(jobId);
      if (!freshCheck || freshCheck.status === 'cancelled') return;

      const src = remainingSources[cursor++];
      inFlightNames.set(src.id, src.name);
      const portalNow = new Date();
      let outcome: SinglePortalScanOutcome;

      try {
        outcome = await scanSinglePortal({
          src,
          dryRun: job!.dryRun,
          now: portalNow,
          settings,
          prevHealth: sourceHealth[src.id],
          allowedHosts,
          runtimeCfg,
          fetchImpl,
          sharedCtx,
          runId,
        });
      } catch (err: any) {
        const diag = formatDetailedFetchError(err, src.url, runtimeCfg.timeoutMs);
        const failLog: AutoSyncFailedSourceLog = {
          sourceId: src.id,
          sourceName: src.name,
          url: src.url,
          attempts: 1,
          error: diag.summary,
          errorCategory: diag.category,
          underlyingCause: diag.underlyingCause,
        };
        const prev = sourceHealth[src.id];
        outcome = {
          outcome: 'failing',
          updatedHealth: {
            ...(prev || {
              sourceId: src.id,
              name: src.name,
              url: src.publicPortalUrl || src.url,
              group: src.group,
              category: src.defaultCategory,
              portalRole: src.portalRole || 'notice_feed',
              lastStatus: 'pending' as const,
              consecutiveFailures: 0,
            }),
            lastRunId: runId,
            lastCheckedAt: portalNow.toISOString(),
            lastStatus: 'failing',
            lastDurationMs: Date.now() - portalNow.getTime(),
            successfulEndpointUrl: undefined,
            successfulHttpStatus: undefined,
            lastFailedEndpointUrl: src.url,
            lastFailedHttpStatus: undefined,
            lastErrorCategory: diag.category,
            lastError: diag.summary,
            lastDirectError: diag.summary,
            lastDiagnosticDetail: diag.underlyingCause,
            rawLinksDiscoveredLastRun: 0,
            uniqueDirectLinksLastRun: 0,
            itemsFoundLastRun: 0,
          },
          errorMessage: `${src.name}: ${diag.summary}`,
          failedLog: failLog,
          brokenLinks: [],
          candidates: [],
          rawDiscoveredCount: 0,
          discoveredNoticeUrls: [],
        };
      } finally {
        inFlightNames.delete(src.id);
      }

      sourceHealth[src.id] = outcome.updatedHealth;
      completedSet.add(src.id);
      completedSinceFlush++;
      if (outcome.httpStatus) lastHttp = outcome.httpStatus;
      if (outcome.errorMessage) lastError = sanitizeAlertLogText(outcome.errorMessage);

      if (outcome.outcome === 'extracted') {
        job!.directExtractedCount = (job!.directExtractedCount || 0) + 1;
        job!.extractedCount = job!.directExtractedCount;
      } else if (outcome.outcome === 'central_fallback') {
        job!.centralFallbackCount = (job!.centralFallbackCount || 0) + 1;
      } else if (outcome.outcome === 'reachable_no_notices') {
        job!.reachableEmptyCount += 1;
      } else if (outcome.outcome === 'login_only') {
        sourcesLoginOnly += 1;
      } else if (outcome.outcome === 'restricted') {
        job!.restrictedCount += 1;
      } else {
        job!.failedCount += 1;
      }

      if (outcome.failedLog) failedSources.push(outcome.failedLog);
      if (outcome.restrictedLog) restrictedSources.push(outcome.restrictedLog);
      if (outcome.reachableEmptyLog) reachableEmptySources.push(outcome.reachableEmptyLog);
      if (outcome.centralFallbackLog) centralFallbackSources.push(outcome.centralFallbackLog);
      if (outcome.loginOnlyLog) loginOnlySources.push(outcome.loginOnlyLog);
      if (outcome.brokenLinks.length) brokenLinks.push(...outcome.brokenLinks);
      if (outcome.candidates.length) extractedCandidates.push(...outcome.candidates);

      rawLinksBeforeFallbackDedup += outcome.rawDiscoveredCount;
      if (Array.isArray(outcome.discoveredNoticeUrls) && outcome.discoveredNoticeUrls.length > 0) {
        for (const u of outcome.discoveredNoticeUrls) {
          const normKey = normalizeBatchLinkKey(u);
          if (!seenRawLinkUrls.has(normKey)) {
            seenRawLinkUrls.add(normKey);
            job!.noticesDiscovered += 1;
          }
        }
      }

      flushJobCheckpoint(false);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(poolConcurrency, Math.max(1, remainingSources.length)) }, () => poolWorker())
  );

  flushJobCheckpoint(true);

  if (cancelRequestedJobIds.has(jobId)) {
    return;
  }

  // Phase 4: End-of-run deferred retry pass for transient ECONNRESET / timeout links
  let deferredRetriesQueuedCount = 0;
  if (sharedCtx.deferredRetryQueue.length > 0) {
    const retryRes = await runDeferredLinkRetryPass({
      sharedCtx,
      brokenLinks,
      allowedHosts,
      fetchImpl,
      dryRun: job.dryRun,
    });
    deferredRetriesQueuedCount = retryRes.remainingQueued.length;
  }
  flushRunSharedCaches(sharedCtx, job.dryRun);

  // Finalize candidates, deduplicate, save Run History record, and mark job completed!
  const finalNow = new Date();
  const { windowStartIso, windowEndIso } = computeScanWindowStartIso(finalNow);

  const runRecord = await finalizeAutoSyncRun({
    runId,
    trigger: job.trigger,
    dryRun: job.dryRun,
    isPartialRetry: job.isPartialRetry,
    slotKey: job.slotKey,
    now: finalNow,
    startedAt: job.startedAt,
    startedAtMs,
    windowStartIso,
    windowEndIso,
    settings,
    targetSourcesCount: job.totalPortals,
    sourcesDirectExtracted: job.directExtractedCount ?? job.extractedCount,
    sourcesCentralFallback: job.centralFallbackCount || 0,
    sourcesReachableNoNotices: job.reachableEmptyCount,
    sourcesLoginOnly,
    sourcesRestricted: job.restrictedCount,
    rawLinksDiscovered: job.noticesDiscovered,
    rawLinksBeforeFallbackDedup,
    deferredRetriesQueuedCount,
    failedSources,
    restrictedSources,
    reachableEmptySources,
    centralFallbackSources,
    loginOnlySources,
    brokenLinks,
    extractedCandidates,
    sourceHealth,
  });

  upsertAutoSyncJob({
    ...job,
    status: 'completed',
    currentBatchSourceIds: [],
    currentPortalName: '',
    scannedPortals: job.totalPortals,
    publishedCount: runRecord.publishedCount,
    updatedCount: runRecord.updatedCount,
    draftsCount: runRecord.draftsCount,
    duplicatesSkippedCount: runRecord.duplicatesSkippedCount,
    estimatedRemainingSec: 0,
    completedAt: runRecord.completedAt,
    updatedAt: runRecord.completedAt,
    runId: runRecord.id,
    // Clear bulky intermediate arrays once final RunRecord is persisted
    partialFailedSources: undefined,
    partialRestrictedSources: undefined,
    partialReachableEmptySources: undefined,
    partialLoginOnlySources: undefined,
    partialCentralFallbackSources: undefined,
    partialBrokenLinks: undefined,
    partialCandidates: undefined,
  });

  console.log(
    `[AutoSync] Completed job ${jobId} -> run ${runRecord.id} (trigger=${runRecord.triggerLabel}, mode=${runRecord.publishMode}, status=${runRecord.status}, duration=${Math.round(runRecord.durationMs / 1000)}s, ` +
      `direct=${runRecord.sourcesDirectExtracted}, fallback=${runRecord.sourcesCentralFallback}, empty=${runRecord.sourcesReachableNoNotices}, loginOnly=${runRecord.sourcesLoginOnly || 0}, restricted=${runRecord.sourcesRestricted}, failed=${runRecord.sourcesFailed}, brokenLinks=${runRecord.brokenLinks.length}, drafts=${runRecord.draftsCount})`
  );

  if (registeredJobCompletedCallback) {
    try {
      registeredJobCompletedCallback(runRecord);
    } catch {}
  }
}

/**
 * Starts the in-process IST scheduler running at 8:00 AM, 2:00 PM (14:00), and 8:00 PM (20:00) IST,
 * handles queued scan draining & missed-slot recovery, and automatically resumes any interrupted job.
 */
export function startDailyContentAutoScheduler(onCompleted?: (run: AutoSyncRunRecord) => void): void {
  if (onCompleted) {
    registeredJobCompletedCallback = onCompleted;
  }
  if (istSchedulerStarted) return;
  istSchedulerStarted = true;

  // Boot-time recovery: resume any interrupted background scan job after 3 seconds
  const resumeTimer = setTimeout(() => {
    try {
      const resumable = getResumableAutoSyncJob();
      if (resumable && activeBackgroundJobId !== resumable.jobId) {
        resumeBackgroundAutoSyncJob(resumable.jobId);
      }
    } catch (err: any) {
      console.warn('[AutoSync] Boot job recovery warning:', sanitizeAlertLogText(err?.message || 'error'));
    }
  }, 3_000);
  if (typeof resumeTimer.unref === 'function') {
    resumeTimer.unref();
  }

  const tick = async () => {
    try {
      // First drain any scheduled scan that was queued behind a Dry Run / Partial Retry
      if (!isAutoSyncRunning()) {
        const drained = drainQueuedScheduledScanIfReady();
        if (drained?.started) return;
      }

      const now = new Date();
      const settings = getAutoSyncSettings();
      const state = getAutoSyncState();
      const scheduledHours = settings.scheduleHoursIst || [8, 14, 20];
      const evaluation = evaluateScheduledIstSlot(now, scheduledHours, state.lastScheduledSlotKey || '', 90);

      if (evaluation.shouldRun) {
        const decision = handleScheduledTriggerWithOverlap({
          trigger: 'scheduled_ist',
          now,
          onCompleted: registeredJobCompletedCallback || undefined,
        });
        console.log(
          `[AutoSync] Internal Scheduler tick (${evaluation.slotKey}): ${decision.reason}`
        );
      }
    } catch (err: any) {
      console.warn('[AutoSync] Scheduled IST tick warning:', sanitizeAlertLogText(err?.message || 'error'));
    }
  };

  // Boot-time catch-up check 15 seconds after server starts (does NOT wait for any visitor HTTP request)
  const bootTimer = setTimeout(tick, 15_000);
  if (typeof bootTimer.unref === 'function') {
    bootTimer.unref();
  }

  const timer = setInterval(tick, 60_000);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
}

export { safeFetchOfficialResource };

// ============================================================
// PREVIEW & ADMIN-APPROVED EXISTING DRAFT METADATA REPAIR
// ============================================================

export async function recoverDraftsV9(request?:any) {
  const compute = async () => {
    const report = await auditExistingAutoSyncDrafts({liveCheckUrls:false});
    const posts = getCustomSarkariPosts();
    if (createHash('sha256').update(JSON.stringify(posts)).digest('hex')!==report.snapshot)
      throw Error('Drafts changed during review.');
    return {posts,plan:planRecovery(report.drafts,posts)};
  };
  if (request===undefined) return (await compute()).plan;
  return withAutoSyncDbLock('v9-draft-recovery',async()=>{
    const {posts,plan} = await compute();
    const updated = reviewedPosts(plan,posts,request);
    const backup = saveReviewedDrafts(posts,updated);
    return {backup,count:request.ids.length};
  });
}

export interface DraftRepairMetadataSnapshot {
  shortInfo?:string;
  title: string;
  category: string;
  noticeCategoryLabel?: string;
  stage?: string;
  noticeType?: string;
  postType?: string;
  postDate?: string;
  documentDate?: string;
  officialPublicationDate?: string;
  startDate?: string;
  lastDate?: string;
  correctionWindow?: string;
  feeDeadline?: string;
  eventDate?: string;
  advertisementNo?: string;
  totalPosts?: string;
  ageLimit?: string;
  eligibility?: string;
  officialNotificationUrl?: string;
  pdfSha256?: string;
  isImageOnlyPdf?: boolean;
}

export interface DraftMetadataFieldChange {
  field: keyof DraftRepairMetadataSnapshot;
  label: string;
  before: string;
  after: string;
}

export interface DraftMetadataRepairPreview {
  postId: string;
  draftTitle: string;
  generatedAt: string;
  proposalToken: string;
  categoryOnly?: Partial<DraftRepairMetadataSnapshot>;
  currentMetadata: DraftRepairMetadataSnapshot;
  proposedMetadata: DraftRepairMetadataSnapshot;
  changedFields: DraftMetadataFieldChange[];
  officialSupportingEvidence: {
    officialUrl: string;
    liveFetchOk: boolean;
    fetchStatus?: number;
    fetchErrorCategory?: AutoSyncErrorCategory;
    fetchError?: string;
    extractionMethod?: string;
    pdfSha256?: string;
    isImageOnlyPdf?: boolean;
    ocrUsed?: boolean;
    ocrConfidence?: number;
    ocrLanguages?: string[];
    ocrError?: string;
    publicationDateSource?: string;
    publicationDateSnippets: string[];
    deadlineSnippets: string[];
    classificationReason: string;
    sourceExcerpt: string;
  };
  confidence: number;
  unresolvedIssues: string[];
  isProcurementWarning: boolean;
  procurementReason?: string;
  isFalsePositiveWarning: boolean;
  falsePositiveReason?: string;
  hasChangesToApply: boolean;
}

const REPAIR_FIELD_LABELS: Array<{ key: keyof DraftRepairMetadataSnapshot; label: string }> = [
  { key: 'title', label: 'Cleaned Title' },
  { key: 'shortInfo', label: 'Article overview' },
  { key: 'category', label: 'Category' },
  { key: 'noticeCategoryLabel', label: 'Notice Category Label' },
  { key: 'stage', label: 'Workflow Stage' },
  { key: 'noticeType', label: 'Notice Type' },
  { key: 'postType', label: 'Post Badge' },
  { key: 'postDate', label: 'Official Post Date' },
  { key: 'documentDate', label: 'Printed Document Date' },
  { key: 'officialPublicationDate', label: 'Official Publication Date' },
  { key: 'startDate', label: 'Start Date' },
  { key: 'lastDate', label: 'Closing Deadline' },
  { key: 'correctionWindow', label: 'Correction Window' },
  { key: 'feeDeadline', label: 'Fee Deadline' },
  { key: 'eventDate', label: 'Exam / Event Date' },
  { key: 'advertisementNo', label: 'Advertisement / Notice No.' },
  { key: 'totalPosts', label: 'Vacancies / Posts' },
  { key: 'ageLimit', label: 'Age Limit' },
  { key: 'eligibility', label: 'Eligibility' },
  { key: 'pdfSha256', label: 'Verified PDF SHA-256' },
  { key: 'isImageOnlyPdf', label: 'Scanned Image-Only PDF' },
];

function snapshotFromDraft(draft: SarkariItem & Record<string, any>): DraftRepairMetadataSnapshot {
  return {
    title: String(draft.title || ''),
    shortInfo:draft.shortInfo,
    category: String(draft.category || 'jobs'),
    noticeCategoryLabel: draft.noticeCategoryLabel ? String(draft.noticeCategoryLabel) : undefined,
    stage: draft.stage ? String(draft.stage) : undefined,
    noticeType: draft.noticeType ? String(draft.noticeType) : undefined,
    postType: draft.postType ? String(draft.postType) : undefined,
    postDate: draft.postDate ? String(draft.postDate) : undefined,
    documentDate: draft.documentDate ? String(draft.documentDate) : undefined,
    officialPublicationDate: draft.officialPublicationDate ? String(draft.officialPublicationDate) : undefined,
    startDate: draft.startDate ? String(draft.startDate) : undefined,
    lastDate: draft.lastDate ? String(draft.lastDate) : undefined,
    correctionWindow: draft.correctionWindow ? String(draft.correctionWindow) : undefined,
    feeDeadline: draft.feeDeadline ? String(draft.feeDeadline) : undefined,
    eventDate: draft.eventDate ? String(draft.eventDate) : undefined,
    advertisementNo: draft.advertisementNo ? String(draft.advertisementNo) : undefined,
    totalPosts: draft.totalPosts ? String(draft.totalPosts) : undefined,
    ageLimit: draft.ageLimit ? String(draft.ageLimit) : undefined,
    eligibility: draft.eligibility ? String(draft.eligibility) : undefined,
    officialNotificationUrl: String(
      draft.officialNotificationUrl || draft.notificationPdfUrl || draft.officialLink || ''
    ),
    pdfSha256: draft.pdfSha256 ? String(draft.pdfSha256) : undefined,
    isImageOnlyPdf: Boolean(draft.isImageOnlyPdf),
  };
}

/**
 * Strictly READ-ONLY Preview Metadata Repair for an existing Auto-Sync / staff draft.
 * Safely re-fetches the official document (bounded 10 MB PDF limit + multi-lang OCR fallback),
 * extracts verified dates, extended deadlines, correction windows, classification, and procurement
 * warnings, and returns side-by-side diff + evidence WITHOUT mutating db.json.
 */
export async function previewDraftMetadataRepair(
  postId: string,
  options?: { fetchImpl?: typeof fetch; useLiveFetch?: boolean }
): Promise<DraftMetadataRepairPreview> {
  const customPosts = (getCustomSarkariPosts() as Array<SarkariItem & Record<string, any>>) || [];
  const draft = customPosts.find((p) => p && p.id === postId && p.publicationStatus === 'draft');
  if (!draft) {
    throw new Error(`Pending draft "${postId}" not found.`);
  }

  const allSources = getAllVerifiedPortalSources();
  const allowedHosts = buildAllowedOfficialHostsSet(allSources);
  const officialUrl = String(
    draft.officialNotificationUrl || draft.notificationPdfUrl || draft.officialLink || ''
  ).trim();
  const currentMetadata = snapshotFromDraft(draft);

  let liveFetchOk = false;
  let fetchStatus: number | undefined;
  let fetchErrorCategory: AutoSyncErrorCategory | undefined;
  let fetchError: string | undefined;
  let extractionMethod: string = 'stored_excerpt';
  let analyzedText = [draft.sourceExcerpt, draft.summary, draft.shortInfo].filter(Boolean).join('\n');
  let pdfSha256 = currentMetadata.pdfSha256;
  let pdfCreationDate: string | undefined;
  let completePdf=false;
  let limitedPreview=false;
  let isImageOnlyPdf = Boolean(currentMetadata.isImageOnlyPdf);
  let ocrUsed = Boolean((draft as any).ocrUsed);
  let ocrConfidence: number | undefined;
  let ocrLanguages: string[] | undefined;
  let ocrError: string | undefined;
  let httpLastModified: string | undefined;

  if (options?.useLiveFetch !== false && officialUrl && /^https?:\/\//i.test(officialUrl)) {
    const expectPdf = /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/attachment\//i.test(officialUrl);
    const res = await safeFetchOfficialResource({
      url: officialUrl,
      allowedHosts,
      maxBytes: expectPdf ? pdfPreviewBytes() : MAX_HTML_BYTES,
      expectBinary: expectPdf,
      maxAttempts: 2,
      timeoutMs: 14_000,
      fetchImpl: options?.fetchImpl,
    });
    fetchStatus = res.status;
    httpLastModified = res.lastModified;

    if (res.ok) {
      liveFetchOk = true;
      const isPdfResponse =
        expectPdf ||
        (res.contentType || '').toLowerCase().includes('application/pdf') ||
        (res.buffer && res.buffer.subarray(0, 8).toString('latin1').includes('%PDF-'));

      if (isPdfResponse && res.buffer) {
        limitedPreview=res.buffer.length>getAutoSyncMaxPdfBytes();
        const parsed = await extractTextAndHashFromPdfBuffer(res.buffer,limitedPreview?setting('CSC_PDF_PREVIEW_PAGES',2,1,3):undefined);
        completePdf = !limitedPreview && parsed.completeText===true && parsed.extractionMethod==='pdfjs';
        extractionMethod = parsed.extractionMethod;
        pdfSha256 = parsed.sha256 || pdfSha256;
        pdfCreationDate = parsed.pdfCreationDate;
        isImageOnlyPdf = parsed.isImageOnlyPdf;
        ocrUsed = parsed.ocrUsed;
        ocrConfidence = parsed.ocrConfidence;
        ocrLanguages = parsed.ocrLanguages;
        ocrError = parsed.ocrError;
        // Never present a saved editorial summary as text extracted from an unreadable PDF.
        analyzedText = parsed.text || '';
      } else if (res.text) {
        extractionMethod = 'html';
        const cleaned = stripHtmlToCleanText(res.text).slice(0, 25_000);
        if (cleaned) analyzedText = cleaned;
      }
    } else {
      fetchErrorCategory = res.errorCategory;
      fetchError = res.error;
    }
  }

  const sanitizedTitle = sanitizeExtractedNoticeTitle(currentMetadata.title) || currentMetadata.title;
  const pubDateInfo = extractStrictPublicationDate({
    title: sanitizedTitle,
    bodyText: analyzedText,
    noticeUrl: officialUrl,
    publishedDateHint: parseIndianDateString(currentMetadata.officialPublicationDate || currentMetadata.postDate),
    publishedDateHintSource: currentMetadata.officialPublicationDate ? 'table_column' : undefined,
    httpLastModified,
    pdfCreationDate,
    ocrUsed,
    pdfSha256,
  });

  const fields = extractStructuredFieldsFromText(sanitizedTitle, analyzedText);
  const reviewWarnings = noticeReviewWarnings(sanitizedTitle, analyzedText);
  if(limitedPreview)reviewWarnings.push('Oversized PDF: limited preview only. Review all pages before repair.');
  if (isIbpsInteractivePage(officialUrl)) reviewWarnings.push('Verify a public IBPS notice before repair');
  if (ocrUsed && (ocrConfidence ?? 0) < 85) reviewWarnings.push('Review low-confidence OCR against the original PDF before repair');
  const advtNo = extractAdvertisementNumber(`${sanitizedTitle} ${analyzedText.slice(0, 2500)}`);
  const strictCls = classifySarkariNotice({
    title: sanitizedTitle,
    shortInfo: draft.shortInfo,
    summary: draft.summary,
    sourceExcerpt: analyzedText.slice(0, 1800),
    org: draft.org || draft.institution,
    defaultCategory: currentMetadata.category as SarkariItem['category'],
    officialNotificationUrl: officialUrl,
  });
  const procCheck = detectProcurementOrVendorNotice({
    title: sanitizedTitle,
    shortInfo: draft.shortInfo,
    summary: draft.summary,
    sourceExcerpt: analyzedText.slice(0, 2400),
    officialNotificationUrl: officialUrl,
    officialLink: draft.officialLink,
  });
  const fpCheck = isFalsePositivePortalLink(sanitizedTitle, officialUrl, draft.shortInfo);

  // Build grounded proposed metadata (never invents missing fields, preserves valid existing values)
  const proposedMetadata: DraftRepairMetadataSnapshot = {
    title: sanitizedTitle,
    category: strictCls.recommendedCategory,
    noticeCategoryLabel: strictCls.noticeCategoryLabel,
    stage: strictCls.stage,
    noticeType: strictCls.noticeType,
    postType: strictCls.postType,
    postDate: pubDateInfo.postDate || currentMetadata.postDate,
    documentDate: pubDateInfo.documentDate || currentMetadata.documentDate,
    officialPublicationDate: pubDateInfo.officialPublicationDate || currentMetadata.officialPublicationDate || pubDateInfo.postDate,
    startDate: fields.startDate || currentMetadata.startDate,
    lastDate: noticeDates(sanitizedTitle+' '+analyzedText,new Date(),limitedPreview||!liveFetchOk?0:isImageOnlyPdf?(ocrUsed?ocrConfidence??0:0):undefined)
      .deadline?.split('-').reverse().join('/') || currentMetadata.lastDate,
    correctionWindow: fields.correctionWindow || currentMetadata.correctionWindow,
    feeDeadline: fields.feeDeadline || currentMetadata.feeDeadline,
    eventDate: fields.eventDate || currentMetadata.eventDate,
    advertisementNo: advtNo || currentMetadata.advertisementNo,
    totalPosts: fields.totalPosts || currentMetadata.totalPosts,
    ageLimit: fields.ageLimit || currentMetadata.ageLimit,
    eligibility: fields.eligibility || currentMetadata.eligibility,
    officialNotificationUrl: officialUrl,
    pdfSha256: pdfSha256 || currentMetadata.pdfSha256,
    isImageOnlyPdf,
  };

  proposedMetadata.shortInfo = currentMetadata.shortInfo;
  if ((draft as any).v9Hold) reviewWarnings.push('Restore this held draft before repair.');
  if (completePdf && !strictCls.isAmbiguous && !procCheck.isProcurement && !fpCheck.reject) {
    if (['admission','exam_form','re_registration','recruitment'].includes(strictCls.stage) &&
        !currentMetadata.lastDate && !proposedMetadata.lastDate) {
      const closing = recoverClosing(analyzedText);
      if (closing) {
        proposedMetadata.lastDate=closing.value;
        fields.evidenceSnippets.deadlineSnippets.push(closing.snippet);
      }
    }
    if ((currentMetadata.shortInfo||'').trim().split(/\s+/).length<15) {
      proposedMetadata.shortInfo=readerDescription(sanitizedTitle,draft.org||draft.institution,analyzedText,
        strictCls.canonicalType) || currentMetadata.shortInfo;
    }
  }
  if (reviewWarnings.length) {
    Object.assign(proposedMetadata, currentMetadata);
  }
  const changedFields: DraftMetadataFieldChange[] = [];
  for (const { key, label } of REPAIR_FIELD_LABELS) {
    const beforeVal = currentMetadata[key] === undefined ? '' : String(currentMetadata[key]);
    const afterVal = proposedMetadata[key] === undefined ? '' : String(proposedMetadata[key]);
    if (beforeVal !== afterVal) {
      changedFields.push({
        field: key,
        label,
        before: beforeVal || '—',
        after: afterVal || '—',
      });
    }
  }

  const unresolvedIssues: string[] = [...reviewWarnings];
  const settings = getAutoSyncSettings();
  const initialCutoffMs = getInitialCutoffMs(settings);
  const resolvedPubDate = parseIndianDateString(proposedMetadata.postDate);
  const resolvedPubMs = ddMmYyyyToIstMidnightMs(resolvedPubDate);

  if (!resolvedPubDate || resolvedPubMs === undefined) {
    unresolvedIssues.push('Missing verified official publication date (cannot verify post date)');
  } else if (resolvedPubMs < initialCutoffMs) {
    unresolvedIssues.push(`Verified publication date (${resolvedPubDate}) precedes active cutoff (11/12/2026)`);
  }

  const policy = timing({ ...proposedMetadata, title: sanitizedTitle, stage: strictCls.stage,
    canonicalType: strictCls.canonicalType, verifiedDates: noticeDates(sanitizedTitle+' '+analyzedText,
      new Date(), limitedPreview || !liveFetchOk ? 0 : isImageOnlyPdf ? ocrConfidence ?? 0 : undefined) });
  const stageNeedsDeadline = policy.requires;
  unresolvedIssues.push(...policy.issues);

  if (isImageOnlyPdf && (!ocrUsed || Boolean(ocrError))) {
    unresolvedIssues.push(ocrError || 'Source PDF is scanned/image-only — printed values require manual verification');
  } else if (isImageOnlyPdf && typeof ocrConfidence === 'number' && ocrConfidence < 85) {
    unresolvedIssues.push(`Scanned PDF OCR confidence is low (${ocrConfidence}%) — verify dates manually`);
  }

  if (procCheck.isProcurement) {
    unresolvedIssues.push(`Procurement / Tender Warning: ${procCheck.reason}`);
  } else if (fpCheck.reject) {
    unresolvedIssues.push(`False-Positive Warning: ${fpCheck.reason}`);
  }
  if (strictCls.isAmbiguous) {
    unresolvedIssues.push(strictCls.ambiguityReason || 'Classification is ambiguous — verify category before publishing');
  }
  if (fetchError) {
    unresolvedIssues.push(`Live official source check reported (${fetchErrorCategory || 'error'}): ${fetchError}`);
  }

  let confidence = 62;
  if (sanitizedTitle.length >= 18) confidence += 8;
  if (resolvedPubDate && resolvedPubMs !== undefined && pubDateInfo.source !== 'none') confidence += 14;
  if (analyzedText.length >= 250) confidence += 8;
  if (!stageNeedsDeadline || Boolean(proposedMetadata.lastDate || (strictCls.stage === 'correction' && proposedMetadata.correctionWindow))) {
    confidence += 6;
  }
  if (isImageOnlyPdf && (!ocrUsed || Boolean(ocrError))) confidence = Math.min(confidence, 68);
  if (procCheck.isProcurement || fpCheck.reject) confidence = Math.min(confidence, 25);
  confidence = Math.max(15, Math.min(98, confidence));
  if (ocrUsed) confidence = Math.min(confidence, ocrConfidence ?? 60);
  if (unresolvedIssues.length) confidence = Math.min(confidence, 90);

  // A routing-only correction has no authority to change any factual fields.
  const routing = classifySarkariNotice(draft);
  const categoryOnly: Partial<DraftRepairMetadataSnapshot> | undefined =
    !fpCheck.reject && !procCheck.isProcurement && !routing.isProcurementOrVendor &&
    routing.recommendedCategory === strictCls.recommendedCategory && routing.stage === strictCls.stage &&
    (currentMetadata.category !== routing.recommendedCategory || currentMetadata.stage !== routing.stage) &&
    ((routing.stage === 'rc_update' && routing.recommendedCategory === 'ssc_jobs' && isVacancyStatement(draft.title)) ||
      (routing.canonicalType === 'exam_schedule' && strictCls.canonicalType === 'exam_schedule') ||
      ['university_notices','academic_calendar'].includes(routing.recommendedCategory) ||
      (routing.recommendedCategory === 'jobs' && /\bapprentice/i.test(draft.title) && routing.stage === 'recruitment'))
      ? {category:routing.recommendedCategory, stage:routing.stage, noticeType:routing.noticeType,
          postType:routing.postType, noticeCategoryLabel:routing.noticeCategoryLabel} : undefined;
  const proposalToken = crypto
    .createHash('sha256')
    .update(JSON.stringify({ postId, currentMetadata, proposedMetadata, categoryOnly }))
    .digest('hex')
    .slice(0, 24);

  return {
    postId,
    draftTitle: currentMetadata.title,
    generatedAt: new Date().toISOString(),
    proposalToken,
    categoryOnly,
    currentMetadata,
    proposedMetadata,
    changedFields,
    officialSupportingEvidence: {
      officialUrl,
      liveFetchOk,
      fetchStatus,
      fetchErrorCategory,
      fetchError,
      extractionMethod,
      pdfSha256,
      isImageOnlyPdf,
      ocrUsed,
      ocrConfidence,
      ocrLanguages,
      ocrError,
      publicationDateSource: pubDateInfo.source,
      publicationDateSnippets: fields.evidenceSnippets.publicationDateSnippets,
      deadlineSnippets: fields.evidenceSnippets.deadlineSnippets,
      classificationReason: strictCls.classificationReason,
      sourceExcerpt: analyzedText.slice(0, 900),
    },
    confidence,
    unresolvedIssues,
    isProcurementWarning: procCheck.isProcurement,
    procurementReason: procCheck.reason,
    isFalsePositiveWarning: fpCheck.reject && !procCheck.isProcurement,
    falsePositiveReason: fpCheck.reject ? fpCheck.reason : undefined,
    hasChangesToApply: changedFields.length > 0,
  };
}

/**
 * Applies admin-approved metadata repairs to an existing pending draft.
 * Strictly creates an automatic DB backup first, updates only approved metadata fields,
 * records a lifecycle audit event, and NEVER auto-publishes or deletes the draft.
 */
export async function applyApprovedDraftMetadataRepair(params: {
  postId: string;
  approvedMetadata: Partial<DraftRepairMetadataSnapshot>;
  expectedSnapshot?: DraftRepairMetadataSnapshot;
  routingOnly?: boolean;
  actor?: string;
}): Promise<{
  post: SarkariItem;
  backupPath: string;
  updatedFields: string[];
}> {
  return withAutoSyncDbLock('draft-metadata-repair', async () => {
    const db = getDb();
    const customPosts = Array.isArray(db.customPosts) ? db.customPosts : [];
    const idx = customPosts.findIndex((p: any) => p && p.id === params.postId);
    if (idx === -1) {
      throw new Error(`Draft "${params.postId}" not found.`);
    }
    const existing = customPosts[idx];
    if (existing.publicationStatus !== 'draft') {
      throw new Error(`Post "${params.postId}" is "${existing.publicationStatus}" (repair applies only to drafts).`);
    }

    if ((existing as any).v9Hold) throw Error('Restore this held draft before repair.');
    if (params.expectedSnapshot && JSON.stringify(snapshotFromDraft(existing)) !== JSON.stringify(params.expectedSnapshot)) {
      throw new Error('Draft changed during verification. Preview again.');
    }
    const backupPath = createAutomaticDbBackup('pre-draft-repair');
    if (!backupPath) throw new Error('Backup unavailable. No repair applied.');
    const supplied = params.approvedMetadata || {};
    const approved: Partial<DraftRepairMetadataSnapshot> = params.routingOnly ? {
      category:supplied.category, stage:supplied.stage, noticeType:supplied.noticeType,
      postType:supplied.postType, noticeCategoryLabel:supplied.noticeCategoryLabel
    } : supplied;
    const todayIst = getTodayIstDdMmYyyy(new Date());
    const updatedFields: string[] = [];

    const patched: any = {
      ...existing,
      publicationStatus: 'draft', // Strictly preserve draft status — never auto-publish
      updatedAt: todayIst,
    };

    const setField = (targetKey: string, val: any, extraAliasKey?: string) => {
      if (val === undefined) return;
      const prev = existing[targetKey];
      if (prev !== val) {
        patched[targetKey] = val;
        if (extraAliasKey) patched[extraAliasKey] = val;
        updatedFields.push(targetKey);
      }
    };

    if (typeof approved.title === 'string' && approved.title.trim().length >= 8) {
      setField('title', approved.title.trim());
    }
    if (typeof approved.category === 'string' && approved.category.trim()) {
      setField('category', approved.category.trim());
      patched.section =
        approved.category === 'academic_calendar' || approved.category === 'university_notices' ||
        approved.category === 'admissions' ||
        approved.category === 'scholarships' ||
        approved.category === 'exam_forms' ||
        approved.category === 'cluster_univ' ||
        approved.category === 'ignou' ||
        approved.category === 'nta'
          ? 'education'
          : 'jobs';
    }
    setField('shortInfo', approved.shortInfo);
    setField('noticeCategoryLabel', approved.noticeCategoryLabel);
    setField('stage', approved.stage);
    setField('noticeType', approved.noticeType);
    setField('postType', approved.postType);
    setField('postDate', approved.postDate, 'postedAt');
    setField('documentDate', approved.documentDate);
    setField('officialPublicationDate', approved.officialPublicationDate);
    setField('startDate', approved.startDate, 'applyStart');
    setField('lastDate', approved.lastDate, 'applyEnd');
    setField('correctionWindow', approved.correctionWindow);
    setField('feeDeadline', approved.feeDeadline);
    setField('eventDate', approved.eventDate);
    setField('advertisementNo', approved.advertisementNo);
    setField('totalPosts', approved.totalPosts, 'posts');
    setField('ageLimit', approved.ageLimit);
    setField('eligibility', approved.eligibility, 'qualification');
    setField('pdfSha256', approved.pdfSha256);
    if (typeof approved.isImageOnlyPdf === 'boolean') {
      setField('isImageOnlyPdf', approved.isImageOnlyPdf);
    }

    const strictCls = classifySarkariNotice({
      title: patched.title,
      shortInfo: patched.shortInfo,
      summary: patched.summary,
      sourceExcerpt: patched.sourceExcerpt,
      org: patched.org,
      defaultCategory: patched.category,
      officialNotificationUrl: patched.officialNotificationUrl,
    });
    patched.type = strictCls.structuredType;

    const prevVerification = existing.verification || {};
    const prevHistory: string[] = Array.isArray(prevVerification.sourceHistory)
      ? [...prevVerification.sourceHistory]
      : [];
    prevHistory.push(
      `Metadata repaired after admin preview approval on ${todayIst} (fields: ${
        updatedFields.length > 0 ? updatedFields.join(', ') : 'verified'
      }).`
    );

    if (params.routingOnly) patched.editorialReviewRequired = true;
    patched.verification = params.routingOnly ? existing.verification : {
      ...prevVerification,
      lastVerified: todayIst,
      verifiedOpeningDate: patched.startDate,
      verifiedClosingDate: patched.lastDate,
      advertisementNo: patched.advertisementNo,
      sourceHistory: prevHistory,
    };

    customPosts[idx] = patched;
    db.customPosts = customPosts;

    if (Array.isArray(db.reviewQueue)) {
      const rqIdx = db.reviewQueue.findIndex(
        (r: any) => r && r.postId === params.postId && r.kind === 'new_draft'
      );
      if (rqIdx !== -1) {
        db.reviewQueue[rqIdx] = {
          ...db.reviewQueue[rqIdx],
          ...(params.routingOnly ? {category:patched.category} : {
          title: patched.title,
          category: patched.category,
          lastDate: patched.lastDate,
          eligibility: patched.eligibility,
          pdfSha256: patched.pdfSha256 || db.reviewQueue[rqIdx].pdfSha256,
          }),
        };
      }
    }

    if (!params.routingOnly && patched.pdfSha256) {
      db.autoSyncUniqueIndex = db.autoSyncUniqueIndex || { slugs: {}, urlHashes: {}, pdfHashes: {}, compositeKeys: {} };
      db.autoSyncUniqueIndex.pdfHashes[patched.pdfSha256.toLowerCase()] = patched.id;
    }

    saveDb(db);

    recordDraftLifecycleEvent({
      postId: patched.id,
      title: patched.title,
      org: patched.org || patched.institution,
      category: patched.category,
      action: 'metadata_repaired',
      previousStatus: 'draft',
      newStatus: 'draft',
      actor: params.actor || 'Admin Metadata Repair',
      notes: `Backup: ${backupPath.split(/[\\/]/).pop() || backupPath} | Updated fields: ${updatedFields.join(', ') || 'none'}`,
    });

    return {
      post: patched,
      backupPath,
      updatedFields,
    };
  });
}
