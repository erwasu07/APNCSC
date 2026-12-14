import crypto from 'crypto';
import zlib from 'zlib';
import type { NoticeStage, NoticeType, SarkariItem } from '../data/sarkariMeta';
import type { OfficialPortalSource } from './portalSources';

export type PublishedDateSourceKind =
  | 'explicit_label'
  | 'api_or_feed'
  | 'table_column'
  | 'url_date'
  | 'unlabeled_header'
  | 'http_last_modified'
  | 'none';

export type OfficialNoticeCategoryLabel =
  | 'Recruitment'
  | 'Recruitment Examination Schedule'
  | 'Examination Schedule'
  | 'Examination Forms'
  | 'Admit Cards'
  | 'Results'
  | 'Selection Lists'
  | 'Answer Keys'
  | 'Admissions'
  | 'Scholarships'
  | 'Corrigendum'
  | 'Document Verification'
  | 'Syllabus'
  | 'Government Scheme';

export interface RawDiscoveredNotice {
  sourceId: string;
  sourceName: string;
  org: string;
  defaultCategory: SarkariItem['category'];
  jkDomicile?: boolean;
  rrbRegionTag?: string;
  title: string;
  noticeUrl: string;
  portalUrl: string;
  publishedDateHint?: string;
  /** Distinguishes authoritative API/RSS/table date columns from loose surrounding HTML text */
  publishedDateHintSource?: 'api_or_feed' | 'table_column' | 'surrounding_text';
  snippet?: string;
  isPdfUrl: boolean;
  /** True when discovered via a central fallback board (e.g. SSC Central or NTA Central) */
  discoveredViaCentralFallback?: boolean;
}

export interface ExtractedNoticeCandidate {
  sourceId: string;
  sourceName: string;
  org: string;
  rrbRegionTag?: string;
  title: string;
  category: SarkariItem['category'];
  stage: NoticeStage;
  noticeType: NoticeType;
  /** Explicit official classification label separating Recruitment Exam Schedules from Exam Forms */
  noticeCategoryLabel: OfficialNoticeCategoryLabel;
  isAmendmentOrExtension: boolean;
  advertisementNo?: string;
  examYear?: string;
  /** Effective verified notice publication date (DD/MM/YYYY) — NEVER artificially shifted forward to satisfy cutoff */
  postDate?: string;
  /** Printed date explicitly inside the official document/PDF (e.g., "Dated: 10-12-2026") */
  documentDate?: string;
  /** Official portal/feed/listing publication date (e.g., RSS pubDate, API createdAt, or table Posting Date) */
  officialPublicationDate?: string;
  publishedDateSource: PublishedDateSourceKind;
  publishedDateMs?: number; // UTC ms derived from IST date
  startDate?: string;
  lastDate?: string;
  eventDate?: string;
  feeDeadline?: string;
  correctionWindow?: string;
  totalPosts?: string;
  ageLimit?: string;
  eligibility?: string;
  fees?: { genObc: string; scSt: string };
  howToApply?: string[];
  shortInfo: string;
  summary: string;
  officialLink: string;
  officialNotificationUrl: string;
  officialApplicationUrl?: string;
  pdfSha256?: string;
  jkDomicile?: boolean;
  confidence: number;
  uncertainReasons: string[];
  sourceExcerpt: string;
}

const MONTHS_MAP: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

export function formatDdMmYyyy(day: number, month: number, year: number): string | undefined {
  if (year < 2024 || year > 2030 || month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined;
  }
  const d = String(day).padStart(2, '0');
  const m = String(month).padStart(2, '0');
  return `${d}/${m}/${year}`;
}

/**
 * Converts a DD/MM/YYYY date string into midnight IST UTC milliseconds.
 */
export function ddMmYyyyToIstMidnightMs(ddmmyyyy?: string): number | undefined {
  if (!ddmmyyyy) return undefined;
  const m = ddmmyyyy.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return undefined;
  const day = parseInt(m[1], 10);
  const month = parseInt(m[2], 10);
  const year = parseInt(m[3], 10);
  // Midnight IST = UTC 00:00 minus 5h30m
  return Date.UTC(year, month - 1, day, 0, 0, 0) - 5.5 * 3600 * 1000;
}

export function getTodayIstDdMmYyyy(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + 19_800_000);
  return formatDdMmYyyy(ist.getUTCDate(), ist.getUTCMonth() + 1, ist.getUTCFullYear()) || '11/12/2026';
}

/**
 * Parses a human-written date from Indian government notices into DD/MM/YYYY.
 * Optionally accepts 2-digit years (e.g. "10-12-26") when explicitly labeled ("Dated: 10-12-26").
 */
export function parseIndianDateString(input?: string, allowTwoDigitYear = false): string | undefined {
  if (!input) return undefined;
  const clean = input.replace(/\s+/g, ' ').trim();

  // ISO YYYY-MM-DD
  const iso = clean.match(/\b(202[4-9]|2030)[-\/.](0?[1-9]|1[0-2])[-\/.](0?[1-9]|[12]\d|3[01])\b/);
  if (iso) {
    return formatDdMmYyyy(parseInt(iso[3], 10), parseInt(iso[2], 10), parseInt(iso[1], 10));
  }

  // DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmy = clean.match(/\b(0?[1-9]|[12]\d|3[01])[-\/.](0?[1-9]|1[0-2])[-\/.](202[4-9]|2030)\b/);
  if (dmy) {
    return formatDdMmYyyy(parseInt(dmy[1], 10), parseInt(dmy[2], 10), parseInt(dmy[3], 10));
  }

  // 11 December 2026 / 11th Dec, 2026 / 14-December-2026
  const dMonY = clean.match(
    /\b(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?[\s,.-]+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,.-]+(202[4-9]|2030)\b/i
  );
  if (dMonY) {
    const mon = MONTHS_MAP[dMonY[2].toLowerCase()];
    if (mon) return formatDdMmYyyy(parseInt(dMonY[1], 10), mon, parseInt(dMonY[3], 10));
  }

  // December 11, 2026
  const monDY = clean.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,.-]+(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?[\s,.-]+(202[4-9]|2030)\b/i
  );
  if (monDY) {
    const mon = MONTHS_MAP[monDY[1].toLowerCase()];
    if (mon) return formatDdMmYyyy(parseInt(monDY[2], 10), mon, parseInt(monDY[3], 10));
  }

  // Compact YYYYMMDD inside NIC S3WaaS PDF filenames (e.g. /uploads/2026/12/20261211530609952.pdf)
  const compactYmd = clean.match(/(?:^|[^0-9])(202[4-9])(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])(?:\d{4,12}\.pdf|[^0-9]|$)/i);
  if (compactYmd) {
    return formatDdMmYyyy(
      parseInt(compactYmd[3], 10),
      parseInt(compactYmd[2], 10),
      parseInt(compactYmd[1], 10)
    );
  }

  // Compact DDMMYYYY inside official PDF filenames (e.g. Notice_14122026.pdf)
  const compact = clean.match(/(?:^|[^0-9])(0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])(202[4-9])(?:[^0-9]|$)/);
  if (compact) {
    return formatDdMmYyyy(parseInt(compact[1], 10), parseInt(compact[2], 10), parseInt(compact[3], 10));
  }

  // Compact DDMMYY inside UPSC/government PDF filenames (e.g. AdvtNo-15-2026-Engl-111226.pdf)
  const compactDmy2 = clean.match(/[-_](0[1-9]|[12]\d|3[01])(0[1-9]|1[0-2])(2[4-9])\.pdf(?:$|\?)/i);
  if (compactDmy2) {
    return formatDdMmYyyy(
      parseInt(compactDmy2[1], 10),
      parseInt(compactDmy2[2], 10),
      2000 + parseInt(compactDmy2[3], 10)
    );
  }

  // Explicit 2-digit year (e.g. "Dated: 10-12-26" or "10.12.26") — enabled ONLY for explicitly labeled dates
  if (allowTwoDigitYear) {
    const dmy2 = clean.match(/\b(0?[1-9]|[12]\d|3[01])[-\/.](0?[1-9]|1[0-2])[-\/.](2[4-9])\b/);
    if (dmy2) {
      return formatDdMmYyyy(parseInt(dmy2[1], 10), parseInt(dmy2[2], 10), 2000 + parseInt(dmy2[3], 10));
    }
  }

  return undefined;
}

/**
 * Strips phrases introducing examination dates, application deadlines, or event schedules
 * so they are NEVER misread as the official notice's publication date.
 */
export function stripNonPublicationDatePhrases(text: string): string {
  if (!text) return '';
  return text.replace(
    /\b(?:last\s+date(?:\s+(?:for|of)\s+[^.;:\n]{0,45})?|closing\s+date|opening\s+date|start(?:ing)?\s+date|open\s+till|scheme\s+open\s+from|commencing\s+(?:from|on)|commencement\s+(?:from|on|of\s+[^.;:\n]{0,35})|exam(?:ination)?\s+(?:date|scheduled\s+(?:on|for|from)|to\s+be\s+held\s+(?:on|from))|scheduled\s+(?:on|for|from|to\s+be\s+held)|to\s+be\s+held\s+(?:on|from)|held\s+(?:on|from)|w\.?\s*e\.?\s*f\.?|extended\s+(?:up\s*to|till|until)|submit(?:ted)?\s+(?:on\s+or\s+)?(?:before|by|up\s*to)|valid\s+(?:till|up\s*to|until)|fee\s+(?:payment\s+)?deadline|correction\s+window|interview\s+(?:on|from|date)|document\s+verification\s+(?:on|from|date))[\s:–-]{0,22}(?:\d{1,2}(?:st|nd|rd|th)?[\s./-]+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|\d{1,2})[\s,./-]+\d{2,4}|\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,.-]+\d{1,2}(?:st|nd|rd|th)?[\s,.-]+\d{4})/gi,
    ' '
  );
}

/**
 * Extracts an explicit labeled document/publication date (e.g., "Dated: 10-12-2026", "Dated 10.12.26",
 * "Date: 10/12/2026", "Published on 11 Dec 2026", "Date of Issue: 12/12/2026") while strictly ignoring
 * labeled exam/closing/opening dates ("Last Date:", "Closing Date:", "Exam Date:", "Start Date:").
 */
export function extractExplicitLabeledPublicationDate(text: string): string | undefined {
  if (!text) return undefined;
  const sanitized = stripNonPublicationDatePhrases(text);
  const pubLabelRegex =
    /(?:^|[\s,;(\[])(?:dated|date\s+of\s+(?:issue|publication|notification|notice|posting|upload)|published\s+(?:on|date)|issued\s+on|posted\s+on|posting\s+date|notice\s+date|notification\s+date|uploaded\s+on|(?<!(?:last|closing|opening|start(?:ing)?|exam(?:ination)?|due|end|test|interview|dv|submission|birth)\s+)date\s*:)\s*[:\-–.]?\s*([^\n.;]{6,38})/gi;

  let m: RegExpExecArray | null;
  while ((m = pubLabelRegex.exec(sanitized)) !== null) {
    const candidate = parseIndianDateString(m[1], true);
    if (candidate) return candidate;
  }
  return undefined;
}

/**
 * Strict publication-date extraction hierarchy (Phase 3):
 * Explicitly distinguishes:
 * - `documentDate`: Printed `Dated:` / `Date:` inside official notice header OR footer/signature block
 * - `officialPublicationDate`: Authoritative API / RSS `<pubDate>` / dedicated table date column / URL date
 * - `postDate`: True verified notice date — NEVER artificially shifted forward to satisfy the cutoff!
 *   When a document is explicitly printed `Dated: 10/12/2026` (even if uploaded/modified on 11/12/2026),
 *   `documentDate` is `10/12/2026` and `postDate` remains `10/12/2026` (never shifted to `11/12/2026`!).
 */
export function extractStrictPublicationDate(params: {
  title: string;
  bodyText: string;
  noticeUrl: string;
  publishedDateHint?: string;
  publishedDateHintSource?: RawDiscoveredNotice['publishedDateHintSource'];
  httpLastModified?: string;
  now?: Date;
}): {
  postDate?: string;
  documentDate?: string;
  officialPublicationDate?: string;
  source: PublishedDateSourceKind;
} {
  const { title, bodyText, noticeUrl, publishedDateHint, publishedDateHintSource, httpLastModified } = params;
  const maxAllowedPubMs = (params.now ? params.now.getTime() : Date.now()) + 48 * 3600 * 1000;
  const isPlausiblePubDate = (ddMmYyyy?: string): ddMmYyyy is string => {
    if (!ddMmYyyy) return false;
    const ms = ddMmYyyyToIstMidnightMs(ddMmYyyy);
    return ms !== undefined && ms <= maxAllowedPubMs;
  };

  // Scan BOTH header (first 2,600 chars) AND signature/footer tail (last 1,800 chars, where Kashmir University
  // & JKSSB PDFs frequently print "No. F(...) Dated: 10-12-2026" below the schedule table!)
  const headerSlice = `${title}\n${bodyText.slice(0, 2600)}`;
  const footerSlice = bodyText.length > 2600 ? bodyText.slice(-1800) : '';
  const explicitDocDateRaw =
    extractExplicitLabeledPublicationDate(headerSlice) ||
    (footerSlice ? extractExplicitLabeledPublicationDate(footerSlice) : undefined);
  const documentDate = isPlausiblePubDate(explicitDocDateRaw) ? explicitDocDateRaw : undefined;

  // Authoritative portal/API/RSS/table-column publication date
  let officialPublicationDate: string | undefined;
  let officialPubSource: PublishedDateSourceKind = 'none';
  if (
    publishedDateHint &&
    (publishedDateHintSource === 'api_or_feed' || publishedDateHintSource === 'table_column')
  ) {
    const structuredDate = parseIndianDateString(publishedDateHint);
    if (isPlausiblePubDate(structuredDate)) {
      officialPublicationDate = structuredDate;
      officialPubSource = publishedDateHintSource === 'api_or_feed' ? 'api_or_feed' : 'table_column';
    }
  }

  // Date embedded in official notice PDF filename / URL path (e.g. 20261211...pdf or Advt-111226.pdf)
  const urlDateRaw = parseIndianDateString(noticeUrl);
  const urlDate = isPlausiblePubDate(urlDateRaw) ? urlDateRaw : undefined;

  // 1. Printed explicit document date ("Dated: 10-12-2026") ALWAYS takes precedence — NEVER shifted forward!
  if (documentDate) {
    return {
      postDate: documentDate,
      documentDate,
      officialPublicationDate: officialPublicationDate || urlDate,
      source: 'explicit_label',
    };
  }

  // 2. Authoritative API / RSS / Dedicated Table Date Column (if URL date is strictly earlier, preserve earliest true date!)
  if (officialPublicationDate) {
    const pubMs = ddMmYyyyToIstMidnightMs(officialPublicationDate);
    const urlMs = ddMmYyyyToIstMidnightMs(urlDate);
    if (urlDate && pubMs !== undefined && urlMs !== undefined && urlMs < pubMs && pubMs - urlMs <= 7 * 86400_000) {
      return {
        postDate: urlDate,
        documentDate: urlDate,
        officialPublicationDate,
        source: 'url_date',
      };
    }
    return {
      postDate: officialPublicationDate,
      documentDate: undefined,
      officialPublicationDate,
      source: officialPubSource,
    };
  }

  // 3. Date embedded in official notice filename / URL path
  if (urlDate) {
    return {
      postDate: urlDate,
      documentDate: urlDate,
      officialPublicationDate: urlDate,
      source: 'url_date',
    };
  }

  // 4. Clean title / surrounding listing hint / top of body AFTER stripping exam & deadline dates
  const sanitizedTitle = stripNonPublicationDatePhrases(title);
  const titleDate = parseIndianDateString(sanitizedTitle);
  if (isPlausiblePubDate(titleDate)) {
    return {
      postDate: titleDate,
      documentDate: titleDate,
      officialPublicationDate: undefined,
      source: 'unlabeled_header',
    };
  }

  if (publishedDateHint) {
    const sanitizedHint = stripNonPublicationDatePhrases(publishedDateHint);
    const hintDate = parseIndianDateString(sanitizedHint);
    if (isPlausiblePubDate(hintDate)) {
      return {
        postDate: hintDate,
        documentDate: undefined,
        officialPublicationDate: hintDate,
        source: 'unlabeled_header',
      };
    }
  }

  const sanitizedBodyTop = stripNonPublicationDatePhrases(bodyText.slice(0, 600));
  const bodyTopDate = parseIndianDateString(sanitizedBodyTop);
  if (isPlausiblePubDate(bodyTopDate)) {
    return {
      postDate: bodyTopDate,
      documentDate: bodyTopDate,
      officialPublicationDate: undefined,
      source: 'unlabeled_header',
    };
  }

  // 5. HTTP Last-Modified fallback ONLY when no printed/table/URL publication date exists anywhere
  if (httpLastModified && !Number.isNaN(Date.parse(httpLastModified))) {
    const modDate = getTodayIstDdMmYyyy(new Date(httpLastModified));
    if (isPlausiblePubDate(modDate)) {
      return {
        postDate: modDate,
        documentDate: undefined,
        officialPublicationDate: modDate,
        source: 'http_last_modified',
      };
    }
  }

  return {
    postDate: undefined,
    documentDate: undefined,
    officialPublicationDate: undefined,
    source: 'none',
  };
}

/**
 * Infers an upper-bound IST timestamp when a notice only mentions Month+Year (e.g. "June 2025")
 * or a strictly historical year (2020–2025) so pre-cutoff archival links never bypass the 11 Dec 2026 cutoff.
 */
export function inferUpperBoundHistoricalDateMs(text: string): number | undefined {
  if (!text) return undefined;
  const clean = text.replace(/\s+/g, ' ');

  // Month + Year (e.g. "June 2025", "November 2026", "Dec 2024")
  const monYear = clean.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,._-]*(202[0-9])\b/i
  );
  if (monYear) {
    const mon = MONTHS_MAP[monYear[1].toLowerCase()];
    const year = parseInt(monYear[2], 10);
    if (mon && year) {
      // End of that month in IST
      const lastDay = new Date(Date.UTC(year, mon, 0)).getUTCDate();
      return Date.UTC(year, mon - 1, lastDay, 23, 59, 59) - 5.5 * 3600 * 1000;
    }
  }

  // Strictly past year (2018-2025) with no 2026/2027 mention
  if (!/\b202[6-9]\b|\b2030\b/.test(clean)) {
    const oldYears = Array.from(clean.matchAll(/\b(201[89]|202[0-5])\b/g)).map((m) => parseInt(m[1], 10));
    if (oldYears.length > 0) {
      const maxOldYear = Math.max(...oldYears);
      return Date.UTC(maxOldYear, 11, 31, 23, 59, 59) - 5.5 * 3600 * 1000;
    }
  }

  return undefined;
}

/**
 * Extracts plain text safely from a downloaded PDF buffer and returns its SHA-256 hash.
 * Uses pdfjs-dist when available, with a pure-Node Flate/BT-ET text stream fallback.
 */
export async function extractTextAndHashFromPdfBuffer(
  buffer: Buffer
): Promise<{ sha256: string; text: string; pages: number }> {
  const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  // Verify PDF header magic bytes
  const header = buffer.subarray(0, 16).toString('latin1');
  if (!header.includes('%PDF-')) {
    return { sha256, text: '', pages: 0 };
  }

  // Attempt 1: pdfjs-dist legacy server-side text extraction (already installed in package.json)
  try {
    const pdfjs: any = await import('pdfjs-dist/legacy/build/pdf.mjs').catch(() => null);
    if (pdfjs && typeof pdfjs.getDocument === 'function') {
      const loadingTask = pdfjs.getDocument({
        data: new Uint8Array(buffer),
        useSystemFonts: true,
        isEvalSupported: false,
        disableFontFace: true,
      });
      const doc = await loadingTask.promise;
      const maxPages = Math.min(doc.numPages || 0, 8);
      const chunks: string[] = [];
      for (let p = 1; p <= maxPages; p++) {
        const page = await doc.getPage(p);
        const content = await page.getTextContent();
        const pageText = (content.items || [])
          .map((item: any) => (typeof item?.str === 'string' ? item.str : ''))
          .join(' ');
        if (pageText.trim()) chunks.push(pageText.trim());
      }
      await doc.destroy().catch(() => {});
      const joined = chunks.join('\n').replace(/\s+/g, ' ').trim();
      if (joined.length >= 40) {
        return { sha256, text: joined.slice(0, 35_000), pages: doc.numPages || maxPages };
      }
    }
  } catch {
    // Fall through cleanly to pure-Node stream decoder
  }

  // Attempt 2: Pure-Node PDF FlateDecode + literal text operator extractor
  try {
    const raw = buffer.toString('latin1');
    const extractedParts: string[] = [];
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match: RegExpExecArray | null;
    let streamCount = 0;

    while ((match = streamRegex.exec(raw)) !== null && streamCount < 40) {
      streamCount++;
      const streamBytes = Buffer.from(match[1], 'latin1');
      let decoded = '';
      try {
        decoded = zlib.inflateSync(streamBytes).toString('latin1');
      } catch {
        decoded = match[1];
      }
      // Pull readable text literals from PDF Tj / TJ operators
      const textLiterals = decoded.match(/\(([^()\\]{2,200})\)/g) || [];
      for (const lit of textLiterals) {
        const clean = lit
          .slice(1, -1)
          .replace(/[^\x20-\x7E]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (clean.length >= 2 && /[a-zA-Z0-9]/.test(clean)) {
          extractedParts.push(clean);
        }
      }
    }
    const text = extractedParts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 25_000);
    return { sha256, text, pages: 1 };
  } catch {
    return { sha256, text: '', pages: 0 };
  }
}

const NAMED_HTML_ENTITIES: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '...',
  bull: ' ',
  middot: ' ',
  rarr: ' ',
  larr: ' ',
  uarr: ' ',
  darr: ' ',
  dArr: ' ',
  uArr: ' ',
  rArr: ' ',
  lArr: ' ',
  raquo: ' ',
  laquo: ' ',
  rsaquo: ' ',
  lsaquo: ' ',
  copy: '©',
  reg: '®',
  trade: '™',
  times: '×',
  divide: '÷',
  deg: '°',
  sect: '§',
  para: ' ',
};

/**
 * Decodes all standard named, decimal (e.g. &#8659;, &#8211;), and hexadecimal (e.g. &#x21D3;)
 * HTML character references cleanly, including double-encoded sequences like &amp;#8659;.
 */
export function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  let text = input;
  for (let pass = 0; pass < 2; pass++) {
    const prev = text;
    text = text
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
        const cp = parseInt(hex, 16);
        if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff) return ' ';
        try {
          return String.fromCodePoint(cp);
        } catch {
          return ' ';
        }
      })
      .replace(/&#(\d+);/g, (_m, dec) => {
        const cp = parseInt(dec, 10);
        if (!Number.isFinite(cp) || cp <= 0 || cp > 0x10ffff) return ' ';
        try {
          return String.fromCodePoint(cp);
        } catch {
          return ' ';
        }
      })
      .replace(/&([a-zA-Z][a-zA-Z0-9]+);/g, (full, name) => {
        if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, name)) {
          return NAMED_HTML_ENTITIES[name];
        }
        const lower = name.toLowerCase();
        if (Object.prototype.hasOwnProperty.call(NAMED_HTML_ENTITIES, lower)) {
          return NAMED_HTML_ENTITIES[lower];
        }
        return full;
      });
    if (text === prev) break;
  }
  return text;
}

/**
 * Cleans extracted official notice titles by decoding HTML entities,
 * stripping decorative arrow/pointer/bullet symbols (including &#8659; / ⇓),
 * removing noisy "[NEW]" / "NEW!" badge prefixes, and normalizing whitespace.
 */
export function sanitizeExtractedNoticeTitle(raw: string): string {
  if (!raw) return '';
  return decodeHtmlEntities(raw)
    .replace(/[\u200B-\u200F\uFEFF\u00AD]/g, '')
    .replace(/[\u2190-\u21FF\u25A0-\u25FF\u2600-\u26FF\u2700-\u27BF\u00AB\u00BB\u2022\u2023\u2043\u25CF\u25CB\u25AA\u25AB]/g, ' ')
    .replace(/^(?:\s*[\[(★*]*\s*(?:new!|new\b|latest\b|hot\b|imp\.(?=\s|$)|imp\b|important\s*notice\b)\s*[\])★*]*\s*[:\-–—|]*\s+)+/i, '')
    .replace(/(?:\s+[\[(★*]*\s*new!?\s*[\])★*]*\s*)+$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:;,\-–—|•·.]+|[\s:;,\-–—|•·]+$/g, '')
    .trim();
}

export function stripHtmlToCleanText(html: string): string {
  const withoutTags = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withoutTags)
    .replace(/[\u200B-\u200F\uFEFF\u00AD]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extracts notification / advertisement / CEN / circular reference number from title or body text.
 */
export function extractAdvertisementNumber(text: string): string | undefined {
  const patterns = [
    /\b(CEN\s*(?:No\.?\s*)?\d{1,3}\s*[\/\-]\s*202\d)\b/i,
    /\b((?:Advt\.?|Advertisement|Notif(?:ication)?|Employment\s+Notice|Rectt\.?)(?:\s+Notif(?:ication)?)?\s*(?:No\.?|Number)?\s*[:\-]?\s*\d{1,3}\s*(?:of|\/|\-)\s*202\d)\b/i,
    /\b(?:advt\.?|advertisement|notif(?:ication)?|cen|employment\s+notice|rectt\.?)(?:\s+notif(?:ication)?)?\s*(?:no\.?|number)?\s*[:\-]?\s*([A-Z0-9]{1,8}(?:[\/\-][A-Z0-9]{1,8}){1,3})\b/i,
    /\b(F\.?\s*No\.?\s*[A-Z0-9\/\-]{4,28})\b/i,
    /\b(Notice\s*No\.?\s*[A-Z0-9\/\-]{3,24})\b/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) {
      return m[1].replace(/\s+/g, ' ').trim();
    }
  }
  return undefined;
}

export function extractExamYear(title: string, bodyText: string, fallbackDate?: string): string | undefined {
  const fromTitle = title.match(/\b(202[5-9]|2030)\b/);
  if (fromTitle) return fromTitle[1];
  const fromBody = bodyText.slice(0, 1200).match(/\b(202[5-9]|2030)\b/);
  if (fromBody) return fromBody[1];
  const fromDate = fallbackDate?.match(/\b(202[5-9]|2030)\b/);
  return fromDate ? fromDate[1] : undefined;
}

/**
 * Deterministic 10-way official notice classifier (Requirement 8):
 * Correctly distinguishes:
 * 1. Corrigendum / Amendment / Date Extension
 * 2. Answer Keys
 * 3. Admit Cards
 * 4. Examination Schedule / Date Sheet (NEVER classified as Examination Forms!)
 * 5. Examination Forms
 * 6. Selection Lists / Merit Lists (Results tab, explicitly labeled Selection Lists)
 * 7. Results
 * 8. Scholarships
 * 9. Admissions
 * 10. Recruitment
 */
export function classifyNoticeStageAndType(
  title: string,
  bodyExcerpt: string,
  source: Pick<OfficialPortalSource, 'defaultCategory' | 'org'>
): {
  stage: NoticeStage;
  noticeType: NoticeType;
  category: SarkariItem['category'];
  noticeCategoryLabel: OfficialNoticeCategoryLabel;
  isAmendmentOrExtension: boolean;
} {
  const combined = `${title} ${bodyExcerpt.slice(0, 600)}`.toLowerCase();
  const titleLower = title.toLowerCase();

  const isExplicitCorrigendumTitle =
    /\b(corrigendum|addendum|errata|modification\s+notice|amendment\s+notice)\b/i.test(titleLower);

  const isAmendmentOrExtension =
    isExplicitCorrigendumTitle ||
    /\b(extension\s+of\s+(?:last\s+)?date|date\s+extended|extended\s+(?:up\s*to|till|until)|revised\s+last\s+date|postponed|rescheduled|re-scheduled)\b/i.test(
      titleLower
    ) ||
    /\b(corrigendum|addendum|last\s+date\s+(?:is\s+)?(?:hereby\s+)?extended)\b/i.test(combined);

  // 1. Answer Keys -> Answer Keys only
  if (/\b(answer\s*keys?|provisional\s*keys?|final\s*keys?|objection\s*(?:window|tracker|link)|response\s*sheets?)\b/i.test(titleLower)) {
    return {
      stage: 'answer_key',
      noticeType: 'answer_key',
      category: 'answer_keys',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Answer Keys',
      isAmendmentOrExtension,
    };
  }

  // 2. Admit Cards -> Admit Cards tab only
  if (/\b(admit\s*cards?|hall\s*tickets?|call\s*letters?|e-?admit|city\s*intimation)\b/i.test(titleLower)) {
    return {
      stage: 'admit_card',
      noticeType: 'admit_card',
      category: 'admit_cards',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Admit Cards',
      isAmendmentOrExtension,
    };
  }

  // 3. Selection Lists / Merit Lists -> Results tab (explicitly labeled Selection Lists)
  if (/\b(selection\s*lists?|select\s*lists?|merit\s*lists?|provisional\s*selection|final\s*selection|waiting\s*lists?|shortlist(?:ed)?\s+(?:candidates|list)|provisional\s*panel|final\s*panel)\b/i.test(titleLower)) {
    return {
      stage: 'result',
      noticeType: 'result',
      category: 'results',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Selection Lists',
      isAmendmentOrExtension,
    };
  }

  // 4. Results -> Results tab only
  if (/\b(results?|score\s*cards?|cut[\s-]?off|marks\s*statement|grade\s*cards?|re-?evaluation\s+result|final\s*lists?)\b/i.test(titleLower)) {
    return {
      stage: 'result',
      noticeType: 'result',
      category: 'results',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Results',
      isAmendmentOrExtension,
    };
  }

  // 5. Scholarships -> Scholarships
  if (/\b(scholarships?|fellowships?|stipends?|nsp\b|post[\s-]?matric|pre[\s-]?matric|pragati\s*scholarship|saksham\s*scholarship|merit[\s-]?cum[\s-]?means)\b/i.test(titleLower)) {
    return {
      stage: 'admission',
      noticeType: 'admission',
      category: 'scholarships',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Scholarships',
      isAmendmentOrExtension,
    };
  }

  // 6. Examination Schedule / Recruitment Examination Schedule / Date Sheet -> Admit Cards & Schedules tab (NEVER Examination Forms!)
  const isScheduleOrDateSheet =
    /\b(date\s*sheets?|datesheets?|exam(?:ination)?\s*schedules?|schedule\s+of\s+(?:cbt|written|skill|type|typing|shorthand|physical|practical|computer\s+based|pst|pet|interview|viva[\s-]?voce|recruitment|test|exam(?:ination)?s?)|written\s+(?:test|exam(?:ination)?)\s*(?:schedule|dates?)|skill\s+test\s*(?:schedule|dates?)|typing\s+test\s*(?:schedule|dates?)|(?:pst|pet|physical\s+(?:standard|efficiency)\s+test)\s*(?:schedule|dates?)|interview\s+schedule|viva[\s-]?voce\s+schedule|time\s*tables?|timetables?|exam(?:ination)?\s*calendar|tentative\s+(?:exam(?:ination)?\s*)?calendar|cbt\s*schedule|test\s+schedule|exam(?:ination)?\s+dates?|conduct\s+of\s+(?:written|cbt|omr|skill|typing|physical)\s*(?:test|exam(?:ination)?))\b/i.test(
      titleLower
    );

  if (isScheduleOrDateSheet) {
    const recruitmentCategories: SarkariItem['category'][] = ['jkssb', 'ssc_jobs', 'rrb_jobs', 'army_jobs', 'banking_jobs', 'jobs'];
    const isRecruitmentSchedule =
      recruitmentCategories.includes(source.defaultCategory) ||
      /\b(recruitment|post\s+of|advt\.?\s*no|cen\s*\d|jkssb|ssc|upsc|ibps|rrb|indian\s+army|constable|sub[\s-]?inspector|junior\s+assistant|cbt|written\s+test|skill\s+test|typing\s+test|pst|pet|interview\s+schedule)\b/i.test(
        titleLower
      );
    return {
      stage: 'date_sheet',
      noticeType: 'date_sheet',
      // Approved Phase 2/3 rule: NEVER route Examination Schedules or Recruitment Examination Schedules to 'exam_forms'
      category: 'admit_cards',
      noticeCategoryLabel: isExplicitCorrigendumTitle
        ? 'Corrigendum'
        : isRecruitmentSchedule
        ? 'Recruitment Examination Schedule'
        : 'Examination Schedule',
      isAmendmentOrExtension,
    };
  }

  // 7. Examination Forms -> Exam Forms tab (strictly form fill-up / registration / re-evaluation forms, NEVER schedules)
  if (
    !isScheduleOrDateSheet &&
    /\b(exam(?:ination)?\s*forms?|submission\s+of\s+(?:online\s+)?exam(?:ination)?\s*forms?|re-?evaluation\s*forms?|rechecking|backlog\s*forms?|supplementary\s*forms?|r\/r\s*portal|re-?registration)\b/i.test(
      titleLower
    )
  ) {
    return {
      stage: 'exam_form',
      noticeType: 'exam_form',
      category: source.defaultCategory === 'cluster_univ' || source.defaultCategory === 'ignou' ? source.defaultCategory : 'exam_forms',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Examination Forms',
      isAmendmentOrExtension,
    };
  }

  // 8. Admissions -> Admissions
  if (/\b(admissions?|entrance\s*tests?|counselling|seat\s*allotment|pg\s*admission|ug\s*admission|phd\s*admission|b\.?ed\s*admission|information\s*bulletin)\b/i.test(titleLower)) {
    return {
      stage: 'admission',
      noticeType: 'admission',
      category: 'admissions',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Admissions',
      isAmendmentOrExtension,
    };
  }

  // 9. Document Verification -> Admit Cards / Exam Schedule workflow (never Exam Forms)
  if (/\b(document\s*verification|dv\s*schedule|dv\s*notice|scrutiny\s*of\s*documents)\b/i.test(titleLower)) {
    return {
      stage: 'document_verification',
      noticeType: 'document_verification',
      category: source.defaultCategory === 'exam_forms' ? 'admit_cards' : source.defaultCategory,
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Document Verification',
      isAmendmentOrExtension,
    };
  }

  // 10. Syllabus -> Syllabus
  if (/\b(syllabus|exam\s*pattern|scheme\s*of\s*examination|curriculum)\b/i.test(titleLower)) {
    return {
      stage: 'examination',
      noticeType: 'date_sheet',
      category: 'syllabus',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Syllabus',
      isAmendmentOrExtension,
    };
  }

  // 11. Government Schemes (non-scholarship citizen schemes)
  if (/\b(schemes?|ration\s*card|pension|yojana|cbdc)\b/i.test(titleLower)) {
    return {
      stage: 'scheme',
      noticeType: 'scheme',
      category: 'govt_schemes',
      noticeCategoryLabel: isExplicitCorrigendumTitle ? 'Corrigendum' : 'Government Scheme',
      isAmendmentOrExtension,
    };
  }

  // 12. Standalone Corrigendum / Correction Window
  if (isExplicitCorrigendumTitle || (isAmendmentOrExtension && /\b(correction\s*window|edit\s*window)\b/i.test(titleLower))) {
    return {
      stage: 'correction',
      noticeType: 'correction',
      category: source.defaultCategory,
      noticeCategoryLabel: 'Corrigendum',
      isAmendmentOrExtension: true,
    };
  }

  // 13. Preserve education/scholarship category when portal is an education/scholarship authority and notice is not recruitment
  const eduCategories: SarkariItem['category'][] = ['admissions', 'exam_forms', 'cluster_univ', 'ignou', 'nta', 'scholarships'];
  const explicitRecruitment = /\b(recruitment|vacanc(?:y|ies)|employment\s*notice|post\s+of|walk-?in\s*interview|advt\.?\s*no|hiring|apprentice|cen\s*\d)\b/i.test(titleLower);
  if (eduCategories.includes(source.defaultCategory) && !explicitRecruitment) {
    const isExamFormDefault = source.defaultCategory === 'exam_forms';
    return {
      stage: isExamFormDefault ? 'exam_form' : 'admission',
      noticeType: isExamFormDefault ? 'exam_form' : 'admission',
      category: source.defaultCategory,
      noticeCategoryLabel:
        source.defaultCategory === 'scholarships'
          ? 'Scholarships'
          : isExamFormDefault
          ? 'Examination Forms'
          : 'Admissions',
      isAmendmentOrExtension,
    };
  }

  // 14. Recruitment -> Jobs (org-specific job category or general 'jobs')
  const jobCategories: SarkariItem['category'][] = ['jkssb', 'ssc_jobs', 'rrb_jobs', 'army_jobs', 'banking_jobs', 'jobs'];
  const recruitmentCategory: SarkariItem['category'] = jobCategories.includes(source.defaultCategory)
    ? source.defaultCategory
    : 'jobs';

  return {
    stage: 'recruitment',
    noticeType: 'recruitment',
    category: recruitmentCategory,
    noticeCategoryLabel: isAmendmentOrExtension ? 'Corrigendum' : 'Recruitment',
    isAmendmentOrExtension,
  };
}

function extractLabeledDate(text: string, labelPattern: RegExp): string | undefined {
  const m = text.match(labelPattern);
  if (!m) return undefined;
  return parseIndianDateString(m[1] || m[0]);
}

function extractStructuredFieldsFromText(
  title: string,
  bodyText: string
): {
  startDate?: string;
  lastDate?: string;
  eventDate?: string;
  feeDeadline?: string;
  correctionWindow?: string;
  totalPosts?: string;
  ageLimit?: string;
  eligibility?: string;
  fees?: { genObc: string; scSt: string };
  howToApply?: string[];
} {
  const combined = `${title}\n${bodyText}`;

  const startDate = extractLabeledDate(
    combined,
    /(?:opening\s+date|start(?:ing)?\s+date|commencement\s+of\s+(?:online\s+)?application|apply\s+from|online\s+registration\s+starts?)[\s:–-]{0,30}([^\n.;]{6,40})/i
  );
  const lastDate = extractLabeledDate(
    combined,
    /(?:closing\s+date|last\s+date(?:\s+for\s+(?:submission|applying|online\s+application|receipt))?|extended\s+(?:up\s*to|till|until)|submit(?:ted)?\s+(?:on\s+or\s+)?(?:before|by|up\s*to))[\s:–-]{0,35}([^\n.;]{6,45})/i
  );
  const eventDate = extractLabeledDate(
    combined,
    /(?:date\s+of\s+(?:examination|exam|cbt|interview|dv|document\s+verification)|exam(?:ination)?\s+(?:scheduled\s+on|date)|commencing\s+(?:from|on))[\s:–-]{0,30}([^\n.;]{6,45})/i
  );
  const feeDeadline = extractLabeledDate(
    combined,
    /(?:last\s+date\s+for\s+(?:making\s+)?(?:online\s+)?fee\s+payment|fee\s+payment\s+deadline)[\s:–-]{0,30}([^\n.;]{6,40})/i
  );

  // Total vacancies
  let totalPosts: string | undefined;
  const vacMatch = combined.match(
    /(?:total\s+(?:no\.?\s+of\s+)?(?:posts|vacancies)|vacancies\s*[:\-]|for\s+filling\s+(?:up\s+)?)\s*(\d{1,6}(?:,\d{3})?)\s*(?:posts|vacancies)?/i
  );
  if (vacMatch && vacMatch[1]) {
    totalPosts = `${vacMatch[1]} Posts`;
  }

  // Age limit
  let ageLimit: string | undefined;
  const ageMatch = combined.match(
    /(?:age\s+limit|minimum\s+age)[\s:–-]{0,20}([^.\n]{8,95}(?:years|yrs)[^.\n]{0,40})/i
  );
  if (ageMatch && ageMatch[1]) {
    ageLimit = ageMatch[1].replace(/\s+/g, ' ').trim();
  }

  // Qualification / Eligibility
  let eligibility: string | undefined;
  const qualMatch = combined.match(
    /(?:essential\s+qualification|educational\s+qualification|eligibility\s+criteria|minimum\s+qualification)[\s:–-]{0,20}([^.\n]{12,180})/i
  );
  if (qualMatch && qualMatch[1]) {
    eligibility = qualMatch[1].replace(/\s+/g, ' ').trim();
  }

  // Application fees
  let fees: { genObc: string; scSt: string } | undefined;
  const genFee = combined.match(
    /(?:general|ur|obc|application\s+fee|fee\s+payable)[^.\n₹Rs]{0,45}(?:Rs\.?|INR|₹)\s*(\d{2,5})/i
  );
  const scFee = combined.match(
    /(?:sc\s*\/\s*st|pwbd|female|reserved\s+categor)[^.\n₹Rs]{0,50}(?:(exempted|nil|free)|(?:Rs\.?|INR|₹)\s*(\d{1,5}))/i
  );
  if (genFee || scFee) {
    fees = {
      genObc: genFee ? `₹${genFee[1]} (Verify official notice)` : 'Check official notification',
      scSt: scFee
        ? scFee[1]
          ? 'Exempted / Nil (Verify official notice)'
          : `₹${scFee[2]} (Verify official notice)`
        : 'Check official notification',
    };
  }

  const howToApply: string[] | undefined =
    bodyText.length >= 120
      ? [
          'Open the official notification PDF/page linked below and read all instructions carefully.',
          'Verify eligibility criteria, category rules, and important dates directly on the official portal.',
          'Complete online registration / form submission or download your document via the official portal link.',
          'Save or print the confirmation receipt / notification PDF for future reference.',
        ]
      : undefined;

  return {
    startDate,
    lastDate,
    eventDate,
    feeDeadline,
    totalPosts,
    ageLimit,
    eligibility,
    fees,
    howToApply,
  };
}

/**
 * Builds a structured candidate from a discovered notice + fetched HTML/PDF text.
 * Strictly enforces publication date priority over exam/deadline/file dates and never fabricates data.
 */
export function buildExtractedNoticeCandidate(params: {
  raw: RawDiscoveredNotice;
  fetchedText: string;
  pdfSha256?: string;
  httpLastModified?: string;
  now?: Date;
}): ExtractedNoticeCandidate {
  const { raw, fetchedText, pdfSha256, httpLastModified } = params;
  const cleanTitle = sanitizeExtractedNoticeTitle(raw.title) || decodeHtmlEntities(raw.title).replace(/\s+/g, ' ').trim();
  const cleanBody = decodeHtmlEntities(fetchedText).replace(/\s+/g, ' ').trim();
  const combinedForMeta = `${cleanTitle} ${raw.snippet || ''} ${cleanBody.slice(0, 2500)}`;

  const classification = classifyNoticeStageAndType(cleanTitle, cleanBody, {
    defaultCategory: raw.defaultCategory,
    org: raw.org,
  });

  const advertisementNo = extractAdvertisementNumber(combinedForMeta);

  // Strict publication date extraction (never confuses exam date / deadline / Last-Modified with Dated: 10-12-2026)
  const pubDateInfo = extractStrictPublicationDate({
    title: cleanTitle,
    bodyText: cleanBody,
    noticeUrl: raw.noticeUrl,
    publishedDateHint: raw.publishedDateHint,
    publishedDateHintSource: raw.publishedDateHintSource,
    httpLastModified,
    now: params.now,
  });

  const postDate = pubDateInfo.postDate;
  const publishedDateMs = ddMmYyyyToIstMidnightMs(postDate);
  const examYear = extractExamYear(cleanTitle, cleanBody, postDate);
  const fields = extractStructuredFieldsFromText(cleanTitle, cleanBody);

  const uncertainReasons: string[] = [];
  let confidence = 60;

  if (cleanTitle.length >= 18) confidence += 10;
  else uncertainReasons.push('Notice title is very short or generic');

  if (postDate) {
    confidence += pubDateInfo.source === 'http_last_modified' ? 6 : 12;
    if (pubDateInfo.source === 'http_last_modified') {
      uncertainReasons.push('Publication date inferred only from HTTP Last-Modified header (verify printed notice date)');
    }
  } else {
    uncertainReasons.push('No verified publication date found in official notice or headers');
  }

  if (raw.isPdfUrl && pdfSha256) confidence += 10;
  if (cleanBody.length >= 250) confidence += 10;
  else uncertainReasons.push('Official page/PDF returned limited extractable text (manual check recommended)');

  if (advertisementNo) confidence += 6;
  if (
    fields.lastDate ||
    fields.eventDate ||
    classification.stage === 'result' ||
    classification.stage === 'answer_key' ||
    classification.stage === 'admit_card' ||
    classification.stage === 'date_sheet'
  ) {
    confidence += 6;
  } else if (classification.stage === 'recruitment' || classification.stage === 'admission' || classification.stage === 'exam_form') {
    uncertainReasons.push('Closing/deadline date was not clearly extracted from the official document');
  }

  if (/click\s+here|view\s+more|read\s+more|download\s+pdf|new\s+notice|notification$/i.test(cleanTitle)) {
    confidence -= 25;
    uncertainReasons.push('Link anchor text is generic and requires manual title review');
  }

  confidence = Math.max(15, Math.min(98, confidence));

  const factParts: string[] = [];
  factParts.push(`${raw.org} has released an official ${classification.noticeCategoryLabel.toLowerCase()} notice: "${cleanTitle}".`);
  if (advertisementNo) factParts.push(`Reference / Advt. No.: ${advertisementNo}.`);
  if (fields.totalPosts) factParts.push(`Vacancies mentioned: ${fields.totalPosts}.`);
  if (fields.lastDate) factParts.push(`Closing / Important Date: ${fields.lastDate}.`);
  else if (fields.eventDate) factParts.push(`Scheduled Date: ${fields.eventDate}.`);
  if (fields.eligibility) factParts.push(`Qualification noted: ${fields.eligibility.slice(0, 140)}.`);
  factParts.push('Verify complete official terms and instructions directly from the linked official notification.');

  const shortInfo = factParts.slice(0, 3).join(' ').slice(0, 340);
  const summary = factParts.join(' ');

  return {
    sourceId: raw.sourceId,
    sourceName: raw.sourceName,
    org: raw.org,
    rrbRegionTag: raw.rrbRegionTag,
    title: cleanTitle,
    category: classification.category,
    stage: classification.stage,
    noticeType: classification.noticeType,
    noticeCategoryLabel: classification.noticeCategoryLabel,
    isAmendmentOrExtension: classification.isAmendmentOrExtension,
    advertisementNo,
    examYear,
    postDate,
    documentDate: pubDateInfo.documentDate,
    officialPublicationDate: pubDateInfo.officialPublicationDate,
    publishedDateSource: pubDateInfo.source,
    publishedDateMs,
    startDate: fields.startDate,
    lastDate: fields.lastDate,
    eventDate: fields.eventDate,
    feeDeadline: fields.feeDeadline,
    correctionWindow: fields.correctionWindow,
    totalPosts: fields.totalPosts,
    ageLimit: fields.ageLimit,
    eligibility: fields.eligibility,
    fees: fields.fees,
    howToApply: fields.howToApply,
    shortInfo,
    summary,
    officialLink: raw.portalUrl,
    officialNotificationUrl: raw.noticeUrl,
    officialApplicationUrl: raw.portalUrl,
    pdfSha256,
    jkDomicile: raw.jkDomicile,
    confidence,
    uncertainReasons,
    sourceExcerpt: cleanBody.slice(0, 1200),
  };
}
