import {
  getAutoSyncSettings,
  getAutoSyncState,
  saveAutoSyncState,
  addAutoSyncRunRecord,
  getAutoSyncSourceHealth,
  saveAutoSyncSourceHealth,
  commitAutoSyncPostAtomic,
  upsertReviewQueueItem,
  createAutomaticDbBackup,
  addAutoSyncNotification,
  getAutoSyncJobs,
  getAutoSyncJobById,
  getActiveAutoSyncJob,
  getResumableAutoSyncJob,
  upsertAutoSyncJob,
  type AutoSyncRunRecord,
  type AutoSyncJobRecord,
  type AutoSyncItemLog,
  type AutoSyncFailedSourceLog,
  type AutoSyncBrokenLinkLog,
  type AutoSyncSourceHealth,
  type AutoSyncErrorCategory,
  type AutoSyncSettings,
  type ReviewQueueItem,
} from '../dbServer';
import type { SarkariItem, PostStructuredType, TimelineStep, PostFaqItem } from '../data/sarkariMeta';
import {
  getAllVerifiedPortalSources,
  buildAllowedOfficialHostsSet,
  validateOutboundOfficialUrl,
  isPrivateOrReservedIp,
  type OfficialPortalSource,
  type PortalParserType,
} from './portalSources';
import {
  buildExtractedNoticeCandidate,
  extractTextAndHashFromPdfBuffer,
  stripHtmlToCleanText,
  sanitizeExtractedNoticeTitle,
  decodeHtmlEntities,
  parseIndianDateString,
  ddMmYyyyToIstMidnightMs,
  inferUpperBoundHistoricalDateMs,
  getTodayIstDdMmYyyy,
  type RawDiscoveredNotice,
  type ExtractedNoticeCandidate,
} from './pdfExtractor';
import {
  loadFullExistingCorpus,
  evaluateCandidateAgainstDatabase,
  type ExistingCorpusSnapshot,
} from './dedupEngine';
import {
  sanitizeAlertLogText,
  dispatchOwnerWhatsAppAlert,
  STAFF_REVIEW_URL,
} from './whatsappAlerts';
import {
  fetchWithTrustedTls,
  attemptVerifiedAiaIntermediateResolution,
} from './tlsTrust';

const USER_AGENT = 'CSCDost-OfficialUpdater/2.2 (+https://www.cscdost.com/contact)';
const MAX_HTML_BYTES = 5_000_000; // 5 MB cap (supports IGNOU /announcements/0?nav=6 & large official notice tables)
const MAX_PDF_BYTES = 8_000_000;  // 8 MB cap
const ROBOTS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export function getAutoSyncRuntimeConfig(): {
  timeoutMs: number;
  concurrency: number;
  maxRetries: number;
} {
  const rawTimeout = Number(process.env.AUTO_SYNC_TIMEOUT_MS || '25000');
  const rawConcurrency = Number(process.env.AUTO_SYNC_CONCURRENCY || '4');
  const rawRetries = Number(process.env.AUTO_SYNC_MAX_RETRIES || '3');
  return {
    timeoutMs: Number.isFinite(rawTimeout) ? Math.max(5000, Math.min(45000, Math.round(rawTimeout))) : 25000,
    concurrency: Number.isFinite(rawConcurrency) ? Math.max(1, Math.min(8, Math.round(rawConcurrency))) : 4,
    maxRetries: Number.isFinite(rawRetries) ? Math.max(1, Math.min(5, Math.round(rawRetries))) : 3,
  };
}

interface RobotsRuleCache {
  fetchedAt: number;
  disallowPaths: string[];
}

const robotsCache = new Map<string, RobotsRuleCache>();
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
  'partialCandidates' | 'partialFailedSources' | 'partialRestrictedSources' | 'partialReachableEmptySources' | 'partialBrokenLinks'
> & {
  percentComplete: number;
} {
  const {
    partialCandidates: _pc,
    partialFailedSources: _pf,
    partialRestrictedSources: _pr,
    partialReachableEmptySources: _pe,
    partialBrokenLinks: _pb,
    ...rest
  } = job;
  const percentComplete =
    job.totalPortals > 0 ? Math.min(100, Math.round((job.scannedPortals / job.totalPortals) * 100)) : 0;
  return {
    ...rest,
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
    const disallowPaths: string[] = [];
    const robotsUrl = `${origin}/robots.txt`;
    const check = await validateOutboundOfficialUrl(robotsUrl, allowedHosts);
    if (check.ok) {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 5000);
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
    rules = { fetchedAt: now, disallowPaths };
    robotsCache.set(origin, rules);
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
  errorCategory?: AutoSyncErrorCategory;
  underlyingCause?: string;
  error?: string;
}

/**
 * Fetches an official portal URL or PDF safely with:
 * - SSRF / DNS private-IP validation on initial URL AND every redirect hop
 * - robots.txt enforcement (never bypassed)
 * - Response byte cap & configurable per-attempt timeout (default 25s)
 * - Strict SSL/TLS certificate validation ALWAYS enabled (`rejectUnauthorized: true`)
 *   with verified CA bundle (Node roots + OS CA store + cryptographically verified ISRG Root YR/YE
 *   + RFC 5280 AIA public intermediate resolution chaining to trusted roots)
 * - Exponential backoff retry on transient network / 5xx failures (respecting 401/403/404/451)
 * - Controlled IPv4 fallback (strict SSL verification ALWAYS on) when dual-stack/IPv6 fails
 * - Support for permitted official public AJAX POST endpoints (e.g. CUSrinagar partial tables)
 */
async function safeFetchOfficialResource(params: {
  url: string;
  allowedHosts: Set<string>;
  maxBytes: number;
  method?: 'GET' | 'POST';
  body?: string;
  extraHeaders?: Record<string, string>;
  expectBinary?: boolean;
  maxAttempts?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<SafeFetchResult> {
  const runtimeCfg = getAutoSyncRuntimeConfig();
  const isCustomFetch = Boolean(params.fetchImpl && params.fetchImpl !== globalThis.fetch);
  const fetchImpl = params.fetchImpl || globalThis.fetch;
  const maxAttempts = params.maxAttempts ?? runtimeCfg.maxRetries;
  const timeoutMs = params.timeoutMs ?? runtimeCfg.timeoutMs;
  const reqMethod = params.method || 'GET';

  let lastError = 'Unknown network failure';
  let lastErrorCategory: AutoSyncErrorCategory = 'network';
  let lastUnderlyingCause: string | undefined;
  let lastStatus: number | undefined;
  let lastFinalUrl = params.url;
  let usedIpv4Fallback = false;
  let usedVerifiedCaChain = false;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let currentUrl = params.url;
    let attemptRetryable = true;

    try {
      for (let hop = 0; hop <= 3; hop++) {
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
        let resBuffer: Buffer | undefined;

        const hasProxy = Boolean(process.env.HTTP_PROXY || process.env.HTTPS_PROXY);
        const requestHeaders: Record<string, string> = {
          'User-Agent': USER_AGENT,
          Accept: params.expectBinary
            ? 'application/pdf,application/octet-stream,*/*;q=0.8'
            : 'text/html,application/xhtml+xml,application/json,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-IN,en;q=0.9',
          ...(params.extraHeaders || {}),
        };

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetchImpl(currentUrl, {
            method: reqMethod,
            redirect: 'manual',
            headers: requestHeaders,
            ...(reqMethod === 'POST' && params.body !== undefined ? { body: params.body } : {}),
            signal: controller.signal,
          });
          clearTimeout(timer);
          resStatus = res.status;
          resLocation = res.headers.get('location');
          resContentType = res.headers.get('content-type') || '';
          resContentLength = Number(res.headers.get('content-length') || '0');
          resLastModified = res.headers.get('last-modified') || undefined;

          if (resStatus >= 200 && resStatus < 300) {
            if (resContentLength > params.maxBytes) {
              return {
                ok: false,
                status: resStatus,
                finalUrl: currentUrl,
                attempts: attempt,
                errorCategory: 'http_error',
                error: `Payload exceeds safety cap (${Math.round(resContentLength / 1024)} KB)`,
              };
            }
            const arrBuf = await res.arrayBuffer();
            if (arrBuf.byteLength > params.maxBytes) {
              return {
                ok: false,
                status: resStatus,
                finalUrl: currentUrl,
                attempts: attempt,
                errorCategory: 'http_error',
                error: `Downloaded payload exceeded ${Math.round(params.maxBytes / 1024)} KB safety cap`,
              };
            }
            resBuffer = Buffer.from(arrBuf);
          }
        } catch (fetchErr: any) {
          clearTimeout(timer);
          const diag = formatDetailedFetchError(fetchErr, currentUrl, timeoutMs);

          const isIncompleteChainTls =
            !isCustomFetch &&
            check.url.protocol === 'https:' &&
            diag.category === 'tls' &&
            /UNABLE_TO_GET_ISSUER_CERT_LOCALLY|UNABLE_TO_VERIFY_LEAF_SIGNATURE|unable to get local issuer/i.test(
              `${diag.summary} ${diag.underlyingCause}`
            );

          const verifiedIpv4 =
            !isCustomFetch &&
            Array.isArray(check.ipv4Addresses) &&
            check.ipv4Addresses.length > 0 &&
            !isPrivateOrReservedIp(check.ipv4Addresses[0])
              ? check.ipv4Addresses[0]
              : undefined;

          if (isIncompleteChainTls) {
            // Strict TLS retry #1: use verified CA trust bundle (Node roots + OS CA store + verified ISRG Root YR/YE)
            try {
              const tlsRes = await fetchWithTrustedTls({
                targetUrl: check.url,
                method: reqMethod,
                headers: params.extraHeaders,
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
                    headers: params.extraHeaders,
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
          } else if (diag.ipv4Candidate && verifiedIpv4 && !hasProxy) {
            // Controlled IPv4 fallback with verified trusted CA bundle & strict SSL verification ALWAYS ON
            try {
              const ipv4Res = await fetchWithTrustedTls({
                targetUrl: check.url,
                method: reqMethod,
                headers: params.extraHeaders,
                body: reqMethod === 'POST' ? params.body : undefined,
                verifiedIpv4,
                maxBytes: params.maxBytes,
                expectBinary: params.expectBinary,
                timeoutMs,
                userAgent: USER_AGENT,
              });
              usedIpv4Fallback = true;
              resStatus = ipv4Res.status;
              resLocation = ipv4Res.headers.location || null;
              resContentType = ipv4Res.headers['content-type'] || '';
              resContentLength = Number(ipv4Res.headers['content-length'] || '0');
              resLastModified = ipv4Res.headers['last-modified'];
              resBuffer = ipv4Res.buffer;
            } catch (ipv4Err: any) {
              const ipv4Diag = formatDetailedFetchError(ipv4Err, currentUrl, timeoutMs);
              lastError = `${diag.summary} (IPv4 fallback also failed: ${ipv4Diag.summary})`;
              lastErrorCategory = diag.category;
              lastUnderlyingCause = `${diag.underlyingCause} | IPv4: ${ipv4Diag.underlyingCause}`;
              attemptRetryable = diag.retryable || ipv4Diag.retryable;
              break;
            }
          } else {
            lastError = diag.summary;
            lastErrorCategory = diag.category;
            lastUnderlyingCause = diag.underlyingCause;
            attemptRetryable = diag.retryable;
            break;
          }
        }

        lastStatus = resStatus;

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
          lastError = `HTTP ${resStatus} (${resStatus === 429 ? 'Rate limited' : 'Remote server error'})`;
          lastErrorCategory = resStatus === 429 ? 'http_restricted' : 'http_error';
          attemptRetryable = true;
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
          contentType: resContentType,
          lastModified: resLastModified,
          finalUrl: currentUrl,
          buffer: resBuffer,
          text: params.expectBinary ? undefined : resBuffer.toString('utf8'),
          attempts: attempt,
          usedIpv4Fallback,
          usedVerifiedCaChain,
        };
      }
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

    const backoffMs = Math.min(5000, 650 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 250));
    await new Promise((r) => setTimeout(r, backoffMs));
  }

  return {
    ok: false,
    status: lastStatus,
    finalUrl: lastFinalUrl,
    attempts: maxAttempts,
    usedIpv4Fallback,
    usedVerifiedCaChain,
    errorCategory: lastErrorCategory,
    underlyingCause: lastUnderlyingCause,
    error: lastError,
  };
}

const RELEVANT_NOTICE_REGEX =
  /\b(advt|advertisement|recruitment|vacanc|notification|notice|corrigendum|addendum|(?:date|deadline|last\s*date)\s*extension|extended\s*(?:till|up\s*to|date)|admit\s*card|hall\s*ticket|call\s*letter|result|selection\s*list|merit\s*list|shortlist|answer\s*key|objection|syllabus|date\s*sheet|datesheet|exam(?:ination)?\s*(?:form|schedule|calendar)|admission|counselling|scholarship|document\s*verification|dv\s*schedule|cen\s*\d|provisional|final\s*list|cut[\s-]?off|re-?evaluation|backlog)\b/i;

const NOISE_ANCHOR_REGEX =
  /^(home|about\s*us|contact\s*us|login|sign\s*in|register|sitemap|privacy\s*policy|terms|copyright|feedback|rti|help|faq|gallery|tenders?|archive|skip\s*to|screen\s*reader|hindi|english|urdu|read\s*more|view\s*all|click\s*here|more|download|examination\s*schedule|national\s*scholarship\s*portal|notices?|notifications?|announcements?|results?|admit\s*cards?|admissions?|scholarships?|\d+)$/i;

// Static administrative / policy / directory / evergreen utility pages & PDFs that are NEVER live notice articles
const BOILERPLATE_LINK_REGEX =
  /\b(admission\s*policy|admissions?\s*policy|general\s*guidelines|scheme\s*guidelines?|schemeguidelines|specifications?\b|policy\s*document|ordinances?\b|statutes?\b|academic\s*calendar|holiday\s*list|list\s*of\s*holidays|fee\s*structure|anti[\s-]?ragging|naac\b|iqac\b|nirf\b|handbook|brochure|information\s*brochure|common\s*prospectus|prospectus\b|proforma|specimen\s*form|blank\s*format|chairman'?s?\s*message|vice[\s-]?chancellor'?s?\s*message|dy\.?\s*rd'?s?\s*desk|regional\s*director'?s?\s*desk|telephone\s*directory|contact\s*directory|study\s*material\s*catalogue|grievance\s*redressal|abc\s*registration\s*guidelines|how\s*to\s*fill\s*(?:the\s*)?(?:online\s*)?registration\s*form|archive\s*notice|archived\s*notices?|old\s*notices?|pay\s*online\s*fee|directorates?\s*of\s*admission|user\s*manual|citizen\s*charter|right\s*to\s*information|annual\s*report|list\s*of\s*study\s*centres?|regional\s*centres?\s*list|tender\s*notice|e-?nit\b|quotation|niq\b|frequently\s*asked\s*questions|helpdesk\s*contact|vision\s*&?\s*mission|org(?:anization|anisation)\s*chart|photo\s*gallery|vigilance\s*awareness|school\s*of\s+[a-z\s]+studies|disclaimer|privacy\s*policy|terms\s*(?:&|and)\s*conditions|accessibility\s*statement|web\s*information\s*manager|copyright\s*policy)\b/i;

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
 * Rejects generic pages, admission policies, evergreen guidelines, and completely undated
 * static documents so they NEVER become published posts or review drafts (Requirement 7).
 */
export function isStaticOrUndatedNonNotice(
  candidate: ExtractedNoticeCandidate,
  fetchedText: string
): { reject: boolean; reason?: string } {
  const cleanTitle = candidate.title.trim();
  if (!cleanTitle || cleanTitle.length < 14) {
    return { reject: true, reason: 'Title too short or generic' };
  }
  if (NOISE_ANCHOR_REGEX.test(cleanTitle)) {
    return { reject: true, reason: 'Navigation / boilerplate anchor text' };
  }
  if (BOILERPLATE_LINK_REGEX.test(cleanTitle) || BOILERPLATE_LINK_REGEX.test(candidate.officialNotificationUrl)) {
    return { reject: true, reason: 'Static policy, brochure, directory, or non-notice page' };
  }
  if (/^(?:click\s+here|view\s+more|read\s+more|download\s+(?:here|now|pdf)|more\s+details|view\s+details)$/i.test(cleanTitle)) {
    return { reject: true, reason: 'Generic non-descriptive link anchor' };
  }

  // Strictly block completely undated static documents (no verified date anywhere in listing,
  // title, URL, PDF/HTML body, OR HTTP Last-Modified header) unless the document explicitly
  // carries BOTH a current 2026/2027 advertisement/CEN reference AND a 2026/2027 deadline/exam date.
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
    /\b(?:admission\s+policy|cookie\s+policy|privacy\s+policy|sign\s+in\s+to\s+continue|enter\s+captcha)\b/i.test(
      fetchedText.slice(0, 400)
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
      const parsedPubDate =
        parseIndianDateString(rawPubDate) ||
        (rawPubDate && !Number.isNaN(Date.parse(rawPubDate)) && Date.parse(rawPubDate) > Date.UTC(2000, 0, 1)
          ? getTodayIstDdMmYyyy(new Date(rawPubDate))
          : undefined);
      try {
        const absUrl = new URL(rawHref, baseUrl).toString();
        if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;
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
        if (!RELEVANT_NOTICE_REGEX.test(title) || BOILERPLATE_LINK_REGEX.test(title) || BOILERPLATE_LINK_REGEX.test(absUrl)) continue;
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

  // 3. HTML Anchor extraction with surrounding date context
  const anchorRegex = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null && discovered.length < 40) {
    const rawHref = decodeHtmlEntities(match[1]).trim();
    if (!rawHref || /^(?:javascript:|mailto:|tel:|data:)/i.test(rawHref)) continue;

    const anchorText = sanitizeExtractedNoticeTitle(stripHtmlToCleanText(match[2]));
    if (!anchorText || anchorText.length < 14 || anchorText.length > 260) continue;
    if (NOISE_ANCHOR_REGEX.test(anchorText)) continue;
    if (BOILERPLATE_LINK_REGEX.test(anchorText) || BOILERPLATE_LINK_REGEX.test(rawHref)) continue;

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
    if (!isPdfUrl && !RELEVANT_NOTICE_REGEX.test(anchorText)) continue;
    // Require non-PDF anchors to look like real notices (at least 4 words OR contain a date/year/advt no.)
    const wordCount = anchorText.split(/\s+/).filter(Boolean).length;
    if (!isPdfUrl && wordCount < 4 && !/\b(?:202\d|advt|cen|no\.?\s*\d|\d{2}[/-]\d{2})\b/i.test(anchorText)) {
      continue;
    }

    // Look in a small 220-char window before/after the anchor for a date column (e.g. table row date)
    const startIdx = Math.max(0, match.index - 180);
    const endIdx = Math.min(html.length, match.index + match[0].length + 180);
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
      title: anchorText,
      noticeUrl: absUrl,
      portalUrl: displayPortalUrl,
      publishedDateHint: dateHint,
      publishedDateHintSource: dateHint ? 'surrounding_text' : undefined,
      snippet: surroundingText.slice(0, 320),
      isPdfUrl,
    });
  }

  return discovered;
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
    if (NOISE_ANCHOR_REGEX.test(title)) continue;
    if (BOILERPLATE_LINK_REGEX.test(title) || BOILERPLATE_LINK_REGEX.test(absUrl)) continue;

    const isPdfUrl =
      chosenLink.isPdf ||
      /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/foldermanager\/notification\/|\/attachment\//i.test(absUrl);
    if (!isDedicatedNoticeTable && !isPdfUrl && !RELEVANT_NOTICE_REGEX.test(title)) continue;

    // Look for a dedicated date column in the row (short cell containing a date)
    let tableDateHint: string | undefined;
    for (const cell of cells) {
      if (cell.text.length <= 45) {
        const parsed = parseIndianDateString(cell.text);
        if (parsed) {
          tableDateHint = parsed;
          break;
        }
      }
    }
    const rowPlainText = cells.map((c) => c.text).filter(Boolean).join(' | ');
    if (!tableDateHint) {
      tableDateHint = parseIndianDateString(rowPlainText);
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
      publishedDateHintSource: tableDateHint ? 'table_column' : undefined,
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
  const postDate = candidate.postDate || todayIst;

  const isScholarship = candidate.category === 'scholarships';
  const postType: SarkariItem['postType'] = isScholarship
    ? 'Scholarship'
    : candidate.stage === 'admit_card' || candidate.stage === 'date_sheet'
    ? 'Admit Card'
    : candidate.stage === 'result'
    ? 'Result'
    : candidate.stage === 'answer_key'
    ? 'Answer Key'
    : candidate.stage === 'admission'
    ? 'Admission'
    : candidate.stage === 'scheme'
    ? 'Scheme'
    : 'Job';

  const section: SarkariItem['section'] =
    candidate.category === 'admissions' ||
    candidate.category === 'scholarships' ||
    candidate.category === 'exam_forms' ||
    candidate.category === 'cluster_univ' ||
    candidate.category === 'ignou' ||
    candidate.category === 'nta'
      ? 'education'
      : 'jobs';

  const structuredType: PostStructuredType =
    candidate.stage === 'admit_card'
      ? 'admit_card'
      : candidate.stage === 'result'
      ? 'result'
      : candidate.stage === 'answer_key'
      ? 'answer_key'
      : candidate.stage === 'document_verification'
      ? 'dv'
      : candidate.stage === 'date_sheet' || candidate.stage === 'examination'
      ? 'exam'
      : candidate.stage === 'admission'
      ? 'admission'
      : 'application';

  const status: SarkariItem['status'] =
    candidate.stage === 'result' ? 'Result' : 'Open';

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
  const seoTitle =
    cleanTitleForSeo.length <= 54
      ? `${cleanTitleForSeo} | CSC DOST`
      : `${cleanTitleForSeo.slice(0, 51).trim()}... | CSC DOST`;
  const seoDescription = candidate.shortInfo.slice(0, 158);
  const seoKeywords = Array.from(
    new Set(
      [
        candidate.org,
        cleanTitleForSeo,
        candidate.advertisementNo || '',
        candidate.examYear || '',
        `${candidate.org} ${postType}`,
        candidate.jkDomicile ? 'Jammu and Kashmir' : '',
        'Official Notification',
        'CSC DOST',
      ].filter(Boolean)
    )
  );

  // Build grounded timeline steps exclusively from real extracted dates
  const timelineSteps: TimelineStep[] = [
    { label: 'Official Notice Issued', date: postDate, status: 'done' },
  ];
  if (candidate.startDate) {
    timelineSteps.push({ label: 'Application / Portal Opens', date: candidate.startDate, status: 'done' });
  }
  if (candidate.lastDate) {
    timelineSteps.push({ label: 'Last Date / Closing Deadline', date: candidate.lastDate, status: 'active' });
  }
  if (candidate.feeDeadline) {
    timelineSteps.push({ label: 'Fee Payment Deadline', date: candidate.feeDeadline, status: 'upcoming' });
  }
  if (candidate.eventDate) {
    const evtLabel =
      candidate.stage === 'admit_card' || candidate.stage === 'date_sheet'
        ? 'Examination / Schedule Date'
        : candidate.stage === 'document_verification'
        ? 'Document Verification Date'
        : 'Scheduled Event Date';
    timelineSteps.push({ label: evtLabel, date: candidate.eventDate, status: 'upcoming' });
  }

  // Stage-appropriate official document checklist
  const documentsRequired: string[] =
    candidate.stage === 'admit_card'
      ? [
          'Registration / Roll Number and Date of Birth',
          'Printed Official Admit Card / Hall Ticket',
          'Valid Original Photo ID Proof (Aadhaar / Voter ID / Driving Licence)',
        ]
      : candidate.stage === 'result' || candidate.stage === 'answer_key'
      ? [
          'Application / Roll Number for checking official list or response sheet',
          'Copy of Official Notification / Result PDF for future reference',
        ]
      : [
          'Valid Photo Identity Proof (Aadhaar Card / Voter ID / Passport)',
          'Relevant Educational Qualification Marksheets & Certificates',
          'Recent Passport-Size Photograph and Scanned Signature',
          ...(candidate.jkDomicile ? ['Jammu & Kashmir Domicile / Category Certificate (if applicable)'] : ['Category / Reservation Certificate (if applicable)']),
        ];

  const isPdfLink = /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/attachment\//i.test(
    candidate.officialNotificationUrl
  );
  const notificationPdfUrl =
    candidate.pdfSha256 || isPdfLink ? candidate.officialNotificationUrl : undefined;

  // Grounded FAQs built strictly from verified extracted fields
  const faq: PostFaqItem[] = [
    {
      question: `Which authority issued ${cleanTitleForSeo}?`,
      answer: `This official ${postType.toLowerCase()} notification was published by ${candidate.org}${candidate.advertisementNo ? ` (${candidate.advertisementNo})` : ''} on ${postDate}.`,
    },
    ...(candidate.lastDate
      ? [
          {
            question: `What is the last date mentioned in the official notice?`,
            answer: `As per the verified official notice, the closing deadline is ${candidate.lastDate}. Always confirm final timings on the official portal before submitting.`,
          },
        ]
      : []),
    ...(candidate.eligibility
      ? [
          {
            question: `What is the eligibility criteria for ${candidate.org} ${postType}?`,
            answer: candidate.eligibility,
          },
        ]
      : []),
    {
      question: `Where can I check the official notification PDF or portal link?`,
      answer: `Use the verified official source link (${candidate.officialNotificationUrl}) provided in the Important Links section on this page.`,
    },
  ];

  const item: SarkariItem & { pdfSha256?: string; autoSyncedAt?: string; autoSyncSourceId?: string } = {
    id: slug,
    slug,
    title: candidate.title,
    category: candidate.category,
    section,
    type: structuredType,
    org: candidate.org,
    institution: candidate.org,
    department: candidate.org,
    stage: candidate.stage,
    noticeType: candidate.noticeType,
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
    howToApply: candidate.howToApply,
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
    editorialReviewRequired: publicationStatus === 'draft',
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

  const prevCorrectionHistory = existing.verification?.correctionHistory || [];
  const historyNote = `${todayIst}: ${candidate.title}${changes.length ? ` (${changes.join('; ')})` : ''} [${candidate.officialNotificationUrl}]`;

  if (!prevCorrectionHistory.some((h) => h.includes(candidate.officialNotificationUrl))) {
    changes.push(`Added official amendment/extension notice: ${candidate.title}`);
  }

  merged.verification = {
    ...(existing.verification || {}),
    lastVerified: todayIst,
    verifiedClosingDate: merged.lastDate || existing.verification?.verifiedClosingDate,
    amendmentUrls: nextAmendmentUrls,
    correctionHistory: [...prevCorrectionHistory, historyNote].slice(-12),
  };

  return { merged, changes };
}

export interface RunDailyAutoSyncOptions {
  trigger: 'scheduled_ist' | 'external_cron' | 'manual' | 'dry_run';
  dryRun?: boolean;
  sourceIds?: string[]; // Optional filter to retry specific failed sources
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
  outcome: 'extracted' | 'reachable_no_notices' | 'restricted' | 'failing';
  updatedHealth: AutoSyncSourceHealth;
  httpStatus?: number;
  errorMessage?: string;
  failedLog?: AutoSyncFailedSourceLog;
  restrictedLog?: AutoSyncFailedSourceLog;
  reachableEmptyLog?: AutoSyncFailedSourceLog;
  brokenLinks: AutoSyncBrokenLinkLog[];
  candidates: ExtractedNoticeCandidate[];
  rawDiscoveredCount: number;
}

async function scanSinglePortal(params: {
  src: OfficialPortalSource;
  dryRun: boolean;
  now: Date;
  settings: AutoSyncSettings;
  prevHealth?: AutoSyncSourceHealth;
  allowedHosts: Set<string>;
  runtimeCfg: { timeoutMs: number; concurrency: number; maxRetries: number };
  fetchImpl: typeof fetch;
}): Promise<SinglePortalScanOutcome> {
  const { src, dryRun, now, settings, allowedHosts, runtimeCfg, fetchImpl } = params;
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
  const fallbackUrls = src.fallbackUrls || [];

  let anyHttp200 = false;
  let lastHttpStatus: number | undefined;
  let usedIpv4Fallback = false;
  let usedVerifiedCaChain = false;
  let usedCentralFallback = false;
  let extractionMethodUsed = src.extractionMethodLabel || src.parserType;
  let sawJsShell = false;
  let lastFail: AutoSyncFailedSourceLog | null = null;
  const rawDiscovered: RawDiscoveredNotice[] = [];
  const seenNoticeUrls = new Set<string>();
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
    isCentralFallback = false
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

    if (found.length === 0 && !isJson && detectJsRenderedShell(bodyText)) {
      sawJsShell = true;
    }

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
        if (isCentralFallback) addedFromFallback++;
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
      continue;
    }

    anyHttp200 = true;
    collectFromResponse(res.text || '', res.contentType || '', res.finalUrl, 'cusrinagar_partial', false);
  }

  // 2. Fetch primary URL + any configured additional notice/result subpages
  //    (Skip redundant empty wrapper HTML when dedicated POST partials already yielded notices)
  const shouldFetchPrimaryUrls = postEndpoints.length === 0 || rawDiscovered.length === 0;
  if (shouldFetchPrimaryUrls) {
    for (const tryUrl of primaryUrls) {
      const res = await safeFetchOfficialResource({
        url: tryUrl,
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
        continue;
      }

      anyHttp200 = true;
      collectFromResponse(res.text || '', res.contentType || '', res.finalUrl, undefined, false);
    }
  }

  // 3. Try verified fallback URLs (including permitted central SSC / NTA / RRB noticeboards) ONLY when primary yielded 0 notices
  if (rawDiscovered.length === 0 && fallbackUrls.length > 0) {
    const isCentralFallbackConfig = Boolean(
      src.centralFallbackFilterPattern ||
        src.fallbackParserType ||
        src.rrbRegionTag ||
        fallbackUrls.some((u) => /ssc\.gov\.in|nta\.ac\.in|rrb\.indianrailways\.gov\.in|rrbapply\.gov\.in/i.test(u))
    );

    for (const fbUrl of fallbackUrls) {
      const res = await safeFetchOfficialResource({
        url: fbUrl,
        allowedHosts,
        maxBytes: MAX_HTML_BYTES,
        expectBinary: false,
        maxAttempts: Math.max(1, runtimeCfg.maxRetries - 1),
        timeoutMs: runtimeCfg.timeoutMs,
        fetchImpl,
      });

      if (res.usedIpv4Fallback) usedIpv4Fallback = true;
      if (res.usedVerifiedCaChain) usedVerifiedCaChain = true;
      if (res.status) lastHttpStatus = res.status;

      if (!res.ok) {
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
      collectFromResponse(
        res.text || '',
        res.contentType || '',
        res.finalUrl,
        src.fallbackParserType,
        isCentralFallbackConfig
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
    const failRecord: AutoSyncFailedSourceLog = lastFail || {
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
      lastCheckedAt: now.toISOString(),
      lastStatus: isRestricted ? 'restricted' : 'failing',
      lastHttpStatus: failRecord.statusCode,
      lastErrorCategory: failRecord.errorCategory || (isRestricted ? 'http_restricted' : 'network'),
      lastDiagnosticDetail: failRecord.underlyingCause || failRecord.error,
      usedIpv4Fallback,
      usedVerifiedCaChain,
      usedCentralFallback,
      extractionMethodUsed,
      consecutiveFailures: dryRun ? prevHealth.consecutiveFailures || 0 : (prevHealth.consecutiveFailures || 0) + 1,
      lastError: failRecord.error,
      rawLinksDiscoveredLastRun: 0,
      itemsFoundLastRun: 0,
    };

    return {
      outcome: isRestricted ? 'restricted' : 'failing',
      updatedHealth,
      httpStatus: failRecord.statusCode,
      errorMessage: `${src.name}: ${failRecord.error}`,
      failedLog: { ...failRecord, restricted: isRestricted },
      restrictedLog: isRestricted ? { ...failRecord, restricted: true } : undefined,
      brokenLinks,
      candidates: extractedCandidates,
      rawDiscoveredCount: 0,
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
      lastCheckedAt: now.toISOString(),
      lastReachableAt: now.toISOString(),
      lastStatus: 'reachable_no_notices',
      lastHttpStatus: lastHttpStatus || 200,
      lastErrorCategory: emptyCategory,
      lastDiagnosticDetail: emptyReason,
      usedIpv4Fallback,
      usedVerifiedCaChain,
      usedCentralFallback,
      extractionMethodUsed,
      consecutiveFailures: dryRun ? prevHealth.consecutiveFailures || 0 : (prevHealth.consecutiveFailures || 0) + 1,
      lastError: emptyReason,
      rawLinksDiscoveredLastRun: 0,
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
    };
  }

  // Case C: Portal returned HTTP 200 OK AND yielded >= 1 validated official notice link
  const selectedRaw = rawDiscovered.slice(0, 12);
  let keptFromSource = 0;

  for (const raw of selectedRaw) {
    // Fast pre-filter ONLY when listing has an authoritative API/RSS/table date column older than hardFloorMs
    if (raw.publishedDateHintSource === 'api_or_feed' || raw.publishedDateHintSource === 'table_column') {
      const hintDate = parseIndianDateString(raw.publishedDateHint);
      const hintMs = ddMmYyyyToIstMidnightMs(hintDate);
      if (hintMs !== undefined && hintMs < hardFloorMs) {
        continue;
      }
    } else {
      const upperHistoricalMs = inferUpperBoundHistoricalDateMs(`${raw.title} ${raw.noticeUrl}`);
      if (upperHistoricalMs !== undefined && upperHistoricalMs < hardFloorMs) {
        continue;
      }
    }

    let fetchedText = raw.snippet || '';
    let pdfSha256: string | undefined;
    let httpLastModified: string | undefined;

    if (raw.noticeUrl !== src.url && raw.noticeUrl !== src.publicPortalUrl) {
      const detailRes = await safeFetchOfficialResource({
        url: raw.noticeUrl,
        allowedHosts,
        maxBytes: raw.isPdfUrl ? MAX_PDF_BYTES : MAX_HTML_BYTES,
        expectBinary: raw.isPdfUrl,
        maxAttempts: 2,
        timeoutMs: runtimeCfg.timeoutMs,
        fetchImpl,
      });
      if (detailRes.usedVerifiedCaChain) usedVerifiedCaChain = true;
      if (detailRes.ok) {
        httpLastModified = detailRes.lastModified;
        const isPdfResponse =
          raw.isPdfUrl ||
          (detailRes.contentType || '').toLowerCase().includes('application/pdf') ||
          (detailRes.buffer && detailRes.buffer.subarray(0, 8).toString('latin1').includes('%PDF-'));

        if (isPdfResponse && detailRes.buffer) {
          const parsedPdf = await extractTextAndHashFromPdfBuffer(detailRes.buffer);
          pdfSha256 = parsedPdf.sha256;
          if (parsedPdf.text) fetchedText = parsedPdf.text;
        } else if (detailRes.text) {
          fetchedText = stripHtmlToCleanText(detailRes.text).slice(0, 25_000);
        }
      } else if (!detailRes.robotsBlocked) {
        brokenLinks.push({
          sourceId: src.id,
          sourceName: src.name,
          title: raw.title,
          url: raw.noticeUrl,
          statusCode: detailRes.status,
          error: detailRes.error || 'Official link unreachable',
          errorCategory: detailRes.errorCategory,
        });
      }
    }

    const candidate = buildExtractedNoticeCandidate({
      raw,
      fetchedText,
      pdfSha256,
      httpLastModified,
      now,
    });

    const staticCheck = isStaticOrUndatedNonNotice(candidate, fetchedText);
    if (staticCheck.reject) {
      continue;
    }

    // Strict publication-date cutoff enforcement (fixes pre-11-Dec-2026 leaks such as 10 Dec 2026 Kashmir Univ notices)
    const effectiveDateMs =
      candidate.publishedDateMs ??
      inferUpperBoundHistoricalDateMs(`${candidate.title} ${fetchedText.slice(0, 400)}`);
    if (effectiveDateMs !== undefined && effectiveDateMs < hardFloorMs) {
      continue;
    }

    extractedCandidates.push(candidate);
    keptFromSource++;
  }

  // Advance this portal's independent extraction cursor ONLY on real (non-dry-run) scans!
  const nextExtractionIso = dryRun
    ? prevHealth.lastSuccessfulExtractionAt || prevHealth.lastSuccessAt
    : now.toISOString();

  const detailTags: string[] = [];
  if (usedVerifiedCaChain) detailTags.push('verified CA chain');
  if (usedCentralFallback) detailTags.push('central official fallback');
  if (usedIpv4Fallback) detailTags.push('IPv4 fallback');

  const updatedHealth: AutoSyncSourceHealth = {
    ...prevHealth,
    name: src.name,
    url: src.publicPortalUrl || src.url,
    lastCheckedAt: now.toISOString(),
    lastReachableAt: now.toISOString(),
    lastSuccessAt: nextExtractionIso,
    lastSuccessfulExtractionAt: nextExtractionIso,
    lastStatus: 'extracted',
    lastHttpStatus: lastHttpStatus || 200,
    lastErrorCategory: undefined,
    lastDiagnosticDetail: `Extracted ${rawDiscovered.length} notice link(s); ${keptFromSource} in active window${
      detailTags.length ? ` (${detailTags.join(', ')})` : ''
    }`,
    usedIpv4Fallback,
    usedVerifiedCaChain,
    usedCentralFallback,
    extractionMethodUsed,
    consecutiveFailures: dryRun ? prevHealth.consecutiveFailures || 0 : 0,
    lastError: undefined,
    rawLinksDiscoveredLastRun: rawDiscovered.length,
    itemsFoundLastRun: keptFromSource,
  };

  return {
    outcome: 'extracted',
    updatedHealth,
    httpStatus: lastHttpStatus || 200,
    brokenLinks,
    candidates: extractedCandidates,
    rawDiscoveredCount: rawDiscovered.length,
  };
}

async function executeDailyContentAutoSyncInternal(
  options: RunDailyAutoSyncOptions
): Promise<AutoSyncRunRecord> {
  const now = options.now || new Date();
  const startedAtMs = Date.now();
  const startedAt = now.toISOString();
  const dryRun = Boolean(options.dryRun || options.trigger === 'dry_run');
  const runId = `autosync_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  const settings = getAutoSyncSettings();
  const { windowStartIso, windowEndIso } = computeScanWindowStartIso(now);

  const allSources = getAllVerifiedPortalSources();
  const targetSources =
    Array.isArray(options.sourceIds) && options.sourceIds.length > 0
      ? allSources.filter((s) => options.sourceIds!.includes(s.id))
      : allSources.filter((s) => s.enabled);

  const allowedHosts = buildAllowedOfficialHostsSet(allSources);
  const sourceHealth = getAutoSyncSourceHealth();
  const runtimeCfg = getAutoSyncRuntimeConfig();

  const failedSources: AutoSyncFailedSourceLog[] = [];
  const restrictedSources: AutoSyncFailedSourceLog[] = [];
  const reachableEmptySources: AutoSyncFailedSourceLog[] = [];
  const brokenLinks: AutoSyncBrokenLinkLog[] = [];
  const extractedCandidates: ExtractedNoticeCandidate[] = [];
  let sourcesExtracted = 0;
  let sourcesReachableNoNotices = 0;
  let sourcesRestricted = 0;

  if (Array.isArray(options.injectedCandidates)) {
    extractedCandidates.push(...options.injectedCandidates);
    sourcesExtracted = targetSources.length;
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
        });
        sourceHealth[src.id] = res.updatedHealth;
        if (res.outcome === 'extracted') sourcesExtracted++;
        else if (res.outcome === 'reachable_no_notices') sourcesReachableNoNotices++;
        else if (res.outcome === 'restricted') sourcesRestricted++;
        if (res.failedLog) failedSources.push(res.failedLog);
        if (res.restrictedLog) restrictedSources.push(res.restrictedLog);
        if (res.reachableEmptyLog) reachableEmptySources.push(res.reachableEmptyLog);
        if (res.brokenLinks.length) brokenLinks.push(...res.brokenLinks);
        if (res.candidates.length) extractedCandidates.push(...res.candidates);
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, targetSources.length)) }, () => worker()));
  }

  return finalizeAutoSyncRun({
    runId,
    trigger: options.trigger,
    dryRun,
    now,
    startedAt,
    startedAtMs,
    windowStartIso,
    windowEndIso,
    settings,
    targetSourcesCount: targetSources.length,
    sourcesExtracted,
    sourcesReachableNoNotices,
    sourcesRestricted,
    failedSources,
    restrictedSources,
    reachableEmptySources,
    brokenLinks,
    extractedCandidates,
    sourceHealth: Array.isArray(options.injectedCandidates) ? undefined : sourceHealth,
  });
}

async function finalizeAutoSyncRun(params: {
  runId: string;
  trigger: RunDailyAutoSyncOptions['trigger'];
  dryRun: boolean;
  now: Date;
  startedAt: string;
  startedAtMs: number;
  windowStartIso: string;
  windowEndIso: string;
  settings: AutoSyncSettings;
  targetSourcesCount: number;
  sourcesExtracted: number;
  sourcesReachableNoNotices: number;
  sourcesRestricted: number;
  failedSources: AutoSyncFailedSourceLog[];
  restrictedSources: AutoSyncFailedSourceLog[];
  reachableEmptySources: AutoSyncFailedSourceLog[];
  brokenLinks: AutoSyncBrokenLinkLog[];
  extractedCandidates: ExtractedNoticeCandidate[];
  sourceHealth?: Record<string, AutoSyncSourceHealth>;
}): Promise<AutoSyncRunRecord> {
  const {
    runId,
    trigger,
    dryRun,
    now,
    startedAt,
    startedAtMs,
    windowStartIso,
    windowEndIso,
    settings,
    targetSourcesCount,
    sourcesExtracted,
    sourcesReachableNoNotices,
    sourcesRestricted,
    failedSources,
    restrictedSources,
    reachableEmptySources,
    brokenLinks,
    extractedCandidates,
    sourceHealth,
  } = params;

  // Evaluate every candidate against the FULL database (published + drafts + archived + unique index)
  const publishedItems: AutoSyncItemLog[] = [];
  const updatedItems: AutoSyncItemLog[] = [];
  const draftItems: AutoSyncItemLog[] = [];
  const duplicateItems: AutoSyncItemLog[] = [];

  // Reload fresh corpus snapshot and keep updating it in-memory during this run so cross-portal duplicates
  // (e.g., 21 Regional RRBs posting the same CEN notice simultaneously) are deduplicated immediately!
  const corpus: ExistingCorpusSnapshot = loadFullExistingCorpus();
  let committedMutationsThisRun = 0;
  let backupCreatedPath: string | null = null;

  const ensurePreMutationBackup = () => {
    if (!dryRun && !backupCreatedPath) {
      backupCreatedPath = createAutomaticDbBackup('pre-autosync');
    }
  };

  for (const candidate of extractedCandidates) {
    if (committedMutationsThisRun >= (settings.maxPostsPerRun || 40)) {
      break;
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

      if (!dryRun && settings.autoPublishEnabled && candidate.confidence >= settings.minAutoPublishConfidence) {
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
        // Queue update proposal for manual review when uncertain or auto-publish paused
        const prop: ReviewQueueItem = {
          id: `upd_${merged.id}_${Date.now().toString(36)}`,
          kind: 'update_proposal',
          postId: merged.id,
          title: candidate.title,
          category: merged.category,
          sourceId: candidate.sourceId,
          sourceUrl: candidate.officialLink,
          officialNotificationUrl: candidate.officialNotificationUrl,
          confidence: candidate.confidence,
          validationFlags: candidate.uncertainReasons.length
            ? candidate.uncertainReasons
            : ['Auto-publish paused — review amendment before applying'],
          shortInfo: `${changes.join(' | ')}`,
          lastDate: candidate.lastDate,
          sourceExcerpt: candidate.sourceExcerpt,
          reviewStatus: 'unreviewed',
          status: 'pending',
          detectedAt: now.toISOString(),
        };
        upsertReviewQueueItem(prop);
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
      } else if (!settings.autoPublishEnabled) {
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
          reason: `Simulated update proposal (Dry Run — not saved; ${changes.join('; ')})`,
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
    const isHighConfidence =
      candidate.confidence >= settings.minAutoPublishConfidence &&
      candidate.uncertainReasons.length === 0 &&
      Boolean(candidate.postDate);

    const willAutoPublish = settings.autoPublishEnabled && isHighConfidence;
    const publicationStatus: 'published' | 'draft' = willAutoPublish ? 'published' : 'draft';

    const newPost = buildSarkariItemFromCandidate({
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
        upsertReviewQueueItem({
          id: `draft_${newPost.id}`,
          kind: 'new_draft',
          postId: newPost.id,
          title: newPost.title,
          category: newPost.category,
          sourceId: candidate.sourceId,
          sourceUrl: candidate.officialLink,
          officialNotificationUrl: candidate.officialNotificationUrl,
          confidence: candidate.confidence,
          validationFlags:
            candidate.uncertainReasons.length > 0
              ? candidate.uncertainReasons
              : ['Auto-publish disabled — ready for manual publish approval'],
          shortInfo: newPost.shortInfo,
          eligibility: newPost.eligibility,
          lastDate: newPost.lastDate,
          sourceExcerpt: candidate.sourceExcerpt,
          reviewStatus: 'unreviewed',
          status: 'pending',
          detectedAt: now.toISOString(),
        });
      }
      committedMutationsThisRun++;
    }

    // Update in-run corpus so later items in the SAME run (even in dry-run!) catch cross-portal duplicates
    corpus.allPosts.unshift(newPost);
    corpus.uniqueIndex.slugs[newPost.id.toLowerCase()] = newPost.id;
    for (const h of evalRes.urlHashes) corpus.uniqueIndex.urlHashes[h] = newPost.id;
    if (candidate.pdfSha256) corpus.uniqueIndex.pdfHashes[candidate.pdfSha256] = newPost.id;
    for (const ck of evalRes.compositeKeys) corpus.uniqueIndex.compositeKeys[ck] = newPost.id;

    const logEntry: AutoSyncItemLog = {
      postId: newPost.id,
      title: newPost.title,
      category: newPost.category,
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
      reason: dryRun
        ? publicationStatus === 'draft'
          ? candidate.uncertainReasons.length > 0
            ? `Simulated draft candidate (Dry Run — not saved; review flag: ${candidate.uncertainReasons[0]})`
            : 'Simulated draft candidate (Dry Run — not saved to database; auto-publish is off)'
          : `Simulated publish candidate (Dry Run — not saved; ${evalRes.reason})`
        : publicationStatus === 'draft'
        ? candidate.uncertainReasons.length > 0
          ? `Saved as draft (uncertain: ${candidate.uncertainReasons[0]})`
          : 'Saved as draft (auto-publish toggle is off)'
        : evalRes.reason,
      action: publicationStatus === 'published' ? 'published' : 'draft',
      dryRunSimulated: dryRun,
    };

    if (publicationStatus === 'published') publishedItems.push(logEntry);
    else draftItems.push(logEntry);
  }

  const completedAt = new Date().toISOString();
  const sourcesSucceeded = sourcesExtracted;
  const nonRestrictedFailures = failedSources.filter((f) => !f.restricted);
  const status: AutoSyncRunRecord['status'] =
    sourcesExtracted === 0 && targetSourcesCount > 0
      ? 'failed'
      : failedSources.length > 0 || reachableEmptySources.length > 0
      ? 'partial'
      : 'ok';

  const runRecord: AutoSyncRunRecord = {
    id: runId,
    startedAt,
    completedAt,
    durationMs: Date.now() - startedAtMs,
    trigger,
    dryRun,
    status,
    windowStartIso,
    windowEndIso,
    sourcesChecked: targetSourcesCount,
    sourcesExtracted,
    sourcesReachableNoNotices,
    sourcesRestricted,
    sourcesSucceeded,
    sourcesFailed: nonRestrictedFailures.length,
    candidatesExtracted: extractedCandidates.length,
    publishedCount: publishedItems.length,
    updatedCount: updatedItems.length,
    draftsCount: draftItems.length,
    simulatedDraftCandidatesCount: dryRun ? draftItems.length : 0,
    actualDraftsSavedCount: dryRun ? 0 : draftItems.length,
    duplicatesSkippedCount: duplicateItems.length,
    publishedItems: publishedItems.slice(0, 50),
    updatedItems: updatedItems.slice(0, 50),
    draftItems: draftItems.slice(0, 50),
    duplicateItems: duplicateItems.slice(0, 50),
    failedSources: failedSources.slice(0, 60),
    restrictedSources: restrictedSources.slice(0, 60),
    reachableEmptySources: reachableEmptySources.slice(0, 60),
    brokenLinks: brokenLinks.slice(0, 50),
    backupPath: backupCreatedPath || undefined,
    storageMode: 'db.json',
  };

  // Save portal diagnostic health on BOTH live runs and dry runs (dry runs already preserve lastSuccessfulExtractionAt untouched)
  if (sourceHealth) {
    saveAutoSyncSourceHealth(sourceHealth);
  }

  addAutoSyncRunRecord(runRecord);

  // Update cumulative persistent state (never advance lastSuccessfulScanAt during dry runs!)
  const prevState = getAutoSyncState();
  saveAutoSyncState({
    ...prevState,
    lastScanAt: completedAt,
    lastDryRunAt: dryRun ? completedAt : prevState.lastDryRunAt,
    lastSuccessfulScanAt:
      !dryRun && sourcesExtracted > 0 ? completedAt : prevState.lastSuccessfulScanAt,
    totalAutoPublished: prevState.totalAutoPublished + (dryRun ? 0 : publishedItems.length),
    totalAutoUpdated: prevState.totalAutoUpdated + (dryRun ? 0 : updatedItems.length),
    totalDuplicatesSkipped: prevState.totalDuplicatesSkipped + duplicateItems.length,
    totalDraftsQueued: prevState.totalDraftsQueued + (dryRun ? 0 : draftItems.length),
  });

  // Requirement 9: Persistent Admin Dashboard notifications + optional owner WhatsApp alert
  // (Skipped on dry runs so dry runs never spam alerts or pollute unread inbox)
  if (!dryRun) {
    const isScheduledTrigger = trigger === 'scheduled_ist' || trigger === 'external_cron';

    if (status === 'failed' || nonRestrictedFailures.length > 0) {
      addAutoSyncNotification({
        severity: status === 'failed' ? 'error' : 'warning',
        type: 'scan_failed',
        title:
          status === 'failed'
            ? `Auto-Sync Scan Failed (${nonRestrictedFailures.length} failed, ${sourcesRestricted} restricted)`
            : `${nonRestrictedFailures.length} Portal(s) Failed • ${sourcesRestricted} Restricted • ${sourcesReachableNoNotices} Empty`,
        message:
          status === 'failed'
            ? 'No official portals yielded verified notices during this scan. Every portal preserved its independent last-extracted timestamp for automatic catch-up.'
            : `${sourcesExtracted}/${targetSourcesCount} portals extracted verified notices. Failed/empty portals kept their previous extraction timestamp so zero updates are missed.`,
        runId,
        details: failedSources.slice(0, 10).map((f) => `${f.sourceName} [${f.errorCategory || 'error'}]: ${f.error}`),
      });

      if (isScheduledTrigger && status === 'failed') {
        dispatchOwnerWhatsAppAlert({
          type: 'failure',
          cooldownKey: `autosync_fail_${completedAt.slice(0, 10)}`,
          message: `CSC DOST Auto-Sync failed: ${failedSources.length}/${targetSourcesCount} portals unreachable. Check Admin Dashboard: ${STAFF_REVIEW_URL}`,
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

      if (isScheduledTrigger) {
        dispatchOwnerWhatsAppAlert({
          type: 'summary',
          message: `CSC DOST Auto-Sync: ${publishedItems.length} published, ${updatedItems.length} updated, ${draftItems.length} drafts, ${failedSources.length} sources failing. Review: ${STAFF_REVIEW_URL}`,
          summaryCounts: {
            newDrafts: draftItems.length + publishedItems.length,
            updateProposals: updatedItems.length,
            carefulReview: draftItems.length,
            sourcesFailing: failedSources.length,
          },
          now,
        }).catch(() => {});
      }
    }

    if (brokenLinks.length > 0) {
      addAutoSyncNotification({
        severity: 'warning',
        type: 'broken_links',
        title: `${brokenLinks.length} Broken Official Notice / PDF Link${brokenLinks.length === 1 ? '' : 's'} Detected`,
        message: 'Some official portal notice or PDF URLs returned HTTP errors or timed out during extraction.',
        runId,
        details: brokenLinks.slice(0, 8).map((b) => `${b.sourceName}: ${b.url} (${b.error})`),
      });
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
 * (08:00, 14:00, or 20:00 IST, with a 30-minute restart catch-up window).
 */
export function evaluateScheduledIstSlot(
  now: Date = new Date(),
  scheduledHours: number[] = [8, 14, 20],
  lastScheduledSlotKey = ''
): { shouldRun: boolean; slotKey: string; istHour: number; istMinute: number } {
  const ist = new Date(now.getTime() + 19_800_000);
  const dateKey = ist.toISOString().slice(0, 10);
  const istHour = ist.getUTCHours();
  const istMinute = ist.getUTCMinutes();
  const slotKey = `${dateKey}-${String(istHour).padStart(2, '0')}-IST`;

  // 30-minute catch-up window guarantees a Hostinger server restart near 8 AM / 2 PM / 8 PM IST never drops a run
  const inCatchUpWindow = scheduledHours.includes(istHour) && istMinute < 30;
  const shouldRun = inCatchUpWindow && lastScheduledSlotKey !== slotKey;

  return { shouldRun, slotKey, istHour, istMinute };
}

/**
 * Starts (or attaches to) a persistent, resumable background scan job.
 * Returns immediately with a jobId (< 50ms) so Hostinger reverse proxies never time out.
 */
export function startBackgroundAutoSyncJob(options: {
  trigger: RunDailyAutoSyncOptions['trigger'];
  dryRun?: boolean;
  sourceIds?: string[];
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
  const targetSources =
    Array.isArray(options.sourceIds) && options.sourceIds.length > 0
      ? allSources.filter((s) => options.sourceIds!.includes(s.id) && validSourceSet.has(s.id))
      : allSources.filter((s) => s.enabled);

  const dryRun = Boolean(options.dryRun || options.trigger === 'dry_run');
  const nowIso = new Date().toISOString();
  const jobId = `asjob_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const job: AutoSyncJobRecord = {
    jobId,
    status: 'queued',
    trigger: options.trigger,
    dryRun,
    requestedSourceIds:
      Array.isArray(options.sourceIds) && options.sourceIds.length > 0
        ? targetSources.map((s) => s.id)
        : undefined,
    targetSourceIds: targetSources.map((s) => s.id),
    completedSourceIds: [],
    currentBatchSourceIds: [],
    currentPortalName: targetSources[0]?.name || 'Preparing scan…',
    totalPortals: targetSources.length,
    scannedPortals: 0,
    extractedCount: 0,
    reachableEmptyCount: 0,
    restrictedCount: 0,
    failedCount: 0,
    noticesDiscovered: 0,
    publishedCount: 0,
    updatedCount: 0,
    draftsCount: 0,
    duplicatesSkippedCount: 0,
    estimatedRemainingSec: Math.max(5, targetSources.length * 3),
    startedAt: nowIso,
    updatedAt: nowIso,
    resumedCount: 0,
    partialFailedSources: [],
    partialRestrictedSources: [],
    partialReachableEmptySources: [],
    partialBrokenLinks: [],
    partialCandidates: [],
  };

  upsertAutoSyncJob(job);
  console.log(
    `[AutoSync] Queued background job ${job.jobId} (trigger=${job.trigger}, dryRun=${job.dryRun}, portals=${job.totalPortals})`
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
      }
    });
  });
}

async function processBackgroundJobBatches(jobId: string, fetchImpl: typeof fetch): Promise<void> {
  const allSources = getAllVerifiedPortalSources();
  const sourceById = new Map(allSources.map((s) => [s.id, s]));
  const allowedHosts = buildAllowedOfficialHostsSet(allSources);
  const runtimeCfg = getAutoSyncRuntimeConfig();
  // Small controlled batch size (max 4 portals per batch) keeps CPU/RAM/sockets gentle on Hostinger
  const batchSize = Math.max(1, Math.min(runtimeCfg.concurrency, 4));

  let job = getAutoSyncJobById(jobId);
  if (!job || (job.status !== 'queued' && job.status !== 'running')) return;

  const settings = getAutoSyncSettings();
  const startedAtMs = Date.parse(job.startedAt) || Date.now();
  const loopStartedAtMs = Date.now();
  const initialCompletedCount = job.completedSourceIds.length;
  const completedSet = new Set<string>(job.completedSourceIds || []);

  const failedSources: AutoSyncFailedSourceLog[] = [...(job.partialFailedSources || [])];
  const restrictedSources: AutoSyncFailedSourceLog[] = [...(job.partialRestrictedSources || [])];
  const reachableEmptySources: AutoSyncFailedSourceLog[] = [...(job.partialReachableEmptySources || [])];
  const brokenLinks: AutoSyncBrokenLinkLog[] = [...(job.partialBrokenLinks || [])];
  const extractedCandidates: ExtractedNoticeCandidate[] = [...((job.partialCandidates as ExtractedNoticeCandidate[]) || [])];

  const remainingIds = job.targetSourceIds.filter((id) => !completedSet.has(id));

  for (let i = 0; i < remainingIds.length; i += batchSize) {
    if (cancelRequestedJobIds.has(jobId)) {
      return;
    }
    const freshCheck = getAutoSyncJobById(jobId);
    if (!freshCheck || freshCheck.status === 'cancelled') {
      return;
    }

    const batchIds = remainingIds.slice(i, i + batchSize);
    const batchSources = batchIds
      .map((id) => sourceById.get(id))
      .filter((s): s is OfficialPortalSource => Boolean(s));

    if (batchSources.length === 0) continue;

    // Persist "currently scanning" checkpoint BEFORE starting network calls so polls immediately show active portals
    job = upsertAutoSyncJob({
      ...job,
      status: 'running',
      currentBatchSourceIds: batchSources.map((s) => s.id),
      currentPortalName: batchSources.map((s) => s.name).join(' • '),
      updatedAt: new Date().toISOString(),
    });

    const sourceHealth = getAutoSyncSourceHealth();
    const batchNow = new Date();

    const batchResults = await Promise.all(
      batchSources.map(async (src) => {
        try {
          return {
            src,
            outcome: await scanSinglePortal({
              src,
              dryRun: job!.dryRun,
              now: batchNow,
              settings,
              prevHealth: sourceHealth[src.id],
              allowedHosts,
              runtimeCfg,
              fetchImpl,
            }),
          };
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
          return {
            src,
            outcome: {
              outcome: 'failing' as const,
              updatedHealth: {
                ...(prev || {
                  sourceId: src.id,
                  name: src.name,
                  url: src.publicPortalUrl || src.url,
                  group: src.group,
                  category: src.defaultCategory,
                  lastStatus: 'pending' as const,
                  consecutiveFailures: 0,
                }),
                lastCheckedAt: batchNow.toISOString(),
                lastStatus: 'failing' as const,
                lastErrorCategory: diag.category,
                lastError: diag.summary,
                lastDiagnosticDetail: diag.underlyingCause,
                rawLinksDiscoveredLastRun: 0,
                itemsFoundLastRun: 0,
              },
              errorMessage: `${src.name}: ${diag.summary}`,
              failedLog: failLog,
              brokenLinks: [],
              candidates: [],
              rawDiscoveredCount: 0,
            },
          };
        }
      })
    );

    // Merge batch results into sourceHealth and job accumulators
    let batchLastError = job.lastError;
    let batchLastHttp = job.lastHttpStatus;

    for (const { src, outcome } of batchResults) {
      sourceHealth[src.id] = outcome.updatedHealth;
      completedSet.add(src.id);
      if (outcome.httpStatus) batchLastHttp = outcome.httpStatus;
      if (outcome.errorMessage) batchLastError = sanitizeAlertLogText(outcome.errorMessage);

      if (outcome.outcome === 'extracted') {
        job.extractedCount += 1;
      } else if (outcome.outcome === 'reachable_no_notices') {
        job.reachableEmptyCount += 1;
      } else if (outcome.outcome === 'restricted') {
        job.restrictedCount += 1;
      } else {
        job.failedCount += 1;
      }

      if (outcome.failedLog) failedSources.push(outcome.failedLog);
      if (outcome.restrictedLog) restrictedSources.push(outcome.restrictedLog);
      if (outcome.reachableEmptyLog) reachableEmptySources.push(outcome.reachableEmptyLog);
      if (outcome.brokenLinks.length) brokenLinks.push(...outcome.brokenLinks);
      if (outcome.candidates.length) {
        extractedCandidates.push(...outcome.candidates);
      }
      job.noticesDiscovered += outcome.rawDiscoveredCount;
    }

    // Persist incremental sourceHealth after every batch so dashboard counters stay live!
    saveAutoSyncSourceHealth(sourceHealth);

    const scannedNow = completedSet.size;
    const processedThisSession = Math.max(1, scannedNow - initialCompletedCount);
    const remainingCount = Math.max(0, job.totalPortals - scannedNow);
    const msPerPortal = (Date.now() - loopStartedAtMs) / processedThisSession;
    const estimatedRemainingSec = remainingCount === 0 ? 0 : Math.max(1, Math.round((msPerPortal * remainingCount) / 1000));

    job = upsertAutoSyncJob({
      ...job,
      status: 'running',
      completedSourceIds: Array.from(completedSet),
      scannedPortals: scannedNow,
      lastError: batchLastError,
      lastHttpStatus: batchLastHttp,
      estimatedRemainingSec,
      updatedAt: new Date().toISOString(),
      partialFailedSources: failedSources.slice(0, 60),
      partialRestrictedSources: restrictedSources.slice(0, 60),
      partialReachableEmptySources: reachableEmptySources.slice(0, 60),
      partialBrokenLinks: brokenLinks.slice(0, 50),
      partialCandidates: extractedCandidates.slice(0, 120),
    });

    console.log(
      `[AutoSync] Job ${jobId} progress: ${scannedNow}/${job.totalPortals} ` +
        `(extracted=${job.extractedCount}, empty=${job.reachableEmptyCount}, restricted=${job.restrictedCount}, failed=${job.failedCount}, links=${job.noticesDiscovered})`
    );

    // Yield briefly between batches so Express HTTP traffic & status polls remain snappy
    if (remainingCount > 0) {
      await new Promise((r) => setTimeout(r, 120));
    }
  }

  if (cancelRequestedJobIds.has(jobId)) {
    return;
  }

  // Finalize candidates, deduplicate, save Run History record, and mark job completed!
  const finalNow = new Date();
  const { windowStartIso, windowEndIso } = computeScanWindowStartIso(finalNow);
  const runId = `autosync_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const runRecord = await finalizeAutoSyncRun({
    runId,
    trigger: job.trigger,
    dryRun: job.dryRun,
    now: finalNow,
    startedAt: job.startedAt,
    startedAtMs,
    windowStartIso,
    windowEndIso,
    settings,
    targetSourcesCount: job.totalPortals,
    sourcesExtracted: job.extractedCount,
    sourcesReachableNoNotices: job.reachableEmptyCount,
    sourcesRestricted: job.restrictedCount,
    failedSources,
    restrictedSources,
    reachableEmptySources,
    brokenLinks,
    extractedCandidates,
    sourceHealth: getAutoSyncSourceHealth(),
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
    partialBrokenLinks: undefined,
    partialCandidates: undefined,
  });

  console.log(
    `[AutoSync] Completed job ${jobId} -> run ${runRecord.id} (status=${runRecord.status}, dryRun=${runRecord.dryRun}, ` +
      `extracted=${runRecord.sourcesExtracted}/${runRecord.sourcesChecked}, failed=${runRecord.sourcesFailed}, drafts=${runRecord.draftsCount})`
  );

  if (registeredJobCompletedCallback) {
    try {
      registeredJobCompletedCallback(runRecord);
    } catch {}
  }
}

/**
 * Starts the in-process IST scheduler running at 8:00 AM, 2:00 PM (14:00), and 8:00 PM (20:00) IST,
 * and automatically resumes any background scan interrupted by a Hostinger restart.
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
    if (isAutoSyncRunning()) return;
    try {
      const now = new Date();
      const settings = getAutoSyncSettings();
      const state = getAutoSyncState();
      const scheduledHours = settings.scheduleHoursIst || [8, 14, 20];
      const evaluation = evaluateScheduledIstSlot(now, scheduledHours, state.lastScheduledSlotKey || '');

      if (evaluation.shouldRun) {
        saveAutoSyncState({ ...state, lastScheduledSlotKey: evaluation.slotKey });
        console.log(`[AutoSync] Triggering scheduled IST background job for slot ${evaluation.slotKey}`);
        startBackgroundAutoSyncJob({
          trigger: 'scheduled_ist',
          dryRun: false,
          onCompleted: registeredJobCompletedCallback || undefined,
        });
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
