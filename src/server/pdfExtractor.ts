import crypto from 'crypto';
import zlib from 'zlib';
import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createRequire } from 'module';
import type { NoticeStage, NoticeType, SarkariItem } from '../data/sarkariMeta';
import type { OfficialPortalSource } from './portalSources';
import {
  classifySarkariNotice,
  type CanonicalNoticeType,
  type OfficialNoticeCategoryLabel,
} from '../utils/noticeClassification';

const nodeRequire =
  typeof require === 'function'
    ? require
    : createRequire(
        typeof __filename !== 'undefined' && __filename
          ? __filename
          : path.join(process.cwd(), 'package.json')
      );

export type { OfficialNoticeCategoryLabel };

export type PublishedDateSourceKind =
  | 'verified_preserved'
  | 'explicit_label'
  | 'ocr_printed_date'
  | 'api_or_feed'
  | 'table_column'
  | 'url_date'
  | 'title_date'
  | 'pdf_metadata'
  // Legacy values kept strictly for backwards compatibility with older diagnostic logs (NEVER newly assigned as authoritative)
  | 'unlabeled_header'
  | 'http_last_modified'
  | 'none';

export interface VerifiedPreservedDate {
  postDate: string;
  documentDate?: string;
  officialPublicationDate?: string;
  source: PublishedDateSourceKind;
  pdfSha256?: string;
  verifiedAt?: string;
}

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
  /** Explicit official classification label enforcing strict category mappings (e.g., Exam City Information, Correction Window, Results, Jobs) */
  noticeCategoryLabel: OfficialNoticeCategoryLabel;
  canonicalType?: CanonicalNoticeType;
  isAmbiguous?: boolean;
  ambiguityReason?: string;
  isProcurementOrVendor?: boolean;
  procurementReason?: string;
  isAmendmentOrExtension: boolean;
  advertisementNo?: string;
  examYear?: string;
  examSession?: string;
  /** Effective verified notice publication date (DD/MM/YYYY) — NEVER crawl date, current date, page clock, or HTTP Last-Modified */
  postDate?: string;
  /** Printed date explicitly inside the official document/PDF (e.g., "Dated: 10-12-2026") */
  documentDate?: string;
  /** Official portal/feed/listing publication date (e.g., RSS pubDate, API createdAt, or verified leaf table Posting Date) */
  officialPublicationDate?: string;
  /** Non-authoritative PDF /CreationDate metadata (used for staleness verification, NEVER overrides printed dates) */
  pdfCreationDate?: string;
  /** Non-authoritative HTTP Last-Modified date kept strictly for diagnostics — NEVER used as authoritative publication date */
  httpLastModifiedDate?: string;
  publishedDateSource: PublishedDateSourceKind;
  publishedDateMs?: number; // UTC ms derived from IST date
  isImageOnlyPdf?: boolean;
  ocrUsed?: boolean;
  ocrConfidence?: number;
  ocrLanguages?: string[];
  ocrError?: string;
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
  if (new Date(Date.UTC(year, month - 1, day)).getUTCDate() !== day) return undefined;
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
  const clean = input.replace(/(\d)\s+(st|nd|rd|th)\b/gi,'$1$2').replace(/\s+/g, ' ').trim();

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
 * Parses a standard PDF metadata date string like `D:20260820113041+05'30'` into DD/MM/YYYY.
 */
export function parsePdfMetadataDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  const m = String(raw).match(/D:(\d{4})(\d{2})(\d{2})/);
  if (!m) return undefined;
  return formatDdMmYyyy(parseInt(m[3], 10), parseInt(m[2], 10), parseInt(m[1], 10));
}

/**
 * Strict publication-date extraction hierarchy (Phase 1 — Production Hardened):
 * - Prioritizes previously verified preserved dates (unless PDF SHA-256 changed / official correction confirmed).
 * - Prioritizes explicitly printed notice dates (`Dated: 14-12-2026`, `Date of Issue: ...`, OCR printed dates).
 * - Distinguishes publication dates, document dates, examination dates, and deadlines.
 * - Cross-checks listing/table dates against PDF `/CreationDate` so a stale PDF (e.g. `onlinerrportal.pdf`
 *   created 20 Aug 2026) NEVER inherits a website header/clock date (`14 Dec` yesterday, `15 Dec` today).
 * - NEVER uses crawl dates, current dates, website header dates, or HTTP `Last-Modified` as authoritative
 *   publication dates (`httpLastModifiedDate` is returned strictly as non-authoritative diagnostic metadata).
 */
export function extractStrictPublicationDate(params: {
  title: string;
  bodyText: string;
  noticeUrl: string;
  publishedDateHint?: string;
  publishedDateHintSource?: RawDiscoveredNotice['publishedDateHintSource'];
  httpLastModified?: string;
  pdfCreationDate?: string;
  ocrUsed?: boolean;
  lockedVerifiedDate?: VerifiedPreservedDate;
  pdfSha256?: string;
  now?: Date;
}): {
  postDate?: string;
  documentDate?: string;
  officialPublicationDate?: string;
  pdfCreationDate?: string;
  httpLastModifiedDate?: string;
  source: PublishedDateSourceKind;
} {
  const {
    title,
    bodyText,
    noticeUrl,
    publishedDateHint,
    publishedDateHintSource,
    httpLastModified,
    pdfCreationDate,
    ocrUsed,
    lockedVerifiedDate,
    pdfSha256,
  } = params;

  const nowMs = params.now ? params.now.getTime() : Date.now();
  const maxAllowedPubMs = nowMs + 48 * 3600 * 1000;
  const isPlausiblePubDate = (ddMmYyyy?: string): ddMmYyyy is string => {
    if (!ddMmYyyy) return false;
    const ms = ddMmYyyyToIstMidnightMs(ddMmYyyy);
    return ms !== undefined && ms <= maxAllowedPubMs;
  };

  // Non-authoritative diagnostic metadata only (NEVER promoted to authoritative postDate)
  const httpLastModifiedDate =
    httpLastModified && !Number.isNaN(Date.parse(httpLastModified))
      ? getTodayIstDdMmYyyy(new Date(httpLastModified))
      : undefined;
  const validPdfCreationDate = isPlausiblePubDate(pdfCreationDate) ? pdfCreationDate : undefined;

  // 0. Preserve previously verified publication date for identical notice/PDF unless PDF hash changed
  if (
    lockedVerifiedDate?.postDate &&
    isPlausiblePubDate(lockedVerifiedDate.postDate) &&
    (!pdfSha256 || !lockedVerifiedDate.pdfSha256 || lockedVerifiedDate.pdfSha256 === pdfSha256)
  ) {
    return {
      postDate: lockedVerifiedDate.postDate,
      documentDate: lockedVerifiedDate.documentDate,
      officialPublicationDate: lockedVerifiedDate.officialPublicationDate,
      pdfCreationDate: validPdfCreationDate,
      httpLastModifiedDate,
      source: 'verified_preserved',
    };
  }

  // Scan BOTH header (first 2,600 chars) AND signature/footer tail (last 1,800 chars, where Kashmir University
  // & JKSSB PDFs frequently print "No. F(...) Dated: 10-12-2026" below the schedule table!)
  const headerSlice = `${title}\n${bodyText.slice(0, 2600)}`;
  const footerSlice = bodyText.length > 2600 ? bodyText.slice(-1800) : '';
  const explicitDocDateRaw =
    extractExplicitLabeledPublicationDate(headerSlice) ||
    (footerSlice ? extractExplicitLabeledPublicationDate(footerSlice) : undefined);
  const documentDate = isPlausiblePubDate(explicitDocDateRaw) ? explicitDocDateRaw : undefined;

  // Authoritative portal/API/RSS/leaf-table-column publication date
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

  // 1. Printed explicit document date ("Dated: 14-12-2026") ALWAYS takes precedence — NEVER shifted forward!
  if (documentDate) {
    return {
      postDate: documentDate,
      documentDate,
      officialPublicationDate: officialPublicationDate || urlDate,
      pdfCreationDate: validPdfCreationDate,
      httpLastModifiedDate,
      source: ocrUsed ? 'ocr_printed_date' : 'explicit_label',
    };
  }

  // Staleness cross-check: if a PDF's own /CreationDate is > 10 days OLDER than a scraped table_column date
  // (e.g. coeju.com/onlinerrportal.pdf created 20/08/2026 while a layout table showed today's clock date 15/12/2026),
  // NEVER accept the drifted table date — preserve the older verified PDF creation date as upper-bound document date!
  if (officialPublicationDate && officialPubSource === 'table_column' && validPdfCreationDate) {
    const pubMs = ddMmYyyyToIstMidnightMs(officialPublicationDate);
    const pdfMs = ddMmYyyyToIstMidnightMs(validPdfCreationDate);
    if (pubMs !== undefined && pdfMs !== undefined && pubMs - pdfMs > 10 * 86400_000) {
      return {
        postDate: validPdfCreationDate,
        documentDate: validPdfCreationDate,
        officialPublicationDate: undefined,
        pdfCreationDate: validPdfCreationDate,
        httpLastModifiedDate,
        source: 'pdf_metadata',
      };
    }
  }

  // 2. Authoritative API / RSS / Verified Leaf Table Date Column (if URL date is strictly earlier, preserve earliest true date!)
  if (officialPublicationDate) {
    const pubMs = ddMmYyyyToIstMidnightMs(officialPublicationDate);
    const urlMs = ddMmYyyyToIstMidnightMs(urlDate);
    if (urlDate && pubMs !== undefined && urlMs !== undefined && urlMs < pubMs && pubMs - urlMs <= 7 * 86400_000) {
      return {
        postDate: urlDate,
        documentDate: urlDate,
        officialPublicationDate,
        pdfCreationDate: validPdfCreationDate,
        httpLastModifiedDate,
        source: 'url_date',
      };
    }
    return {
      postDate: officialPublicationDate,
      documentDate: undefined,
      officialPublicationDate,
      pdfCreationDate: validPdfCreationDate,
      httpLastModifiedDate,
      source: officialPubSource,
    };
  }

  // 3. Date embedded in official notice filename / URL path
  if (urlDate) {
    return {
      postDate: urlDate,
      documentDate: urlDate,
      officialPublicationDate: urlDate,
      pdfCreationDate: validPdfCreationDate,
      httpLastModifiedDate,
      source: 'url_date',
    };
  }

  // 4. Explicit non-exam, non-deadline date printed inside the notice TITLE itself (never website header/clock!)
  const sanitizedTitle = stripNonPublicationDatePhrases(title);
  const titleDate = parseIndianDateString(sanitizedTitle);
  if (isPlausiblePubDate(titleDate)) {
    return {
      postDate: titleDate,
      documentDate: titleDate,
      officialPublicationDate: undefined,
      pdfCreationDate: validPdfCreationDate,
      httpLastModifiedDate,
      source: 'title_date',
    };
  }

  // 5. Verified PDF /CreationDate metadata when an image-only PDF lacks extractable text (prevents undated stale PDFs from drifting)
  if (validPdfCreationDate) {
    return {
      postDate: validPdfCreationDate,
      documentDate: validPdfCreationDate,
      officialPublicationDate: undefined,
      pdfCreationDate: validPdfCreationDate,
      httpLastModifiedDate,
      source: 'pdf_metadata',
    };
  }

  // NEVER fall back to HTTP Last-Modified, unlabeled website header clocks, crawl dates, or today's date!
  return {
    postDate: undefined,
    documentDate: undefined,
    officialPublicationDate: undefined,
    pdfCreationDate: validPdfCreationDate,
    httpLastModifiedDate,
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

const MAX_PDF_PARSE_PAGES = 15;
const MAX_OCR_PAGES = 3;
const PDF_PARSE_TIMEOUT_MS = 12_000;
const OCR_TIMEOUT_MS = 35_000;
const MAX_CONCURRENT_PDF_PARSES = 2;

let activePdfParses = 0;
const pdfParseWaiters: Array<() => void> = [];

async function withPdfExtractionSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (activePdfParses >= MAX_CONCURRENT_PDF_PARSES) {
    await new Promise<void>((resolve) => {
      pdfParseWaiters.push(resolve);
    });
  }
  activePdfParses++;
  try {
    return await fn();
  } finally {
    activePdfParses = Math.max(0, activePdfParses - 1);
    const next = pdfParseWaiters.shift();
    if (next) next();
  }
}

async function withTimeoutGuard<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

let cachedPdftoppmAvailable: boolean | null = null;
let cachedGsAvailable: boolean | null = null;
let cachedNativeTesseractLangs: string[] | null = null;
let cachedLocalTesseractLangDir: { dir: string; langs: string[] } | null = null;

function isPdftoppmAvailable(): boolean {
  if (cachedPdftoppmAvailable !== null) return cachedPdftoppmAvailable;
  try {
    execFileSync('pdftoppm', ['-v'], { stdio: 'ignore', timeout: 2500 });
    cachedPdftoppmAvailable = true;
  } catch {
    cachedPdftoppmAvailable = false;
  }
  return cachedPdftoppmAvailable;
}

function isGhostscriptAvailable(): boolean {
  if (cachedGsAvailable !== null) return cachedGsAvailable;
  try {
    execFileSync('gs', ['--version'], { stdio: 'ignore', timeout: 2500 });
    cachedGsAvailable = true;
  } catch {
    cachedGsAvailable = false;
  }
  return cachedGsAvailable;
}

function getNativeTesseractLanguages(): string[] {
  if (cachedNativeTesseractLangs !== null) return cachedNativeTesseractLangs;
  try {
    execFileSync('tesseract', ['--version'], { stdio: 'ignore', timeout: 2500 });
    const listOut = execFileSync('tesseract', ['--list-langs'], {
      encoding: 'utf8',
      timeout: 2500,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const available = new Set(
      listOut
        .split(/\r?\n/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    );
    const desired = ['eng', 'hin', 'urd'].filter((l) => available.has(l));
    cachedNativeTesseractLangs = desired.length > 0 ? desired : available.size > 0 ? ['eng'] : [];
  } catch {
    cachedNativeTesseractLangs = [];
  }
  return cachedNativeTesseractLangs;
}

function prepareLocalTesseractJsLangDir(): { dir: string; langs: string[] } {
  if (cachedLocalTesseractLangDir && fs.existsSync(cachedLocalTesseractLangDir.dir)) {
    return cachedLocalTesseractLangDir;
  }
  const dir = path.join(os.tmpdir(), 'csc-tesseract-langdata');
  fs.mkdirSync(dir, { recursive: true });
  const langs: string[] = [];
  for (const [langCode, pkgName] of [
    ['eng', '@tesseract.js-data/eng'],
    ['hin', '@tesseract.js-data/hin'],
    ['urd', '@tesseract.js-data/urd'],
  ] as const) {
    try {
      const info = nodeRequire(pkgName) as { code: string; langPath: string; gzip?: boolean };
      const gzName = `${info.code || langCode}.traineddata.gz`;
      const src = path.join(info.langPath, gzName);
      const dest = path.join(dir, gzName);
      if (fs.existsSync(src)) {
        if (!fs.existsSync(dest)) {
          fs.copyFileSync(src, dest);
        }
        langs.push(langCode);
      }
    } catch {
      // Optional language pack not installed
    }
  }
  cachedLocalTesseractLangDir = { dir, langs };
  return cachedLocalTesseractLangDir;
}

/**
 * Verifies extracted text is genuine human-readable text (English, Hindi/Devanagari, or Urdu/Arabic)
 * rather than compressed JPEG/Flate binary garbage.
 */
export function isReadableExtractedText(text: string): boolean {
  const trimmed = String(text || '').replace(/\s+/g, ' ').trim();
  if (trimmed.length < 24) return false;
  const tokens = trimmed.split(' ').filter(Boolean);
  if (tokens.length < 4) return false;
  const realWords = tokens.filter((t) =>
    /^(?:[A-Za-z]{3,}|[\u0900-\u097F]{2,}|[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]{2,})(?:[.,;:!?)\]\-।]*)$|^\d{1,4}[/-]\d{1,2}[/-]\d{2,4}$/.test(
      t
    )
  );
  const ratio = realWords.length / tokens.length;
  const cleanChars = (
    trimmed.match(
      /[A-Za-z0-9\u0900-\u097F\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF\s.,:/()\-–—।]/g
    ) || []
  ).length;
  const cleanCharRatio = cleanChars / trimmed.length;
  return realWords.length >= 4 && ratio >= 0.35 && cleanCharRatio >= 0.78;
}

/**
 * Extracts embedded JPEG (DCTDecode) or raster FlateDecode image streams directly in Node
 * when external PDF rasterizers (`pdftoppm` / `gs`) are unavailable on a host.
 */
async function extractEmbeddedImagesFromPdfStreams(buffer: Buffer, maxImages = MAX_OCR_PAGES): Promise<Buffer[]> {
  const images: Buffer[] = [];
  const latin = buffer.toString('latin1');
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  let inspected = 0;

  while ((match = streamRegex.exec(latin)) !== null && inspected < 30 && images.length < maxImages) {
    inspected++;
    const dictPrefix = latin.slice(Math.max(0, match.index - 320), match.index);
    if (!/\/Subtype\s*\/Image/i.test(dictPrefix)) continue;

    const rawBytes = Buffer.from(match[1], 'latin1');
    if (rawBytes.length < 200) continue;

    // 1. Direct JPEG / DCTDecode image stream
    if (/\/DCTDecode/i.test(dictPrefix) || (rawBytes[0] === 0xff && rawBytes[1] === 0xd8)) {
      images.push(rawBytes);
      continue;
    }

    // 2. Raw FlateDecode RGB / Grayscale image stream -> convert to PNG via sharp
    if (/\/FlateDecode/i.test(dictPrefix)) {
      const widthM = dictPrefix.match(/\/Width\s+(\d+)/i);
      const heightM = dictPrefix.match(/\/Height\s+(\d+)/i);
      const width = widthM ? parseInt(widthM[1], 10) : 0;
      const height = heightM ? parseInt(heightM[1], 10) : 0;
      if (width > 20 && height > 20 && width <= 6000 && height <= 6000) {
        try {
          const decoded = zlib.inflateSync(rawBytes);
          const expectedRgb = width * height * 3;
          const expectedGray = width * height;
          const channels =
            decoded.length === expectedRgb
              ? 3
              : decoded.length === expectedGray
              ? 1
              : decoded.length === width * height * 4
              ? 4
              : 0;
          if (channels > 0) {
            const sharpMod: any = (await import('sharp')).default;
            const png = await sharpMod(decoded, { raw: { width, height, channels } }).png().toBuffer();
            images.push(png);
          }
        } catch {
          // Skip unsupported colorspace/predictor streams
        }
      }
    }
  }
  return images;
}

export interface MultiLangOcrResult {
  text?: string;
  confidence?: number;
  languages: string[];
  used: boolean;
  error?: string;
}

/**
 * Safe multi-language OCR fallback for scanned/image-only PDFs (English, Hindi, Urdu).
 * Pipeline:
 * 1. Rasterize pages 1-3 via `pdftoppm` -> Ghostscript `gs` (`-dSAFER`, fixed args) -> embedded PDF images.
 * 2. Recognize text via native `tesseract` (`-l eng+hin+urd`) -> local offline `tesseract.js` (`@tesseract.js-data/*`).
 * 3. Enforce bounded concurrency, strict timeouts, and confidence/readability validation.
 */
export async function tryMultiLangOcrOnPdfBuffer(buffer: Buffer): Promise<MultiLangOcrResult> {
  let tmpDir = '';
  try {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'csc-pdf-ocr-'));
    const pdfPath = path.join(tmpDir, 'notice.pdf');
    fs.writeFileSync(pdfPath, buffer);

    let imageBuffers: Buffer[] = [];

    // Step 1A: Rasterize via pdftoppm if present
    if (isPdftoppmAvailable()) {
      try {
        const imgPrefix = path.join(tmpDir, 'page');
        execFileSync('pdftoppm', ['-png', '-r', '150', '-f', '1', '-l', String(MAX_OCR_PAGES), pdfPath, imgPrefix], {
          stdio: 'ignore',
          timeout: 12_000,
        });
        imageBuffers = fs
          .readdirSync(tmpDir)
          .filter((f) => f.startsWith('page') && f.endsWith('.png'))
          .sort()
          .slice(0, MAX_OCR_PAGES)
          .map((f) => fs.readFileSync(path.join(tmpDir, f)));
      } catch {
        imageBuffers = [];
      }
    }

    // Step 1B: Rasterize via Ghostscript (`gs -dSAFER`, fixed args) if pdftoppm produced nothing
    if (imageBuffers.length === 0 && isGhostscriptAvailable()) {
      try {
        const outPattern = path.join(tmpDir, 'gs-page-%d.png');
        execFileSync(
          'gs',
          [
            '-dSAFER',
            '-dBATCH',
            '-dNOPAUSE',
            '-q',
            '-sDEVICE=png16m',
            '-r150',
            '-dFirstPage=1',
            `-dLastPage=${MAX_OCR_PAGES}`,
            `-sOutputFile=${outPattern}`,
            pdfPath,
          ],
          { stdio: 'ignore', timeout: 14_000 }
        );
        imageBuffers = fs
          .readdirSync(tmpDir)
          .filter((f) => f.startsWith('gs-page-') && f.endsWith('.png'))
          .sort()
          .slice(0, MAX_OCR_PAGES)
          .map((f) => fs.readFileSync(path.join(tmpDir, f)));
      } catch {
        imageBuffers = [];
      }
    }

    // Step 1C: Pure-Node fallback extracting embedded JPEG / Flate image streams directly
    if (imageBuffers.length === 0) {
      imageBuffers = await extractEmbeddedImagesFromPdfStreams(buffer, MAX_OCR_PAGES);
    }

    if (imageBuffers.length === 0) {
      return {
        languages: [],
        used: false,
        error: 'Unable to rasterize or extract embedded page images from scanned PDF',
      };
    }

    // Limit decompressed inputs, improve contrast and retain the original on preprocessing failure.
    for (let i = 0; i < imageBuffers.length; i++) {
      try {
        const sharp = (await import('sharp')).default;
        imageBuffers[i] = await sharp(imageBuffers[i], {limitInputPixels: 18000000})
          .rotate().resize({width:2000,height:2600,fit:'inside',withoutEnlargement:true})
          .greyscale().normalize().sharpen({sigma:1}).png().toBuffer();
      } catch { /* Original image remains available for OCR. */ }
    }
    // Step 2A: Try native `tesseract` binary if installed on server
    const nativeLangs = getNativeTesseractLanguages();
    if (nativeLangs.length > 0) {
      const ocrTexts: string[] = [];
      const scores: number[] = [];
      for (let idx = 0; idx < imageBuffers.length; idx++) {
        const imgFile = path.join(tmpDir, `ocr-in-${idx}.img`);
        fs.writeFileSync(imgFile, imageBuffers[idx]);
        try {
          const out = execFileSync(
            'tesseract',
            [imgFile, 'stdout', '-l', nativeLangs.join('+'), '--psm', '6', 'tsv'],
            {
              encoding: 'utf8',
              timeout: 12_000,
              stdio: ['ignore', 'pipe', 'ignore'],
            }
          );
          for (const line of out.split(/\r?\n/)) {
            const row=line.split('\t');
            const score=Number(row[10]);
            if (row[0] === '5' && row[11]?.trim() && Number.isFinite(score) && score >= 0) {
              scores.push(score);
              ocrTexts.push(row[11].trim());
            }
          }
        } catch {
          // Continue to next page or fallback to tesseract.js
        }
      }
      const combinedNative = ocrTexts.join(' ').replace(/\s+/g, ' ').trim();
      const nativeScore = Math.round(scores.reduce((a,b)=>a+b,0) / Math.max(1,scores.length));
      if (nativeScore >= 80 && isReadableExtractedText(combinedNative)) {
        return {
          text: combinedNative.slice(0, 25_000),
          confidence: nativeScore,
          languages: nativeLangs,
          used: true,
        };
      }
    }

    // Step 2B: Pure-JS offline `tesseract.js` using installed `@tesseract.js-data/{eng,hin,urd}`
    const localData = prepareLocalTesseractJsLangDir();
    if (localData.langs.length === 0) {
      return {
        languages: [],
        used: false,
        error: 'No OCR language training packs available on server',
      };
    }

    const { createWorker } = await import('tesseract.js');
    const retryUntil = Date.now() + OCR_TIMEOUT_MS / 2;
    let expired = false;
    let activeWorker: { terminate: () => Promise<unknown> } | undefined;
    const ocrRun = withTimeoutGuard(
      (async () => {
        const worker = await createWorker(localData.langs, 1, {
          langPath: localData.dir,
          cacheMethod: 'none',
          logger: () => {},
        });
        try {
          activeWorker = worker;
          if (expired) throw new Error('OCR budget elapsed');
          const pageTexts: string[] = [];
          const confidences: number[] = [];
          for (const imgBuf of imageBuffers) {
            if (expired) throw new Error('OCR budget elapsed');
            const res = await worker.recognize(imgBuf);
            let txt = String(res?.data?.text || '').trim();
            let conf = Number(res?.data?.confidence ?? 0);
            // One alternate layout pass for sparse tables within the original time budget.
            if (conf < 80 && Date.now() < retryUntil) {
              try {
                const alt = await worker.recognize(imgBuf, {tessedit_pageseg_mode: '11'} as any);
                const altText = String(alt.data.text || '').trim();
                const score = Number(alt.data.confidence);
                if (score > conf && altText.length >= txt.length * 0.9 && isReadableExtractedText(altText)) {
                  txt = altText;
                  conf = score;
                }
              } catch { /* Keep the first reading and the normal review threshold. */ }
            }
            if (txt) {
              pageTexts.push(txt);
            }
            confidences.push(txt && Number.isFinite(conf) ? conf : 0);
          }
          const avgConf =
            confidences.length > 0
              ? Math.round(confidences.reduce((a, b) => a + b, 0) / confidences.length)
              : 0;
          return {
            text: pageTexts.join('\n').replace(/\s+/g, ' ').trim(),
            confidence: avgConf,
          };
        } finally {
          activeWorker = undefined;
          await worker.terminate().catch(() => {});
        }
      })(),
      OCR_TIMEOUT_MS,
      'Multi-language OCR'
    );

    const jsRes = await ocrRun.catch(err => {
      expired = true;
      void activeWorker?.terminate().catch(() => {});
      throw err;
    });
    if (jsRes.confidence >= 80 && jsRes.text && isReadableExtractedText(jsRes.text)) {
      return {
        text: jsRes.text.slice(0, 25_000),
        confidence: jsRes.confidence,
        languages: localData.langs,
        used: true,
      };
    }

    return {
      confidence: jsRes.confidence,
      languages: localData.langs,
      used: false,
      error: jsRes.text
        ? `OCR output had low readability or confidence (${jsRes.confidence || 0}%)`
        : 'OCR returned empty text from scanned PDF pages',
    };
  } catch (err: any) {
    return {
      languages: [],
      used: false,
      error: err?.message || 'OCR processing failed',
    };
  } finally {
    if (tmpDir) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {}
    }
  }
}

export interface PdfExtractionResult {
  sha256: string;
  text: string;
  pages: number;
  pdfCreationDate?: string;
  pdfModDate?: string;
  isImageOnlyPdf: boolean;
  ocrUsed: boolean;
  ocrConfidence?: number;
  ocrLanguages?: string[];
  ocrError?: string;
  extractionMethod: 'pdfjs' | 'bt_et_stream' | 'ocr' | 'image_only_no_ocr' | 'invalid_pdf';
}

/**
 * Extracts plain text safely from a downloaded PDF buffer and returns its SHA-256 hash + metadata.
 * - Enforces bounded concurrent workers, page limit (`MAX_PDF_PARSE_PAGES`), and parse timeouts.
 * - Validates `%PDF-` signature and document structure (`%%EOF` or valid page stream).
 * - Uses `pdfjs-dist` with strict BT/ET fallback (never reads raw JPEG streams as text).
 * - Automatically falls back to multi-language OCR (`eng`, `hin`, `urd`) on image-only/scanned PDFs.
 */
export async function extractTextAndHashFromPdfBuffer(
  buffer: Buffer
): Promise<PdfExtractionResult> {
  return withPdfExtractionSlot(async () => {
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

    // Verify PDF header magic bytes & basic structure
    const header = buffer.subarray(0, 16).toString('latin1');
    if (!header.includes('%PDF-') || buffer.length < 64) {
      return {
        sha256,
        text: '',
        pages: 0,
        isImageOnlyPdf: false,
        ocrUsed: false,
        extractionMethod: 'invalid_pdf',
      };
    }

    // Extract PDF /Info metadata dates cleanly
    const latin = buffer.toString('latin1');
    const hasPdfStructure = latin.includes('obj') || latin.includes('%%EOF') || latin.includes('/Type');
    if (!hasPdfStructure) {
      return {
        sha256,
        text: '',
        pages: 0,
        isImageOnlyPdf: false,
        ocrUsed: false,
        extractionMethod: 'invalid_pdf',
      };
    }

    const rawCreation = latin.match(/\/CreationDate\s*\(([^)]{6,48})\)/)?.[1];
    const rawMod = latin.match(/\/ModDate\s*\(([^)]{6,48})\)/)?.[1];
    const pdfCreationDate = parsePdfMetadataDate(rawCreation);
    const pdfModDate = parsePdfMetadataDate(rawMod);
    let detectedPages = 1;

    // Attempt 1: pdfjs-dist legacy server-side text extraction with timeout + bounded page count
    try {
      const pdfjs: any = await import('pdfjs-dist/legacy/build/pdf.mjs').catch(() => null);
      if (pdfjs && typeof pdfjs.getDocument === 'function') {
        const joined = await withTimeoutGuard(
          (async () => {
            const loadingTask = pdfjs.getDocument({
              data: new Uint8Array(buffer),
              useSystemFonts: true,
              isEvalSupported: false,
              disableFontFace: true,
            });
            const doc = await loadingTask.promise;
            try {
              detectedPages = doc.numPages || 1;
              const maxPages = Math.min(detectedPages, MAX_PDF_PARSE_PAGES);
              const chunks: string[] = [];
              for (let p = 1; p <= maxPages; p++) {
                const page = await doc.getPage(p);
                const content = await page.getTextContent();
                const pageText = (content.items || [])
                  .map((item: any) => (typeof item?.str === 'string' ? item.str : ''))
                  .join(' ');
                if (pageText.trim()) chunks.push(pageText.trim());
              }
              return chunks.join('\n').replace(/\s+/g, ' ').trim();
            } finally {
              if (doc && typeof doc.destroy === 'function') {
                await Promise.resolve(doc.destroy()).catch(() => {});
              } else if (loadingTask && typeof loadingTask.destroy === 'function') {
                await Promise.resolve(loadingTask.destroy()).catch(() => {});
              }
            }
          })(),
          PDF_PARSE_TIMEOUT_MS,
          'PDF text extraction'
        );

        if (joined.length >= 35 && isReadableExtractedText(joined)) {
          return {
            sha256,
            text: joined.slice(0, 35_000),
            pages: detectedPages,
            pdfCreationDate,
            pdfModDate,
            isImageOnlyPdf: false,
            ocrUsed: false,
            extractionMethod: 'pdfjs',
          };
        }
      }
    } catch {
      // Fall through cleanly to BT/ET stream decoder
    }

    // Attempt 2: Pure-Node PDF FlateDecode + STRICT BT..ET text operator extractor
    try {
      const extractedParts: string[] = [];
      const streamRegex = /stream(?:\r?\n|\r)([\s\S]*?)(?:\r?\n)?endstream/g;
      let match: RegExpExecArray | null;
      let streamCount = 0;

      while ((match = streamRegex.exec(latin)) !== null && streamCount < 50) {
        streamCount++;
        const dictPrefix = latin.slice(Math.max(0, match.index - 260), match.index);
        if (/\/Subtype\s*\/Image|\/DCTDecode|\/JPXDecode|\/CCITTFaxDecode/i.test(dictPrefix)) {
          continue;
        }
        const streamBytes = Buffer.from(match[1], 'latin1');
        let decoded = '';
        try {
          decoded = zlib.inflateSync(streamBytes).toString('latin1');
        } catch {
          if (!/\bBT\b[\s\S]{1,2000}\b(?:Tj|TJ)\b/.test(match[1])) continue;
          decoded = match[1];
        }
        if (!/\bBT\b/.test(decoded) || !/\b(?:Tj|TJ)\b/.test(decoded)) continue;

        const btBlocks = decoded.match(/\bBT\b[\s\S]*?\bET\b/g) || [];
        for (const block of btBlocks) {
          const textLiterals = block.match(/\(([^()\\]{2,200})\)/g) || [];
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
      }
      const text = extractedParts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 25_000);
      if (text.length >= 35 && isReadableExtractedText(text)) {
        return {
          sha256,
          text,
          pages: detectedPages,
          pdfCreationDate,
          pdfModDate,
          isImageOnlyPdf: false,
          ocrUsed: false,
          extractionMethod: 'bt_et_stream',
        };
      }
    } catch {
      // Proceed to multi-language OCR fallback
    }

    // Attempt 3: Image-only / scanned PDF detected — run multi-language OCR (English, Hindi, Urdu)
    const ocrResult = await tryMultiLangOcrOnPdfBuffer(buffer);
    if (ocrResult.used && ocrResult.text) {
      return {
        sha256,
        text: ocrResult.text,
        pages: detectedPages,
        pdfCreationDate,
        pdfModDate,
        isImageOnlyPdf: true,
        ocrUsed: true,
        ocrConfidence: ocrResult.confidence,
        ocrLanguages: ocrResult.languages,
        extractionMethod: 'ocr',
      };
    }

    return {
      sha256,
      text: '',
      pages: detectedPages,
      pdfCreationDate,
      pdfModDate,
      isImageOnlyPdf: true,
      ocrUsed: false,
      ocrConfidence: ocrResult.confidence,
      ocrLanguages: ocrResult.languages,
      ocrError: ocrResult.error || 'Source PDF appears scanned/image-only and OCR could not verify text',
      extractionMethod: 'image_only_no_ocr',
    };
  });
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
 * stripping emojis/pictographs & decorative symbols (e.g. 📊, ⇓),
 * stripping broken/partial HTML attribute fragments (e.g. `e="color:#2D3135;">` or `b53ff54c3f50" >`),
 * removing noisy "[NEW]" / "NEW!" badge prefixes, and normalizing whitespace.
 */
export function sanitizeExtractedNoticeTitle(raw: string): string {
  if (!raw) return '';
  return decodeHtmlEntities(raw)
    .replace(/[\u200B-\u200F\uFEFF\u00AD]/g, '')
    // Strip partial broken HTML attribute/tag remnants from malformed markup
    .replace(/^(?:[^<>]{0,120}(?:[a-z0-9_-]+\s*=\s*["'][^"']*["']|[a-f0-9]{8,40}["'])\s*>\s*)+/i, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\p{Extended_Pictographic}/gu, ' ')
    .replace(/[\u2190-\u21FF\u25A0-\u25FF\u2600-\u26FF\u2700-\u27BF\u00AB\u00BB\u2022\u2023\u2043\u25CF\u25CB\u25AA\u25AB]/g, ' ')
    .replace(/^(?:\s*[\[(★*]*\s*(?:new!|new\b|latest\b|hot\b|imp\.(?=\s|$)|imp\b|important\s*notice\b)\s*[\])★*]*\s*[:\-–—|]*\s+)+/i, '')
    .replace(/(?:\s+[\[(★*]*\s*new!?\s*[\])★*]*\s*)+$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s:;,\-–—|•·.>]+|[\s:;,\-–—|•·<]+$/g, '')
    .trim();
}

export function stripHtmlToCleanText(html: string): string {
  const withoutTags = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    // Also remove leading/trailing broken partial tags when slicing raw HTML fragments
    .replace(/^[^<>]{0,160}>/g, ' ')
    .replace(/<[^<>]{0,160}$/g, ' ')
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
    if (m && m[1] && /[0-9]/.test(m[1])) {
      return m[1].replace(/\s+/g, ' ').trim();
    }
  }
  return undefined;
}

export function extractExamYear(title: string, bodyText = '', fallbackDate?: string): string | undefined {
  const fromTitle = (title || '').match(/\b(202[5-9]|2030)\b/);
  if (fromTitle) return fromTitle[1];
  const fromBody = (bodyText || '').slice(0, 1200).match(/\b(202[5-9]|2030)\b/);
  if (fromBody) return fromBody[1];
  const fromDate = fallbackDate?.match(/\b(202[5-9]|2030)\b/);
  return fromDate ? fromDate[1] : undefined;
}

export function extractExamSession(title: string, bodyText = ''): string | undefined {
  const src = `${title || ''} ${(bodyText || '').slice(0, 600)}`;
  const m = src.match(
    /\b((?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+202\d|Cycle[-\s]*(?:I|II|III|IV|\d+)|Session[-\s]*(?:1|2|I|II|202\d-\d{2})|202\d-\d{2}|Semester[-\s]*(?:1st|2nd|3rd|4th|5th|6th|I|II|III|IV|V|VI))\b/i
  );
  return m ? m[1].replace(/\s+/g, ' ').trim() : undefined;
}

/**
 * Deterministic Official Notice Category Classifier (Phase 3 — Exact Production Mapping):
 * - City Intimation -> Exam City Information (NEVER Admit Cards!)
 * - Admit Card -> Admit Cards
 * - Application Correction / Correction Window -> Correction Window (NEVER Admissions!)
 * - Recruitment Examination / Date Sheet -> Examination Schedule
 * - Selection List / Merit List -> Results
 * - Answer Key -> Answer Keys
 * - Recruitment -> Jobs
 * - Admissions -> Admissions
 * - Scholarships -> Scholarships
 * - Date Extensions -> Existing Article Update
 */
export function classifyNoticeStageAndType(
  title: string,
  bodyExcerpt: string,
  source: Pick<OfficialPortalSource, 'defaultCategory' | 'org'>,
  noticeUrl?: string
): {
  stage: NoticeStage;
  noticeType: NoticeType;
  category: SarkariItem['category'];
  noticeCategoryLabel: OfficialNoticeCategoryLabel;
  canonicalType: CanonicalNoticeType;
  isGenuineAdmitCard: boolean;
  isGenuineResult: boolean;
  isGenuineAnswerKey: boolean;
  isAmbiguous: boolean;
  ambiguityReason?: string;
  isProcurementOrVendor: boolean;
  procurementReason?: string;
  isAmendmentOrExtension: boolean;
} {
  const cls = classifySarkariNotice({
    title,
    shortInfo: bodyExcerpt.slice(0, 600),
    sourceExcerpt: bodyExcerpt.slice(0, 1800),
    org: source.org,
    defaultCategory: source.defaultCategory,
    officialNotificationUrl: noticeUrl,
  });

  return {
    stage: cls.stage,
    noticeType: cls.noticeType,
    category: cls.recommendedCategory,
    noticeCategoryLabel: cls.noticeCategoryLabel,
    canonicalType: cls.canonicalType,
    isGenuineAdmitCard: cls.isGenuineAdmitCard,
    isGenuineResult: cls.isGenuineResult,
    isGenuineAnswerKey: cls.isGenuineAnswerKey,
    isAmbiguous: cls.isAmbiguous,
    ambiguityReason: cls.ambiguityReason,
    isProcurementOrVendor: Boolean(cls.isProcurementOrVendor),
    procurementReason: cls.procurementReason,
    isAmendmentOrExtension: cls.isAmendmentOrExtension,
  };
}

function extractLabeledDate(text: string, labelPattern: RegExp): string | undefined {
  const m = text.match(labelPattern);
  if (!m) return undefined;
  return parseIndianDateString(m[1] || m[0], true);
}

function extractAllLabeledDates(text: string, labelPattern: RegExp): Array<{ date: string; snippet: string }> {
  const flags = labelPattern.flags.includes('g') ? labelPattern.flags : `${labelPattern.flags}g`;
  const re = new RegExp(labelPattern.source, flags);
  const out: Array<{ date: string; snippet: string }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const parsed = parseIndianDateString(m[1] || m[0], true);
    if (parsed) {
      out.push({
        date: parsed,
        snippet: m[0].replace(/\s+/g, ' ').trim().slice(0, 140),
      });
    }
  }
  return out;
}

export function extractStructuredFieldsFromText(
  title: string,
  bodyText: string
): {
  startDate?: string;
  lastDate?: string;
  extendedLastDate?: string;
  eventDate?: string;
  feeDeadline?: string;
  correctionWindow?: string;
  totalPosts?: string;
  ageLimit?: string;
  eligibility?: string;
  fees?: { genObc: string; scSt: string };
  howToApply?: string[];
  evidenceSnippets: {
    publicationDateSnippets: string[];
    deadlineSnippets: string[];
  };
} {
  const combined = `${title}\n${bodyText}`;

  const startMatches = extractAllLabeledDates(
    combined,
    /(?:(?:opening|start(?:ing)?)\s+date(?:\s+(?:for|of)\s+(?:submission|filling|applying|online\s+(?:application|registration)|registration)[^.;:\n]{0,40})?|commencement\s+of\s+(?:online\s+)?(?:application|registration)[^.;:\n]{0,30}|apply\s+from|online\s+registration\s+starts?|portal\s+opens\s+(?:on|from)|आवेदन\s+(?:की\s+)?प्रारंभ(?:िक)?\s+तिथि)[\s:–-]{0,35}([^\n.;]{6,55})/i
  );
  const startDate = startMatches[0]?.date;

  // Extended / revised closing dates ALWAYS supersede initial closing dates when present
  const extendedMatches = extractAllLabeledDates(
    combined,
    /(?:last\s+date(?:\s+(?:for|of)\s+[^.;:\n]{0,40})?\s+(?:is\s+hereby\s+|has\s+been\s+)?extended\s+(?:up\s*to|till|until|to)|extended\s+(?:up\s*to|till|until)|revised\s+(?:last|closing)\s+date|closing\s+date\s+extended\s+(?:to|up\s*to|till)|re-?open(?:ed|ing)\s+up\s*to|अंतिम\s+तिथि\s+बढ़ाकर)[\s:–-]{0,35}([^\n.;]{6,50})/i
  );
  const extendedLastDate =
    extendedMatches.length > 0 ? extendedMatches[extendedMatches.length - 1].date : undefined;

  const standardLastMatches = extractAllLabeledDates(
    combined,
    /(?:closing\s+date(?:\s+for\s+(?:receipt\s+of\s+)?(?:online\s+)?applications?)?|last\s+date(?:\s+(?:for|of)\s+(?:submission|applying|online\s+application|form\s+submission|receipt(?:\s+of\s+applications?)?))?|applications?\s+(?:are\s+)?invited\s+up\s*to|submit(?:ted)?\s+(?:on\s+or\s+)?(?:before|by|up\s*to)|deadline\s+for\s+(?:submission|applying)|अंतिम\s+तिथि|آخری\s+تاریخ)[\s:–-]{0,35}([^\n.;]{6,50})/i
  );
  // Keep ambiguous dates out of a single application deadline field.
  const isApprentice = /\bapprentice(?:s|ships?)?\b/i.test(title);
  const targeted = isApprentice ? extractAllLabeledDates(combined,
    /\b(?:(?:last date|closing date|deadline)\s+(?:for|of)\s+(?:(?:submission|receipt)\s+of\s+)?(?:the\s+)?(?:online\s+)?(?:application(?:\s+forms?)?s?|registration)|apply\s+(?:on\s+or\s+before|by|latest\s+by)|applications?\s+(?:must|should)\s+(?:reach|be submitted)\s+(?:on or before|by))\s*(?:is\s+)?[:–-]?\s*(\d{1,2}(?:\s*(?:st|nd|rd|th))?(?:[.\/-]\d{1,2}[.\/-]|\s+[a-z]{3,9},?\s+)20\d{2})\b/i
  ) : [];
  const distinct = new Set([...targeted,...standardLastMatches].map(x=>x.date));
  const lastDate = extendedLastDate || (isApprentice && distinct.size > 1 ? undefined : targeted[0]?.date || standardLastMatches[0]?.date);

  // Correction window (supports date ranges like "20/12/2026 to 22/12/2026" as well as single dates)
  let correctionWindow: string | undefined;
  const corrMatch = combined.match(
    /(?:correction\s*window|edit\s*window|application\s+correction\s+(?:dates?|window|schedule)|dates?\s+of\s+correction)[\s:–-]{0,35}([^\n.;]{6,75})/i
  );
  if (corrMatch && corrMatch[1]) {
    const seg = corrMatch[1];
    const rangeParts = seg.split(/\b(?:to|till|up\s*to|and|–|—|-)\b/i);
    const firstCorr = parseIndianDateString(seg, true);
    let secondCorr: string | undefined;
    if (firstCorr) {
      for (let idx = rangeParts.length - 1; idx >= 1; idx--) {
        const candidate = parseIndianDateString(rangeParts[idx], true);
        if (candidate && candidate !== firstCorr) {
          secondCorr = candidate;
          break;
        }
      }
      correctionWindow = secondCorr ? `${firstCorr} to ${secondCorr}` : firstCorr;
    }
  }

  const eventDate = extractLabeledDate(
    combined,
    /(?:date\s+of\s+(?:examination|exam|cbt|interview|dv|document\s+verification)|exam(?:ination)?\s+(?:scheduled\s+on|date)|commencing\s+(?:from|on)|परीक्षा\s+(?:की\s+)?तिथि)[\s:–-]{0,30}([^\n.;]{6,45})/i
  );
  const feeDeadline = extractLabeledDate(
    combined,
    /(?:last\s+date\s+for\s+(?:making\s+)?(?:online\s+)?fee\s+payment|fee\s+payment\s+deadline|fee\s+submission\s+last\s+date)[\s:–-]{0,30}([^\n.;]{6,40})/i
  );

  const pubSnippets: string[] = [];
  const sanitizedPub = stripNonPublicationDatePhrases(`${title}\n${bodyText.slice(0, 2600)}`);
  const pubSnippetMatch = sanitizedPub.match(
    /\b(?:dated|date\s+of\s+(?:issue|publication|notification|notice|posting|upload)|published\s+on|issued\s+on|posted\s+on)\b\s*[:\-–.]?\s*\d{1,4}(?:st|nd|rd|th)?[ ./,\-]+(?:\d{1,2}|[a-z]{3,9})[ ./,\-]+\d{1,4}\b/i
  );
  if (pubSnippetMatch) pubSnippets.push(pubSnippetMatch[0].replace(/\s+/g, ' ').trim());

  const deadlineSnippets = [
    ...startMatches.map((m) => m.snippet),
    ...extendedMatches.map((m) => m.snippet),
    ...targeted.map((m) => m.snippet),
    ...standardLastMatches.map((m) => m.snippet),
    ...(corrMatch ? [corrMatch[0].replace(/\s+/g, ' ').trim().slice(0, 140)] : []),
  ].slice(0, 6);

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
    extendedLastDate,
    eventDate,
    feeDeadline,
    correctionWindow,
    totalPosts,
    ageLimit,
    eligibility,
    fees,
    howToApply,
    evidenceSnippets: {
      publicationDateSnippets: pubSnippets,
      deadlineSnippets,
    },
  };
}

/**
 * Builds a structured candidate from a discovered notice + fetched HTML/PDF text.
 * Strictly enforces publication date priority over exam/deadline/file dates, preserves locked verified dates,
 * detects scanned image-only PDFs + OCR confidence, and never fabricates data.
 */
export function buildExtractedNoticeCandidate(params: {
  raw: RawDiscoveredNotice;
  fetchedText: string;
  pdfSha256?: string;
  pdfCreationDate?: string;
  isImageOnlyPdf?: boolean;
  ocrUsed?: boolean;
  ocrConfidence?: number;
  ocrLanguages?: string[];
  ocrError?: string;
  lockedVerifiedDate?: VerifiedPreservedDate;
  httpLastModified?: string;
  now?: Date;
}): ExtractedNoticeCandidate {
  const {
    raw,
    fetchedText,
    pdfSha256,
    pdfCreationDate,
    isImageOnlyPdf,
    ocrUsed,
    ocrConfidence,
    ocrLanguages,
    ocrError,
    lockedVerifiedDate,
    httpLastModified,
  } = params;
  const cleanTitle = sanitizeExtractedNoticeTitle(raw.title) || decodeHtmlEntities(raw.title).replace(/\s+/g, ' ').trim();
  const cleanBody = decodeHtmlEntities(fetchedText).replace(/\s+/g, ' ').trim();
  const combinedForMeta = `${cleanTitle} ${raw.snippet || ''} ${cleanBody.slice(0, 2500)}`;

  const classification = classifyNoticeStageAndType(
    cleanTitle,
    cleanBody,
    {
      defaultCategory: raw.defaultCategory,
      org: raw.org,
    },
    raw.noticeUrl
  );

  const advertisementNo = extractAdvertisementNumber(combinedForMeta);

  // Strict publication date extraction (NEVER uses HTTP Last-Modified, crawl date, or website header clock!)
  const pubDateInfo = extractStrictPublicationDate({
    title: cleanTitle,
    bodyText: cleanBody,
    noticeUrl: raw.noticeUrl,
    publishedDateHint: raw.publishedDateHint,
    publishedDateHintSource: raw.publishedDateHintSource,
    httpLastModified,
    pdfCreationDate,
    ocrUsed,
    lockedVerifiedDate,
    pdfSha256,
    now: params.now,
  });

  const postDate = pubDateInfo.postDate;
  const publishedDateMs = ddMmYyyyToIstMidnightMs(postDate);
  const examYear = extractExamYear(cleanTitle, cleanBody, postDate);
  const examSession = extractExamSession(cleanTitle, cleanBody);
  const fields = extractStructuredFieldsFromText(cleanTitle, cleanBody);

  const uncertainReasons: string[] = [];
  let confidence = 60;

  if (cleanTitle.length >= 18) confidence += 10;
  else uncertainReasons.push('Notice title is very short or generic');

  if (postDate) {
    if (
      pubDateInfo.source === 'explicit_label' ||
      pubDateInfo.source === 'ocr_printed_date' ||
      pubDateInfo.source === 'api_or_feed' ||
      pubDateInfo.source === 'verified_preserved'
    ) {
      confidence += 14;
    } else if (pubDateInfo.source === 'table_column' || pubDateInfo.source === 'url_date' || pubDateInfo.source === 'title_date') {
      confidence += 11;
    } else if (pubDateInfo.source === 'pdf_metadata') {
      confidence += 5;
      uncertainReasons.push('Publication date inferred from PDF creation metadata (verify printed notice date manually)');
    }
  } else {
    uncertainReasons.push('No verified official publication date found in notice text, feed, or URL');
  }

  if (isImageOnlyPdf) {
    if (!ocrUsed || ocrError) {
      confidence -= 15;
      uncertainReasons.push(
        ocrError
          ? `Scanned/image-only PDF OCR did not produce verified text (${ocrError}) — manual review required`
          : 'Scanned/image-only PDF detected without OCR text layer — verify printed details manually'
      );
    } else if (typeof ocrConfidence === 'number' && ocrConfidence < 65) {
      confidence -= 12;
      uncertainReasons.push(`Scanned PDF OCR confidence is low (${ocrConfidence}%) — verify dates and eligibility manually`);
    }
  }

  if (raw.isPdfUrl && pdfSha256) confidence += 10;
  if (cleanBody.length >= 250) confidence += 10;
  else uncertainReasons.push('Official page/PDF returned limited extractable text (manual check recommended)');

  if (advertisementNo) confidence += 6;

  // Differentiate deadline requirement cleanly by notice stage & canonical type
  const stageRequiresDeadline =
    (classification.stage === 'recruitment' ||
      classification.stage === 'admission' ||
      classification.stage === 'exam_form' ||
      classification.stage === 'correction') &&
    classification.canonicalType !== 'general_notice' &&
    classification.canonicalType !== 'syllabus';

  if (
    fields.lastDate ||
    (classification.stage === 'correction' && fields.correctionWindow) ||
    !stageRequiresDeadline
  ) {
    confidence += 6;
  } else {
    uncertainReasons.push('Closing/deadline date was not clearly extracted from the official document');
  }

  if (/click\s+here|view\s+more|read\s+more|download\s+pdf|new\s+notice|notification$/i.test(cleanTitle)) {
    confidence -= 25;
    uncertainReasons.push('Link anchor text is generic and requires manual title review');
  }

  if (classification.isAmbiguous) {
    confidence = Math.min(confidence, 75);
    uncertainReasons.push(
      classification.ambiguityReason ||
        'Notification stage or category is ambiguous and requires manual editorial review'
    );
  }

  if (classification.isProcurementOrVendor) {
    confidence = Math.min(confidence, 20);
    uncertainReasons.push(
      classification.procurementReason ||
        'Non-recruitment procurement / tender / vendor notice excluded from automated publishing'
    );
  }

  if (isImageOnlyPdf && (!ocrUsed || Boolean(ocrError) || (typeof ocrConfidence === 'number' && ocrConfidence < 65))) {
    confidence = Math.min(confidence, 74);
  }

  if (isImageOnlyPdf) confidence = Math.min(confidence, ocrUsed ? (ocrConfidence ?? 70) : 60);
  if (uncertainReasons.length) confidence = Math.min(confidence, 90);
  confidence = Math.max(0, Math.min(98, confidence));

  const factParts: string[] = [];
  factParts.push(`${raw.org} has issued an official ${classification.noticeCategoryLabel.toLowerCase()} notice: "${cleanTitle}".`);
  if (advertisementNo) factParts.push(`Reference / Advt. No.: ${advertisementNo}.`);
  if (fields.totalPosts) factParts.push(`Vacancies mentioned: ${fields.totalPosts}.`);
  if (fields.lastDate) factParts.push(`Important / Closing Date: ${fields.lastDate}.`);
  else if (fields.eventDate) factParts.push(`Scheduled Date: ${fields.eventDate}.`);
  if (fields.eligibility) factParts.push(`Eligibility noted: ${fields.eligibility.slice(0, 140)}.`);
  factParts.push('Verify complete official terms, eligibility, and updates directly from the linked official notification.');

  // Keep the lead out of the article body. Leave quality checks enabled for sparse notices.
  const shortInfo = factParts[0].slice(0, 340);
  const summary = factParts.slice(1).join(' ');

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
    canonicalType: classification.canonicalType,
    isAmbiguous: classification.isAmbiguous,
    ambiguityReason: classification.ambiguityReason,
    isProcurementOrVendor: classification.isProcurementOrVendor,
    procurementReason: classification.procurementReason,
    isAmendmentOrExtension: classification.isAmendmentOrExtension,
    advertisementNo,
    examYear,
    examSession,
    postDate,
    documentDate: pubDateInfo.documentDate,
    officialPublicationDate: pubDateInfo.officialPublicationDate,
    pdfCreationDate: pubDateInfo.pdfCreationDate,
    httpLastModifiedDate: pubDateInfo.httpLastModifiedDate,
    publishedDateSource: pubDateInfo.source,
    publishedDateMs,
    isImageOnlyPdf,
    ocrUsed,
    ocrConfidence,
    ocrLanguages,
    ocrError,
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
