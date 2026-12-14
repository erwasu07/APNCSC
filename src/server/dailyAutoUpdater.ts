import {
  getAutoSyncSettings,
  getAutoSyncState,
  saveAutoSyncState,
  addAutoSyncRunRecord,
  getAutoSyncSourceHealth,
  saveAutoSyncSourceHealth,
  commitAutoSyncPostAtomic,
  upsertReviewQueueItem,
  type AutoSyncRunRecord,
  type AutoSyncItemLog,
  type AutoSyncFailedSourceLog,
  type AutoSyncSourceHealth,
  type ReviewQueueItem,
} from '../dbServer';
import type { SarkariItem } from '../data/sarkariMeta';
import {
  getAllVerifiedPortalSources,
  buildAllowedOfficialHostsSet,
  validateOutboundOfficialUrl,
  type OfficialPortalSource,
} from './portalSources';
import {
  buildExtractedNoticeCandidate,
  extractTextAndHashFromPdfBuffer,
  stripHtmlToCleanText,
  parseIndianDateString,
  ddMmYyyyToIstMidnightMs,
  getTodayIstDdMmYyyy,
  type RawDiscoveredNotice,
  type ExtractedNoticeCandidate,
} from './pdfExtractor';
import {
  loadFullExistingCorpus,
  evaluateCandidateAgainstDatabase,
  type ExistingCorpusSnapshot,
} from './dedupEngine';
import { sanitizeAlertLogText } from './whatsappAlerts';

const USER_AGENT = 'CSCDost-OfficialUpdater/2.0 (+https://www.cscdost.com/contact)';
const MAX_HTML_BYTES = 1_500_000; // 1.5 MB cap
const MAX_PDF_BYTES = 8_000_000;  // 8 MB cap
const ROBOTS_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

interface RobotsRuleCache {
  fetchedAt: number;
  disallowPaths: string[];
}

const robotsCache = new Map<string, RobotsRuleCache>();
let activeRunPromise: Promise<AutoSyncRunRecord> | null = null;
let istSchedulerStarted = false;

export function isAutoSyncRunning(): boolean {
  return activeRunPromise !== null;
}

/**
 * Computes the effective IST scan window start according to Rule 1:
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
  const cutoffDateStr = settings.initialCutoffDateIst || '2026-12-11';
  const [y, m, d] = cutoffDateStr.split('-').map((n) => parseInt(n, 10));
  // 00:00:00 IST on cutoffDateStr
  const initialCutoffMs = Date.UTC(y || 2026, (m || 12) - 1, d || 11, 0, 0, 0) - 5.5 * 3600 * 1000;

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
  error?: string;
}

/**
 * Fetches an official portal URL or PDF safely with:
 * - SSRF / DNS private-IP validation on initial URL AND every redirect hop
 * - robots.txt enforcement
 * - Response byte cap & per-attempt timeout
 * - Exponential backoff retry on transient network / 5xx failures (respecting 403/404/429)
 */
async function safeFetchOfficialResource(params: {
  url: string;
  allowedHosts: Set<string>;
  maxBytes: number;
  expectBinary?: boolean;
  maxAttempts?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}): Promise<SafeFetchResult> {
  const fetchImpl = params.fetchImpl || globalThis.fetch;
  const maxAttempts = params.maxAttempts ?? 3;
  const timeoutMs = params.timeoutMs ?? 12_000;
  let lastError = 'Unknown fetch error';
  let lastStatus: number | undefined;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let currentUrl = params.url;
    try {
      for (let hop = 0; hop <= 3; hop++) {
        const check = await validateOutboundOfficialUrl(currentUrl, params.allowedHosts);
        if (!check.ok || !check.url) {
          return {
            ok: false,
            finalUrl: currentUrl,
            attempts: attempt,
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
            error: 'Disallowed by portal robots.txt (respected)',
          };
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        let res: Response;
        try {
          res = await fetchImpl(currentUrl, {
            method: 'GET',
            redirect: 'manual',
            headers: {
              'User-Agent': USER_AGENT,
              Accept: params.expectBinary
                ? 'application/pdf,application/octet-stream,*/*;q=0.8'
                : 'text/html,application/xhtml+xml,application/json,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'en-IN,en;q=0.9',
            },
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timer);
        }

        lastStatus = res.status;

        // Handle safe redirects manually so redirect targets are SSRF-validated
        if (res.status >= 300 && res.status < 400) {
          const loc = res.headers.get('location');
          if (!loc) {
            return { ok: false, status: res.status, finalUrl: currentUrl, attempts: attempt, error: `Redirect ${res.status} without location` };
          }
          currentUrl = new URL(loc, currentUrl).toString();
          continue;
        }

        // Respect permanent client/WAF restrictions without hammering portals
        if (res.status === 401 || res.status === 403 || res.status === 404 || res.status === 451) {
          return {
            ok: false,
            status: res.status,
            finalUrl: currentUrl,
            attempts: attempt,
            error: `HTTP ${res.status} (portal access restricted or unavailable)`,
          };
        }

        if (res.status === 429 || res.status >= 500) {
          lastError = `HTTP ${res.status}`;
          break; // Retry with backoff
        }

        if (!res.ok) {
          return {
            ok: false,
            status: res.status,
            finalUrl: currentUrl,
            attempts: attempt,
            error: `HTTP ${res.status}`,
          };
        }

        const contentLength = Number(res.headers.get('content-length') || '0');
        if (contentLength > params.maxBytes) {
          return {
            ok: false,
            status: res.status,
            finalUrl: currentUrl,
            attempts: attempt,
            error: `Payload exceeds safety cap (${Math.round(contentLength / 1024)} KB)`,
          };
        }

        const arrBuf = await res.arrayBuffer();
        if (arrBuf.byteLength > params.maxBytes) {
          return {
            ok: false,
            status: res.status,
            finalUrl: currentUrl,
            attempts: attempt,
            error: `Downloaded payload exceeded ${Math.round(params.maxBytes / 1024)} KB safety cap`,
          };
        }

        const buf = Buffer.from(arrBuf);
        const contentType = res.headers.get('content-type') || '';
        const lastModified = res.headers.get('last-modified') || undefined;

        return {
          ok: true,
          status: res.status,
          contentType,
          lastModified,
          finalUrl: currentUrl,
          buffer: buf,
          text: params.expectBinary ? undefined : buf.toString('utf8'),
          attempts: attempt,
        };
      }
    } catch (err: any) {
      lastError = sanitizeAlertLogText(err?.name === 'AbortError' ? 'Request timeout' : err?.message || 'Network failure');
    }

    if (attempt < maxAttempts) {
      const backoffMs = Math.min(4000, 600 * Math.pow(2, attempt - 1));
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }

  return {
    ok: false,
    status: lastStatus,
    finalUrl: params.url,
    attempts: maxAttempts,
    error: lastError,
  };
}

const RELEVANT_NOTICE_REGEX =
  /\b(advt|advertisement|recruitment|vacanc|notification|notice|corrigendum|addendum|extension|extended|admit\s*card|hall\s*ticket|call\s*letter|result|selection\s*list|merit\s*list|shortlist|answer\s*key|objection|syllabus|date\s*sheet|datesheet|exam(?:ination)?\s*(?:form|schedule|calendar)|admission|counselling|scholarship|document\s*verification|dv\s*schedule|cen\s*\d|provisional|final\s*list|cut[\s-]?off|re-?evaluation|backlog)\b/i;

const NOISE_ANCHOR_REGEX =
  /^(home|about\s*us|contact\s*us|login|sign\s*in|register|sitemap|privacy\s*policy|terms|copyright|feedback|rti|help|faq|gallery|tenders?|archive|skip\s*to|screen\s*reader|hindi|english|urdu|read\s*more|view\s*all|click\s*here|more|download|\d+)$/i;

/**
 * Extracts official notification anchors & dates from HTML noticeboards / RSS feeds.
 */
export function extractLinksFromPortalHtml(
  html: string,
  baseUrl: string,
  source: OfficialPortalSource
): RawDiscoveredNotice[] {
  const discovered: RawDiscoveredNotice[] = [];
  const seenUrls = new Set<string>();

  // 1. RSS / Atom XML detection
  if (/<(?:rss|feed)\b/i.test(html.slice(0, 600))) {
    const itemRegex = /<(?:item|entry)\b[^>]*>([\s\S]*?)<\/(?:item|entry)>/gi;
    let m: RegExpExecArray | null;
    while ((m = itemRegex.exec(html)) !== null && discovered.length < 30) {
      const block = m[1];
      const titleM = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const linkM = block.match(/<link[^>]*href=["']([^"']+)["']/i) || block.match(/<link[^>]*>([\s\S]*?)<\/link>/i);
      const dateM = block.match(/<(?:pubDate|updated|published)[^>]*>([\s\S]*?)<\/(?:pubDate|updated|published)>/i);
      const title = stripHtmlToCleanText((titleM?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''));
      const rawHref = (linkM?.[1] || '').replace(/<!\[CDATA\[|\]\]>/g, '').trim();
      if (!title || title.length < 12 || !rawHref) continue;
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
          title: title.slice(0, 240),
          noticeUrl: absUrl,
          portalUrl: source.url,
          publishedDateHint: dateM?.[1]?.trim(),
          isPdfUrl: /\.pdf(?:$|\?)/i.test(absUrl),
        });
      } catch {}
    }
    if (discovered.length > 0) return discovered;
  }

  // 2. HTML Anchor extraction with surrounding date context
  const anchorRegex = /<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null && discovered.length < 40) {
    const rawHref = match[1].trim();
    if (!rawHref || /^(?:javascript:|mailto:|tel:|data:)/i.test(rawHref)) continue;

    const anchorText = stripHtmlToCleanText(match[2]);
    if (!anchorText || anchorText.length < 14 || anchorText.length > 260) continue;
    if (NOISE_ANCHOR_REGEX.test(anchorText)) continue;

    let absUrl: string;
    try {
      absUrl = new URL(rawHref, baseUrl).toString();
    } catch {
      continue;
    }
    if (!/^https?:\/\//i.test(absUrl) || seenUrls.has(absUrl)) continue;

    const isPdfUrl = /\.pdf(?:$|\?)|\/pdf\/|\/viewfile\/|\/foldermanager\/notification\/|\/attachment\//i.test(absUrl);
    if (!isPdfUrl && !RELEVANT_NOTICE_REGEX.test(anchorText)) continue;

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
      title: anchorText,
      noticeUrl: absUrl,
      portalUrl: source.url,
      publishedDateHint: dateHint,
      snippet: surroundingText.slice(0, 320),
      isPdfUrl,
    });
  }

  return discovered;
}

/**
 * Extracts official notices from SSC's public JSON NoticeBoard API when available.
 */
function extractNoticesFromSscApiJson(jsonText: string, source: OfficialPortalSource): RawDiscoveredNotice[] {
  try {
    const parsed = JSON.parse(jsonText);
    const rows: any[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.data)
      ? parsed.data
      : Array.isArray(parsed?.records)
      ? parsed.records
      : [];
    const out: RawDiscoveredNotice[] = [];
    for (const row of rows.slice(0, 35)) {
      const title = String(row?.headline || row?.title || row?.noticeTitle || row?.subject || '').trim();
      const rawPath = String(row?.filePath || row?.pdfUrl || row?.attachmentUrl || row?.url || '').trim();
      if (!title || title.length < 12) continue;
      const noticeUrl = rawPath
        ? /^https?:\/\//i.test(rawPath)
          ? rawPath
          : `https://ssc.gov.in/${rawPath.replace(/^\/+/, '')}`
        : source.url;
      const rawDate = String(row?.createdAt || row?.publishDate || row?.noticeDate || row?.date || '').trim();
      out.push({
        sourceId: source.id,
        sourceName: source.name,
        org: source.org,
        defaultCategory: source.defaultCategory,
        title: title.slice(0, 240),
        noticeUrl,
        portalUrl: source.url,
        publishedDateHint: rawDate,
        isPdfUrl: /\.pdf(?:$|\?)|attachment/i.test(noticeUrl),
      });
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Builds a complete, SEO-compliant SarkariItem matching CSCDost's exact schema.
 */
function buildSarkariItemFromCandidate(params: {
  slug: string;
  candidate: ExtractedNoticeCandidate;
  publicationStatus: 'published' | 'draft';
  relatedParentPostId?: string;
  now: Date;
}): SarkariItem {
  const { slug, candidate, publicationStatus, relatedParentPostId, now } = params;
  const todayIst = getTodayIstDdMmYyyy(now);
  const postDate = candidate.postDate || todayIst;

  const postType: SarkariItem['postType'] =
    candidate.stage === 'result'
      ? 'Result'
      : candidate.stage === 'admission'
      ? 'Admission'
      : candidate.stage === 'scheme'
      ? 'Scheme'
      : 'Job';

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

  const seoTitle = `${candidate.title.slice(0, 56)} | CSC DOST`;
  const seoDescription = candidate.shortInfo.slice(0, 158);
  const seoKeywords = [
    candidate.org,
    candidate.title,
    candidate.advertisementNo || '',
    candidate.examYear || '',
    `${candidate.org} ${candidate.stage.replace('_', ' ')}`,
    'CSC DOST',
  ].filter(Boolean);

  const item: SarkariItem & { pdfSha256?: string; autoSyncedAt?: string; autoSyncSourceId?: string } = {
    id: slug,
    slug,
    title: candidate.title,
    category: candidate.category,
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
    shortInfo: candidate.shortInfo,
    summary: candidate.summary,
    officialLink: candidate.officialLink,
    officialNotificationUrl: candidate.officialNotificationUrl,
    officialApplicationUrl: candidate.officialApplicationUrl || candidate.officialLink,
    notificationPdfUrl: candidate.pdfSha256 ? candidate.officialNotificationUrl : undefined,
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
  const { windowStartMs, windowStartIso, windowEndIso } = computeScanWindowStartIso(now);

  const allSources = getAllVerifiedPortalSources();
  const targetSources =
    Array.isArray(options.sourceIds) && options.sourceIds.length > 0
      ? allSources.filter((s) => options.sourceIds!.includes(s.id))
      : allSources.filter((s) => s.enabled);

  const allowedHosts = buildAllowedOfficialHostsSet(allSources);
  const sourceHealth = getAutoSyncSourceHealth();

  const failedSources: AutoSyncFailedSourceLog[] = [];
  const extractedCandidates: ExtractedNoticeCandidate[] = [];
  let sourcesSucceeded = 0;

  if (Array.isArray(options.injectedCandidates)) {
    extractedCandidates.push(...options.injectedCandidates);
    sourcesSucceeded = targetSources.length;
  } else {
    // Polite concurrency pool (max 4 hosts simultaneously to keep Hostinger RAM/CPU low)
    const CONCURRENCY = 4;
    let cursor = 0;

    const worker = async () => {
      while (cursor < targetSources.length) {
        const src = targetSources[cursor++];
        const urlsToTry =
          src.parserType === 'ssc_api'
            ? [...(src.fallbackUrls || []), src.url]
            : [src.url, ...(src.fallbackUrls || [])];

        let sourceOk = false;
        let lastFail: AutoSyncFailedSourceLog | null = null;
        let rawDiscovered: RawDiscoveredNotice[] = [];

        for (const tryUrl of urlsToTry) {
          const res = await safeFetchOfficialResource({
            url: tryUrl,
            allowedHosts,
            maxBytes: MAX_HTML_BYTES,
            expectBinary: false,
            maxAttempts: 3,
            timeoutMs: 11_000,
            fetchImpl,
          });

          if (!res.ok) {
            lastFail = {
              sourceId: src.id,
              sourceName: src.name,
              url: tryUrl,
              attempts: res.attempts,
              statusCode: res.status,
              error: res.error || 'Fetch failed',
              robotsBlocked: res.robotsBlocked,
            };
            continue;
          }

          sourceOk = true;
          const bodyText = res.text || '';
          const isJson =
            (res.contentType || '').includes('application/json') ||
            bodyText.trimStart().startsWith('{') ||
            bodyText.trimStart().startsWith('[');

          if (src.parserType === 'ssc_api' && isJson) {
            rawDiscovered = extractNoticesFromSscApiJson(bodyText, src);
          }
          if (rawDiscovered.length === 0) {
            rawDiscovered = extractLinksFromPortalHtml(bodyText, res.finalUrl, src);
          }
          if (rawDiscovered.length > 0) break;
        }

        const prevHealth: AutoSyncSourceHealth = sourceHealth[src.id] || {
          sourceId: src.id,
          name: src.name,
          url: src.url,
          group: src.group,
          category: src.defaultCategory,
          lastStatus: 'pending',
          consecutiveFailures: 0,
        };

        if (!sourceOk) {
          const failRecord = lastFail || {
            sourceId: src.id,
            sourceName: src.name,
            url: src.url,
            attempts: 3,
            error: 'Portal unreachable',
          };
          failedSources.push(failRecord);
          sourceHealth[src.id] = {
            ...prevHealth,
            lastCheckedAt: now.toISOString(),
            lastStatus: failRecord.robotsBlocked ? 'robots_restricted' : 'failing',
            consecutiveFailures: (prevHealth.consecutiveFailures || 0) + 1,
            lastError: failRecord.error,
            itemsFoundLastRun: 0,
          };
          continue;
        }

        sourcesSucceeded++;

        // Fetch up to 6 newest promising notice detail pages / PDFs per portal
        const selectedRaw = rawDiscovered.slice(0, 6);
        let keptFromSource = 0;

        for (const raw of selectedRaw) {
          // Quick date pre-filter if the portal listing already shows an old date strictly before cutoff
          const hintDate = parseIndianDateString(raw.publishedDateHint) || parseIndianDateString(raw.title) || parseIndianDateString(raw.noticeUrl);
          const hintMs = ddMmYyyyToIstMidnightMs(hintDate);
          if (hintMs !== undefined && hintMs < windowStartMs) {
            continue;
          }

          let fetchedText = raw.snippet || '';
          let pdfSha256: string | undefined;
          let httpLastModified: string | undefined;

          if (raw.noticeUrl !== src.url) {
            const detailRes = await safeFetchOfficialResource({
              url: raw.noticeUrl,
              allowedHosts,
              maxBytes: raw.isPdfUrl ? MAX_PDF_BYTES : MAX_HTML_BYTES,
              expectBinary: raw.isPdfUrl,
              maxAttempts: 2,
              timeoutMs: 12_000,
              fetchImpl,
            });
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
            }
          }

          const candidate = buildExtractedNoticeCandidate({
            raw,
            fetchedText,
            pdfSha256,
            httpLastModified,
            now,
          });

          // Enforce Rule 1 cutoff window strictly once real notice date is known
          if (candidate.publishedDateMs !== undefined && candidate.publishedDateMs < windowStartMs) {
            continue;
          }

          extractedCandidates.push(candidate);
          keptFromSource++;
        }

        sourceHealth[src.id] = {
          ...prevHealth,
          lastCheckedAt: now.toISOString(),
          lastSuccessAt: now.toISOString(),
          lastStatus: 'ok',
          consecutiveFailures: 0,
          lastError: undefined,
          itemsFoundLastRun: keptFromSource,
        };
      }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, targetSources.length)) }, () => worker()));
  }

  // Evaluate every candidate against the FULL database (published + drafts + archived + unique index)
  const publishedItems: AutoSyncItemLog[] = [];
  const updatedItems: AutoSyncItemLog[] = [];
  const draftItems: AutoSyncItemLog[] = [];
  const duplicateItems: AutoSyncItemLog[] = [];

  // Reload fresh corpus snapshot and keep updating it in-memory during this run so cross-portal duplicates
  // (e.g., 21 Regional RRBs posting the same CEN notice simultaneously) are deduplicated immediately!
  const corpus: ExistingCorpusSnapshot = loadFullExistingCorpus();
  let committedMutationsThisRun = 0;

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
        org: candidate.org,
        stage: candidate.stage,
        sourceId: candidate.sourceId,
        sourceName: candidate.sourceName,
        officialUrl: candidate.officialNotificationUrl,
        pdfSha256: candidate.pdfSha256,
        confidence: candidate.confidence,
        reason: evalRes.reason,
        action: 'duplicate_skipped',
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
          org: candidate.org,
          stage: candidate.stage,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          officialUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          reason: `Amendment already recorded on existing post "${evalRes.matchedPost.id}"`,
          action: 'duplicate_skipped',
        });
        continue;
      }

      if (!dryRun && settings.autoPublishEnabled && candidate.confidence >= settings.minAutoPublishConfidence) {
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
          org: candidate.org,
          stage: candidate.stage,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          officialUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          reason: `Queued update for manual review (${changes.join('; ')})`,
          changes,
          action: 'draft',
        });
        continue;
      }

      updatedItems.push({
        postId: merged.id,
        title: candidate.title,
        category: merged.category,
        org: candidate.org,
        stage: candidate.stage,
        sourceId: candidate.sourceId,
        sourceName: candidate.sourceName,
        officialUrl: candidate.officialNotificationUrl,
        pdfSha256: candidate.pdfSha256,
        confidence: candidate.confidence,
        reason: evalRes.reason,
        changes,
        action: 'updated',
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
          org: candidate.org,
          stage: candidate.stage,
          sourceId: candidate.sourceId,
          sourceName: candidate.sourceName,
          officialUrl: candidate.officialNotificationUrl,
          pdfSha256: candidate.pdfSha256,
          confidence: candidate.confidence,
          reason: commitRes.conflictReason || 'Database uniqueness conflict',
          action: 'duplicate_skipped',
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
      org: candidate.org,
      stage: candidate.stage,
      sourceId: candidate.sourceId,
      sourceName: candidate.sourceName,
      officialUrl: candidate.officialNotificationUrl,
      pdfSha256: candidate.pdfSha256,
      confidence: candidate.confidence,
      reason:
        publicationStatus === 'draft'
          ? candidate.uncertainReasons.length > 0
            ? `Saved as draft (uncertain: ${candidate.uncertainReasons[0]})`
            : 'Saved as draft (auto-publish toggle is off)'
          : evalRes.reason,
      action: publicationStatus === 'published' ? 'published' : 'draft',
    };

    if (publicationStatus === 'published') publishedItems.push(logEntry);
    else draftItems.push(logEntry);
  }

  const completedAt = new Date().toISOString();
  const status: AutoSyncRunRecord['status'] =
    sourcesSucceeded === 0 && targetSources.length > 0
      ? 'failed'
      : failedSources.length > 0
      ? 'partial'
      : 'ok';

  const runRecord: AutoSyncRunRecord = {
    id: runId,
    startedAt,
    completedAt,
    durationMs: Date.now() - startedAtMs,
    trigger: options.trigger,
    dryRun,
    status,
    windowStartIso,
    windowEndIso,
    sourcesChecked: targetSources.length,
    sourcesSucceeded,
    sourcesFailed: failedSources.length,
    candidatesExtracted: extractedCandidates.length,
    publishedCount: publishedItems.length,
    updatedCount: updatedItems.length,
    draftsCount: draftItems.length,
    duplicatesSkippedCount: duplicateItems.length,
    publishedItems: publishedItems.slice(0, 50),
    updatedItems: updatedItems.slice(0, 50),
    draftItems: draftItems.slice(0, 50),
    duplicateItems: duplicateItems.slice(0, 50),
    failedSources: failedSources.slice(0, 50),
  };

  if (!Array.isArray(options.injectedCandidates)) {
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
      !dryRun && status !== 'failed' ? completedAt : prevState.lastSuccessfulScanAt,
    totalAutoPublished: prevState.totalAutoPublished + (dryRun ? 0 : publishedItems.length),
    totalAutoUpdated: prevState.totalAutoUpdated + (dryRun ? 0 : updatedItems.length),
    totalDuplicatesSkipped: prevState.totalDuplicatesSkipped + duplicateItems.length,
    totalDraftsQueued: prevState.totalDraftsQueued + (dryRun ? 0 : draftItems.length),
  });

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
 * Starts the in-process IST scheduler running at 8:00 AM, 2:00 PM (14:00), and 8:00 PM (20:00) IST.
 * Works seamlessly alongside external Hostinger Cron / Google Cloud Scheduler via slot deduplication.
 */
export function startDailyContentAutoScheduler(): void {
  if (istSchedulerStarted) return;
  istSchedulerStarted = true;

  const tick = async () => {
    if (isAutoSyncRunning()) return;
    try {
      const now = new Date();
      const ist = new Date(now.getTime() + 19_800_000);
      const dateKey = ist.toISOString().slice(0, 10);
      const hour = ist.getUTCHours();
      const minute = ist.getUTCMinutes();
      const settings = getAutoSyncSettings();
      const scheduledHours = settings.scheduleHoursIst || [8, 14, 20];

      // Fire within the first 10 minutes of 08:00, 14:00, or 20:00 IST if slot has not yet run
      if (scheduledHours.includes(hour) && minute < 10) {
        const slotKey = `${dateKey}-${String(hour).padStart(2, '0')}-IST`;
        const state = getAutoSyncState();
        if (state.lastScheduledSlotKey !== slotKey) {
          saveAutoSyncState({ ...state, lastScheduledSlotKey: slotKey });
          console.log(`[AutoSync] Triggering scheduled IST scan for slot ${slotKey}`);
          await runDailyContentAutoSync({ trigger: 'scheduled_ist', dryRun: false, now });
        }
      }
    } catch (err: any) {
      console.warn('[AutoSync] Scheduled IST tick warning:', sanitizeAlertLogText(err?.message || 'error'));
    }
  };

  const timer = setInterval(tick, 60_000);
  if (typeof timer.unref === 'function') {
    timer.unref();
  }
}
